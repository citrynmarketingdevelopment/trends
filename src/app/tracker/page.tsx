import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { SignInFields } from '../../components/identity-fields';
import en from '../../i18n/en.json';
import es from '../../i18n/es.json';
import { currentCustomer } from '../../server/commands/customer-sign-in';
import { confirmTrackerCode, requestTrackerCode, trackerSignOut } from './actions';

export default async function Tracker({searchParams}:{searchParams:Promise<{lang?:string;step?:string;error?:string}>}) {
  const query = await searchParams;
  const locale = await getLocale();
  const t = locale === 'es' ? es : en;
  const account = await currentCustomer((await cookies()).get('trends_customer')?.value ?? '');
  const checking = !account && query.step === 'check';
  const alternateLocale = locale === 'en' ? 'es' : 'en';
  const labels = {phone:t.phone,loginEmail:t.loginEmail,requiredField:t.requiredField,
    signInWith:t.signInWith,phoneMethod:t.phoneMethod,emailMethod:t.emailMethod};
  return <main className="shop-shell desk-shell" lang={locale}>
    <a className="shop-link" href={'/tracker?lang='+alternateLocale+(checking ? '&step=check' : '')} lang={alternateLocale}>{t.language}</a>
    <h1>{account ? t.yourRepairs : t.customerLogin}</h1>
    {account ? <>
      <p>{t.noLinkedRepairs}</p>
      <form action={trackerSignOut.bind(null,locale)}><button className="shop-link">{t.signOut}</button></form>
    </> : checking ? <form className="shop-login" action={confirmTrackerCode.bind(null,locale)}>
      <p>{t.codePrompt}</p>
      <label className="tr-field">{t.sixDigitCode}<input className="tr-control" name="code" autoComplete="one-time-code"
        inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required
        aria-invalid={Boolean(query.error)} aria-describedby={query.error ? 'code-error' : undefined} /></label>
      {query.error && <p role="alert" id="code-error">{t.badCode}</p>}
      <button className="tr-button tr-button--primary">{t.confirmCode}</button>
      <a className="shop-link" href={'/tracker?lang='+locale}>{t.requestAgain}</a>
    </form> : <form className="shop-login" action={requestTrackerCode.bind(null,locale)}>
      <SignInFields idPrefix="customer-login" labels={labels}/>
      <button className="tr-button tr-button--primary">{t.sendCode}</button>
    </form>}
  </main>;
}
