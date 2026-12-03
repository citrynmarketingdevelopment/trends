import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { currentCustomer, endCustomerSession, requestCustomerCode, verifyCustomerCode } from '../../src/server/commands/customer-sign-in';
import { database } from '../../src/server/db';
import { digest } from '../../src/server/session';
import * as providers from '../../src/server/sign-in-providers';

const db = database();
const phone = '+16615550169';
let accountId: string;
let email: string;
let sentCode: string;
beforeEach(async () => {
  accountId = randomUUID();
  email = accountId+'@example.test';
  await db.customerAccount.create({data:{id:accountId,verifiedPhone:phone,phoneVerifiedAt:new Date(),verifiedEmail:email,emailVerifiedAt:new Date()}});
  const capture = async (_to:string,code:string) => {sentCode=code; return 'provider-id';};
  vi.spyOn(providers,'sendEmail').mockImplementation(capture);
  vi.spyOn(providers,'sendPhone').mockImplementation(capture);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await db.customerAccount.delete({where:{id:accountId}});
});

it('uses one account for both channels and consumes a code once under concurrent submissions', async () => {
  const requests = await Promise.all([requestCustomerCode('phone',phone,'en'),requestCustomerCode('phone',phone,'en')]);
  expect(providers.sendPhone).toHaveBeenCalledTimes(1);
  const {id,codeDigest} = await db.customerChallenge.findFirstOrThrow({where:{accountId}});
  expect(requests).toContain(id);
  expect(codeDigest).toMatch(/^[a-f0-9]{64}$/);
  const attempts = await Promise.all([verifyCustomerCode(id,sentCode),verifyCustomerCode(id,sentCode)]);
  expect(attempts.filter(Boolean)).toHaveLength(1);
  const first = attempts.find(Boolean)!;
  const other = await requestCustomerCode('email',email,'es');
  const second = (await verifyCustomerCode(other,sentCode))!;
  expect(await currentCustomer(first)).toEqual({id:accountId});
  expect(await currentCustomer(second)).toEqual({id:accountId});
  await endCustomerSession(first);
  expect(await currentCustomer(first)).toBeNull();
  expect(await currentCustomer(second)).toEqual({id:accountId});
  await db.customerSession.update({where:{digest:digest(second)},data:{expiresAt:new Date(0)}});
  expect(await currentCustomer(second)).toBeNull();
});

it('rejects exhausted, superseded, expired and undelivered challenges', async () => {
  const request = () => requestCustomerCode('phone',phone,'en');
  const id = await request();
  const wrong = sentCode === '000000' ? '000001' : '000000';
  for (let i=0;i<5;i++) expect(await verifyCustomerCode(id,wrong)).toBeNull();
  expect(await verifyCustomerCode(id,sentCode)).toBeNull();
  await db.customerChallenge.update({where:{id},data:{createdAt:new Date(0),attempts:0}});
  const previousCode = sentCode;
  const replacement = await request();
  expect(await verifyCustomerCode(id,previousCode)).toBeNull();
  await db.customerChallenge.update({where:{id:replacement},data:{expiresAt:new Date(0)}});
  expect(await verifyCustomerCode(replacement,sentCode)).toBeNull();
  vi.mocked(providers.sendEmail).mockRejectedValueOnce(new Error('simulated refusal'));
  const failed = await requestCustomerCode('email',email,'en');
  expect(await db.customerChallenge.findUniqueOrThrow({where:{id:failed}})).toMatchObject({usedAt:expect.any(Date),providerId:null});
  expect(await verifyCustomerCode(failed,sentCode)).toBeNull();
});

it('enforces the account-wide send limit across both channels', async () => {
  for (let index=0;index<5;index++) {
    const id = await requestCustomerCode('phone',phone,'en');
    await db.customerChallenge.update({where:{id},data:{createdAt:new Date(Date.now()-2*60_000)}});
  }
  await requestCustomerCode('email',email,'en');
  expect(providers.sendEmail).not.toHaveBeenCalled();
});

it('invalidates both sessions and pending challenges after a verified binding changes', async () => {
  const id = await requestCustomerCode('phone',phone,'en');
  const token = (await verifyCustomerCode(id,sentCode))!;
  const pending = await requestCustomerCode('email',email,'es');
  await db.customerAccount.update({where:{id:accountId},data:{verifiedPhone:null,phoneVerifiedAt:null}});
  await db.customerAccount.update({where:{id:accountId},data:{verifiedPhone:phone,phoneVerifiedAt:new Date()}});
  expect(await currentCustomer(token)).toBeNull();
  expect(await verifyCustomerCode(pending,sentCode)).toBeNull();
  await db.customerAccount.update({where:{id:accountId},data:{enabled:false}});
  const unknown = await requestCustomerCode('email','unbound@example.test','en');
  const disabled = await requestCustomerCode('phone',phone,'en');
  for (const ref of [unknown,disabled]) {
    expect(ref).toMatch(/^[a-f0-9-]{36}$/);
    expect(await db.customerChallenge.count({where:{id:ref}})).toBe(0);
  }
  expect(providers.sendPhone).toHaveBeenCalledTimes(1);
  expect(providers.sendEmail).toHaveBeenCalledTimes(1);
});
