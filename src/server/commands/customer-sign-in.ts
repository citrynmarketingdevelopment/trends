import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { database } from '../db';
import { digest } from '../session';
import { codeDigest, matchesCode, sendEmail, sendPhone, type Channel, type Locale } from '../sign-in-providers';
import { phoneNumber } from './office-input';

const minute = 60_000;
export const customerSessionSeconds = 24 * 60 * 60;

export function customerIdentifier(channel: string, value: string) {
  const input = value.trim();
  if (channel === 'phone' && input.length <= 32) return phoneNumber(input);
  if (channel === 'email' && input.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) return input.toLowerCase();
  return null;
}

export async function requestCustomerCode(channel: string, identifier: string, locale: Locale, id = randomUUID()) {
  const destination = customerIdentifier(channel, identifier);
  if (!destination || (channel !== 'phone' && channel !== 'email')) return id;
  const binding = channel === 'phone' ? {verifiedPhone:destination} : {verifiedEmail:destination};
  const db = database();
  const code = await db.$transaction(async tx => {
    const account = await tx.customerAccount.findFirst({where:{...binding,enabled:true},select:{id:true,bindingVersion:true}});
    if (!account) return null;
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${'customer-code:' + account.id}, 0))`;
    const now = Date.now();
    const recent = await tx.customerChallenge.findMany({where:{accountId:account.id,createdAt:{gt:new Date(now-10*minute)}},
      select:{createdAt:true,channel:true},orderBy:{createdAt:'desc'},take:5});
    if (recent.length >= 5 || recent.some(r => r.channel === channel && r.createdAt.getTime() > now-minute)) return null;
    const current = await tx.customerAccount.count({where:{...binding,id:account.id,enabled:true,bindingVersion:account.bindingVersion}});
    if (!current) return null;
    await tx.customerChallenge.updateMany({where:{accountId:account.id,channel,usedAt:null},data:{usedAt:new Date(now)}});
    const value = randomInt(1_000_000).toString().padStart(6,'0');
    await tx.customerChallenge.create({data:{id, accountId:account.id, bindingVersion:account.bindingVersion,
      channel, codeDigest:codeDigest(id,value), expiresAt:new Date(now+10*minute)}});
    return value;
  });
  if (code) {
    try {
      const providerId = channel === 'email' ? await sendEmail(destination,code,locale)
        : await sendPhone(destination,code,locale,id,'customer');
      await db.customerChallenge.updateMany({where:{id,usedAt:null},data:{providerId}});
    } catch {
      await db.customerChallenge.updateMany({where:{id,usedAt:null},data:{usedAt:new Date()}});
      console.warn('Customer sign-in code delivery failed');
    }
  }
  return id;
}

export async function verifyCustomerCode(id: string, code: string) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) || !/^\d{6}$/.test(code)) return null;
  return database().$transaction(async tx => {
    // The row update serializes attempts, including two correct submissions in the same instant.
    const [challenge] = await tx.$queryRaw<{accountId:string; bindingVersion:number; codeDigest:string; channel:Channel}[]>`
      UPDATE "CustomerChallenge" c SET attempts=c.attempts+1 FROM "CustomerAccount" a
      WHERE c.id=${id}::uuid AND a.id=c."accountId" AND a.enabled AND a."bindingVersion"=c."bindingVersion"
        AND c."usedAt" IS NULL AND c."providerId" IS NOT NULL AND c."expiresAt">clock_timestamp() AND c.attempts<5
      RETURNING c."accountId",c."bindingVersion",c."codeDigest",c.channel`;
    if (!challenge || !matchesCode(id,code,challenge.codeDigest)) return null;
    const token = randomBytes(32).toString('base64url');
    await tx.customerChallenge.update({where:{id},data:{usedAt:new Date()}});
    await tx.customerSession.create({data:{digest:digest(token),accountId:challenge.accountId,
      bindingVersion:challenge.bindingVersion,channel:challenge.channel,expiresAt:new Date(Date.now()+customerSessionSeconds*1000)}});
    return token;
  });
}

export async function currentCustomer(token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const [account] = await database().$queryRaw<{id:string}[]>`
    SELECT a.id FROM "CustomerSession" s JOIN "CustomerAccount" a ON a.id=s."accountId"
    WHERE s.digest=${digest(token)} AND s."revokedAt" IS NULL AND s."expiresAt">now()
      AND a.enabled AND a."bindingVersion"=s."bindingVersion"`;
  return account ?? null;
}

export async function endCustomerSession(token: string) {
  await database().customerSession.updateMany({where:{digest:digest(token),revokedAt:null},data:{revokedAt:new Date()}});
}
