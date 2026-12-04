import type { Prisma } from '@prisma/client';

export async function queueAssignment(tx: Prisma.TransactionClient, eventId: string, departmentId: string) {
  const recipients = await tx.membership.findMany({
    where: {departmentId, staff: {enabled: true}}, select: {staffId: true},
  });
  await tx.assignmentNotice.createMany({data: recipients.map(({staffId}) => ({eventId, staffId}))});
  await tx.$executeRaw`SELECT public.enqueue_assignment(${eventId})`;
}
