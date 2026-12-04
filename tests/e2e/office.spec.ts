import { checkMobileScreen } from '../support/mobile-accessibility';
import { devices, expect, test, type Page } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';
import { setupOnPhone } from '../support/phone-setup';

test.use({ ...devices['Pixel 7'], viewport: { width: 320, height: 700 } });

async function signIn(page: Page, staffId: string) {
  await page.goto('/');
  await page.getByText('Demo staff access').click();
  await page.getByLabel('One-time staff code').fill(await issueTrialCode(staffId));
  await page.locator('details').getByRole('button', { name: 'Sign in', exact: true }).tap();
}

for (const locale of ['en', 'es'] as const) {
  test('manager approves a desk employee who checks in a vehicle in ' + locale, async ({ page, browser }) => {
    const shop = await fixture();
    const t = locale === 'es' ? es : en;
    const desk = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 320, height: 700 },
      baseURL: process.env.APP_ORIGIN || 'http://localhost:3000' });
    try {
      const managerId = shop.shopId + '-mara';
      await database().staff.update({ where: { id: managerId }, data: { locale } });
      await signIn(page, managerId);
      await expect(page.getByRole('heading', {name: t.queue})).toBeVisible();
      await checkMobileScreen(page, locale, 'manager queue');
      await page.getByRole('link', { name: t.enroll }).tap();
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await page.getByLabel(t.staffName).fill('Ana Cruz');
      await page.getByLabel(t.phone).fill('6615550101');
      await page.getByRole('button', {name: t.approveStaff}).tap();
      await expect(page.getByRole('group', {name: t.departments})).toHaveAccessibleDescription(t.departmentError);
      await expect(page.locator('[name=department]').first()).toBeFocused();
      await page.getByLabel(locale === 'es' ? 'Pintura' : 'Paint', { exact: true }).check();
      await page.getByLabel(t.allowIntake).check();
      await page.getByText(t.optionalDetails, { exact: true }).tap();
      await page.getByLabel(t.preferredLanguage).selectOption(locale);
      await checkMobileScreen(page, locale, 'enrollment with optional fields');
      await page.getByRole('button', { name: t.approveStaff }).tap();
      await expect(page.getByRole('status')).toHaveText(t.enrolled.replace('{name}', 'Ana Cruz'));
      const approval = await database().staffEnrollment.findFirstOrThrow({ where: { shopId: shop.shopId } });
      expect(approval.actorId).toBe(managerId);

      const employee = await desk.newPage();
      await setupOnPhone(employee, approval.phone, locale);
      await expect(employee.getByRole('link', { name: t.enroll })).toHaveCount(0);
      await employee.getByRole('link', { name: t.intake }).tap();
      await expect(employee.locator('html')).toHaveAttribute('lang', locale);
      await employee.getByLabel(t.vin, { exact: true }).fill('BAD');
      await employee.getByLabel(t.customerName).fill('José Ruiz');
      await employee.getByLabel(t.phone).fill('(661) 555-0102');
      const submit = employee.getByRole('button', { name: t.saveIntake });
      expect((await submit.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      expect(await employee.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await submit.tap();
      await expect(employee.locator('form').getByRole('alert')).toHaveText(t.vinError);
      await expect(employee.getByLabel(t.vin, { exact: true })).toBeFocused();
      await checkMobileScreen(employee, locale, 'intake VIN error');
      await expect(employee.getByLabel(t.customerName)).toHaveValue('José Ruiz');
      await employee.getByLabel(t.vin, { exact: true }).fill('1hgcm82633a004352');
      await submit.tap();
      await expect(employee.getByRole('status')).toHaveText(t.checkedIn.replace('{number}', '2143'));
      await expect(employee.getByRole('status')).toBeFocused();
      await checkMobileScreen(employee, locale, 'intake receipt');
      const intake = await database().intakeRecord.findFirstOrThrow({ where: { shopId: shop.shopId }, include: { order: true } });
      expect(intake).toMatchObject({ name: 'José Ruiz', phone: '+16615550102', email: null, actorId: approval.staffId,
        order: { number: 2143, lifecycle: 'AWAITING_WORKFLOW', vin: '1HGCM82633A004352', version: 0 } });
    } finally {
      await desk.close();
      await removeFixture(shop.shopId);
    }
  });
}
