'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { requestPasswordCode, verifyPasswordCode, saveVerifiedPassword, signInWithPassword, type PasswordPurpose } from '../../server/commands/staff-sign-in';
import { validPassword } from '../../server/password';
import { secureCookie, setStaffSession } from '../../server/web-session';

const options = () => ({ httpOnly: true, secure: secureCookie(), sameSite: 'lax' as const, path: '/staff-code', maxAge: 600 });

function stepUrl(purpose: PasswordPurpose, step: string) {
  return '/staff-code?' + step + (purpose === 'reset' ? '&purpose=reset' : '');
}

export async function requestCode(purpose: PasswordPurpose, form: FormData) {
  const id = await requestPasswordCode(String(form.get('phone') ?? ''), await getLocale() === 'es' ? 'es' : 'en', purpose);
  const jar = await cookies();
  jar.set('trends_challenge', id, options());
  jar.set('trends_setup', '', { ...options(), maxAge: 0 });
  redirect(stepUrl(purpose, 'step=check'));
}

export async function confirmCode(purpose: PasswordPurpose, form: FormData) {
  const jar = await cookies();
  const proof = await verifyPasswordCode(jar.get('trends_challenge')?.value ?? '', String(form.get('code') ?? ''), purpose);
  if (!proof) redirect(stepUrl(purpose, 'step=check&error=1'));
  jar.set('trends_challenge', '', { ...options(), maxAge: 0 });
  jar.set('trends_setup', proof, options());
  redirect(stepUrl(purpose, 'step=password'));
}

export async function setPassword(purpose: PasswordPurpose, form: FormData) {
  const password = String(form.get('password') ?? '');
  if (!validPassword(password)) redirect(stepUrl(purpose, 'step=password&error=1'));
  const jar = await cookies();
  const token = await saveVerifiedPassword(jar.get('trends_setup')?.value ?? '', password, purpose);
  jar.set('trends_setup', '', { ...options(), maxAge: 0 });
  if (!token) redirect(stepUrl(purpose, 'expired=1'));
  await setStaffSession(token);
  redirect('/');
}

export async function passwordLogin(form: FormData) {
  const token = await signInWithPassword(String(form.get('phone') ?? ''), String(form.get('password') ?? ''));
  if (!token) redirect('/?notice=badPassword');
  await setStaffSession(token);
  redirect('/');
}
