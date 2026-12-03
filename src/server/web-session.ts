import { cookies } from 'next/headers';
import { digest, sessionCookie, sessionStaff } from './session';
import { database } from './db';

export async function setStaffSession(token: string) {
  const jar = await cookies();
  const staff = await sessionStaff(database(), digest(token));
  const options = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: secureCookie(), maxAge: 400 * 86400 };
  jar.set(sessionCookie, token, options);
  jar.set('trends_locale', staff?.locale === 'es' ? 'es' : 'en', options);
}

export async function currentSessionDigest() {
  return digest((await cookies()).get(sessionCookie)?.value ?? '');
}

export function secureCookie() {
  const origin = new URL(process.env.APP_ORIGIN ?? 'http://localhost:3000');
  if (origin.protocol === 'https:') return true;
  if (process.env.APP_ENV !== 'production' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) return false;
  throw new Error('A hosted environment requires an HTTPS APP_ORIGIN');
}
