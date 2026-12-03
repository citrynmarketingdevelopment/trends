import { createHash, randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { database } from './db';

export const sessionCookie = 'trends_staff';
export const digest = (token: string) => createHash('sha256').update(token).digest('hex');
export const trialEnabled = () => ['local', 'staging'].includes(process.env.APP_ENV ?? '');

export async function sessionStaff(db: Prisma.TransactionClient, sessionDigest: string) {
  const session = await db.staffSession.findFirst({
    where: { digest: sessionDigest, revokedAt: null, staff: { enabled: true } },
    select: { staff: true },
  });
  return session?.staff ?? null;
}

export async function issueTrialCode(staffId: string) {
  if (!trialEnabled()) throw new Error('Trial codes require APP_ENV=local or staging');
  const token = randomBytes(18).toString('base64url');
  await database().trialCode.create({
    data: { digest: digest(token), staffId, expiresAt: new Date(Date.now() + 30 * 60_000) },
  });
  return token;
}

export async function redeemTrialCode(code: string) {
  if (!trialEnabled() || !/^[A-Za-z0-9_-]{24}$/.test(code)) return null;
  const db = database();
  return db.$transaction(async tx => {
    const hash = digest(code);
    const now = new Date();
    const claimed = await tx.trialCode.updateMany({
      where: { digest: hash, usedAt: null, expiresAt: { gt: now }, staff: { enabled: true, enrollment: null } },
      data: { usedAt: now },
    });
    if (!claimed.count) return null;
    const { staffId } = await tx.trialCode.findUniqueOrThrow({ where: { digest: hash } });
    const token = randomBytes(32).toString('base64url');
    await tx.staffSession.create({ data: { digest: digest(token), staffId } });
    return token;
  });
}
