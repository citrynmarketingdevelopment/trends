import { createHmac, timingSafeEqual } from 'node:crypto';
import en from '../i18n/en.json' with { type: 'json' };
import es from '../i18n/es.json' with { type: 'json' };
import { signalHouseSender, simulatedDelivery } from './signal-house';

export type Channel = 'phone' | 'email';
export type Locale = 'en' | 'es';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error('Missing sign-in provider configuration');
  return value;
}

export function codeDigest(id: string, code: string) {
  const key = required('SIGN_IN_CODE_KEY');
  if (Buffer.byteLength(key) < 32 || (process.env.APP_ENV === 'production' && key.startsWith('example-local-'))) {
    throw new Error('Set a private random sign-in code key of at least 32 bytes');
  }
  return createHmac('sha256', key).update(id + ':' + code).digest('hex');
}

export function matchesCode(id: string, code: string, expected: string) {
  return /^[a-f0-9]{64}$/.test(expected) &&
    timingSafeEqual(Buffer.from(codeDigest(id, code), 'hex'), Buffer.from(expected, 'hex'));
}

export async function sendPhone(to: string, code: string, locale: Locale, challengeId: string) {
  const strings = locale === 'es' ? es : en;
  return signalHouseSender()(to, strings.codeBody.replace('{code}', code), 'staff-' + challengeId);
}

export async function sendEmail(to: string, code: string, locale: Locale) {
  const mock = simulatedDelivery();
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
