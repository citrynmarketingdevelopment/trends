import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sendPhone, sendEmail, checkPhone, emailDigest, matchesEmailCode } from '../../src/server/sign-in-providers';

const transport = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal('fetch',transport);
  vi.stubEnv('SIGN_IN_SIMULATED','0');
  vi.stubEnv('TWILIO_ACCOUNT_SID','account');
  vi.stubEnv('TWILIO_AUTH_TOKEN','synthetic');
  vi.stubEnv('TWILIO_VERIFY_SERVICE_SID','service');
  vi.stubEnv('POSTMARK_SERVER_TOKEN','synthetic');
  vi.stubEnv('POSTMARK_FROM','staff@example.test');
});
afterEach(() => { transport.mockReset(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it('sends SMS locale to Verify and checks the original verification SID',async () => {
  transport.mockResolvedValueOnce(Response.json({sid:'VE1',status:'pending'}));
  expect(await sendPhone('+16615550111','es')).toBe('VE1');
  const [url, init] = transport.mock.calls[0];
  expect(url).toBe('https://verify.twilio.com/v2/Services/service/Verifications');
  expect(Object.fromEntries(init!.body as URLSearchParams)).toEqual({To:'+16615550111',Channel:'sms',Locale:'es'});
  transport.mockResolvedValueOnce(Response.json({sid:'another',status:'approved'}));
  expect(await checkPhone('VE1','123456')).toBe(false);
  expect(transport.mock.calls[1][0]).toBe('https://verify.twilio.com/v2/Services/service/VerificationCheck');
  expect(Object.fromEntries(transport.mock.calls[1][1]!.body as URLSearchParams)).toEqual({VerificationSid:'VE1',Code:'123456'});
});

it('sends one transactional Postmark email and checks the provider result',async () => {
  transport.mockResolvedValueOnce(Response.json({ErrorCode:0,MessageID:'sent'}));
  expect(await sendEmail('person@example.test','000123','es')).toBe('sent');
  const [url, init] = transport.mock.calls[0];
  expect(url).toBe('https://api.postmarkapp.com/email');
  expect(init!.headers).toMatchObject({'X-Postmark-Server-Token':'synthetic'});
  expect(JSON.parse(String(init!.body))).toMatchObject({From:'staff@example.test',To:'person@example.test',
    TextBody:'Tu código de Trends es 000123. Caduca en 10 minutos.',MessageStream:'outbound'});
  transport.mockResolvedValueOnce(Response.json({ErrorCode:300}));
  await expect(sendEmail('person@example.test','000123','en')).rejects.toThrow();
});

it('keeps email code proofs specific to the challenge and refuses production simulation',async () => {
  vi.stubEnv('SIGN_IN_CODE_KEY','synthetic-test-key-at-least-thirty-two-bytes');
  const proof=emailDigest('challenge-one','012345');
  expect(matchesEmailCode('challenge-one','012345',proof)).toBe(true);
  expect(matchesEmailCode('challenge-two','012345',proof)).toBe(false);
  vi.stubEnv('SIGN_IN_SIMULATED','1');
  vi.stubEnv('APP_ENV','production');
  vi.stubEnv('APP_ORIGIN','https://example.test');
  await expect(sendPhone('+16615550111','en')).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
