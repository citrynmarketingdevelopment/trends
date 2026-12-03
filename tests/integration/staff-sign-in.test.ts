import { randomUUID } from 'node:crypto';
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { requestSetupCode,verifySetupCode,finishPasswordSetup,signInWithPassword } from '../../src/server/commands/staff-sign-in';
import * as providers from '../../src/server/sign-in-providers';
import { database } from '../../src/server/db';
import { issueTrialCode, redeemTrialCode } from '../../src/server/session';
import { fixture,removeFixture } from '../support/trial';

const db = database();
const phone = '+16615550188';
const password = 'long synthetic password';
let shop: Awaited<ReturnType<typeof fixture>>;
beforeEach(async () => {
  vi.spyOn(providers,'sendPhone').mockResolvedValue('fixture-sid');
  vi.spyOn(providers,'checkPhone').mockImplementation(async (sid,code)=>sid==='fixture-sid' && code==='123456');
  shop = await fixture();
  await db.staffEnrollment.create({ data:{staffId:shop.ava,shopId:shop.shopId,actorId:shop.shopId+'-mara',
    phone,commandKey:randomUUID(),fingerprint:'fixture'} });
});
afterEach(async () => { vi.restoreAllMocks(); await removeFixture(shop.shopId); });
const request = () => requestSetupCode(phone,'en');
async function setupProof() {
  const proof = await verifySetupCode(await request(),'123456');
  expect(proof).toBeTruthy();
  return proof!;
}

it('requires a single approved employee and excludes enrollment from demo sign-in',async () => {
  await requestSetupCode('+16615550199','en');
  expect(await redeemTrialCode(await issueTrialCode(shop.ava))).toBeNull();
  const other = await fixture();
  try {
    await db.staffEnrollment.create({data:{staffId:other.ava,shopId:other.shopId,actorId:other.shopId+'-mara',
      phone,commandKey:randomUUID(),fingerprint:'fixture'}});
    await request();
    expect(providers.sendPhone).not.toHaveBeenCalled();
  } finally {await removeFixture(other.shopId);}
});

it('limits sends and guesses, and rejects expired or legacy sign-in challenges',async () => {
  await Promise.all([request(),request()]);
  expect(providers.sendPhone).toHaveBeenCalledTimes(1);
  const {id}=await db.staffSignInChallenge.findFirstOrThrow({where:{staffId:shop.ava}});
  for (let i=0;i<5;i++) expect(await verifySetupCode(id,'000000')).toBeNull();
  expect(await verifySetupCode(id,'123456')).toBeNull();
  await db.staffSignInChallenge.update({where:{id},data:{attempts:0,expiresAt:new Date(0)}});
  expect(await verifySetupCode(id,'123456')).toBeNull();
  await db.staffSignInChallenge.update({where:{id},data:{passwordSetup:false,expiresAt:new Date(Date.now()+60000)}});
  expect(await verifySetupCode(id,'123456')).toBeNull();
});

it('consumes one verification and one password setup, including concurrent submissions',async () => {
  const id=await request();
  const proofs=await Promise.all([verifySetupCode(id,'123456'),verifySetupCode(id,'123456')]);
  expect(proofs.filter(Boolean)).toHaveLength(1);
  const proof=proofs.find(Boolean)!;
  expect(await finishPasswordSetup(proof,'short')).toBeNull();
  const results=await Promise.all([finishPasswordSetup(proof,password),finishPasswordSetup(proof,password)]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(1);
  await db.staffSignInChallenge.update({where:{id},data:{createdAt:new Date(0)}});
  await request();
  expect(providers.sendPhone).toHaveBeenCalledTimes(1);
});

it('limits password guesses, rechecks disability, and invalidates credentials after a phone change',async () => {
  await finishPasswordSetup(await setupProof(),password);
  for(let n=0;n<5;n++) expect(await signInWithPassword(phone,'incorrect guess for test')).toBeNull();
  expect(await signInWithPassword(phone,password)).toBeNull();
  await db.staffPassword.update({where:{staffId:shop.ava},data:{windowStart:new Date(0)}});
  expect(await signInWithPassword('(661) 555-0188',password)).toBeTruthy();
  await db.staff.update({where:{id:shop.ava},data:{enabled:false}});
  expect(await signInWithPassword(phone,password)).toBeNull();
  await db.staffEnrollment.update({where:{staffId:shop.ava},data:{phone:'+16615550189'}});
  expect(await db.staffPassword.count({where:{staffId:shop.ava}})).toBe(0);
  expect(await db.staffSession.count({where:{staffId:shop.ava,revokedAt:null}})).toBe(0);
});

it('rejects expired setup proofs and disabled staff between verification and password creation',async () => {
  const proof=await setupProof();
  await db.staff.update({where:{id:shop.ava},data:{enabled:false}});
  expect(await finishPasswordSetup(proof,password)).toBeNull();
  await db.staff.update({where:{id:shop.ava},data:{enabled:true}});
  await db.staffSignInChallenge.updateMany({where:{staffId:shop.ava},data:{expiresAt:new Date(0)}});
  expect(await finishPasswordSetup(proof,password)).toBeNull();
  expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(0);
});
