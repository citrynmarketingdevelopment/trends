import { createHash, randomUUID } from 'node:crypto';
import { database } from '../db';
import { pendingRecovery } from './lost-phone';
import { officeInput, type OfficeResult } from './office-input';

export async function submitOffice(session: string, kind: 'intake' | 'enroll', form: FormData): Promise<OfficeResult> {
  const parsed = officeInput(form, kind);
  if ('error' in parsed) return { error: parsed.error };
  const input = parsed.value;
  const fingerprint = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  return database().$transaction(async tx => {
    const [actor] = await tx.$queryRaw<{ id: string; shopId: string; canEnroll: boolean; canIntake: boolean; canApproveDuplicate: boolean }[]>`
      SELECT s.id,s."shopId",s."canEnroll",s."canIntake",s."canApproveDuplicate" FROM "StaffSession" ss JOIN "Staff" s ON s.id=ss."staffId"
      WHERE ss.digest=${session} AND ss."revokedAt" IS NULL AND s.enabled FOR SHARE OF ss,s`;
    if (!actor || !(kind === 'enroll' ? actor.canEnroll : actor.canIntake)) return { error: 'denied' };
    // Serialize RO numbering, open VIN and contact checks among desk submissions in this shop.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${actor.shopId}, 0))`;
    const { shopId, id: actorId } = actor;
    const receipt = { shopId, actorId, commandKey: input.commandKey, fingerprint };
    const where = { actorId_commandKey: { actorId, commandKey: input.commandKey } };
    if (kind === 'enroll') {
      const prior = await tx.staffEnrollment.findUnique({ where, include: { staff: { select: { name:true } } } });
      if (prior) return prior.fingerprint === fingerprint ? { enrolled: prior.staff.name } : { error:'invalid' };
      const count = await tx.department.count({ where: { shopId, id: { in: input.departments } } });
      if (count !== input.departments.length) return { error:'departmentError' };
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'staff-code:' + input.phone}, 0))`;
      const matches = await tx.staffEnrollment.count({ where: { OR: [
        { phone: input.phone }, ...(input.email ? [{ shopId, email: input.email }] : []),
      ] } });
      if (matches || await pendingRecovery(tx, input.phone)) return { error:'contactExists' };
      const staffId = randomUUID();
      await tx.$executeRaw`INSERT INTO "Staff"(id,"shopId",name,locale,"canIntake")
        VALUES(${staffId},${shopId},${input.name},${input.language || 'en'},${input.canIntake})`;
      await tx.membership.createMany({ data: input.departments.map(departmentId => ({ shopId, staffId, departmentId })) });
      await tx.staffEnrollment.create({ data: { ...receipt, staffId, phone:input.phone, email:input.email } });
      return { enrolled: input.name };
    }
    const prior = await tx.intakeRecord.findUnique({ where, include: { order: { select: { number:true } } } });
    if (prior) return prior.fingerprint === fingerprint ? { number:prior.order.number } : { error:'invalid' };
    const open = await tx.repairOrder.findFirst({ where: { shopId, vin:input.vin, lifecycle:{not:'DELIVERED'} }, select:{id:true} });
    if (open && !(actor.canApproveDuplicate && input.reason)) return { error:'duplicateVin' };
    const last = await tx.repairOrder.aggregate({ where:{shopId}, _max:{number:true} });
    const order = await tx.repairOrder.create({ data: {
      shopId, number:(last._max.number ?? 0) + 1, vehicle:input.vin, vin:input.vin,
    } });
    const consent = 'consent' in input ? input.consent : undefined;
    await tx.intakeRecord.create({ data: { ...receipt, ...consent, orderId:order.id, name:input.name, phone:input.phone,
      email:input.email, language:input.language, duplicateReason:open ? input.reason : null } });
    if (consent?.smsGranted) await tx.$queryRaw`SELECT 1 FROM public.enqueue_tracker_invite(${order.id})`;
    return { number:order.number };
  }, { isolationLevel:'ReadCommitted' });
}
