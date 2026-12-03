import { createHash, createHmac } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { inviteText } from '../i18n/intake-consent';
import { signalHouseSender, simulatedDelivery, SmsNotQueued, SmsRefused } from '../server/signal-house';

export async function sendTrackerInvite(db: PrismaClient, orderId: string) {
  const dispatch = await db.$transaction(async tx => {
    const [invite] = await tx.$queryRaw<{attemptedAt:Date|null}[]>`
      SELECT "attemptedAt" FROM "TrackerInvite" WHERE "orderId"=${orderId}
      AND "sentAt" IS NULL AND "suppressedAt" IS NULL AND "refusedAt" IS NULL FOR UPDATE`;
    if (!invite) return;
    if (invite.attemptedAt) throw new Error('Reconcile previous Signal House invitation submission before retry');
    const [recipient] = await tx.$queryRaw<{phone:string; language:string}[]>`
      SELECT * FROM public.tracker_invite_recipient(${orderId})`;
    if (!recipient) {
      await tx.trackerInvite.update({where:{orderId},data:{suppressedAt:new Date()}});
      return;
    }
    const origin = new URL(process.env.APP_ORIGIN || '');
    if (!simulatedDelivery() && origin.protocol !== 'https:') throw new Error('Live tracker invitations require HTTPS');
    const key = process.env.TRACKER_INVITE_KEY;
    if (!key || Buffer.byteLength(key) < 32 || (process.env.APP_ENV === 'production' && key.startsWith('disposable-local-'))) {
      throw new Error('Configure a private tracker invitation key');
    }
    // A job retry reconstructs the same secret. The database retains only its digest.
    const token = createHmac('sha256',key).update(orderId).digest('base64url');
    const language = recipient.language === 'es' ? 'es' : 'en';
    const url = new URL('/tracker/invite',origin);
    url.searchParams.set('lang',language);
    url.hash = token;
    const body = inviteText[language].replace('{link}',url.href);
    const send = signalHouseSender();
    // Commit the attempt before the network call so a crash cannot trigger a blind resend.
    await tx.trackerInvite.update({where:{orderId},data:{attemptedAt:new Date(),
      tokenDigest:createHash('sha256').update(token).digest('hex')}});
    return {send, phone:recipient.phone, body};
  });
  if (!dispatch) return;
  try {
    const providerId = await dispatch.send(dispatch.phone, dispatch.body, 'tracker-' + orderId);
    await db.trackerInvite.update({where:{orderId},data:{sentAt:new Date(), providerId}});
  } catch (error) {
    if (error instanceof SmsRefused) {
      await db.trackerInvite.update({where:{orderId},data:{refusedAt:new Date(),providerId:error.messageId}});
      return;
    }
    if (error instanceof SmsNotQueued) await db.trackerInvite.update({where:{orderId},data:{attemptedAt:null}});
    throw error;
  }
}
