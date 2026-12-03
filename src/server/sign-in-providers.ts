import { createHmac, timingSafeEqual } from 'node:crypto';
import en from '../i18n/en.json' with { type: 'json' };
import es from '../i18n/es.json' with { type: 'json' };

export type Channel = 'phone' | 'email';
export type Locale = 'en' | 'es';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error('Missing sign-in provider configuration');
  return value;
}

function simulated() {
  if (process.env.SIGN_IN_SIMULATED !== '1') return false;
  const origin = new URL(required('APP_ORIGIN'));
  if (!['local','staging'].includes(process.env.APP_ENV || '') || !['localhost','127.0.0.1','[::1]'].includes(origin.hostname)) {
    throw new Error('Simulated delivery requires loopback staging');
  }
  return true;
}

export function emailDigest(id: string, code: string) {
  const key = required('SIGN_IN_CODE_KEY');
  if (Buffer.byteLength(key) < 32 || (process.env.APP_ENV === 'production' && key.startsWith('example-local-'))) {
    throw new Error('Set a private random sign-in code key of at least 32 bytes');
  }
  return createHmac('sha256', key).update(id + ':' + code).digest('hex');
}

export function matchesEmailCode(id: string, code: string, expected: string) {
  return timingSafeEqual(Buffer.from(emailDigest(id, code), 'hex'), Buffer.from(expected, 'hex'));
}

async function verifyRequest(endpoint: string, fields: Record<string,string>) {
  const mock = simulated();
  const base = mock ? 'http://127.0.0.1:43317' : 'https://verify.twilio.com';
  const service = mock ? 'staging' : required('TWILIO_VERIFY_SERVICE_SID');
  const auth = mock ? 'staging:simulation' : required('TWILIO_ACCOUNT_SID') + ':' + required('TWILIO_AUTH_TOKEN');
  const response = await fetch(base + '/v2/Services/' + encodeURIComponent(service) + '/' + endpoint, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
    headers: { Authorization: 'Basic ' + Buffer.from(auth).toString('base64') }, body: new URLSearchParams(fields),
  });
  if (!response.ok) throw new Error('Twilio Verify request failed');
  return response.json() as Promise<{sid:string; status:string}>;
}

export async function sendPhone(to: string, locale: Locale) {
  const verification = await verifyRequest('Verifications', { To: to, Channel: 'sms', Locale: locale });
  if (verification.status !== 'pending' || !verification.sid) throw new Error('Verification unavailable');
  return verification.sid;
}

export async function checkPhone(sid: string, code: string) {
  const result = await verifyRequest('VerificationCheck', { VerificationSid: sid, Code: code });
  return result.sid === sid && result.status === 'approved';
}

export async function sendEmail(to: string, code: string, locale: Locale) {
  const mock = simulated();
  const strings = locale === 'es' ? es : en;
  const response = await fetch((mock ? 'http://127.0.0.1:43317' : 'https://api.postmarkapp.com') + '/email', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
    headers: { 'Content-Type':'application/json', Accept:'application/json',
      'X-Postmark-Server-Token': mock ? 'simulation' : required('POSTMARK_SERVER_TOKEN') },
    body: JSON.stringify({ From: mock ? 'staff@example.test' : required('POSTMARK_FROM'), To: to,
      Subject: strings.codeSubject, TextBody: strings.codeBody.replace('{code}', code), MessageStream:'outbound' }),
  });
  if (!response.ok) throw new Error('Postmark request failed');
  const result = await response.json();
  if (result.ErrorCode !== 0 || !result.MessageID) throw new Error('Postmark delivery unavailable');
  return String(result.MessageID);
}
