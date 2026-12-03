import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { database } from '../db';
import { digest } from '../session';
import { codeDigest, matchesCode, sendPhone, type Locale } from '../sign-in-providers';
import { dummyHash, hashPassword, matchesPassword, validPassword } from '../password';
import { phoneNumber } from './office-input';
import { openRecovery, pendingRecovery } from './lost-phone';

const minute = 60_000;
export type PasswordPurpose = 'setup' | 'reset';

function challengePurpose(purpose: PasswordPurpose) {
  return { passwordSetup: purpose === 'setup', passwordReset: purpose === 'reset' };
}

async function accountForPhone(tx: Prisma.TransactionClient, phone: string) {
  const accounts = await tx.staffEnrollment.findMany({ where: { phone }, take: 2,
    select: { staffId: true, phoneVerifiedAt: true, staff: { select: { enabled: true } },
      password: { select: { staffId: true } }, phoneRecoveries: { where: openRecovery, take: 1, select: { id:true } } } });
  return accounts.length === 1 && accounts[0].staff.enabled && !accounts[0].phoneRecoveries.length ? accounts[0] : null;
}

async function replacementAccount(tx: Prisma.TransactionClient, phone: string) {
  const approval = await pendingRecovery(tx, phone);
  if (!approval) return null;
  const current = await tx.staffEnrollment.findFirst({where:{staffId:approval.staffId,phone:approval.oldPhone,
    phoneVerifiedAt:{not:null},staff:{enabled:true},password:{isNot:null}},select:{staffId:true}});
  if (!current || await tx.staffEnrollment.count({where:{phone}})) return null;
  return approval;
}

async function lockAccount(tx: Prisma.TransactionClient, staffId: string) {
  await tx.$queryRaw`SELECT s.id FROM "Staff" s JOIN "StaffEnrollment" e ON e."staffId"=s.id
    WHERE s.id=${staffId} FOR SHARE OF s FOR UPDATE OF e`;
}

function eligible(account: Awaited<ReturnType<typeof accountForPhone>>, purpose: PasswordPurpose) {
  if (!account) return false;
  return purpose === 'setup' ? !account.password : purpose === 'reset' && !!account.password && !!account.phoneVerifiedAt;
}

async function createSession(tx: Prisma.TransactionClient, staffId: string) {
  const token = randomBytes(32).toString('base64url');
  await tx.staffSession.create({ data: { staffId, digest: digest(token) } });
  return token;
}

export async function requestPasswordCode(identifier: string, locale: Locale, purpose: PasswordPurpose) {
  const id = randomUUID();
  const phone = phoneNumber(identifier);
  if (!phone) return id;
  const db = database();
  const reserved = await db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'staff-code:' + phone}, 0))`;
    const replacement = purpose === 'reset' ? await replacementAccount(tx, phone) : null;
    const account = replacement ? null : await accountForPhone(tx, phone);
    const staffId = replacement?.staffId ?? (eligible(account, purpose) ? account?.staffId : null);
    if (!staffId) return false;
    const now = Date.now();
    const scope = { staffId, channel: 'phone' };
    const recent = await tx.staffSignInChallenge.findMany({ where: { ...scope, createdAt: { gt: new Date(now - 10 * minute) } },
      select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 });
    if (recent.length >= 5 || (recent[0] && recent[0].createdAt.getTime() > now - minute)) return false;
    await tx.staffSignInChallenge.updateMany({ where: { ...scope, OR: [{ usedAt: null }, { setupDigest: { not: null } }] },
      data: { usedAt: new Date(now), setupDigest: null } });
    const code = randomInt(1_000_000).toString().padStart(6, '0');
    await tx.staffSignInChallenge.create({ data: { ...scope, id, destination: phone, codeDigest:codeDigest(id, code), ...challengePurpose(purpose),
      recoveryId: replacement?.id, expiresAt: new Date(Math.min(now + 10 * minute, replacement?.expiresAt.getTime() ?? Infinity)) } });
    return code;
  });
  if (reserved) {
    try {
      const providerId = await sendPhone(phone, reserved, locale, id);
      await db.staffSignInChallenge.updateMany({ where: { id, usedAt: null }, data: { providerId } });
    } catch {
      await db.staffSignInChallenge.update({ where: { id }, data: { usedAt: new Date() } });
      console.warn('Staff password text delivery failed');
    }
  }
  return id;
}

export async function verifyPasswordCode(id: string, code: string, purpose: PasswordPurpose) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) || !/^\d{6}$/.test(code)) return null;
  const db = database();
  if (purpose !== 'setup' && purpose !== 'reset') return null;
  const available = { id, ...challengePurpose(purpose), channel: 'phone', usedAt: null,
    providerId: { not: null }, codeDigest: { not: null } };
  const attempt = await db.staffSignInChallenge.updateMany({ where: { ...available, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } } });
  if (!attempt.count) return null;
  const challenge = await db.staffSignInChallenge.findUniqueOrThrow({ where: { id } });
  if (!challenge.codeDigest || !matchesCode(id, code, challenge.codeDigest)) return null;
  return db.$transaction(async tx => {
    await lockAccount(tx, challenge.staffId);
    if (challenge.recoveryId) {
      const approval = await replacementAccount(tx, challenge.destination);
      if (approval?.id !== challenge.recoveryId || approval.staffId !== challenge.staffId) return null;
    } else {
      const account = await accountForPhone(tx, challenge.destination);
      if (!eligible(account, purpose) || account?.staffId !== challenge.staffId) return null;
    }
    const proof = randomBytes(32).toString('base64url');
    const now = new Date();
    const claimed = await tx.staffSignInChallenge.updateMany({ where: { ...available, expiresAt: { gt: now } },
      data: { usedAt: now, setupDigest: digest(proof) } });
    if (!claimed.count) return null;
    if (purpose === 'setup') await tx.staffEnrollment.update({ where: { staffId: challenge.staffId }, data: { phoneVerifiedAt: now } });
    return proof;
  });
}

export async function saveVerifiedPassword(proof: string, password: string, purpose: PasswordPurpose) {
  if (!/^[\w-]{43}$/.test(proof) || !validPassword(password)) return null;
  const db = database();
  const setupDigest = digest(proof);
  if (purpose !== 'setup' && purpose !== 'reset') return null;
  const challenge = await db.staffSignInChallenge.findFirst({ where: { setupDigest, ...challengePurpose(purpose), expiresAt: { gt: new Date() } } });
  if (!challenge) return null;
  const hash = await hashPassword(password);
  return db.$transaction(async tx => {
    if (challenge.recoveryId) {
      const {staffId,destination,recoveryId} = challenge;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'staff-code:' + destination}, 0))`;
      await lockAccount(tx, staffId);
      const [result] = await tx.$queryRaw<{changed:boolean}[]>`
        SELECT replace_verified_staff_phone(${challenge.id}::uuid,${setupDigest}) AS changed`;
      if (!result.changed) return null;
      // The contact-change triggers retired the previous password, sessions and proof.
      const now = new Date();
      await tx.staffEnrollment.update({where:{staffId},data:{phoneVerifiedAt:now}});
      await tx.staffPassword.create({data:{staffId,hash}});
      await tx.staffPhoneRecovery.update({where:{id:recoveryId},data:{completedAt:now}});
      return createSession(tx, staffId);
    }
    await lockAccount(tx, challenge.staffId);
    const account = await accountForPhone(tx, challenge.destination);
    if (!account?.phoneVerifiedAt || account.staffId !== challenge.staffId || !eligible(account, purpose)) return null;
    const claimed = await tx.staffSignInChallenge.updateMany({ where: { id: challenge.id, setupDigest, expiresAt: { gt: new Date() } },
      data: { setupDigest: null } });
    if (!claimed.count) return null;
    if (purpose === 'reset') {
      const now = new Date();
      await tx.staffPassword.update({ where: { staffId: account.staffId }, data: { hash, failures: 0, windowStart: now } });
      await tx.staffSession.updateMany({ where: { staffId: account.staffId, revokedAt: null }, data: { revokedAt: now } });
    } else {
      await tx.staffPassword.create({ data: { staffId: account.staffId, hash } });
    }
    return createSession(tx, account.staffId);
  });
}

export async function signInWithPassword(identifier: string, password: string) {
  const phone = phoneNumber(identifier);
  if (!phone || !validPassword(password)) return null;
  const db = database();
  const account = await accountForPhone(db, phone);
  // Reserve guesses in PostgreSQL so parallel requests share the same five-attempt window.
  const rows = account?.password && account.phoneVerifiedAt ? await db.$queryRaw<{ hash: string }[]>`
    UPDATE "StaffPassword" SET
      failures = CASE WHEN "windowStart" <= now()-interval '15 minutes' THEN 1 ELSE failures+1 END,
      "windowStart" = CASE WHEN failures=0 OR "windowStart" <= now()-interval '15 minutes' THEN now() ELSE "windowStart" END
    WHERE "staffId"=${account.staffId} AND (failures < 5 OR "windowStart" <= now()-interval '15 minutes')
    RETURNING hash` : [];
  const valid = await matchesPassword(password, rows[0]?.hash ?? dummyHash);
  if (!account || !rows.length || !valid) return null;
  return db.$transaction(async tx => {
    await lockAccount(tx, account.staffId);
    const current = await accountForPhone(tx, phone);
    if (current?.staffId !== account.staffId || !current.phoneVerifiedAt) return null;
    const reset = await tx.staffPassword.updateMany({ where: { staffId: account.staffId, hash: rows[0].hash }, data: { failures: 0, windowStart: new Date() } });
    return reset.count ? createSession(tx, account.staffId) : null;
  });
}
