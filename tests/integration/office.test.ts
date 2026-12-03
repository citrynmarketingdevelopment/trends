import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { submitOffice } from '../../src/server/commands/office';
import { database } from '../../src/server/db';
import { fixture, staffSession, removeFixture } from '../support/trial';

function form(extra: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ commandKey: randomUUID(), vin: '1HGCM82633A004352',
    name: 'María León', phone: '661-555-0101', ...extra })) data.set(key, value);
  return data;
}

describe('manager enrollment and desk intake', () => {
  let shop: Awaited<ReturnType<typeof fixture>>;
  let manager: string;
  beforeEach(async () => {
    shop = await fixture();
    manager = await staffSession(shop.shopId + '-mara');
  });
  afterEach(async () => { await removeFixture(shop.shopId); });

  it('authorizes the manager, validates shop membership and records one approval per employee', async () => {
    const input = form({ department: shop.paint, email: 'NEW@example.test', language: 'es', canIntake: 'on' });
    input.append('department', shop.detail);
    input.set('canEnroll', 'on');
    const ordinary = await staffSession(shop.ava);
    expect(await submitOffice(ordinary, 'enroll', input)).toEqual({ error: 'denied' });
    expect(await submitOffice(ordinary, 'intake', input)).toEqual({ error: 'denied' });
    expect(await submitOffice(manager, 'enroll', form({ department: 'another-shop-paint' }))).toEqual({ error: 'departmentError' });
    const approved = { enrolled: 'María León' };
    expect(await Promise.all([submitOffice(manager, 'enroll', input), submitOffice(manager, 'enroll', input)]))
      .toEqual([approved, approved]);
    const record = await database().staffEnrollment.findFirstOrThrow({ where: { shopId: shop.shopId }, include: { staff: { include: { memberships: true } } } });
    expect(record).toMatchObject({ actorId: shop.shopId + '-mara', email: 'new@example.test', phone: '+16615550101',
      staff: { locale: 'es', canIntake: true, canEnroll: false, canApproveDuplicate: false } });
    expect(record.staff.memberships.map(m => m.departmentId).sort()).toEqual([shop.detail, shop.paint]);
    for (const duplicate of [form({ department: shop.detail }), form({ department: shop.detail, phone: '6615550102', email: 'new@example.test' })]) {
      expect(await submitOffice(manager, 'enroll', duplicate)).toEqual({ error: 'contactExists' });
    }
    await database().staffSession.update({ where: { digest: manager }, data: { revokedAt: new Date() } });
    expect(await submitOffice(manager, 'enroll', input)).toEqual({ error: 'denied' });
  });

  it('serializes open VINs, records an explicit override and permits a return after delivery', async () => {
    await database().staff.update({ where: { id: shop.ava }, data: { canIntake: true } });
    const desk = await staffSession(shop.ava);
    const submissions = [form(), form()];
    const results = await Promise.all(submissions.map(input => submitOffice(desk, 'intake', input)));
    expect(results).toContainEqual({ number: 2143 });
    expect(results).toContainEqual({ error: 'duplicateVin' });
    const winner = submissions[results.findIndex(result => 'number' in result)];
    expect(await submitOffice(desk, 'intake', winner)).toEqual({ number: 2143 });
    winner.set('name', 'Different customer');
    expect(await submitOffice(desk, 'intake', winner)).toEqual({ error: 'invalid' });
    expect(await submitOffice(desk, 'intake', form({ reason: 'Requested separate repair' }))).toEqual({ error: 'duplicateVin' });
    expect(await submitOffice(manager, 'intake', form())).toEqual({ error: 'duplicateVin' });
    const separate = form({ reason: 'Separate collision claim' });
    expect(await submitOffice(manager, 'intake', separate)).toEqual({ number: 2144 });
    const orders = await database().repairOrder.findMany({ where: { shopId: shop.shopId, vin: '1HGCM82633A004352' },
      orderBy: { number: 'asc' }, include: { intake: true, visits: true } });
    expect(orders).toHaveLength(2);
    expect(orders[0]).toMatchObject({ version: 0, lifecycle: 'AWAITING_WORKFLOW', visits: [],
      intake: { actorId: shop.ava, phone: '+16615550101', email: null, language: null, duplicateReason: null } });
    expect(orders[1].intake).toMatchObject({ actorId: shop.shopId + '-mara', duplicateReason: 'Separate collision claim' });
    await database().repairOrder.updateMany({ where: { id: { in: orders.map(o => o.id) } }, data: { lifecycle: 'DELIVERED' } });
    expect(await submitOffice(desk, 'intake', form())).toEqual({ number: 2145 });
  });
});
