import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeEach, expect, it } from 'vitest';
import { database } from '../../src/server/db';
import { issueTrialCode, redeemTrialCode } from '../../src/server/session';
import { transitionStage } from '../../src/server/commands/transition-stage';
import type { StageInput } from '../../src/server/commands/stage-input';
import { publishAssignment } from '../../src/worker/publish-assignment';
import { fixture, removeFixture, staffSession } from '../support/trial';

const db = database();
const pool = new Pool({ connectionString: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL });
let data: Awaited<ReturnType<typeof fixture>>;
let ava: string, sam: string;
const command = (changes: Partial<StageInput> = {}): StageInput => ({
  action: 'COMPLETE', orderId: data.order, visitId: data.first, expectedVersion: 0,
  commandKey: randomUUID(), officeClear: false, ...changes,
});

beforeEach(async () => {
  data = await fixture();
  [ava,sam] = await Promise.all([staffSession(data.ava), staffSession(data.sam)]);
});
afterEach(async () => { if (data) await removeFixture(data.shopId); });
afterAll(async () => { await pool.end(); await db.$disconnect(); });

it('serializes two distinct staff who both reach the database lock before the handoff', async () => {
  const gate = await pool.connect();
  const a = command(), b = command();
  let pending: Promise<Awaited<ReturnType<typeof transitionStage>>[]> | undefined;
  try {
    await gate.query('BEGIN');
    await gate.query('SELECT id FROM "RepairOrder" WHERE id=$1 FOR UPDATE', [data.order]);
    const { rows: [{ pid }] } = await gate.query('SELECT pg_backend_pid() AS pid');
    pending = Promise.all([transitionStage(ava, a), transitionStage(sam, b)]);
    // Prove overlap even on a fast machine. The second waiter may queue behind the first.
    await expect.poll(async () => {
      const { rows } = await pool.query(`WITH RECURSIVE waiters(pid) AS (
        SELECT $1::int UNION SELECT a.pid FROM pg_stat_activity a
        JOIN waiters w ON w.pid = ANY(pg_blocking_pids(a.pid))
      ) SELECT (count(*) - 1)::int AS waiting FROM waiters`, [pid]);
      return rows[0].waiting;
    }, { timeout: 3500, interval: 25 }).toBe(2);
  } finally { await gate.query('ROLLBACK'); gate.release(); }
  const results = await pending!;
  expect(results.map(r => r.status).sort()).toEqual(['applied','conflict']);
  const winner = results[0].status === 'applied' ? [ava,a] as const : [sam,b] as const;
  const replay = await transitionStage(...winner);
  expect(replay.status).toBe('replayed');
  const event = await db.stageEvent.findFirstOrThrow({ where: { orderId: data.order } });
  if (replay.status === 'replayed') expect(replay.receipt.id).toBe(event.id);
  expect(await db.stageEvent.count({ where: { orderId: data.order } })).toBe(1);
  expect(await db.repairOrder.findUniqueOrThrow({ where: { id: data.order } })).toMatchObject({ version: 1, lifecycle: 'IN_PRODUCTION' });
  expect((await db.stageVisit.findMany({ where: { orderId: data.order }, orderBy: {position:'asc'} })).map(v => v.state)).toEqual(['COMPLETED','QUEUED']);
  expect(await db.assignmentNotice.count({ where: { eventId: event.id } })).toBe(2);
  await publishAssignment(db, event.id);
  await publishAssignment(db, event.id);
  expect(await db.assignmentNotice.count({ where: { eventId: event.id, publishedAt: { not: null } } })).toBe(2);
});

it('handles duplicate submissions with one command key and rejects changed input', async () => {
  const c = command();
  const both = await Promise.all([transitionStage(ava,c),transitionStage(ava,c)]);
  expect(both.map(r=>r.status).sort()).toEqual(['applied','replayed']);
  expect((await transitionStage(ava,{...c, officeClear:true})).status).toBe('conflict');
});

it('denies a different department, revoked session and removed membership', async () => {
  expect((await transitionStage(await staffSession(data.luz),command())).status).toBe('denied');
  await db.staffSession.update({ where: {digest:ava}, data:{revokedAt:new Date()} });
  expect((await transitionStage(ava,command())).status).toBe('denied');
  await db.membership.delete({where:{staffId_departmentId:{staffId:data.sam, departmentId:data.paint}}});
  expect((await transitionStage(sam,command())).status).toBe('denied');
  expect(await db.stageEvent.count({where:{orderId:data.order}})).toBe(0);
});

it('keeps two shops with the same RO number and department names independent', async () => {
  const other = await fixture();
  try {
    const orders = await db.repairOrder.findMany({
      where: { id: { in: [data.order, other.order] } },
      select: { number: true },
    });
    expect(orders.map(order => order.number)).toEqual([2142, 2142]);

    const otherVisit = command({ orderId: other.order, visitId: other.first });
    expect(await transitionStage(ava, otherVisit)).toEqual({ status: 'denied' });
    expect((await transitionStage(ava, command())).status).toBe('applied');

    const untouched = await db.repairOrder.findUniqueOrThrow({
      where: { id: other.order },
      select: { version: true, visits: { orderBy: { position: 'asc' }, select: { state: true } } },
    });
    expect(untouched).toEqual({ version: 0, visits: [{ state: 'IN_PROGRESS' }, { state: 'UPCOMING' }] });
    expect(await db.stageEvent.count({ where: { orderId: other.order } })).toBe(0);
    expect(await db.assignmentNotice.count({ where: { staff: { shopId: other.shopId } } })).toBe(0);
  } finally {
    await removeFixture(other.shopId);
  }
});

it('requires the Office check and keeps a held vehicle in its department', async () => {
  await db.department.update({where:{id:data.paint},data:{requiresPartsCheck:true}});
  expect((await transitionStage(ava,command())).status).toBe('clearanceRequired');
  await db.stageVisit.update({where:{id:data.first},data:{state:'ON_HOLD'}});
  expect((await transitionStage(ava,command({officeClear:true}))).status).toBe('conflict');
  expect((await db.repairOrder.findUniqueOrThrow({where:{id:data.order}})).version).toBe(0);
});

it('preserves repeated department occurrences and sends the last visit to final review', async () => {
  await db.stageVisit.update({where:{id:data.second},data:{departmentId:data.paint}});
  expect((await transitionStage(ava,command())).status).toBe('applied');
  expect((await transitionStage(ava,command({expectedVersion:1}))).status).toBe('conflict');
  expect((await transitionStage(ava,command({visitId:data.second, action:'START',expectedVersion:1}))).status).toBe('applied');
  expect((await transitionStage(sam,command({visitId:data.second,expectedVersion:2}))).status).toBe('applied');
  expect(await db.repairOrder.findUniqueOrThrow({where:{id:data.order}})).toMatchObject({version:3,lifecycle:'AWAITING_FINAL_RELEASE'});
  expect(await db.stageVisit.count({where:{orderId:data.order,state:'COMPLETED'}})).toBe(2);
});

it('redeems a trial code once across concurrent sign-ins', async () => {
  const code = await issueTrialCode(data.ava);
  const sessions = await Promise.all([redeemTrialCode(code),redeemTrialCode(code)]);
  expect(sessions.filter(Boolean)).toHaveLength(1);
});
