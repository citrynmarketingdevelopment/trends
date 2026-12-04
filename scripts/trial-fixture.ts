import { database } from '../src/server/db';
import { trialEnabled } from '../src/server/session';

export const demoShop = 'trial-bakersfield';

export async function seedTrialShop(shopId: string) {
  if (!trialEnabled() || !shopId.startsWith('trial-')) throw new Error('Synthetic shops require a trial environment');
  const paint = shopId + '-paint';
  const detail = shopId + '-detail';
  const ava = shopId + '-ava';
  const sam = shopId + '-sam';
  const luz = shopId + '-luz';
  const order = shopId + '-2142';
  const first = order + '-1';
  const second = order + '-2';
  await database().$transaction(async tx => {
    const inserted = await tx.shop.createMany({ data: [{ id: shopId, name: 'Bakersfield trial' }], skipDuplicates: true });
    await tx.staff.upsert({ where: { id: shopId + '-mara' }, update: {canManageRoutes:true}, create: {
      id: shopId + '-mara', shopId, name: 'Mara Diaz', canEnroll: true, canIntake: true, canApproveDuplicate: true, canManageRoutes: true,
    } });
    if (!inserted.count) return;
    await tx.department.createMany({ data: [
      { id: paint, shopId, nameEn: 'Paint', nameEs: 'Pintura' },
      { id: detail, shopId, nameEn: 'Detail', nameEs: 'Detallado' },
    ] });
    await tx.staff.createMany({ data: [
      { id: ava, shopId, name: 'Ava West' }, { id: sam, shopId, name: 'Sam Reed' },
      { id: luz, shopId, name: 'Luz Vega', locale: 'es' },
    ] });
    await tx.membership.createMany({ data: [
      { shopId, staffId: ava, departmentId: paint }, { shopId, staffId: sam, departmentId: paint },
      { shopId, staffId: sam, departmentId: detail }, { shopId, staffId: luz, departmentId: detail },
    ] });
    await tx.repairOrder.create({ data: { id: order, shopId, number: 2142, vehicle: '2023 Mazda CX-5', lifecycle: 'IN_PRODUCTION' } });
    const now = new Date();
    await tx.stageVisit.createMany({ data: [
      { id: first, shopId, orderId: order, departmentId: paint, position: 1, state: 'IN_PROGRESS', enteredAt: now, startedAt: now },
      { id: second, shopId, orderId: order, departmentId: detail, position: 2 },
    ] });
  });
  return { shopId, paint, detail, ava, sam, luz, order, first, second };
}
