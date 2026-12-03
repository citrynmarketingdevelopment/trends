import { createHash, createHmac } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { inviteText } from '../i18n/intake-consent';

export async function sendTrackerInvite(db: PrismaClient, orderId: string) {
  await db.$transaction(async tx => {
    const [invite] = await tx.$queryRaw<{orderId:string}[]>`
      SELECT "orderId" FROM "TrackerInvite" WHERE "orderId"=${orderId}
      AND "sentAt" IS NULL AND "suppressedAt" IS NULL FOR UPDATE`;
    if (!invite) return;
    const [recipient] = await tx.$queryRaw<{phone:string; language:string}[]>`
      SELECT * FROM public.tracker_invite_recipient(${orderId})`;
    if (!recipient) {
      await tx.trackerInvite.update({where:{orderId},data:{suppressedAt:new Date()}});
      return;
    }
    const origin = new URL(process.env.APP_ORIGIN || '');
    if (!['staging','local'].includes(process.env.APP_ENV || '') || process.env.SIGN_IN_SIMULATED !== '1' ||
        !['localhost','127.0.0.1','[::1]'].includes(origin.hostname)) {
      throw new Error('Customer invite delivery requires the local SMS simulator');
    }
    const key = process.env.TRACKER_INVITE_KEY;
    if (!key || key.length < 32) throw new Error('Configure the tracker invitation key');
    // A job retry reconstructs the same secret. The database retains only its digest.
    const token = createHmac('sha256',key).update(orderId).digest('base64url');
    const language = recipient.language === 'es' ? 'es' : 'en';
    const url = new URL('/tracker/invite',origin);
    url.searchParams.set('lang',language);
    url.hash = token;
    const body = inviteText[language].replace('{link}',url.href);
    const response = await fetch('http://127.0.0.1:43317/simulated/tracker-invites',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(3000),headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:orderId,to:recipient.phone,body}),
    });
    if (!response.ok) throw new Error('Tracker invitation simulator did not accept delivery');
    await tx.trackerInvite.update({where:{orderId},data:{sentAt:new Date(),
      tokenDigest:createHash('sha256').update(token).digest('hex')}});
  },{timeout:10_000});
}
