import { devices, expect, test } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import en from '../../src/i18n/en.json' with { type:'json' };
import es from '../../src/i18n/es.json' with { type:'json' };
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';

test.use({ ...devices['Pixel 7'], viewport:{width:320,height:700} });
for (const locale of ['en','es'] as const) for (const channel of ['phone','email'] as const) {
  test(channel + ' codes in ' + locale + ' bind, expire and sign in once', async ({ page, context }) => {
    expect(process.env.SIGN_IN_SIMULATED).toBe('1');
    const db = database();
    const shop = await fixture();
    const t = locale === 'en' ? en : es;
    const phone = '+166155501' + (locale === 'en' ? '31' : '32');
    const email = shop.shopId + '@example.test';
    const destination = channel === 'phone' ? phone : email;
    const path = '.runtime/sign-in-inbox/' + createHash('sha256').update(destination).digest('hex') + '.json';
    const send = async () => {
      if (channel === 'email') await page.getByRole('link',{ name:t.useEmail }).click();
      await page.getByRole('button',{ name:channel === 'email' ? t.emailCode : t.textCode }).click();
      await expect(page.getByLabel(t.sixDigitCode)).toBeVisible();
      const message = JSON.parse(await readFile(path, 'utf8'));
      if (channel === 'phone') expect(message.locale).toBe(locale);
      else {
        expect(message.subject).toBe(t.codeSubject);
        expect(message.body).toBe(t.codeBody.replace('{code}',message.code));
      }
      return String(message.code);
    };
    const enterCode = async (code:string) => {
      await page.getByLabel(t.sixDigitCode).fill(code);
      await page.getByRole('button',{name:t.confirmCode}).click();
    };
    // Advance only this fixture's resend clock. Expiry and redemption still run through the real Server Actions.
    const allowResend = () => db.staffSignInChallenge.updateMany({ where:{staffId:shop.ava}, data:{createdAt:new Date(Date.now()-61_000)} });
    try {
      await db.staffEnrollment.create({ data:{ staffId:shop.ava, shopId:shop.shopId, actorId:shop.shopId+'-mara',
        commandKey:randomUUID(), fingerprint:'synthetic', phone,email } });
      await db.staff.update({ where:{id:shop.ava}, data:{locale} });
      await page.goto('/');
      await page.getByLabel(en.code).fill(await issueTrialCode(shop.ava));
      await page.getByRole('button',{name:en.enter,exact:true}).click();
      await page.getByRole('link',{name:t.verifyContact}).click();
      await enterCode(await send());
      await expect(page.getByRole('status')).toHaveText(t.verifiedContact);
      await page.goto('/');
      await page.getByRole('button',{name:t.signOut}).click();
      await allowResend();
      const request = async () => {
        await page.goto('/staff-code' + (channel === 'email' ? '?channel=email' : ''));
        await page.getByLabel(channel === 'email' ? t.loginEmail : t.phone).fill(destination);
        await page.getByRole('button',{name:channel === 'email' ? t.emailCode : t.textCode}).click();
        await expect(page.getByLabel(t.sixDigitCode)).toBeVisible();
        return JSON.parse(await readFile(path,'utf8')).code as string;
      };
      const expired = await request();
      await db.staffSignInChallenge.updateMany({ where:{staffId:shop.ava,usedAt:null}, data:{expiresAt:new Date(Date.now()-1000)} });
      await enterCode(expired);
      await expect(page.locator('form [role=alert]')).toHaveText(t.badCode);
      await allowResend();
      const valid = await request();
      const cookie = (await context.cookies()).find(c=>c.name==='trends_challenge')!;
      await enterCode(valid);
      await expect(page.getByRole('heading',{name:t.queue})).toBeVisible();
      await expect(page.getByText('Ava West',{exact:true})).toBeVisible();
      await page.getByRole('button',{name:t.signOut}).click();
      await context.addCookies([cookie]);
      await page.goto('/staff-code?step=check');
      await enterCode(valid);
      await expect(page.locator('form [role=alert]')).toHaveText(t.badCode);
      expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(2);
    } finally {
      await rm(path,{force:true});
      await removeFixture(shop.shopId);
    }
  });
}
