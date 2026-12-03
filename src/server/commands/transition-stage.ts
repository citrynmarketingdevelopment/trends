import { Prisma, type StageEvent } from '@prisma/client';
import { database } from '../db';
import type { StageInput } from './stage-input';

type Receipt = Pick<StageEvent, 'id' | 'resultVersion' | 'resultLifecycle' | 'resultVisitId'>;
export type StageResult =
  | { status: 'applied' | 'replayed'; receipt: Receipt }
  | { status: 'conflict' | 'denied' | 'clearanceRequired' };

function receipt(event: StageEvent): Receipt {
  const { id, resultVersion, resultLifecycle, resultVisitId } = event;
  return { id, resultVersion, resultLifecycle, resultVisitId };
}

export async function transitionStage(sessionDigest: string, input: StageInput): Promise<StageResult> {
  const db = database();
  try {
    return await db.$transaction(async (tx): Promise<StageResult> => {
      // An account disable or session revocation serializes against this write.
      const [staff] = await tx.$queryRaw<{ id: string; shopId: string }[]>`
        SELECT s.id, s."shopId" FROM "StaffSession" ss JOIN "Staff" s ON s.id = ss."staffId"
        WHERE ss.digest = ${sessionDigest} AND ss."revokedAt" IS NULL AND s.enabled
        FOR SHARE OF ss, s`;
      if (!staff) return { status: 'denied' };
      // Under READ COMMITTED the waiting writer reads the winner's new version.
      const [order] = await tx.$queryRaw<{ id: string; version: number; lifecycle: string }[]>`
        SELECT id, version, lifecycle FROM "RepairOrder"
        WHERE id = ${input.orderId} AND "shopId" = ${staff.shopId} FOR UPDATE`;
      if (!order) return { status: 'denied' };
      const visit = await tx.stageVisit.findFirst({
        where: { id: input.visitId, orderId: order.id }, include: { department: true },
      });
      if (!visit) return { status: 'denied' };
      const members = await tx.$queryRaw<{ staffId: string }[]>`
        SELECT "staffId" FROM "Membership"
        WHERE "staffId" = ${staff.id} AND "departmentId" = ${visit.departmentId} FOR SHARE`;
      if (!members.length) return { status: 'denied' };
      const prior = await tx.stageEvent.findUnique({
        where: { actorId_commandKey: { actorId: staff.id, commandKey: input.commandKey } },
      });
      if (prior) {
        const same = prior.orderId === order.id && prior.visitId === visit.id && prior.action === input.action &&
          prior.expectedVersion === input.expectedVersion && prior.officeClear === input.officeClear;
        return same ? { status: 'replayed', receipt: receipt(prior) } : { status: 'conflict' };
      }
      const completing = input.action === 'COMPLETE';
      if (order.lifecycle !== 'IN_PRODUCTION' || order.version !== input.expectedVersion ||
          visit.state !== (completing ? 'IN_PROGRESS' : 'QUEUED')) return { status: 'conflict' };
      if (completing && visit.department.requiresPartsCheck && !input.officeClear) return { status: 'clearanceRequired' };
      const next = completing ? await tx.stageVisit.findFirst({
        where: { orderId: order.id, position: { gt: visit.position } }, orderBy: { position: 'asc' },
      }) : null;
      if (next && next.state !== 'UPCOMING') return { status: 'conflict' };
      const now = new Date();
      await tx.stageVisit.update({ where: { id: visit.id }, data: completing ?
        { state: 'COMPLETED', completedAt: now } : { state: 'IN_PROGRESS', startedAt: now } });
      if (next) await tx.stageVisit.update({ where: { id: next.id }, data: { state: 'QUEUED', enteredAt: now } });
      const updated = await tx.repairOrder.update({
        where: { id: order.id },
        data: { version: { increment: 1 }, lifecycle: completing && !next ? 'AWAITING_FINAL_RELEASE' : 'IN_PRODUCTION' },
      });
      const event = await tx.stageEvent.create({ data: {
        orderId: order.id, visitId: visit.id, actorId: staff.id, commandKey: input.commandKey,
        action: input.action, expectedVersion: input.expectedVersion, officeClear: input.officeClear,
        resultVersion: updated.version, resultLifecycle: updated.lifecycle,
        resultVisitId: completing ? next?.id ?? null : visit.id,
      } });
      if (next) {
        const recipients = await tx.membership.findMany({
          where: { departmentId: next.departmentId, staff: { enabled: true } }, select: { staffId: true },
        });
        await tx.assignmentNotice.createMany({ data: recipients.map(({staffId}) => ({ eventId: event.id, staffId })) });
        await tx.$queryRaw`SELECT id::text FROM graphile_worker.add_job('publish_assignment',
          json_build_object('eventId', ${event.id}::text), job_key := ${'assignment:' + event.id}::text)`;
      }
      return { status: 'applied', receipt: receipt(event) };
    }, { isolationLevel: 'ReadCommitted' });
  } catch (error) {
    // A command key reused concurrently on different orders can hit the unique constraint.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return { status: 'conflict' };
    throw error;
  }
}
