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

export async function sendPhone(to: string, code: string, locale: Locale, challengeId: string, audience: 'staff'|'customer' = 'staff') {
  const strings = locale === 'es' ? es : en;
  return signalHouseSender()(to, strings.codeBody.replace('{code}', code), audience + '-' + challengeId);
}

export async function sendEmail(to: string, code: string, locale: Locale): Promise<string> {
  const mock = simulatedDelivery();
  const strings = locale === 'es' ? es : en;
  const endpoint = mock ? 'http://127.0.0.1:43317/v4/messages' : 'https://api.smtp.com/v4/messages';
  const response = await fetch(endpoint, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15_000),
    headers: { 'Content-Type':'application/json', Accept:'application/json', 'X-SMTPCOM-API':mock ? 'simulation' : required('SMTP_API') },
    body: JSON.stringify({
      channel: mock ? 'simulation' : required('SMTP_CHANNEL'),
      recipients: { to: [{ address: to }] },
      originator: { from: { name: 'Trends Collision Center', address: 'contactforms@citryn.com' } },
      subject: strings.codeSubject,
      body: { parts: [{ type:'text/plain', charset:'UTF-8', content:strings.codeBody.replace('{code}',code) }] },
    }),
  });
  if (!response.ok) throw new Error('SMTP.com rejected the email request');
  const result = await response.json().catch(() => null);
  if (result?.status === 'success') {
    const data = result.data;
    if (typeof data?.msg_id === 'string' && data.msg_id.trim()) return data.msg_id.trim();
    if (typeof data?.message === 'string') {
      const receipt = /^accepted,\s*msg_id:\s*([a-z0-9][a-z0-9._-]*)\s*$/i.exec(data.message);
      if (receipt) return receipt[1];
    }
  }
  throw new Error('SMTP.com did not confirm acceptance');
}
