import { getLocale } from 'next-intl/server';
import en from '../../../i18n/en.json';
import es from '../../../i18n/es.json';
import { InvitationStatus } from './invitation-status';

export default async function TrackerInvitation() {
  const locale = await getLocale();
  const text = locale === 'es' ? es : en;
  return <main className="shop-shell" lang={locale}><h1>{text.inviteTitle}</h1>
    <InvitationStatus recognized={text.inviteRecognized} unavailable={text.inviteUnavailable} />
    <a className="shop-link" href={'/tracker?lang='+locale}>{text.customerLogin}</a>
  </main>;
}
