import type { PrismaClient } from '@prisma/client';

export async function publishAssignment(db: PrismaClient, eventId: string) {
  await db.$transaction(async tx => {
    const [order] = await tx.$queryRaw<{ found: boolean }[]>`
      SELECT public.lock_assignment_order(${eventId}) AS found`;
    if (!order.found) return;
    const event = await tx.stageEvent.findUniqueOrThrow({ where: { id: eventId }, include: { resultVisit: true } });
    const visit = event.resultVisit;
    const pending = { eventId, publishedAt: null, suppressedAt: null };
    const now = new Date();
    if (visit && ['QUEUED', 'IN_PROGRESS', 'ON_HOLD'].includes(visit.state)) {
      await tx.assignmentNotice.updateMany({
        where: { ...pending, staff: { enabled: true, memberships: { some: { departmentId: visit.departmentId } } } },
        data: { publishedAt: now },
      });
    }
    await tx.assignmentNotice.updateMany({ where: pending, data: { suppressedAt: now } });
  });
}
