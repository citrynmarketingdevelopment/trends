import { checkMobileScreen } from '../support/mobile-accessibility';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { devices, expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { database } from '../../src/server/db';
import { digest, issueTrialCode } from '../../src/server/session';
import { hashPassword } from '../../src/server/password';
import { fixture, removeFixture } from '../support/trial';

const mobile = { ...devices['Pixel 7'], viewport:{width:320,height:700} };
test.use(mobile);
for (const locale of ['en','es'] as const) {
  test('manager approves a replacement phone and the employee regains access in '+locale,async ({page,browser,baseURL}) => {
    expect(process.env.SIGN_IN_SIMULATED).toBe('1');
    const t = locale === 'es' ? es : en;
    const db = database();
    const shop = await fixture();
    const manager = shop.shopId+'-mara';
    const oldPhone = '+16615550173';
    const newPhone = '+16615550174';
    const oldPassword = 'original fictional passphrase';
    const newPassword = 'replacement fictional passphrase';
    const inbox = '.runtime/sign-in-inbox/'+digest(newPhone)+'.json';
    const lost = await browser.newContext({...mobile,baseURL});
    const replacement = await browser.newContext({...mobile,baseURL});
    try {
      await db.staff.updateMany({where:{id:{in:[manager,shop.ava]}},data:{locale}});
      await db.staffEnrollment.create({data:{staffId:shop.ava,shopId:shop.shopId,actorId:manager,
        phone:oldPhone,phoneVerifiedAt:new Date(),commandKey:randomUUID(),fingerprint:'fixture',password:{create:{hash:await hashPassword(oldPassword)}}}});
      const old = await lost.newPage();
      await old.goto('/');
      await old.getByLabel(en.phone).fill(oldPhone);
      await old.getByLabel(en.password,{exact:true}).fill(oldPassword);
      await old.getByRole('button',{name:en.enter,exact:true}).click();
      await expect(old.getByRole('heading',{name:t.queue})).toBeVisible();

      await page.goto('/');
      await page.getByText(en.trialAccess).click();
      await page.getByLabel(en.code).fill(await issueTrialCode(manager));
      await page.locator('details').getByRole('button',{name:en.enter,exact:true}).click();
      await page.getByRole('link',{name:t.lostPhone}).click();
      await page.getByLabel(t.staffName).selectOption(shop.ava);
      await page.getByLabel(t.replacementPhone).fill(newPhone);
      await page.getByLabel(t.recoveryIdentity).check();
      await checkMobileScreen(page, locale, 'manager lost-phone approval');
      await page.getByRole('button',{name:t.approveLostPhone}).click();
      await expect(page.getByRole('status')).toHaveText(t.recoveryApproved);
      await old.reload();
      await expect(old.getByRole('heading',{name:t.signIn})).toBeVisible();

      const fresh = await replacement.newPage();
      await fresh.goto('/');
      if (locale === 'es') await fresh.getByRole('button',{name:'Español'}).click();
      await fresh.getByRole('link',{name:t.forgotPassword}).click();
      await fresh.getByLabel(t.phone).fill(newPhone);
      await fresh.getByRole('button',{name:t.textCode}).click();
      await expect(fresh.getByText(t.resetPrompt)).toBeVisible();
      const message = JSON.parse(await readFile(inbox,'utf8'));
      expect(message).toMatchObject({to:newPhone, providerId:expect.stringMatching(/^[a-f0-9]{24}$/), body:t.codeBody.replace('{code}',message.code)});
      await fresh.getByLabel(t.sixDigitCode).fill(message.code);
      await fresh.getByRole('button',{name:t.confirmCode}).click();
      await fresh.getByLabel(t.newPassword).fill(newPassword);
      await fresh.getByRole('button',{name:t.savePassword}).click();
      await expect(fresh.getByText('Ava West',{exact:true})).toBeVisible();
      await fresh.getByRole('button',{name:t.signOut}).click();
      await fresh.getByLabel(t.phone).fill(newPhone);
      await fresh.getByLabel(t.password,{exact:true}).fill(newPassword);
      await fresh.getByRole('button',{name:t.enter,exact:true}).click();
      await expect(fresh.getByRole('heading',{name:t.queue})).toBeVisible();
      expect(await db.staffPhoneRecovery.count({where:{staffId:shop.ava,managerId:manager,completedAt:{not:null}}})).toBe(1);
    } finally {
      await lost.close(); await replacement.close(); await rm(inbox,{force:true}); await removeFixture(shop.shopId);
    }
  });
}
