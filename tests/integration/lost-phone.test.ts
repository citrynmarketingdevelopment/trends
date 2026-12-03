import { randomUUID } from 'node:crypto';
import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { database } from '../../src/server/db';
import { approveLostPhone } from '../../src/server/commands/lost-phone';
import { submitOffice } from '../../src/server/commands/office';
import { requestPasswordCode, verifyPasswordCode, saveVerifiedPassword, signInWithPassword } from '../../src/server/commands/staff-sign-in';
import { hashPassword } from '../../src/server/password';
import * as sms from '../../src/server/sign-in-providers';
import { fixture, removeFixture, staffSession } from '../support/trial';

const db = database();
const oldPhone = '+16615550181';
const newPhone = '+16615550182';
const password = 'synthetic password for old phone';
let shop: Awaited<ReturnType<typeof fixture>>;
let manager: string;
let deliveredCode: string;
beforeEach(async () => {
  vi.spyOn(sms,'sendPhone').mockImplementation(async (_phone, code) => {
    deliveredCode = code;
    return 'signal-house-fixture';
  });
  shop = await fixture();
  manager = await staffSession(shop.shopId + '-mara');
  await db.staffEnrollment.create({data:{staffId:shop.ava,shopId:shop.shopId,actorId:shop.shopId+'-mara',
    phone:oldPhone,phoneVerifiedAt:new Date(),commandKey:randomUUID(),fingerprint:'fixture',
    password:{create:{hash:await hashPassword(password)}}}});
});
afterEach(async () => { vi.restoreAllMocks(); await removeFixture(shop.shopId); });
function approval(phone = newPhone) {
  const form = new FormData();
  for (const [key,value] of Object.entries({staffId:shop.ava,approvalId:randomUUID(),newPhone:phone,identityChecked:'on'})) form.set(key,value);
  return form;
}
it('requires an active same-shop manager, identity confirmation and an unused phone',async () => {
  const other = await fixture();
  try {
    expect(await approveLostPhone(await staffSession(other.shopId+'-mara'),approval())).toBe('denied');
    expect(await approveLostPhone(await staffSession(shop.sam),approval())).toBe('denied');
    const missing = approval();
    missing.delete('identityChecked');
    expect(await approveLostPhone(manager,missing)).toBe('invalid');
    expect(await approveLostPhone(manager,approval(oldPhone))).toBe('unavailable');
    await db.staffSession.update({where:{digest:manager},data:{revokedAt:new Date()}});
    expect(await approveLostPhone(manager,approval())).toBe('denied');
    await requestPasswordCode(newPhone,'en','reset');
    expect(sms.sendPhone).not.toHaveBeenCalled();
    expect(await db.staffPhoneRecovery.count({where:{staffId:shop.ava}})).toBe(0);
  } finally {await removeFixture(other.shopId);}
});
it('keeps enrolled and reserved replacement numbers unavailable across shops',async () => {
  const other = await fixture();
  try {
    const otherPhone = '+16615550184';
    await db.staffEnrollment.create({data:{staffId:other.ava,shopId:other.shopId,actorId:other.shopId+'-mara',
      phone:otherPhone,phoneVerifiedAt:new Date(),commandKey:randomUUID(),fingerprint:'fixture',
      password:{create:{hash:await hashPassword(password)}}}});
    expect(await approveLostPhone(manager,approval(otherPhone))).toBe('unavailable');
    expect(await approveLostPhone(manager,approval())).toBe('approved');
    const otherManager = await staffSession(other.shopId+'-mara');
    const competing = approval();
    competing.set('staffId',other.ava);
    expect(await approveLostPhone(otherManager,competing)).toBe('unavailable');
    const enrollment = new FormData();
    for (const [key,value] of Object.entries({name:'Test employee',phone:newPhone,department:other.paint,commandKey:randomUUID()})) enrollment.set(key,value);
    expect(await submitOffice(otherManager,'enroll',enrollment)).toEqual({error:'contactExists'});
  } finally {await removeFixture(other.shopId);}
});
it('blocks expired and superseded approvals and preserves the old binding until verification is complete',async () => {
  const first = approval();
  expect(await approveLostPhone(manager,first)).toBe('approved');
  expect(await approveLostPhone(manager,first)).toBe('approved');
  expect(await db.staffPhoneRecovery.count({where:{staffId:shop.ava}})).toBe(1);
  const challenge = await requestPasswordCode(newPhone,'en','reset');
  const proof = await verifyPasswordCode(challenge,deliveredCode,'reset');
  expect(proof).toBeTruthy();
  const second = approval('+16615550183');
  await approveLostPhone(manager,second);
  expect(await saveVerifiedPassword(proof!,password,'reset')).toBeNull();
  await db.staffPhoneRecovery.update({where:{id:String(second.get('approvalId'))},data:{expiresAt:new Date(0)}});
  await requestPasswordCode('+16615550183','es','reset');
  await requestPasswordCode(oldPhone,'en','reset');
  expect(sms.sendPhone).toHaveBeenCalledTimes(1);
  expect(await signInWithPassword(oldPhone,password)).toBeNull();
  expect((await db.staffEnrollment.findUniqueOrThrow({where:{staffId:shop.ava}})).phone).toBe(oldPhone);
});
it('changes the phone and password once and records the approving manager on the same staff account', async () => {
  await signInWithPassword(oldPhone,password);
  await approveLostPhone(manager,approval());
  expect(await db.staffSession.count({where:{staffId:shop.ava,revokedAt:null}})).toBe(0);
  const id = await requestPasswordCode(newPhone,'es','reset');
  const proof = await verifyPasswordCode(id,deliveredCode,'reset');
  const replacement = 'synthetic replacement passphrase';
  const results = await Promise.all([1,2].map(()=>saveVerifiedPassword(proof!,replacement,'reset')));
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await verifyPasswordCode(id,deliveredCode,'reset')).toBeNull();
  expect(await signInWithPassword(oldPhone,password)).toBeNull();
  expect(await signInWithPassword(newPhone,password)).toBeNull();
  expect(await signInWithPassword(newPhone,replacement)).toBeTruthy();
  const record = await db.staffPhoneRecovery.findFirstOrThrow({where:{staffId:shop.ava}});
  expect(record).toMatchObject({managerId:shop.shopId+'-mara',oldPhone,newPhone,completedAt:expect.any(Date)});
});
