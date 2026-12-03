import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { database } from '../db';
import { digest, sessionStaff } from '../session';
import { checkPhone, emailDigest, matchesEmailCode, sendEmail, sendPhone, type Channel, type Locale } from '../sign-in-providers';
import { phoneNumber } from './office-input';

const minute = 60_000;
const maxAttempts = 5;

function normalized(channel: Channel, value: string) {
  if (channel === 'phone') return phoneNumber(value);
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ? email : null;
}

// Enrollment contacts are immutable to the web role. Reject shared contacts even across shops.
async function eligible(tx: Prisma.TransactionClient, channel: Channel, destination: string, bindingSession: string | null) {
  const records = await tx.staffEnrollment.findMany({ where: { [channel]: destination }, take: 2,
    include: { staff: { select: { enabled: true } } } });
  if (records.length !== 1 || !records[0].staff.enabled) return null;
  const account = records[0];
  if (bindingSession) {
    const actor = await sessionStaff(tx, bindingSession);
    return actor?.id === account.staffId ? account : null;
  }
  return (channel === 'email' ? account.emailVerifiedAt : account.phoneVerifiedAt) ? account : null;
}

export async function requestStaffCode(channel: Channel, identifier: string, locale: Locale, bindingSession: string | null) {
  // Ineligible and throttled requests receive an indistinguishable opaque handle.
  const id = randomUUID();
  const destination = normalized(channel, identifier);
  if (!destination) return id;
  const db = database();
  const code = channel === 'email' ? randomInt(1_000_000).toString().padStart(6, '0') : null;
  const reserved = await db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'staff-code:' + destination}, 0))`;
    const account = await eligible(tx, channel, destination, bindingSession);
    if (!account) return false;
    const now = Date.now();
    const scope = { staffId: account.staffId, channel };
    const recent = await tx.staffSignInChallenge.findMany({ where: { ...scope, createdAt: { gt: new Date(now - 10 * minute) } },
      select: { createdAt:true }, orderBy: { createdAt:'desc' }, take: 5 });
    if (recent.length >= 5 || (recent[0] && recent[0].createdAt.getTime() > now - minute)) return false;
    await tx.staffSignInChallenge.updateMany({ where: { ...scope, usedAt:null }, data: { usedAt: new Date(now) } });
    await tx.staffSignInChallenge.create({ data: { id, ...scope, destination, bindingSession,
      emailDigest: code && emailDigest(id, code), expiresAt: new Date(now + 10 * minute) } });
    return true;
  });
  if (reserved) {
    try {
      const providerId = code ? await sendEmail(destination, code, locale) : await sendPhone(destination, locale);
      await db.staffSignInChallenge.updateMany({ where: { id, usedAt:null }, data: { providerId } });
    } catch {
      await db.staffSignInChallenge.update({ where: { id }, data: { usedAt: new Date() } });
      console.warn('Staff code delivery failed for channel', channel);
    }
  }
  return id;
}

export async function redeemStaffCode(id: string, code: string, session: string): Promise<{ token?: string } | null> {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) || !/^\d{6}$/.test(code)) return null;
  const db = database();
  const available = { id, usedAt:null, expiresAt:{ gt:new Date() }, providerId:{ not:null },
    OR:[{ bindingSession:null }, { bindingSession:session }] };
  const attempt = await db.staffSignInChallenge.updateMany({ where:{ ...available, attempts:{ lt:maxAttempts } },
    data:{ attempts:{ increment:1 } } });
  if (!attempt.count) return null;
  const challenge = await db.staffSignInChallenge.findUniqueOrThrow({ where:{ id } });
  const channel = challenge.channel as Channel;
  let valid: boolean;
  try {
    valid = channel === 'phone' ? await checkPhone(challenge.providerId!, code)
      : matchesEmailCode(id, code, challenge.emailDigest!);
  } catch { return null; }
  if (!valid) return null;
  return db.$transaction(async tx => {
    const { staffId, bindingSession, destination } = challenge;
    // Coordinate with account disable, contact correction and session revocation during redemption.
    await tx.$queryRaw`SELECT s.id FROM "Staff" s JOIN "StaffEnrollment" e ON e."staffId"=s.id
      WHERE s.id=${staffId} FOR SHARE OF s FOR UPDATE OF e`;
    if (bindingSession) await tx.$queryRaw`SELECT digest FROM "StaffSession" WHERE digest=${bindingSession} FOR SHARE`;
    const account = await eligible(tx, channel, destination, bindingSession);
    if (account?.staffId !== staffId) return null;
    const usedAt = new Date();
    const claimed = await tx.staffSignInChallenge.updateMany({ where:{ ...available, expiresAt:{ gt:usedAt } }, data:{ usedAt } });
    if (!claimed.count) return null;
    if (bindingSession) {
      await tx.staffEnrollment.update({ where:{ staffId }, data: channel === 'phone' ? { phoneVerifiedAt:usedAt } : { emailVerifiedAt:usedAt } });
      return {};
    }
    const token = randomBytes(32).toString('base64url');
    await tx.staffSession.create({ data:{ staffId, digest:digest(token) } });
    return { token };
  });
}
