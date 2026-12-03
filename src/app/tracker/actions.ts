'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { randomUUID } from 'node:crypto';
import { customerSessionSeconds, endCustomerSession, requestCustomerCode, verifyCustomerCode } from '../../server/commands/customer-sign-in';
import { secureCookie } from '../../server/web-session';

const options = () => ({ httpOnly:true, secure:secureCookie(), sameSite:'lax' as const, path:'/tracker' });
const language = (lang:string) => lang === 'es' ? 'es' : 'en';

export async function requestTrackerCode(lang:string, form:FormData) {
  const locale = language(lang);
  const id = randomUUID();
  const channel = String(form.get('channel'));
  const identifier = String(form.get('identifier') ?? '');
  // Everyone sees the code prompt before account lookup or provider latency can reveal eligibility.
  after(async () => { await requestCustomerCode(channel,identifier,locale,id); });
  (await cookies()).set('trends_customer_challenge',id,{...options(),maxAge:600});
  redirect('/tracker?lang='+locale+'&step=check');
}

export async function confirmTrackerCode(lang:string, form:FormData) {
  const locale = language(lang);
  const jar = await cookies();
  const token = await verifyCustomerCode(jar.get('trends_customer_challenge')?.value ?? '',String(form.get('code') ?? ''));
  if (!token) redirect('/tracker?lang='+locale+'&step=check&error=1');
  jar.set('trends_customer_challenge','',{...options(),maxAge:0});
  jar.set('trends_customer',token,{...options(),maxAge:customerSessionSeconds});
  redirect('/tracker?lang='+locale);
}

export async function trackerSignOut(lang:string) {
  const jar = await cookies();
  await endCustomerSession(jar.get('trends_customer')?.value ?? '');
  jar.set('trends_customer','',{...options(),maxAge:0});
  jar.set('trends_customer_challenge','',{...options(),maxAge:0});
  redirect('/tracker?lang='+language(lang));
}
