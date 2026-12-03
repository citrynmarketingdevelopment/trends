'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { database } from '../server/db';
import { digest, redeemTrialCode, sessionCookie, sessionStaff } from '../server/session';
import { currentSessionDigest, secureCookie } from '../server/web-session';
import { parseStageInput } from '../server/commands/stage-input';
import { transitionStage } from '../server/commands/transition-stage';

export async function signIn(form: FormData) {
  const code = form.get('code');
  const secure = secureCookie();
  const token = typeof code === 'string' && await redeemTrialCode(code.trim());
  if (!token) redirect('/?notice=badCode');
  const jar = await cookies();
  const staff = await sessionStaff(database(), digest(token));
  const options = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure, maxAge: 400 * 86400 };
  jar.set(sessionCookie, token, options);
  jar.set('trends_locale', staff?.locale === 'es' ? 'es' : 'en', options);
  redirect('/');
}

export async function signOut() {
  await database().staffSession.updateMany({ where: { digest: await currentSessionDigest(), revokedAt: null }, data: { revokedAt: new Date() } });
  (await cookies()).delete(sessionCookie);
  redirect('/');
}

export async function changeLanguage() {
  const jar = await cookies();
  const locale = jar.get('trends_locale')?.value === 'es' ? 'en' : 'es';
  const staff = await sessionStaff(database(), await currentSessionDigest());
  if (staff) await database().staff.update({ where: { id: staff.id }, data: { locale } });
  jar.set('trends_locale', locale, { httpOnly: true, sameSite: 'lax', secure: secureCookie(), path: '/' });
  redirect('/');
}

export async function updateStage(form: FormData) {
  const input = parseStageInput(form);
  if (!input) redirect('/?notice=invalid');
  const result = await transitionStage(await currentSessionDigest(), input);
  revalidatePath('/');
  const query = new URLSearchParams({ notice: result.status });
  if ('receipt' in result) query.set('receipt', result.receipt.id);
  redirect('/?' + query);
}
