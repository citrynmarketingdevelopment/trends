import { randomUUID } from 'node:crypto';
import { getLocale, getTranslations } from 'next-intl/server';
import { database } from '../server/db';
import { sessionStaff, trialEnabled } from '../server/session';
import { currentSessionDigest } from '../server/web-session';
import { changeLanguage, signIn, signOut, updateStage } from './actions';
import { passwordLogin } from './staff-code/actions';

export const dynamic = 'force-dynamic';
const activeStates = ['QUEUED', 'IN_PROGRESS', 'ON_HOLD'] as const;
const notices = ['applied', 'replayed', 'conflict', 'denied', 'invalid', 'badCode', 'badPassword', 'clearanceRequired'] as const;
type Query = { notice?: string; receipt?: string };

export default async function QueuePage({ searchParams }: { searchParams: Promise<Query> }) {
  const [t, locale, query, sessionDigest] = await Promise.all([getTranslations(), getLocale(), searchParams, currentSessionDigest()]);
  const db = database();
  const staff = await sessionStaff(db, sessionDigest);
  const deptName = (dept: { nameEn: string; nameEs: string }) => locale === 'es' ? dept.nameEs : dept.nameEn;
  const notice = notices.find(name => name === query.notice);
  let message = notice ? t(notice) : '';
  if (staff && notice === 'applied' && typeof query.receipt === 'string') {
    const event = await db.stageEvent.findFirst({ where: { id: query.receipt, actorId: staff.id, action: 'COMPLETE' },
      include: { visit: { include: { order: true } }, resultVisit: { include: { department: true } } } });
    if (event) message = t('sent', { number: event.visit.order.number, destination: event.resultVisit ? deptName(event.resultVisit.department) : t('release') });
  }
  const memberships = staff ? await db.membership.findMany({
    where: { staffId: staff.id }, orderBy: { department: { nameEn: 'asc' } },
    include: { department: { include: { visits: {
      where: { state: { in: [...activeStates] } }, orderBy: { enteredAt: 'asc' },
      include: {
        order: { include: { visits: { orderBy: { position: 'asc' }, select: { position: true, department: true } } } },
        results: { where: { action: {in: ['ASSIGN', 'COMPLETE']}, notices: { some: { staffId: staff.id, publishedAt: { not: null } } } }, select: { id: true }, take: 1 },
      },
    } } } },
  }) : [];

  return <main className="shop-shell">
    <header className="shop-header">
      <span className="shop-brand"><img src="/brand/trends-logo.svg" width="22" height="36" alt="" />Trends Collision Center</span>
      <div className="shop-tools">
        <form action={changeLanguage}><button className="shop-link" lang={locale === 'en' ? 'es' : 'en'}>{t('language')}</button></form>
        {staff && <form action={signOut}><button className="shop-link">{t('signOut')}</button></form>}
      </div>
    </header>
    <h1>{t(staff ? 'queue' : 'signIn')}</h1>
    {message && <p role="status" className="result" data-notice={notice}>{message}</p>}
    {!staff && <form className="shop-login" action={passwordLogin}>
      <label className="tr-field">{t('phone')}<input className="tr-control" name="phone" type="tel" autoComplete="username" maxLength={32} required /></label>
      <label className="tr-field">{t('password')}<input className="tr-control" name="password" type="password" autoComplete="current-password" required /></label>
      <button className="tr-button tr-button--primary">{t('enter')}</button>
      <a className="shop-link" href="/staff-code">{t('activateAccount')}</a>
      <a className="shop-link" href="/staff-code?purpose=reset">{t('forgotPassword')}</a>
    </form>}
    {!staff && <p><a className="shop-link" href={'/tracker?lang='+locale}>{t('customerLogin')}</a></p>}
    {!staff && trialEnabled() && <details><summary className="shop-link">{t('trialAccess')}</summary><form className="shop-login" action={signIn}>
      <label className="tr-field"><span className="tr-label">{t('code')}</span><input className="tr-control" type="password" name="code" autoComplete="one-time-code" required maxLength={24} /></label>
      <button className="tr-button tr-button--primary">{t('enter')}</button>
    </form></details>}
    {staff && <p className="staff-name">{staff.name}</p>}
    {staff && (staff.canIntake || staff.canEnroll || staff.canManageRoutes) && <nav className="desk-nav">
      {staff.canIntake && <a className="tr-button" href="/desk/intake">{t('intake')}</a>}
      {(staff.canManageRoutes || staff.canIntake) && <a className="tr-button" href="/desk/routes">{t('vehicleRoutes')}</a>}
      {staff.canEnroll && <a className="tr-button" href="/desk/enroll">{t('enroll')}</a>}
      {staff.canEnroll && <a className="tr-button" href="/desk/lost-phone">{t('lostPhone')}</a>}
    </nav>}
    {memberships.map(({ department }) => <section key={department.id} aria-label={deptName(department)}>
      <h2>{deptName(department)}</h2>
      {!department.visits.length && <p>{t('empty')}</p>}
      {department.visits.map(visit => {
        const { order } = visit;
        const next = order.visits.find(row => row.position > visit.position);
        const complete = visit.state === 'IN_PROGRESS';
        const fields = <>
          <input type="hidden" name="orderId" value={order.id} />
          <input type="hidden" name="visitId" value={visit.id} />
          <input type="hidden" name="expectedVersion" value={order.version} />
          <input type="hidden" name="commandKey" value={randomUUID()} />
          <input type="hidden" name="action" value={complete ? 'COMPLETE' : 'START'} />
        </>;
        return <article className="vehicle-row" key={visit.id} data-visit={visit.id}>
          <div><h3>{order.vehicle}</h3><p>RO-{order.number} · {t(complete ? 'progress' : visit.state === 'ON_HOLD' ? 'hold' : 'queued')}</p>
            {visit.state === 'QUEUED' && visit.results.length > 0 && <small>{t('arrival')}</small>}</div>
          {complete && <details><summary className="tr-button tr-button--primary">{t('handoff')}</summary>
            <form className="vehicle-form" action={updateStage}>{fields}
              <strong>{t('destination', { department: next ? deptName(next.department) : t('release') })}</strong>
              {department.requiresPartsCheck && <label><input type="checkbox" name="officeClear" required />{t('clearParts')}</label>}
              <button className="tr-button tr-button--primary">{t('confirm')}</button>
            </form></details>}
          {visit.state === 'QUEUED' && <form action={updateStage}>{fields}<button className="tr-button">{t('start')}</button></form>}
        </article>;
      })}
    </section>)}
  </main>;
}
