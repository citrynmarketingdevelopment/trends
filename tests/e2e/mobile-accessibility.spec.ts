import { devices, expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with {type: 'json'};
import es from '../../src/i18n/es.json' with {type: 'json'};
import { checkMobileScreen } from '../support/mobile-accessibility';

test.use({...devices['Pixel 7'], viewport: {width: 320, height: 700}});

for (const locale of ['en', 'es'] as const) {
  const t = locale === 'es' ? es : en;
  test('mobile accessibility for staff sign-in and recovery in ' + locale, async ({page}) => {
    await page.goto('/');
    if (locale === 'es') await page.getByRole('button', {name: 'Español'}).click();
    await expect(page.getByRole('heading', {name: t.signIn})).toBeVisible();
    await checkMobileScreen(page, locale, 'staff sign-in');
    for (const [link, route] of [[t.activateAccount, '/staff-code?'], [t.forgotPassword, '/staff-code?purpose=reset&']]) {
      await page.getByRole('link', {name: link}).click();
      await expect(page.getByLabel(t.phone)).toBeVisible();
      await checkMobileScreen(page, locale, link);
      await page.goto(route + 'step=check&error=1');
      await expect(page.getByRole('main').getByRole('alert')).toHaveText(t.badCode);
      await checkMobileScreen(page, locale, link + ' code error');
      await expect.soft(page.getByLabel(t.sixDigitCode)).toHaveAccessibleDescription(t.badCode, {timeout: 1000});
      await page.goto(route + 'step=password&error=1');
      await expect(page.getByLabel(t.newPassword)).toBeVisible();
      await checkMobileScreen(page, locale, link + ' password error');
      await expect.soft(page.getByLabel(t.newPassword)).toHaveAttribute('aria-invalid', 'true', {timeout: 1000});
      await page.getByRole('link', {name: t.signIn}).click();
    }
  });

  test('tracker keyboard access and mobile display preferences in ' + locale, async ({page, context, baseURL}) => {
    // An invite can open on a shared device whose staff language is different.
    const staffLocale = locale === 'en' ? 'es' : 'en';
    await context.addCookies([{url: baseURL!, name: 'trends_locale', value: staffLocale}]);
    await page.goto('/tracker?lang=' + locale);
    await checkMobileScreen(page, locale, 'customer phone sign-in');
    const emulation = await context.newCDPSession(page);
    try {
      await emulation.send('Emulation.setPageScaleFactor', {pageScaleFactor: 2});
      expect(await page.evaluate(() => window.visualViewport?.scale)).toBeCloseTo(2);
      await emulation.send('Emulation.setPageScaleFactor', {pageScaleFactor: 1});
    } finally {
      await emulation.detach();
    }
    await page.emulateMedia({forcedColors: 'active', reducedMotion: 'reduce'});
    const switcher = page.getByRole('link', {name: t.language});
    await page.keyboard.press('Tab');
    await expect(switcher).toBeFocused();
    await expect(switcher).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', {name: t.phoneMethod})).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', {name: t.emailMethod})).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', {name: t.loginEmail})).toBeFocused();
    await page.keyboard.press('Tab');
    const send = page.getByRole('button', {name: t.sendCode});
    await expect(send).toBeFocused();
    await expect(send).toHaveCSS('outline-style', 'solid');
    await expect(send).toHaveCSS('transition-duration', '0s');
    await page.emulateMedia({forcedColors: 'none', reducedMotion: 'no-preference'});
    await checkMobileScreen(page, locale, 'customer email sign-in');
    await page.goto('/tracker?lang=' + locale + '&step=check&error=1');
    await checkMobileScreen(page, locale, 'customer code error');
    await expect.soft(page.getByLabel(t.sixDigitCode)).toHaveAccessibleDescription(t.badCode, {timeout: 1000});
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', staffLocale);
  });
}
