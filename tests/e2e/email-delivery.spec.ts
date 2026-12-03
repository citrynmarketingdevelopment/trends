import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import en from '../../src/i18n/en.json' with { type: 'json' };
import es from '../../src/i18n/es.json' with { type: 'json' };
import { digest } from '../../src/server/session';
import { sendEmail } from '../../src/server/sign-in-providers';

for (const locale of ['en','es'] as const) {
  test('SMTP.com simulator accepts one localized verification email in ' + locale, async () => {
    expect(process.env.SIGN_IN_SIMULATED).toBe('1');
    const to = randomUUID() + '@example.test';
    const file = '.runtime/sign-in-inbox/' + digest(to) + '.json';
    const strings = locale === 'es' ? es : en;
    const code = '012345';
    try {
      const providerId = await sendEmail(to, code, locale);
      expect(providerId).toBeTruthy();
      expect(JSON.parse(await readFile(file,'utf8'))).toEqual({
        to, code, providerId, subject:strings.codeSubject, body:strings.codeBody.replace('{code}',code),
      });
    } finally { await rm(file,{force:true}); }
  });
}
