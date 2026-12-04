import { checkMobileScreen } from '../support/mobile-accessibility';
import { devices, expect, test } from '@playwright/test';
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';

test.use({ ...devices['Pixel 7'], viewport: { width: 320, height: 640 } });

test('a Paint employee can read and confirm the destination at 320px in either language', async ({ page }) => {
  const data = await fixture();
  try {
    await page.goto('/');
    await page.getByText('Demo staff access').click();
    await page.getByLabel('One-time staff code').fill(await issueTrialCode(data.ava));
    await page.locator('details').getByRole('button', { name: 'Sign in', exact: true }).tap();

    for (const [destination, confirmation] of [
      ['Send to Detail?', 'Confirm handoff'],
      ['¿Pasar a Detallado?', 'Confirmar traspaso'],
    ]) {
      const handoff = page.locator('article summary');
      await handoff.tap();
      await expect(page.getByText(destination, { exact: true })).toBeVisible();
      const button = page.getByRole('button', { name: confirmation });
      await expect(button).toBeInViewport();
      await checkMobileScreen(page, confirmation === 'Confirm handoff' ? 'en' : 'es', 'expanded handoff');
      const area = await button.boundingBox();
      expect(area?.height).toBeGreaterThanOrEqual(44);
      expect(area?.width).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      if (confirmation === 'Confirm handoff') {
        await handoff.tap();
        await page.getByRole('button', { name: 'Español' }).tap();
        await expect(page.getByRole('heading', { name: 'Pintura' })).toBeVisible();
      }
    }
  } finally {
    await removeFixture(data.shopId);
    await database().$disconnect();
  }
});
