import { randomUUID } from 'node:crypto';
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { requestStaffCode,redeemStaffCode } from '../../src/server/commands/staff-sign-in';
import * as providers from '../../src/server/sign-in-providers';
import { database } from '../../src/server/db';
import { fixture,removeFixture,staffSession } from '../support/trial';

const db = database();
let shop: Awaited<ReturnType<typeof fixture>>;
let email: string;
let code = '';
beforeEach(async () => {
  vi.stubEnv('SIGN_IN_CODE_KEY','synthetic-integration-key-with-at-least-32-bytes');
  vi.spyOn(providers,'sendEmail').mockImplementation(async (_to, value) => { code=value; return 'test-provider-id'; });
  shop=await fixture();
  email=shop.shopId+'@example.test';
  await db.staffEnrollment.create({data:{staffId:shop.ava,shopId:shop.shopId,actorId:shop.shopId+'-mara',
    phone:'+16615550188',email,commandKey:randomUUID(),fingerprint:'fixture'}});
});
afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await removeFixture(shop.shopId); });
const request = () => requestStaffCode('email',email,'en',null);
const verify = () => db.staffEnrollment.update({where:{staffId:shop.ava},data:{emailVerifiedAt:new Date()}});
it('leaves unknown, unverified and shared addresses ineligible',async () => {
  await request();
  await requestStaffCode('email','absent@example.test','en',null);
  await verify();
  const other = await fixture();
  try {
    await db.staffEnrollment.create({data:{staffId:other.ava,shopId:other.shopId,actorId:other.shopId+'-mara',
      phone:'+16615550189',email,commandKey:randomUUID(),fingerprint:'fixture'}});
    await request();
    expect(providers.sendEmail).not.toHaveBeenCalled();
    expect(await db.staffSignInChallenge.count({where:{staffId:shop.ava}})).toBe(0);
  } finally { await removeFixture(other.shopId); }
});
it('reserves one send, rejects the sixth attempt and checks disabled accounts at redemption',async () => {
  await verify();
  const ids = await Promise.all([request(),request()]);
  expect(providers.sendEmail).toHaveBeenCalledTimes(1);
  const row = await db.staffSignInChallenge.findFirstOrThrow({where:{staffId:shop.ava}});
  expect(ids).toContain(row.id);
  const wrong = code === '000000' ? '111111' : '000000';
  for (let n=0;n<5;n++) expect(await redeemStaffCode(row.id,wrong,'')).toBeNull();
  expect(await redeemStaffCode(row.id,code,'')).toBeNull();
  await db.staffSignInChallenge.update({where:{id:row.id},data:{createdAt:new Date(Date.now()-61_000)}});
  const id=await request();
  await db.staff.update({where:{id:shop.ava},data:{enabled:false}});
  expect(await redeemStaffCode(id,code,'')).toBeNull();
});
it('binds only in the original active session',async () => {
  const session=await staffSession(shop.ava);
  const id=await requestStaffCode('email',email,'es',session);
  expect(await redeemStaffCode(id,code,await staffSession(shop.sam))).toBeNull();
  await db.staffSession.update({where:{digest:session},data:{revokedAt:new Date()}});
  expect(await redeemStaffCode(id,code,session)).toBeNull();
});
it('creates one session when a correct email code is submitted concurrently',async () => {
  await verify();
  const id=await request();
  const results=await Promise.all([redeemStaffCode(id,code,''),redeemStaffCode(id,code,'')]);
  expect(results.filter(result=>result?.token)).toHaveLength(1);
  expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(1);
});
