import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submitOffice } from '../../src/server/commands/office';
import { database } from '../../src/server/db';
import { consentScript, consentVersion } from '../../src/i18n/intake-consent';
import { sendTrackerInvite } from '../../src/worker/send-tracker-invite';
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

  it.each(['timeout','refusal','rate limit'] as const)('handles a Signal House %s without duplicating an invitation', async outcome => {
    const db = database();
    const phone = '6615550192';
    // Build an affirmative fixture with no scheduled worker so the test controls each dispatch.
    await submitOffice(manager, 'intake', form({phone}));
    const {orderId} = await db.intakeRecord.findFirstOrThrow({where:{shopId:shop.shopId}});
    await db.intakeRecord.update({where:{orderId},data:{smsGranted:true,smsRespondent:'Ana Ruiz',
      smsScriptLanguage:'en',smsScriptVersion:consentVersion,smsScriptText:consentScript.en}});
    await db.trackerInvite.create({data:{orderId,expiresAt:new Date(Date.now()+60_000)}});
    const fetchSms = vi.spyOn(globalThis,'fetch');
    try {
      if (outcome === 'refusal') {
        fetchSms.mockResolvedValue(Response.json({enqueuedCount:0,insertedMessages:[{_id:'refused',status:'FAILED'}]}));
        await sendTrackerInvite(db,orderId);
        await sendTrackerInvite(db,orderId);
        expect(await db.trackerInvite.findUniqueOrThrow({where:{orderId}})).toMatchObject({
          sentAt:null,refusedAt:expect.any(Date),providerId:'refused'});
      } else if (outcome === 'timeout') {
        fetchSms.mockRejectedValue(new Error('Timeout'));
        await expect(sendTrackerInvite(db,orderId)).rejects.toThrow('Timeout');
        await expect(sendTrackerInvite(db,orderId)).rejects.toThrow('Reconcile');
        expect(await db.trackerInvite.findUniqueOrThrow({where:{orderId}})).toMatchObject({
          attemptedAt:expect.any(Date), sentAt:null, providerId:null});
      } else {
        fetchSms.mockResolvedValueOnce(new Response(null,{status:429}));
        await expect(sendTrackerInvite(db,orderId)).rejects.toThrow();
        fetchSms.mockResolvedValueOnce(Response.json({insertedMessages:[
          {_id:'accepted',status:'ENQUEUED',recipientPhoneNumber:'16615550192'}]}));
        await sendTrackerInvite(db,orderId);
        expect(await db.trackerInvite.findUniqueOrThrow({where:{orderId}})).toMatchObject({
          sentAt:expect.any(Date),providerId:'accepted'});
      }
      expect(fetchSms).toHaveBeenCalledTimes(outcome === 'rate limit' ? 2 : 1);
    } finally { fetchSms.mockRestore(); }
  });

  it('commits one invite for concurrent affirmative submissions and preserves who answered and who collected it', async () => {
    const request = form({smsDecision:'yes', smsScriptLanguage:'es', smsScriptVersion:consentVersion,
      smsRespondent:'Ana Ruiz', actorId:'untrusted', phone:'6615550193'});
    expect(await Promise.all([submitOffice(manager,'intake',request),submitOffice(manager,'intake',request)]))
      .toEqual([{number:2143},{number:2143}]);
    const record = await database().intakeRecord.findFirstOrThrow({where:{shopId:shop.shopId}});
    expect(record).toMatchObject({actorId:shop.shopId+'-mara', smsGranted:true, smsRespondent:'Ana Ruiz',
      smsScriptText:consentScript.es, smsScriptLanguage:'es', smsScriptVersion:consentVersion});
    expect(await database().trackerInvite.count({where:{orderId:record.orderId}})).toBe(1);
    request.set('smsDecision','no');
    expect(await submitOffice(manager,'intake',request)).toEqual({error:'invalid'});
  });

  it('honors a phone suppression at intake and checks it again before delivery', async () => {
    const db = database();
    const phone = '+16615550194';
    await db.smsSuppression.create({data:{phone}});
    try {
      expect(await submitOffice(manager, 'intake', form({phone, smsDecision:'yes', smsScriptLanguage:'en',
        smsScriptVersion:consentVersion, smsRespondent:'María León'}))).toEqual({number:2143});
      const {orderId} = await db.intakeRecord.findFirstOrThrow({where:{shopId:shop.shopId}});
      expect(await db.trackerInvite.count({where:{orderId}})).toBe(0);
      // Recreate the pending intent from before the opt-out, without scheduling a competing worker.
      await db.trackerInvite.create({data:{orderId, expiresAt:new Date(Date.now()+60_000)}});
      await sendTrackerInvite(db, orderId);
      expect(await db.trackerInvite.findUniqueOrThrow({where:{orderId}})).toMatchObject({
        sentAt:null, suppressedAt:expect.any(Date), tokenDigest:null,
      });
    } finally {
      await db.smsSuppression.delete({where:{phone}});
    }
  });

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
