import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { devices, expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { database } from '../../src/server/db';
import { digest } from '../../src/server/session';
import { hashPassword } from '../../src/server/password';
import { fixture, removeFixture } from '../support/trial';

const mobile = { ...devices['Pixel 7'], viewport: { width: 320, height: 700 } };
test.use(mobile);

for (const locale of ['en','es'] as const) {
  test('expired and used reset codes fail; a fresh code replaces the password in ' + locale, async ({ page, context, browser, baseURL }) => {
    expect(process.env.SIGN_IN_SIMULATED).toBe('1');
    const db = database();
    const shop = await fixture();
    const phone = locale === 'en' ? '+16615550151' : '+16615550152';
    const original = 'original synthetic passphrase';
    const replacement = 'replacement synthetic passphrase';
    const t = locale === 'en' ? en : es;
    const inbox = '.runtime/sign-in-inbox/' + digest(phone) + '.json';
    const previous = await browser.newContext({ ...mobile, baseURL });
    try {
      await db.staffEnrollment.create({ data: { staffId:shop.ava, shopId:shop.shopId, actorId:shop.shopId+'-mara',
        commandKey:randomUUID(), fingerprint:'fixture', phone, phoneVerifiedAt:new Date(),
        password:{ create:{ hash:await hashPassword(original) } } } });
      await db.staff.update({where:{id:shop.ava}, data:{locale}});
      const previousPage = await previous.newPage();
      await previousPage.goto('/');
      await previousPage.getByLabel(en.phone).fill(phone);
      await previousPage.getByLabel(en.password,{exact:true}).fill(original);
      await previousPage.getByRole('button',{name:en.enter,exact:true}).click();
      await expect(previousPage.getByRole('heading',{name:t.queue})).toBeVisible();

      await page.goto('/');
      if (locale === 'es') await page.getByRole('button',{name:'Español'}).click();
      await page.getByRole('link',{name:t.forgotPassword}).click();
      const request = async () => {
        await expect(page.getByRole('heading',{name:t.resetPassword})).toBeVisible();
        await page.getByLabel(t.phone).fill(phone);
        await page.getByRole('button',{name:t.textCode}).click();
        await expect(page.getByText(t.resetPrompt)).toBeVisible();
        const message = JSON.parse(await readFile(inbox,'utf8'));
        await rm(inbox);
        expect(message).toMatchObject({to:phone, providerId:expect.stringMatching(/^[a-f0-9]{24}$/), body:t.codeBody.replace('{code}',message.code)});
        return String(message.code);
      };
      const enter = async (code:string) => {
        await page.getByLabel(t.sixDigitCode).fill(code);
        await page.getByRole('button',{name:t.confirmCode}).click();
      };
      const expired = await request();
      // Advance only this fixture's database timestamps past expiry and resend limits.
      await db.staffSignInChallenge.updateMany({where:{staffId:shop.ava},data:{expiresAt:new Date(0),createdAt:new Date(0)}});
      await enter(expired);
      await expect(page.locator('form [role=alert]')).toHaveText(t.badCode);
      await page.getByRole('link',{name:t.requestAgain}).click();
      const fresh = await request();
      const challengeCookie = (await context.cookies()).find(c => c.name === 'trends_challenge')!;
      await enter(fresh);
      await page.getByLabel(t.newPassword).fill(replacement);
      await page.getByRole('button',{name:t.savePassword}).click();
      await expect(page.getByRole('heading',{name:t.queue})).toBeVisible();
      await previousPage.reload();
      await expect(previousPage.getByRole('heading',{name:t.signIn})).toBeVisible();
      await page.getByRole('button',{name:t.signOut}).click();
      await context.addCookies([challengeCookie]);
      await page.goto('/staff-code?step=check&purpose=reset');
      await enter(fresh);
      await expect(page.locator('form [role=alert]')).toHaveText(t.badCode);
      await page.goto('/');
      for (const password of [original,replacement]) {
        await page.getByLabel(t.phone).fill(phone);
        await page.getByLabel(t.password,{exact:true}).fill(password);
        await page.getByRole('button',{name:t.enter,exact:true}).click();
        if (password === original) await expect(page.getByRole('status')).toHaveText(t.badPassword);
      }
      await expect(page.getByText('Ava West',{exact:true})).toBeVisible();
    } finally {
      await previous.close();
      await rm(inbox,{force:true});
      await removeFixture(shop.shopId);
    }
  });
}
