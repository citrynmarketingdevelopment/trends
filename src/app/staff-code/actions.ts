'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { requestStaffCode, redeemStaffCode } from '../../server/commands/staff-sign-in';
import { sessionStaff } from '../../server/session';
import { database } from '../../server/db';
import { currentSessionDigest, secureCookie, setStaffSession } from '../../server/web-session';

export async function requestCode(form: FormData) {
  const channel = form.get('channel') === 'email' ? 'email' : 'phone';
  const session = await currentSessionDigest();
  const staff = await sessionStaff(database(), session);
  const identifier = staff ? (await database().staffEnrollment.findUnique({ where:{ staffId:staff.id } }))?.[channel]
    : form.get('identifier');
  const id = await requestStaffCode(channel, String(identifier ?? ''), await getLocale() === 'es' ? 'es' : 'en', staff ? session : null);
  (await cookies()).set('trends_challenge', id, { httpOnly:true, sameSite:'lax', secure:secureCookie(), path:'/staff-code', maxAge: 900 });
  redirect('/staff-code?step=check');
}

export async function confirmCode(form: FormData) {
  const jar = await cookies();
  const result = await redeemStaffCode(jar.get('trends_challenge')?.value ?? '', String(form.get('code') ?? ''), await currentSessionDigest());
  if (!result) redirect('/staff-code?step=check&error=1');
  jar.set('trends_challenge', '', { path:'/staff-code', maxAge:0, httpOnly:true, secure:secureCookie(), sameSite:'lax' });
  if (result.token) {
    await setStaffSession(result.token);
    redirect('/');
  }
  redirect('/staff-code?verified=1');
}
