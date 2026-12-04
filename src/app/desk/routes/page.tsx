import { randomUUID } from 'node:crypto';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound, redirect } from 'next/navigation';
import { database } from '../../../server/db';
import { sessionStaff } from '../../../server/session';
import { currentSessionDigest } from '../../../server/web-session';
import { PresetEditor, RouteAssignment, type Preset } from './route-forms';

const path = '/desk/routes';
export async function generateMetadata() {
  const t = await getTranslations();
  return {title: t('vehicleRoutes') + ' · Trends Collision Center'};
}

type Query = {edit?: string; create?: string; assign?: string; order?: string; notice?: string};
export default async function RoutesPage({searchParams}: {searchParams: Promise<Query>}) {
  const db = database();
  const actor = await sessionStaff(db, await currentSessionDigest());
  if (!actor || !(actor.canManageRoutes || actor.canIntake)) redirect('/?notice=denied');
  const {shopId} = actor;
  const [q, t, locale] = await Promise.all([searchParams, getTranslations(), getLocale()]);
  if (Object.values(q).some(value => typeof value !== 'string')) notFound();
  const deptName = (d: {nameEn: string; nameEs: string}) => locale === 'es' ? d.nameEs : d.nameEn;
  const back = <a className="shop-link" href={path}>{t('vehicleRoutes')}</a>;
  if (q.order) {
    const route = await db.orderRoute.findFirst({where: {shopId, orderId: q.order}, orderBy: {revision: 'desc'},
      include: {source: true, order: {include: {visits: {include: {department: true}}}}}});
    if (!route) notFound();
    const visits = new Map(route.order.visits.map(v => [v.id, v.department]));
    return <main className="shop-shell desk-shell">{back}<h1>RO-{route.order.number}</h1>
      {q.notice === 'assigned' && <p role="status">{t('routeAssigned')}</p>}
      <p>{route.source.name} · {t('routeVersion', {number: route.presetVersion})}</p>
      <ol aria-label={t('vehicleRoutes')}>{route.visitIds.map(id => <li key={id}>{deptName(visits.get(id)!)}</li>)}</ol>
    </main>;
  }
  const presets = await db.$queryRaw<Preset[]>`SELECT DISTINCT ON ("presetId") "presetId", version, name, "departmentIds"
    FROM "RoutePresetVersion" WHERE "shopId"=${shopId} ORDER BY "presetId", version DESC`;
  presets.sort((a,b) => a.name.localeCompare(b.name, locale));
  if (q.create || q.edit || q.assign) {
    const departments = (await db.department.findMany({where: {shopId}}))
      .map(d => ({id: d.id, name: deptName(d)})).sort((a,b) => a.name.localeCompare(b.name, locale));
    if (q.assign) {
      const number = Number(q.assign);
      if (!/^[1-9]\d*$/.test(q.assign) || number > 2147483647) notFound();
      const order = await db.repairOrder.findFirst({where: {number, shopId, lifecycle: 'AWAITING_WORKFLOW'}});
      if (!order) notFound();
      return <main className="shop-shell desk-shell">{back}<h1>RO-{order.number}</h1><p>{order.vehicle}</p>
        {presets.length ? <NextIntlClientProvider><RouteAssignment orderId={order.id} expectedVersion={order.version}
          commandKey={randomUUID()} presets={presets} departments={departments}/></NextIntlClientProvider> : <p>{t('noPresets')}</p>}
      </main>;
    }
    if (!actor.canManageRoutes) redirect('/?notice=denied');
    const preset = q.edit ? presets.find(p => p.presetId === q.edit) : {presetId: randomUUID(), version: 0, name: '', departmentIds: []};
    if (!preset) notFound();
    return <main className="shop-shell desk-shell">{back}<h1>{t(q.edit ? 'editPreset' : 'newPreset')}</h1>
      <NextIntlClientProvider><PresetEditor preset={preset} departments={departments} commandKey={randomUUID()}/></NextIntlClientProvider>
    </main>;
  }
  const [waiting, assigned] = await Promise.all([
    db.repairOrder.findMany({where: {shopId, lifecycle: 'AWAITING_WORKFLOW'}, orderBy: {number: 'asc'}}),
    db.orderRoute.findMany({where: {shopId, revision: 1}, include: {order: true}, orderBy: {order: {number: 'desc'}}}),
  ]);
  return <main className="shop-shell desk-shell"><a className="shop-link" href="/">{t('queue')}</a><h1>{t('vehicleRoutes')}</h1>
    {q.notice === 'saved' && <p role="status">{t('presetPublished')}</p>}
    <section><h2>{t('waitingForRoute')}</h2>{waiting.length ? <ul>{waiting.map(o =>
      <li key={o.id}><a className="shop-link" href={path+'?assign='+o.number}>RO-{o.number} · {o.vehicle}</a></li>)}</ul> : <p>{t('noWaitingRoutes')}</p>}</section>
    {actor.canManageRoutes && <section><h2>{t('routePresets')}</h2>
      <a className="tr-button" href={path+'?create=1'}>{t('newPreset')}</a>
      <ul>{presets.map(p => <li key={p.presetId}><a className="shop-link" href={path+'?edit='+p.presetId}>
        {p.name} · {t('routeVersion', {number: p.version})}</a></li>)}</ul></section>}
    {assigned.length > 0 && <details><summary className="shop-link">{t('assignedRoutes')}</summary><ul>{assigned.map(r =>
      <li key={r.orderId}><a className="shop-link" href={path+'?order='+encodeURIComponent(r.orderId)}>RO-{r.order.number} · {r.order.vehicle}</a></li>)}</ul></details>}
  </main>;
}
