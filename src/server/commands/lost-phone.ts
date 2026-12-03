import type { Prisma } from '@prisma/client';
import { database } from '../db';
import { phoneNumber } from './office-input';

export const openRecovery = { completedAt: null, supersededAt: null };

export async function pendingRecovery(tx: Prisma.TransactionClient, phone: string) {
  return tx.staffPhoneRecovery.findFirst({ where: { ...openRecovery, newPhone: phone, expiresAt: { gt: new Date() } } });
}

export async function approveLostPhone(session: string, form: FormData) {
  const staffId = String(form.get('staffId') ?? '');
  const newPhone = phoneNumber(String(form.get('newPhone') ?? ''));
  const id = String(form.get('approvalId') ?? '');
  if (!newPhone || !staffId || form.get('identityChecked') !== 'on' ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return 'invalid';

  return database().$transaction(async tx => {
    const [manager] = await tx.$queryRaw<{id:string; shopId:string}[]>`
      SELECT s.id,s."shopId" FROM "Staff" s JOIN "StaffSession" ss ON ss."staffId"=s.id
      WHERE ss.digest=${session} AND ss."revokedAt" IS NULL AND s.enabled AND s."canEnroll" FOR SHARE OF s,ss`;
    if (!manager || manager.id === staffId) return 'denied';
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'staff-code:' + newPhone}, 0))`;
    const [target] = await tx.$queryRaw<{phone:string}[]>`
      SELECT e.phone FROM "StaffEnrollment" e JOIN "Staff" s ON s.id=e."staffId"
      JOIN "StaffPassword" p ON p."staffId"=s.id WHERE s.id=${staffId} AND e."shopId"=${manager.shopId}
      AND s.enabled AND e."phoneVerifiedAt" IS NOT NULL FOR SHARE OF s FOR UPDATE OF e`;
    if (!target) return 'denied';
    const prior = await tx.staffPhoneRecovery.findUnique({where:{ id }});
    if (prior) return prior.staffId === staffId && prior.managerId === manager.id && prior.newPhone === newPhone &&
      !prior.supersededAt && (prior.completedAt || prior.expiresAt > new Date()) ? 'approved' : 'invalid';
    const taken = await tx.staffEnrollment.findFirst({where:{phone:newPhone},select:{staffId:true}});
    const reserved = await pendingRecovery(tx, newPhone);
    if (taken || (reserved && reserved.staffId !== staffId)) return 'unavailable';
    const now = new Date();
    await tx.staffPhoneRecovery.updateMany({where:{staffId,...openRecovery},data:{supersededAt:now}});
    await tx.staffPhoneRecovery.create({data:{id,staffId,shopId:manager.shopId,managerId:manager.id,
      oldPhone:target.phone,newPhone,expiresAt:new Date(now.getTime()+30*60_000)}});
    await tx.staffSession.updateMany({where:{staffId,revokedAt:null},data:{revokedAt:now}});
    await tx.staffSignInChallenge.updateMany({where:{staffId,OR:[{usedAt:null},{setupDigest:{not:null}}]},
      data:{usedAt:now,setupDigest:null}});
    return 'approved';
  });
}
