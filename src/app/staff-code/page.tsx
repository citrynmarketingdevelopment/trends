import { getTranslations } from 'next-intl/server';
import { requestCode, confirmCode, setPassword } from './actions';

export default async function StaffSetup({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const t = await getTranslations();
  const query = await searchParams;
  const purpose = query.purpose === 'reset' ? 'reset' : 'setup';
  const reset = purpose === 'reset';
  return <main className="shop-shell desk-shell">
    <a className="shop-link" href="/">{t('signIn')}</a>
    <h1>{t(reset ? 'resetPassword' : 'activateAccount')}</h1>
    {query.step === 'password' ? <form className="shop-login" action={setPassword.bind(null, purpose)}>
      <label className="tr-field">{t('newPassword')}<input className="tr-control" type="password" name="password" autoComplete="new-password"
        required aria-invalid={Boolean(query.error)} aria-describedby="length" /></label>
      <p id="length" role={query.error ? 'alert' : undefined}>{t('passwordLength')}</p>
      <button className="tr-button tr-button--primary">{t('savePassword')}</button>
    </form> : query.step === 'check' ? <form className="shop-login" action={confirmCode.bind(null, purpose)}>
      <p>{t(reset ? 'resetPrompt' : 'setupPrompt')}</p>
      <label className="tr-field">{t('sixDigitCode')}<input className="tr-control" name="code" autoComplete="one-time-code" inputMode="numeric"
        pattern="[0-9]{6}" maxLength={6} required aria-invalid={Boolean(query.error)} aria-describedby={query.error ? 'code-error' : undefined} /></label>
      {query.error && <p role="alert" id="code-error">{t('badCode')}</p>}
      <button className="tr-button tr-button--primary">{t('confirmCode')}</button>
      <a className="shop-link" href={reset ? '/staff-code?purpose=reset' : '/staff-code'}>{t('requestAgain')}</a>
    </form> : <form className="shop-login" action={requestCode.bind(null, purpose)}>
      {query.expired && <p role="alert">{t(reset ? 'resetExpired' : 'setupExpired')}</p>}
      <label className="tr-field">{t('phone')}<input className="tr-control" type="tel" name="phone" required maxLength={32} autoComplete="tel" /></label>
      <button className="tr-button tr-button--primary">{t('textCode')}</button>
    </form>}
  </main>;
}
