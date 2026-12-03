import { cookies } from 'next/headers';
import { digest, sessionCookie } from './session';

export async function currentSessionDigest() {
  return digest((await cookies()).get(sessionCookie)?.value ?? '');
}

export function secureCookie() {
  const origin = new URL(process.env.APP_ORIGIN ?? 'http://localhost:3000');
  if (origin.protocol === 'https:') return true;
  if (process.env.APP_ENV !== 'production' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) return false;
  throw new Error('A hosted environment requires an HTTPS APP_ORIGIN');
}
