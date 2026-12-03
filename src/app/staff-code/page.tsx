import { getTranslations } from 'next-intl/server';
import { database } from '../../server/db';
import { sessionStaff } from '../../server/session';
import { currentSessionDigest } from '../../server/web-session';
import { requestCode, confirmCode } from './actions';

export default async function StaffCodePage({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const t = await getTranslations();
  const query = await searchParams;
  const staff = await sessionStaff(database(), await currentSessionDigest());
  const enrollment = staff && await database().staffEnrollment.findUnique({ where:{ staffId:staff.id } });
  const checking = query.step === 'check';
  const email = query.channel === 'email';
  return <main className="shop-shell desk-shell">
    <a className="shop-link" href="/">{t(staff ? 'queue' : 'signIn')}</a>
    <h1>{t(staff ? 'verifyContact' : 'useStaffCode')}</h1>
    {query.verified && staff && <p role="status">{t('verifiedContact')}</p>}
    {checking ? <form className="shop-login" action={confirmCode}>
      <p>{t('codePrompt')}</p>
      <label className="tr-field">{t('sixDigitCode')}<input className="tr-control" name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
      {query.error && <p role="alert">{t('badCode')}</p>}
      <button className="tr-button tr-button--primary">{t('confirmCode')}</button>
      <a className="shop-link" href="/staff-code">{t('requestAgain')}</a>
    </form> : staff && !enrollment ? <p>{t('needEnrollment')}</p> : <form className="shop-login" action={requestCode}>
      <input type="hidden" name="channel" value={email ? 'email' : 'phone'} />
      {staff ? <p>{email ? enrollment?.email : enrollment?.phone}</p> : <label className="tr-field">{t(email ? 'loginEmail' : 'phone')}
        <input className="tr-control" type={email ? 'email' : 'tel'} name="identifier" required maxLength={email ? 254 : 32} autoComplete={email ? 'email' : 'tel'} /></label>}
      <button className="tr-button tr-button--primary" disabled={Boolean(staff && email && !enrollment?.email)}>{t(email ? 'emailCode' : 'textCode')}</button>
      {(!staff || enrollment?.email) && <a className="shop-link" href={email ? '/staff-code' : '/staff-code?channel=email'}>{t(email ? 'usePhone' : 'useEmail')}</a>}
    </form>}
  </main>;
}
