import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { database } from '../../src/server/db';
import { assignPreset, publishPreset } from '../../src/server/commands/routes';
import { fixture, removeFixture, staffSession } from '../support/trial';

let shop: Awaited<ReturnType<typeof fixture>>;
let manager: string, worker: string, presetId: string, orderId: string;
const db = database();
function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries({presetId, commandKey: randomUUID(), ...fields})) data.set(key, value);
  return data;
}
function publish(version: number, ...departments: string[]) {
  const data = form({name: 'Refinish', presetVersion: String(version)});
  departments.forEach(id => data.append('department', id));
  return data;
}
const assign = (version = 1) => form({orderId, expectedVersion: '0', presetVersion: String(version)});

beforeEach(async () => {
  shop = await fixture();
  manager = await staffSession(shop.shopId + '-mara');
  worker = await staffSession(shop.ava);
  presetId = randomUUID();
  orderId = (await db.repairOrder.create({data: {shopId: shop.shopId, number: 2143, vehicle: 'Synthetic car'}})).id;
});
afterEach(async () => { await removeFixture(shop.shopId); });

it('serializes publishers and rejects a stale preview while preserving both published versions', async () => {
  const first = publish(0, shop.paint, shop.detail, shop.paint);
  expect(await Promise.all([publishPreset(manager, first), publishPreset(manager, first)])).toEqual(['saved', 'saved']);
  const results = await Promise.all([publishPreset(manager, publish(1, shop.detail)), publishPreset(manager, publish(1, shop.paint))]);
  expect(results.sort()).toEqual(['conflict', 'saved']);
  expect(await assignPreset(manager, assign())).toBe('conflict');
  expect(await db.stageVisit.count({where: {orderId}})).toBe(0);
  expect(await db.routePresetVersion.count({where: {presetId}})).toBe(2);
});

it('assigns once and keeps the order snapshot, receipt and notices through a preset edit', async () => {
  await publishPreset(manager, publish(0, shop.paint, shop.detail, shop.paint));
  const a = assign(), b = assign();
  const result = await Promise.all([assignPreset(manager, a), assignPreset(manager, b)]);
  expect([...result].sort()).toEqual(['assigned', 'conflict']);
  const winner = result[0] === 'assigned' ? a : b;
  const snapshot = await db.orderRoute.findFirstOrThrow({where: {orderId}});
  const visits = () => db.stageVisit.findMany({where: {orderId}, orderBy: {position: 'asc'}});
  const before = await visits();
  expect(before.map(v => v.id)).toEqual(snapshot.visitIds);
  expect(new Set(snapshot.visitIds).size).toBe(3);
  expect(before.map(v => v.state)).toEqual(['QUEUED', 'UPCOMING', 'UPCOMING']);
  expect(before.map(v => v.departmentId)).toEqual([shop.paint, shop.detail, shop.paint]);
  expect(await db.stageEvent.findMany({where: {orderId}})).toMatchObject([{actorId: shop.shopId+'-mara', action: 'ASSIGN', resultVersion: 1}]);
  expect((await db.assignmentNotice.findMany({where: {eventId: snapshot.eventId}})).map(n => n.staffId).sort()).toEqual([shop.ava, shop.sam].sort());
  await publishPreset(manager, publish(1, shop.detail));
  expect(await assignPreset(manager, winner)).toBe('assigned');
  expect(await visits()).toEqual(before);
  expect(await db.orderRoute.findFirst({where: {orderId}})).toEqual(snapshot);
  expect(await db.repairOrder.findUnique({where: {id: orderId}})).toMatchObject({version: 1, lifecycle: 'IN_PRODUCTION'});
});

it('scopes departments, presets and orders to the shop and checks current grants on every write', async () => {
  const other = await fixture();
  try {
    expect(await publishPreset(manager, publish(0, other.paint))).toBe('invalid');
    expect(await publishPreset(worker, publish(0, shop.paint))).toBe('denied');
    expect(await publishPreset(manager, publish(0, shop.paint))).toBe('saved');
    expect(await assignPreset(worker, assign())).toBe('denied');
    const theirs = await staffSession(other.shopId+'-mara');
    expect(await assignPreset(theirs, assign())).toBe('denied');
    const waiting = await db.repairOrder.create({data: {shopId: other.shopId, number: 2143, vehicle: 'Other shop car'}});
    const foreignPreset = assign(); foreignPreset.set('orderId', waiting.id);
    expect(await assignPreset(theirs, foreignPreset)).toBe('conflict');
    expect(await db.stageVisit.count({where: {orderId: waiting.id}})).toBe(0);
    await db.staff.update({where: {id: shop.ava}, data: {canIntake: true}});
    expect(await assignPreset(worker, assign())).toBe('assigned');
    await db.staffSession.update({where: {digest: manager}, data: {revokedAt: new Date()}});
    expect(await publishPreset(manager, publish(1, shop.paint))).toBe('denied');
    expect(await assignPreset(manager, assign())).toBe('denied');
  } finally { await removeFixture(other.shopId); }
});
