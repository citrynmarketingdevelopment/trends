import { randomUUID } from 'node:crypto';
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { requestPasswordCode,verifyPasswordCode,saveVerifiedPassword,signInWithPassword } from '../../src/server/commands/staff-sign-in';
import * as providers from '../../src/server/sign-in-providers';
import { database } from '../../src/server/db';
import { issueTrialCode, redeemTrialCode } from '../../src/server/session';
import { fixture,removeFixture } from '../support/trial';

const db = database();
const phone = '+16615550188';
const password = 'long synthetic password';
let shop: Awaited<ReturnType<typeof fixture>>;
let deliveredCode: string;
beforeEach(async () => {
  vi.spyOn(providers,'sendPhone').mockImplementation(async (_phone, code) => {
    deliveredCode = code;
    return 'signal-house-fixture';
  });
  shop = await fixture();
  await db.staffEnrollment.create({ data:{staffId:shop.ava,shopId:shop.shopId,actorId:shop.shopId+'-mara',
    phone,commandKey:randomUUID(),fingerprint:'fixture'} });
});
afterEach(async () => { vi.restoreAllMocks(); await removeFixture(shop.shopId); });
const request = () => requestPasswordCode(phone,'en','setup');
async function setupProof() {
  const proof = await verifyPasswordCode(await request(),deliveredCode,'setup');
  expect(proof).toBeTruthy();
  return proof!;
}

it('requires a single approved employee and excludes enrollment from demo sign-in',async () => {
  await requestPasswordCode('+16615550199','en','setup');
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
  const saved = await db.staffSignInChallenge.findUniqueOrThrow({where:{id}});
  expect(saved.codeDigest).toMatch(/^[a-f0-9]{64}$/);
  expect(saved.providerId).toBe('signal-house-fixture');
  for (let i=0;i<5;i++) expect(await verifyPasswordCode(id,deliveredCode === '000000' ? '000001' : '000000','setup')).toBeNull();
  expect(await verifyPasswordCode(id,deliveredCode,'setup')).toBeNull();
  await db.staffSignInChallenge.update({where:{id},data:{attempts:0,expiresAt:new Date(0)}});
  expect(await verifyPasswordCode(id,deliveredCode,'setup')).toBeNull();
  await db.staffSignInChallenge.update({where:{id},data:{passwordSetup:false,expiresAt:new Date(Date.now()+60000)}});
  expect(await verifyPasswordCode(id,deliveredCode,'setup')).toBeNull();
});

it('consumes one verification and one password setup, including concurrent submissions',async () => {
  const id=await request();
  const proofs=await Promise.all([verifyPasswordCode(id,deliveredCode,'setup'),verifyPasswordCode(id,deliveredCode,'setup')]);
  expect(proofs.filter(Boolean)).toHaveLength(1);
  const proof=proofs.find(Boolean)!;
  expect(await saveVerifiedPassword(proof,'short','setup')).toBeNull();
  const results=await Promise.all([saveVerifiedPassword(proof,password,'setup'),saveVerifiedPassword(proof,password,'setup')]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(1);
  await db.staffSignInChallenge.update({where:{id},data:{createdAt:new Date(0)}});
  await request();
  expect(providers.sendPhone).toHaveBeenCalledTimes(1);
});

it('requires a new code for legacy pending challenges and retires a failed send', async () => {
  const old = await request();
  await db.staffSignInChallenge.update({where:{id:old},data:{codeDigest:null,createdAt:new Date(0)}});
  expect(await verifyPasswordCode(old,deliveredCode,'setup')).toBeNull();
  vi.mocked(providers.sendPhone).mockRejectedValueOnce(new Error('Provider unavailable'));
  const failed = await request();
  expect(await db.staffSignInChallenge.findUniqueOrThrow({where:{id:failed}})).toMatchObject({
    usedAt:expect.any(Date),providerId:null});
  expect(await verifyPasswordCode(failed,deliveredCode,'setup')).toBeNull();
});

it('limits password guesses, rechecks disability, and invalidates credentials after a phone change',async () => {
  await saveVerifiedPassword(await setupProof(),password,'setup');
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
  expect(await saveVerifiedPassword(proof,password,'setup')).toBeNull();
  await db.staff.update({where:{id:shop.ava},data:{enabled:true}});
  await db.staffSignInChallenge.updateMany({where:{staffId:shop.ava},data:{expiresAt:new Date(0)}});
  expect(await saveVerifiedPassword(proof,password,'setup')).toBeNull();
  expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(0);
});

it('reserves recovery for active, verified password accounts and binds each proof to its purpose', async () => {
  const requestReset = () => requestPasswordCode(phone,'en','reset');
  await requestReset();
  expect(providers.sendPhone).not.toHaveBeenCalled();
  const setup = await setupProof();
  expect(await saveVerifiedPassword(setup,password,'reset')).toBeNull();
  await saveVerifiedPassword(setup,password,'setup');
  await db.staffSignInChallenge.updateMany({where:{staffId:shop.ava},data:{createdAt:new Date(0)}});
  const id = await requestReset();
  expect(await verifyPasswordCode(id,deliveredCode,'setup')).toBeNull();
  const proof = await verifyPasswordCode(id,deliveredCode,'reset');
  expect(proof).toBeTruthy();
  expect(await saveVerifiedPassword(proof!,password,'setup')).toBeNull();
  await db.staff.update({where:{id:shop.ava},data:{enabled:false}});
  expect(await saveVerifiedPassword(proof!,password,'reset')).toBeNull();
  await db.staff.update({where:{id:shop.ava},data:{enabled:true}});
  await db.staffSignInChallenge.update({where:{id},data:{expiresAt:new Date(0)}});
  expect(await saveVerifiedPassword(proof!,password,'reset')).toBeNull();
  expect(await signInWithPassword(phone,password)).toBeTruthy();
});

it('atomically consumes one recovery proof, clears the lockout and revokes previous sessions', async () => {
  await saveVerifiedPassword(await setupProof(),password,'setup');
  await signInWithPassword(phone,password);
  await db.staffSignInChallenge.updateMany({where:{staffId:shop.ava},data:{createdAt:new Date(0)}});
  await db.staffPassword.update({where:{staffId:shop.ava},data:{failures:5,windowStart:new Date()}});
  const id = await requestPasswordCode(phone,'es','reset');
  const proof = await verifyPasswordCode(id,deliveredCode,'reset');
  expect(proof).toBeTruthy();
  const replacement = 'replacement staff passphrase';
  const results = await Promise.all([1,2].map(() => saveVerifiedPassword(proof!,replacement,'reset')));
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await db.staffSession.count({where:{staffId:shop.ava,revokedAt:null}})).toBe(1);
  expect(await db.staffSession.count({where:{staffId:shop.ava,revokedAt:{not:null}}})).toBe(2);
  expect(await verifyPasswordCode(id,deliveredCode,'reset')).toBeNull();
  expect(await signInWithPassword(phone,password)).toBeNull();
  expect(await signInWithPassword(phone,replacement)).toBeTruthy();
});
