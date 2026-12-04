import { checkMobileScreen } from '../support/mobile-accessibility';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { devices, expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with {type:'json'};
import es from '../../src/i18n/es.json' with {type:'json'};
import { submitOffice } from '../../src/server/commands/office';
import { database } from '../../src/server/db';
import { digest } from '../../src/server/session';
import { fixture, removeFixture, staffSession } from '../support/trial';

test.use({...devices['Pixel 7'],viewport:{width:320,height:700}});
const inbox = (to:string) => '.runtime/sign-in-inbox/'+digest(to)+'.json';
for (const locale of ['en','es'] as const) {
  test('customer signs in by verified text and email in '+locale, async ({page,context}) => {
    expect(process.env.SIGN_IN_SIMULATED).toBe('1');
    const t = locale === 'en' ? en : es;
    const db = database();
    const accountId = randomUUID();
    const email = accountId+'@example.test';
    const phone = locale === 'es' ? '+16615550167' : '+16615550166';
    const intakeEmail = 'intake-'+email;
    const shop = await fixture();
    try {
      await db.customerAccount.create({data:{id:accountId,verifiedEmail:email,emailVerifiedAt:new Date(),verifiedPhone:phone,phoneVerifiedAt:new Date()}});
      const form = new FormData();
      for (const [key,value] of Object.entries({name:'Private intake name',phone,email:intakeEmail,vin:'1HGCM82633A004352',commandKey:randomUUID()})) form.set(key,value);
      expect(await submitOffice(await staffSession(shop.shopId+'-mara'),'intake',form)).toEqual({number:2143});
      await page.goto('/');
      await page.getByRole('link',{name:en.customerLogin}).click();
      if (locale === 'es') await page.getByRole('link',{name:'Español'}).click();
      for (const to of [intakeEmail,phone,email]) {
        const isPhone = to === phone;
        await page.getByRole('radio',{name:isPhone ? t.phoneMethod : t.emailMethod,exact:true}).check();
        await page.getByRole('textbox',{name:isPhone ? t.phone : t.loginEmail}).fill(to);
        await page.getByRole('button',{name:t.sendCode}).click();
        await expect(page.getByText(t.codePrompt)).toBeVisible();
        if (to === intakeEmail) {
          await expect(readFile(inbox(to))).rejects.toMatchObject({code:'ENOENT'});
          await page.getByRole('link',{name:t.requestAgain}).click();
          continue;
        }
        // The web action acknowledges the request before the provider has accepted the code.
        await expect.poll(()=>db.customerChallenge.count({where:{accountId,channel:isPhone ? 'phone' : 'email',
          providerId:{not:null}}})).toBe(1);
        const receipt = JSON.parse(await readFile(inbox(to),'utf8'));
        expect(receipt).toMatchObject({to,body:t.codeBody.replace('{code}',receipt.code)});
        if (!isPhone) expect(receipt.subject).toBe(t.codeSubject);
        await page.getByLabel(t.sixDigitCode).fill(receipt.code);
        await page.getByRole('button',{name:t.confirmCode}).click();
        await expect(page.getByRole('heading',{name:t.yourRepairs})).toBeVisible();
        await expect(page.getByText(t.noLinkedRepairs)).toBeVisible();
        if (isPhone) await checkMobileScreen(page, locale, 'signed-in customer');
        await expect(page.getByText(/Private intake name|1HGCM82633A004352|RO-2143/)).toHaveCount(0);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
        const cookie = (await context.cookies()).find(c=>c.name==='trends_customer')!;
        expect(cookie).toMatchObject({httpOnly:true,path:'/tracker'});
        const session = await db.customerSession.findUniqueOrThrow({where:{digest:digest(cookie.value)}});
        expect(session).toMatchObject({accountId,channel:isPhone ? 'phone' : 'email'});
        await page.goto('/');
        await expect(page.getByRole('heading',{name:en.signIn})).toBeVisible();
        await page.goto('/tracker?lang='+locale);
        await page.getByRole('button',{name:t.signOut}).click();
        await expect(page.getByRole('heading',{name:t.customerLogin})).toBeVisible();
        expect((await db.customerSession.findUniqueOrThrow({where:{digest:session.digest}})).revokedAt).toBeTruthy();
      }
    } finally {
      for (const to of [email,phone,intakeEmail]) await rm(inbox(to),{force:true});
      await db.customerAccount.deleteMany({where:{id:accountId}});
      await removeFixture(shop.shopId);
    }
  });
}
