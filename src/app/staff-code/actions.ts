'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { requestSetupCode, verifySetupCode, finishPasswordSetup, signInWithPassword } from '../../server/commands/staff-sign-in';
import { validPassword } from '../../server/password';
import { secureCookie, setStaffSession } from '../../server/web-session';

const options = () => ({ httpOnly: true, secure: secureCookie(), sameSite: 'lax' as const, path: '/staff-code', maxAge: 600 });

export async function requestCode(form: FormData) {
  const id = await requestSetupCode(String(form.get('phone') ?? ''), await getLocale() === 'es' ? 'es' : 'en');
  const jar = await cookies();
  jar.set('trends_challenge', id, options());
  jar.set('trends_setup', '', { ...options(), maxAge: 0 });
  redirect('/staff-code?step=check');
}

export async function confirmCode(form: FormData) {
  const jar = await cookies();
  const proof = await verifySetupCode(jar.get('trends_challenge')?.value ?? '', String(form.get('code') ?? ''));
  if (!proof) redirect('/staff-code?step=check&error=1');
  jar.set('trends_challenge', '', { ...options(), maxAge: 0 });
  jar.set('trends_setup', proof, options());
  redirect('/staff-code?step=password');
}

export async function setPassword(form: FormData) {
  const password = String(form.get('password') ?? '');
  if (!validPassword(password)) redirect('/staff-code?step=password&error=1');
  const jar = await cookies();
  const token = await finishPasswordSetup(jar.get('trends_setup')?.value ?? '', password);
  jar.set('trends_setup', '', { ...options(), maxAge: 0 });
  if (!token) redirect('/staff-code?expired=1');
  await setStaffSession(token);
  redirect('/');
}

export async function passwordLogin(form: FormData) {
  const token = await signInWithPassword(String(form.get('phone') ?? ''), String(form.get('password') ?? ''));
  if (!token) redirect('/?notice=badPassword');
  await setStaffSession(token);
  redirect('/');
}
