import { randomUUID } from 'node:crypto';
import { seedTrialShop } from '../../scripts/trial-fixture';
import { database } from '../../src/server/db';
import { digest, issueTrialCode, redeemTrialCode, trialEnabled } from '../../src/server/session';

export async function fixture() {
  return seedTrialShop('trial-test-' + randomUUID());
}

export async function staffSession(staffId: string) {
  const token = await redeemTrialCode(await issueTrialCode(staffId));
  if (!token) throw new Error('Synthetic session creation failed');
  return digest(token);
}

export async function removeFixture(shopId: string) {
  if (!trialEnabled() || !/^trial-test-[0-9a-f-]{36}$/.test(shopId)) throw new Error('Expected a test-owned shop');
  await database().$transaction(async tx => {
    // The assignment worker locks the order before updating its notices.
    await tx.$queryRaw`SELECT id FROM "RepairOrder" WHERE "shopId"=${shopId} ORDER BY id FOR UPDATE`;
    const events = await tx.stageEvent.findMany({where: {actor: {shopId}}, select: {id:true}});
    const invites = await tx.trackerInvite.findMany({where:{intake:{shopId}},select:{orderId:true}});
    for (const invite of invites) {
      await tx.$queryRaw`SELECT 1 FROM graphile_worker.remove_job(${'tracker-invite:' + invite.orderId}::text)`;
    }
    for (const event of events) {
      await tx.$queryRaw`SELECT 1 AS removed FROM graphile_worker.remove_job(${'assignment:' + event.id}::text)`;
    }
    await tx.assignmentNotice.deleteMany({ where: { staff: { shopId } } });
    await tx.orderRoute.deleteMany({where: {shopId}});
    await tx.routePresetVersion.deleteMany({where: {shopId}});
    await tx.stageEvent.deleteMany({ where: { actor: { shopId } } });
    await tx.stageVisit.deleteMany({ where: { shopId } });
    await tx.intakeRecord.deleteMany({ where: { shopId } });
    await tx.staffEnrollment.deleteMany({ where: { shopId } });
    await tx.repairOrder.deleteMany({ where: { shopId } });
    await tx.membership.deleteMany({ where: { shopId } });
    await tx.trialCode.deleteMany({ where: { staff: { shopId } } });
    await tx.staffSession.deleteMany({ where: { staff: { shopId } } });
    await tx.staff.deleteMany({ where: { shopId } });
    await tx.department.deleteMany({ where: { shopId } });
    await tx.shop.delete({ where: { id: shopId } });
  });
}
