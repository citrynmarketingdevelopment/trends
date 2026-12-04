import 'dotenv/config';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { database } from '../../src/server/db';
import { digest, redeemTrialCode } from '../../src/server/session';
import { transitionStage } from '../../src/server/commands/transition-stage';
import { submitOffice } from '../../src/server/commands/office';
import { assignPreset, publishPreset } from '../../src/server/commands/routes';

const source = new URL(process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL || '');
assert.ok(['local', 'staging'].includes(process.env.APP_ENV || '') && ['localhost','127.0.0.1','[::1]'].includes(source.hostname),
  'A local test cluster with an administrative login is required');
const prefix = 'trends_upgrade_' + randomUUID().replaceAll('-', '');
const admin = new pg.Client({ connectionString: source.href });
const ownerUrl = new URL(source);
ownerUrl.pathname = '/' + prefix;
const owner = new pg.Client({ connectionString: ownerUrl.href });
const folder = await mkdtemp(join(tmpdir(), 'trends-upgrade-'));
const roles: string[] = [];
const clients: pg.Client[] = [];
let created = false;
const baseline = '202612020001_initial_handoff';
const migrateEnv = { ...process.env, DATABASE_URL: ownerUrl.href, DIRECT_DATABASE_URL: ownerUrl.href };
function prisma(...args: string[]) {
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', ...args], { env: migrateEnv, stdio: 'inherit' });
}
async function login(suffix: string) {
  const name = prefix + '_' + suffix;
  const password = randomBytes(32).toString('hex');
  await admin.query('CREATE ROLE ' + pg.escapeIdentifier(name) + ' LOGIN PASSWORD ' + pg.escapeLiteral(password));
  roles.push(name);
  const url = new URL(ownerUrl);
  url.username = name;
  url.password = password;
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  clients.push(client);
  return { name, url: url.href, client };
}
async function inventory(client: pg.Client) {
  return (await client.query(`SELECT o.id, to_jsonb(o) - 'vin' AS vehicle,
    (SELECT jsonb_agg(to_jsonb(v) ORDER BY v.position) FROM "StageVisit" v WHERE v."orderId"=o.id) AS visits,
    (SELECT jsonb_agg(to_jsonb(e) ORDER BY e."resultVersion",e.id) FROM "StageEvent" e WHERE e."orderId"=o.id) AS history
    FROM "RepairOrder" o ORDER BY o.id`)).rows;
}
try {
  await admin.connect();
  await admin.query('CREATE DATABASE ' + prefix);
  created = true;
  await owner.connect();
  if (process.argv.includes('--from-staging')) {
    assert.equal(process.env.APP_ENV, 'staging');
    const archive = join(folder, 'staging.dump');
    const pgEnv = { ...process.env, PGHOST: source.hostname, PGPORT: source.port || '5432',
      PGUSER: decodeURIComponent(source.username), PGPASSWORD: decodeURIComponent(source.password) };
    execFileSync(join(process.env.PG_BIN || '', 'pg_dump'), ['-Fc','-f',archive,'-d',source.pathname.slice(1)], { env: pgEnv });
    execFileSync(join(process.env.PG_BIN || '', 'pg_restore'), ['--exit-on-error','--no-owner','--no-acl','-d',prefix,archive], { env: pgEnv });
  } else {
    await owner.query(await readFile('prisma/migrations/' + baseline + '/migration.sql', 'utf8'));
    prisma('resolve', '--applied', baseline);
  }
  assert.deepEqual((await owner.query('SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL')).rows,
    [{ migration_name: baseline }]);
  await owner.query(await readFile(new URL('./phase-one-orders.sql', import.meta.url), 'utf8'));
  const before = await inventory(owner);
  assert.ok(before.length >= 5 && before.some(row => row.history?.some((e: { action: string }) => e.action === 'COMPLETE')));
  const web = await login('web');
  const worker = await login('worker');
  prisma('deploy');
  for (const file of ['migrate-worker', 'grant-runtime']) {
    execFileSync(process.execPath, ['--import','tsx','scripts/' + file + '.ts'], {
      env: { ...migrateEnv, WEB_DATABASE_ROLE: web.name, WORKER_DATABASE_ROLE: worker.name }, stdio: 'inherit',
    });
  }
  assert.deepEqual(await inventory(web.client), before);
  assert.equal((await owner.query('SELECT count(*)::int AS n FROM "RepairOrder" WHERE vin IS NOT NULL')).rows[0].n, 0);
  for (const { client } of [web, worker]) {
    await assert.rejects(client.query('CREATE TABLE public.unexpected_ddl(id integer)'), { code: '42501' });
    await assert.rejects(client.query('DELETE FROM "StageEvent" WHERE false'), { code: '42501' });
  }
  await assert.rejects(worker.client.query('UPDATE "RepairOrder" SET version=version WHERE false'), { code: '42501' });
  await assert.rejects(web.client.query('UPDATE "AssignmentNotice" SET "publishedAt"=now() WHERE false'), { code: '42501' });
  process.env.DATABASE_URL = web.url;
  assert.deepEqual(await database().$queryRaw`SELECT current_user::text AS who, current_database()::text AS db`, [{who:web.name, db:prefix}]);
  const code = randomBytes(18).toString('base64url');
  await owner.query('INSERT INTO "TrialCode"(digest,"staffId","expiresAt") VALUES($1,$2,now()+interval \'1 hour\')', [digest(code),'upgrade-ava']);
  const issued = await database().trialCode.findUniqueOrThrow({where:{digest:digest(code)},include:{staff:true}});
  assert.ok(issued.staff.enabled && issued.usedAt === null && issued.expiresAt.getTime() > Date.now(), 'Invalid trial fixture: ' + issued.expiresAt.toISOString());
  const session = await redeemTrialCode(code);
  assert.ok(session);
  await owner.query('UPDATE "Staff" SET "canEnroll"=true,"canIntake"=true WHERE id=$1', ['upgrade-ava']);
  const form = new FormData();
  for (const [key,value] of Object.entries({ commandKey: randomUUID(), name: 'Synthetic employee',
    phone: '6615550100', department: 'upgrade-detail' })) form.set(key, value);
  assert.deepEqual(await submitOffice(digest(session), 'enroll', form), { enrolled: 'Synthetic employee' });
  const approved = await owner.query('SELECT "staffId" FROM "StaffEnrollment" WHERE "actorId"=$1', ['upgrade-ava']);
  assert.equal(approved.rowCount, 1);
  form.set('commandKey', randomUUID());
  form.set('vin', '1HGCM82633A004352');
  assert.deepEqual(await submitOffice(digest(session), 'intake', form), { number: 16 });
  await assert.rejects(web.client.query('UPDATE "Staff" SET "canManageRoutes"=true WHERE false'), {code:'42501'});
  await assert.rejects(web.client.query('UPDATE "RoutePresetVersion" SET name=name WHERE false'), {code:'42501'});
  await assert.rejects(worker.client.query('SELECT * FROM "OrderRoute"'), {code:'42501'});
  const routeForm = new FormData();
  routeForm.set('name', 'Upgrade route'); routeForm.set('presetId', randomUUID());
  routeForm.set('presetVersion', '0'); routeForm.set('commandKey', randomUUID()); routeForm.set('department','upgrade-paint');
  assert.equal(await publishPreset(digest(session), routeForm), 'denied');
  await owner.query('UPDATE "Staff" SET "canManageRoutes"=true WHERE id=$1', ['upgrade-ava']);
  assert.equal(await publishPreset(digest(session), routeForm), 'saved');
  const routed = await database().intakeRecord.findUniqueOrThrow({where:{actorId_commandKey:{actorId:'upgrade-ava',commandKey:String(form.get('commandKey'))}}});
  routeForm.set('orderId', routed.orderId); routeForm.set('expectedVersion', '0');
  routeForm.set('presetVersion', '1'); routeForm.set('commandKey', randomUUID());
  assert.equal(await assignPreset(digest(session), routeForm), 'assigned');
  await assert.rejects(worker.client.query('SELECT phone FROM "IntakeRecord"'), { code: '42501' });
  await assert.rejects(worker.client.query('SELECT phone FROM "StaffEnrollment"'), { code: '42501' });
  await assert.rejects(worker.client.query('SELECT "verifiedEmail" FROM "CustomerAccount"'), { code: '42501' });
  await assert.rejects(web.client.query('UPDATE "CustomerAccount" SET "verifiedEmail"=NULL WHERE false'), { code: '42501' });
  assert.equal((await web.client.query('SELECT count(*)::int AS n FROM "CustomerAccount"')).rows[0].n, 0);
  await assert.rejects(web.client.query('UPDATE "Staff" SET "canEnroll"=true WHERE false'), { code: '42501' });
  const applied = await transitionStage(digest(session), { orderId:'upgrade-active', visitId:'active-p',
    action:'COMPLETE', commandKey:randomUUID(), expectedVersion:1, officeClear:false });
  assert.equal(applied.status, 'applied');
  if (applied.status !== 'applied') throw new Error('Expected a handoff receipt');
  const runner = spawn(process.execPath, ['--import','tsx','src/worker/main.ts'], {
    env: { ...process.env, DIRECT_DATABASE_URL:'', DATABASE_URL:'', WORKER_DATABASE_URL:worker.url }, stdio:'inherit',
  });
  const stopped = new Promise(resolve => runner.once('exit', resolve));
  try {
    for (let i = 0; i < 100; i++) {
      const result = await owner.query('SELECT "staffId" FROM "AssignmentNotice" WHERE "eventId"=$1 AND "publishedAt" IS NOT NULL', [applied.receipt.id]);
      if (result.rowCount) {
        assert.deepEqual(result.rows.map(row => row.staffId).sort(), ['upgrade-luz', approved.rows[0].staffId].sort());
        break;
      }
      assert.ok(i < 99 && runner.exitCode === null, 'Worker did not publish the handoff');
      await delay(100);
    }
  } finally { runner.kill(); await stopped; }
  console.log(JSON.stringify({ vehiclesVerified:before.length, visitsVerified:before.reduce((n,r)=>n+(r.visits?.length || 0),0),
    eventsVerified:before.reduce((n,r)=>n+(r.history?.length || 0),0), webHandoff:'passed', workerPublication:'passed' }));
} finally {
  await database().$disconnect();
  await Promise.all(clients.map(client => client.end()));
  await owner.end();
  if (created) await admin.query('DROP DATABASE ' + prefix);
  for (const name of roles) await admin.query('DROP ROLE ' + pg.escapeIdentifier(name));
  await admin.end();
  await rm(folder, { recursive:true, force:true });
}
