import { expect, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };

export const testPassphrase = 'a synthetic staging passphrase';

export async function setupOnPhone(page: Page, phone: string, locale: 'en' | 'es') {
  expect(process.env.SIGN_IN_SIMULATED).toBe('1');
  const t = locale === 'es' ? es : en;
  await page.goto('/');
  if (locale === 'es') await page.getByRole('button', {name:'Español'}).click();
  await page.getByRole('link', {name:t.activateAccount}).click();
  await page.getByLabel(t.phone).fill(phone);
  await page.getByRole('button', {name:t.textCode}).click();
  await expect(page.getByLabel(t.sixDigitCode)).toBeVisible();
  const path = '.runtime/sign-in-inbox/' + createHash('sha256').update(phone).digest('hex') + '.json';
  const message = JSON.parse(await readFile(path,'utf8'));
  await rm(path);
  expect(message).toMatchObject({to:phone, providerId:expect.stringMatching(/^[a-f0-9]{24}$/), body:t.codeBody.replace('{code}',message.code)});
  await page.getByLabel(t.sixDigitCode).fill(message.code);
  await page.getByRole('button', {name:t.confirmCode}).click();
  await page.getByLabel(t.newPassword).fill(testPassphrase);
  await page.getByRole('button', {name:t.savePassword}).click();
  await expect(page.getByRole('heading',{name:t.queue})).toBeVisible();
}
