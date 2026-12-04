import { checkMobileScreen } from '../support/mobile-accessibility';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { devices, expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { consentScript, consentVersion, inviteText } from '../../src/i18n/intake-consent';
import { database } from '../../src/server/db';
import { issueTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';

test.use({ ...devices['Pixel 7'], viewport:{width:320,height:700} });
const inbox = (orderId:string) => join('.runtime','tracker-inbox',orderId+'.json');

for (const locale of ['en','es'] as const) {
  test('only the consenting repair receives a tracker invitation in ' + locale, async ({page,browser}) => {
    const shop = await fixture();
    const db = database();
    const managerId = shop.shopId + '-mara';
    const phone = locale === 'es' ? '+16615550172' : '+16615550171';
    const scriptLanguage = locale === 'es' ? 'en' : 'es';
    const t = locale === 'es' ? es : en;
    const orderIds:string[] = [];
    const customer = await browser.newContext({...devices['Pixel 7'], viewport: {width: 320, height: 700}});
    try {
      await db.staff.update({where:{id:managerId},data:{locale}});
      await page.goto('/');
      await page.getByText('Demo staff access').click();
      await page.getByLabel('One-time staff code').fill(await issueTrialCode(managerId));
      await page.locator('details').getByRole('button',{name:'Sign in',exact:true}).tap();
      await page.getByRole('link',{name:t.intake}).tap();
      for (const [index, answer] of ['no','','yes'].entries()) {
        if (index) await page.getByRole('button',{name:t.anotherVehicle}).tap();
        await expect(page.locator('html')).toHaveAttribute('lang',locale);
        await page.getByLabel(t.vin,{exact:true}).fill('1HGCM82633A00435'+index);
        await page.getByLabel(t.customerName).fill('María León');
        await page.getByLabel(t.phone).fill(phone);
        if (answer) {
          await page.getByText(t.smsPermission,{exact:true}).tap();
          await page.getByLabel(t.scriptLanguage).selectOption(scriptLanguage);
          await expect(page.getByText(consentScript[scriptLanguage],{exact:true})).toBeVisible();
          await page.getByLabel(t.customerResponse).selectOption(answer);
          await page.getByLabel(t.smsRespondent).fill('Ana Ruiz');
          if (answer === 'yes') await checkMobileScreen(page, locale, 'intake with SMS consent');
        }
        // Leave English unspecified to exercise the default. The script and recipient locale are independent.
        if (answer === 'yes' && locale === 'es') {
          await page.getByText(t.optionalDetails,{exact:true}).tap();
          await page.getByLabel(t.preferredLanguage).selectOption(locale);
        }
        await page.getByRole('button',{name:t.saveIntake}).tap();
        await expect(page.getByRole('status')).toHaveText(t.checkedIn.replace('{number}',String(2143+index)));
        const intake = await db.intakeRecord.findFirstOrThrow({where:{shopId:shop.shopId,order:{number:2143+index}}});
        expect(intake).toMatchObject({actorId:managerId, phone, createdAt:expect.any(Date),
          smsGranted:answer ? answer === 'yes' : null, smsRespondent:answer ? 'Ana Ruiz' : null,
          smsScriptLanguage:answer ? scriptLanguage : null, smsScriptVersion:answer ? consentVersion : null,
          smsScriptText:answer ? consentScript[scriptLanguage] : null});
        orderIds.push(intake.orderId);
      }
      const grantedId = orderIds[2];
      await expect.poll(() => db.trackerInvite.count({where:{orderId:grantedId,sentAt:{not:null}}}),{timeout:15_000}).toBe(1);
      const receipt = JSON.parse(await readFile(inbox(grantedId),'utf8'));
      const url = new URL(receipt.body.match(/https?:\/\/\S+/)[0]);
      expect(url.origin).toBe(new URL(page.url()).origin);
      expect(url.pathname).toBe('/tracker/invite');
      expect(url.searchParams.get('lang')).toBe(locale);
      const sent = await db.trackerInvite.findUniqueOrThrow({where:{orderId:grantedId}});
      expect(sent.providerId).toMatch(/^[a-f0-9]{24}$/);
      expect(receipt).toEqual({id:grantedId,to:phone,providerId:sent.providerId,body:inviteText[locale].replace('{link}',url.href)});
      const guest = await customer.newPage();
      await guest.goto(url.href);
      await expect(guest.getByRole('status')).toHaveText(t.inviteRecognized);
      await checkMobileScreen(guest, locale, 'recognized tracker invitation');
      await db.trackerInvite.update({where:{orderId:grantedId},data:{expiresAt:new Date(Date.now()-1000)}});
      await guest.reload();
      await expect(guest.getByRole('status')).toHaveText(t.inviteUnavailable);
      await checkMobileScreen(guest, locale, 'expired tracker invitation');
      const ineligible = orderIds.slice(0,2);
      expect(await db.trackerInvite.count({where:{orderId:{in:ineligible}}})).toBe(0);
      for (const orderId of ineligible) await expect(readFile(inbox(orderId))).rejects.toMatchObject({code:'ENOENT'});
    } finally {
      await customer.close();
      for (const orderId of orderIds) await rm(inbox(orderId),{force:true});
      await removeFixture(shop.shopId);
    }
  });
}
