import { devices, expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { database } from '../../src/server/db';
import { fixture, removeFixture } from '../support/trial';
import { setupOnPhone, testPassphrase } from '../support/phone-setup';

test.use({ ...devices['Pixel 7'], viewport:{width:320,height:700} });
for (const locale of ['en','es'] as const) {
  test('approved employee activates once and returns with a password in ' + locale, async ({page}) => {
    const db = database();
    const shop = await fixture();
    const phone = locale === 'en' ? '+16615550131' : '+16615550132';
    const t = locale === 'es' ? es : en;
    try {
      await db.staffEnrollment.create({ data: { staffId:shop.ava, shopId:shop.shopId, actorId:shop.shopId+'-mara',
        commandKey:randomUUID(), fingerprint:'fixture', phone,
        phoneVerifiedAt: locale === 'en' ? new Date() : null } });
      await db.staff.update({where:{id:shop.ava}, data:{locale}});
      await setupOnPhone(page, phone, locale);
      await page.getByRole('button',{name:t.signOut}).click();
      await page.getByLabel(t.phone).fill(phone.slice(2));
      await page.getByLabel(t.password,{exact:true}).fill('wrong synthetic password');
      await page.getByRole('button',{name:t.enter,exact:true}).click();
      await expect(page.getByRole('status')).toHaveText(t.badPassword);
      await page.getByLabel(t.phone).fill(phone);
      await page.getByLabel(t.password,{exact:true}).fill(testPassphrase);
      await page.getByRole('button',{name:t.enter,exact:true}).click();
      await expect(page.getByText('Ava West',{exact:true})).toBeVisible();
      expect(await db.staffSignInChallenge.count({where:{staffId:shop.ava}})).toBe(1);
      expect(await db.staffSession.count({where:{staffId:shop.ava}})).toBe(2);
    } finally {await removeFixture(shop.shopId);}
  });
}
