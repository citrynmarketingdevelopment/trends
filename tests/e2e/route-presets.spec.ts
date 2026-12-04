import { devices, expect, test, type Page } from '@playwright/test';
import en from '../../src/i18n/en.json' with {type:'json'};
import es from '../../src/i18n/es.json' with {type:'json'};
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';
import { checkMobileScreen } from '../support/mobile-accessibility';

const mobile = {...devices['Pixel 7'], viewport: {width: 320, height: 700}};
test.use(mobile);

async function login(page: Page, staffId: string) {
  await page.goto('/');
  await page.getByText(en.trialAccess, {exact: true}).click();
  await page.getByLabel(en.code).fill(await issueTrialCode(staffId));
  await page.locator('details').getByRole('button', {name: en.enter}).tap();
}

for (const locale of ['en','es'] as const) {
  test('editing a published preset preserves the active repair in ' + locale, async ({page, browser, baseURL}) => {
    const shop = await fixture();
    const db = database();
    const t = locale === 'es' ? es : en;
    const paint = locale === 'es' ? 'Pintura' : 'Paint', detail = locale === 'es' ? 'Detallado' : 'Detail';
    const manager = shop.shopId + '-mara';
    const secondDevice = await browser.newContext({...mobile, baseURL});
    const step = (n: number) => page.getByRole('combobox', {name: t.routeStep.replace('{number}', String(n)), exact: true});
    const v1 = '1HGCM82633A004351', v2 = '1HGCM82633A004352';
    async function assign(vin: string, version: number, route: string[]) {
      await page.getByRole('link', {name: new RegExp(vin)}).tap();
      await page.getByRole('combobox', {name: t.routePreset, exact: true}).selectOption({label: 'Refinish · ' + t.routeVersion.replace('{number}', String(version))});
      await expect(page.getByRole('list', {name: t.routePreview}).getByRole('listitem')).toHaveText(route);
      if (version === 1) await checkMobileScreen(page, locale, 'vehicle route preview');
      await page.getByRole('button', {name: t.assignRoute}).tap();
      await expect(page.getByRole('status')).toHaveText(t.routeAssigned);
      await expect(page.getByRole('listitem')).toHaveText(route);
    }
    try {
      await db.staff.updateMany({where: {id: {in: [manager, shop.sam]}}, data: {locale}});
      await login(page, manager);
      for (const vin of [v1, v2]) {
        await page.getByRole('link', {name: t.intake}).tap();
        await page.getByLabel(t.vin, {exact: true}).fill(vin);
        await page.getByLabel(t.customerName).fill('Ana Ruiz');
        await page.getByLabel(t.phone).fill('6615550179');
        await page.getByRole('button', {name: t.saveIntake}).tap();
        await expect(page.getByRole('status')).toContainText('RO-');
        await expect(page.getByRole('link', {name: t.assignRoute})).toHaveAttribute('href', '/desk/routes?assign=' + (vin === v1 ? 2143 : 2144));
        await page.getByRole('link', {name: t.queue}).last().tap();
      }
      await page.getByRole('link', {name: t.vehicleRoutes}).tap();
      await page.getByRole('link', {name: t.newPreset}).tap();
      await page.getByLabel(t.presetName).fill('Refinish');
      await step(1).selectOption({label: paint});
      await page.getByRole('button', {name: t.addDepartment}).tap(); await step(2).selectOption({label: detail});
      await page.getByRole('button', {name: t.addDepartment}).tap(); await step(3).selectOption({label: paint});
      await checkMobileScreen(page, locale, 'ordered preset editor');
      await page.getByRole('button', {name: t.publishPreset}).tap();
      await expect(page.getByRole('status')).toHaveText(t.presetPublished);
      await expect(page).toHaveTitle(t.vehicleRoutes + ' · Trends Collision Center');
      await checkMobileScreen(page, locale, 'waiting repairs and published presets');
      await assign(v1, 1, [paint, detail, paint]);
      const firstRouteUrl = page.url();
      const orderId = new URL(firstRouteUrl).searchParams.get('order')!;
      await expect.poll(() => db.assignmentNotice.count({where: {staffId: shop.sam,
        event: {orderId, action: 'ASSIGN'}, publishedAt: {not: null}}}), {timeout: 15000}).toBe(1);
      const floor = await secondDevice.newPage();
      await login(floor, shop.sam);
      await expect(floor.getByRole('link', {name: t.vehicleRoutes})).toHaveCount(0);
      const car = floor.getByRole('article').filter({hasText: v1});
      await expect(car.getByText(t.arrival)).toBeVisible();
      await car.getByRole('button', {name: t.start}).tap();
      await expect(car.getByText(t.handoff, {exact: true})).toBeVisible();
      const readRepair = () => db.repairOrder.findUniqueOrThrow({where: {id: orderId}, include: {
        routes: true, visits: {orderBy: {position: 'asc'}, include: {events: {orderBy: {resultVersion: 'asc'}}}}}});
      const original = await readRepair();
      await page.getByRole('link', {name: t.vehicleRoutes}).tap();
      await page.getByRole('link', {name: /Refinish/}).tap();
      await page.getByRole('button', {name: t.removeStep.replace('{number}', '3')}).tap();
      await page.getByRole('button', {name: t.removeStep.replace('{number}', '1')}).tap();
      await page.getByRole('button', {name: t.publishPreset}).tap();
      await expect(page.getByRole('status')).toHaveText(t.presetPublished);
      await assign(v2, 2, [detail]);
      await page.goto(firstRouteUrl);
      await expect(page.getByRole('listitem')).toHaveText([paint, detail, paint]);
      await expect(page.getByText('Refinish · ' + t.routeVersion.replace('{number}', '1'))).toBeVisible();
      expect(await readRepair()).toEqual(original);
      await floor.reload();
      await expect(car.getByText(t.handoff, {exact: true})).toBeVisible();
      await expect(floor.getByRole('region', {name: detail}).getByText(v2)).toBeVisible();
    } finally {
      await secondDevice.close();
      await removeFixture(shop.shopId);
    }
  });
}
