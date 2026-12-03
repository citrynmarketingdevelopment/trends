import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sendPhone, sendEmail, codeDigest, matchesCode } from '../../src/server/sign-in-providers';

const transport = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal('fetch',transport);
  vi.stubEnv('SIGN_IN_SIMULATED','0');
  vi.stubEnv('SIGNAL_HOUSE_API_KEY','synthetic');
  vi.stubEnv('SIGNAL_HOUSE_FROM','+16615550100');
  vi.stubEnv('SMTP_API','synthetic');
  vi.stubEnv('SMTP_CHANNEL','test-channel');
});
afterEach(() => { transport.mockReset(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('submits localized SMS to Signal House and retains the accepted message ID',async () => {
  transport.mockResolvedValueOnce(Response.json({enqueuedCount:1, insertedMessages:[{
    _id:'provider-id', recipientPhoneNumber:'16615550111',status:'ENQUEUED'}]}, {status:201}));
  expect(await sendPhone('+16615550111','012345','es','challenge')).toBe('provider-id');
  const [url, init] = transport.mock.calls[0];
  expect(url).toBe('https://v2.signalhouse.io/message/sms');
  expect(init?.headers).toMatchObject({Authorization:'Bearer synthetic','Idempotency-Key':'staff-challenge'});
  expect(JSON.parse(String(init?.body))).toEqual({senderPhoneNumber:'16615550100', recipientPhoneNumber:['16615550111'],
    messageBody:'Tu código de Trends es 012345. Caduca en 10 minutos.',enableShortlink:false});
});

it.each([
  {enqueuedCount:0, dncBlockedNumbers:['16615550111'], insertedMessages:[]},
  {insertedMessages:[{_id:'blocked',status:'FAILED',recipientPhoneNumber:'16615550111'}]},
  {insertedMessages:[{_id:'wrong',status:'ENQUEUED',recipientPhoneNumber:'16615550112'}]},
  {insertedMessages:[]},
])('rejects a blocked, incorrect or missing recipient receipt', async result => {
  transport.mockResolvedValueOnce(Response.json(result,{status:201}));
  await expect(sendPhone('+16615550111','000123','en','challenge')).rejects.toThrow();
});

it.each([{msg_id:'sent'},{message:'accepted, msg_id: sent'}])('sends the code only to its recipient and reads the SMTP.com receipt',async data => {
  transport.mockResolvedValueOnce(Response.json({status:'success',data}));
  expect(await sendEmail('person@example.test','000123','es')).toBe('sent');
  const [url, init] = transport.mock.calls[0];
  expect(url).toBe('https://api.smtp.com/v4/messages');
  expect(init!.headers).toMatchObject({'X-SMTPCOM-API':'synthetic'});
  expect(JSON.parse(String(init!.body))).toMatchObject({channel:'test-channel',
    originator:{from:{address:'contactforms@citryn.com'}},
    body:{parts:[{type:'text/plain',content:'Tu código de Trends es 000123. Caduca en 10 minutos.'}]}});
  expect(JSON.parse(String(init!.body)).recipients).toEqual({to:[{address:'person@example.test'}]});
  expect(transport).toHaveBeenCalledTimes(1);
});

it.each([
  Response.json({status:'error',data:{msg_id:'sent'}}),
  Response.json({status:'success',data:{msg_id:' ',message:'accepted'}}),
  new Response('unreadable private response'),
  new Response(null,{status:403}),
])('requires a successful response with an acceptance ID',async response => {
  transport.mockResolvedValueOnce(response);
  await expect(sendEmail('person@example.test','000123','en')).rejects.toThrow(/SMTP\.com/);
});

it.each(['SMTP_API','SMTP_CHANNEL'])('requires %s before a live email submission', async name => {
  vi.stubEnv(name,'');
  await expect(sendEmail('person@example.test','000123','en')).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});

it('keeps unreadable provider response bodies out of delivery errors',async () => {
  transport.mockResolvedValueOnce(new Response('Truncated response with a private message'));
  await expect(sendPhone('+16615550111','000123','en','challenge')).rejects.toThrow(/^Unknown Signal House submission outcome$/);
});

it('keeps code proofs specific to the challenge and refuses production simulation',async () => {
  vi.stubEnv('SIGN_IN_CODE_KEY','synthetic-test-key-at-least-thirty-two-bytes');
  const proof=codeDigest('challenge-one','012345');
  expect(matchesCode('challenge-one','012345',proof)).toBe(true);
  expect(matchesCode('challenge-two','012345',proof)).toBe(false);
  vi.stubEnv('SIGN_IN_SIMULATED','1');
  vi.stubEnv('APP_ENV','production');
  vi.stubEnv('APP_ORIGIN','https://example.test');
  await expect(sendPhone('+16615550111','000123','en','challenge')).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
