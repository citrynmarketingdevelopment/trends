import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { database } from '../db';
import { queueAssignment } from './queue-assignment';
import { assignmentInput, presetInput } from './route-input';

type Manager = {id: string; shopId: string; canIntake: boolean; canManageRoutes: boolean};
type Result = 'saved' | 'assigned' | 'invalid' | 'conflict' | 'denied';

async function routeActor(tx: Prisma.TransactionClient, session: string, operation: 'publish' | 'assign') {
  const [actor] = await tx.$queryRaw<Manager[]>`
    SELECT s.id, s."shopId", s."canIntake", s."canManageRoutes" FROM "StaffSession" ss
    JOIN "Staff" s ON s.id=ss."staffId" WHERE ss.digest=${session} AND ss."revokedAt" IS NULL
      AND s.enabled FOR SHARE OF ss,s`;
  if (!actor || !(actor.canManageRoutes || (operation === 'assign' && actor.canIntake))) return null;
  // Serialize the published version seen by edits and assignments in the same shop.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'routes:' + actor.shopId}, 0))`;
  return actor;
}

function latestPreset(tx: Prisma.TransactionClient, shopId: string, presetId: string) {
  return tx.routePresetVersion.findFirst({where: {shopId, presetId}, orderBy: {version: 'desc'}});
}

export async function publishPreset(session: string, form: FormData): Promise<Result> {
  const input = presetInput(form);
  if (!input) return 'invalid';
  return database().$transaction(async tx => {
    const actor = await routeActor(tx, session, 'publish');
    if (!actor) return 'denied';
    const {presetId, presetVersion, name, departmentIds, commandKey} = input;
    const prior = await tx.routePresetVersion.findUnique({where: {actorId_commandKey: {actorId: actor.id, commandKey}}});
    if (prior) {
      return prior.presetId === presetId && prior.version === presetVersion + 1 && prior.name === name &&
        JSON.stringify(prior.departmentIds) === JSON.stringify(departmentIds) ? 'saved' : 'conflict';
    }
    const latest = await latestPreset(tx, actor.shopId, presetId);
    if ((latest?.version ?? 0) !== presetVersion) return 'conflict';
    const count = await tx.department.count({where: {shopId: actor.shopId, id: {in: departmentIds}}});
    if (count !== new Set(departmentIds).size) return 'invalid';
    await tx.routePresetVersion.create({data: {shopId: actor.shopId, presetId, version: presetVersion+1,
      name, departmentIds, actorId: actor.id, commandKey}});
    return 'saved';
  });
}

export async function assignPreset(session: string, form: FormData): Promise<Result> {
  const input = assignmentInput(form);
  if (!input) return 'invalid';
  const {orderId, expectedVersion, presetId, presetVersion, commandKey} = input;
  try {
    return await database().$transaction(async tx => {
      const actor = await routeActor(tx, session, 'assign');
      if (!actor) return 'denied';
      const {shopId, id: actorId} = actor;
      const [order] = await tx.$queryRaw<{version: number; lifecycle: string}[]>`
        SELECT version, lifecycle FROM "RepairOrder" WHERE id=${orderId} AND "shopId"=${shopId} FOR UPDATE`;
      if (!order) return 'denied';
      const prior = await tx.stageEvent.findUnique({where: {actorId_commandKey: {actorId, commandKey}}, include: {assignedRoute: true}});
      if (prior) return prior.orderId === orderId && prior.expectedVersion === expectedVersion &&
        prior.assignedRoute?.presetId === presetId && prior.assignedRoute.presetVersion === presetVersion ? 'assigned' : 'conflict';
      const preset = await latestPreset(tx, shopId, presetId);
      if (!preset || preset.version !== presetVersion || order.version !== expectedVersion ||
          order.lifecycle !== 'AWAITING_WORKFLOW' || await tx.stageVisit.count({where: {orderId}})) return 'conflict';
      const visits = preset.departmentIds.map((departmentId, index) => ({
        id: randomUUID(), shopId, orderId, departmentId, position: index+1,
        state: index === 0 ? 'QUEUED' as const : 'UPCOMING' as const, enteredAt: index === 0 ? new Date() : null,
      }));
      await tx.stageVisit.createMany({data: visits});
      const first = visits[0];
      const updated = await tx.repairOrder.update({where: {id: orderId}, data: {version: {increment: 1}, lifecycle: 'IN_PRODUCTION'}});
      const event = await tx.stageEvent.create({data: {orderId, visitId: first.id, resultVisitId: first.id, actorId, commandKey,
        action: 'ASSIGN', expectedVersion, officeClear: false, resultVersion: updated.version, resultLifecycle: updated.lifecycle}});
      await tx.orderRoute.create({data: {shopId, orderId, revision: 1, presetId, presetVersion,
        visitIds: visits.map(v => v.id), eventId: event.id}});
      await queueAssignment(tx, event.id, first.departmentId);
      return 'assigned';
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return 'conflict';
    throw error;
  }
}
