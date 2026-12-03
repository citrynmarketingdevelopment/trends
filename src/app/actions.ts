'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { database } from '../server/db';
import { redeemTrialCode, sessionCookie, sessionStaff } from '../server/session';
import { currentSessionDigest, secureCookie, setStaffSession } from '../server/web-session';
import { parseStageInput } from '../server/commands/stage-input';
import { transitionStage } from '../server/commands/transition-stage';

export async function signIn(form: FormData) {
  const code = form.get('code');
  const token = typeof code === 'string' && await redeemTrialCode(code.trim());
  if (!token) redirect('/?notice=badCode');
  await setStaffSession(token);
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
