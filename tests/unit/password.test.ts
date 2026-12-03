import { expect,it } from 'vitest';
import { hashPassword, matchesPassword, validPassword } from '../../src/server/password';

it('accepts passphrases of 15 to 128 Unicode characters including spaces', () => {
  expect(validPassword('á'.repeat(14))).toBe(false);
  expect(validPassword('🔧'.repeat(15))).toBe(true);
  expect(validPassword('x'.repeat(128))).toBe(true);
  expect(validPassword('x'.repeat(129))).toBe(false);
});

it('uses an independent salt and preserves the exact password', async () => {
  const password = ' two long words and spaces ';
  const hash = await hashPassword(password);
  expect(hash).not.toBe(await hashPassword(password));
  expect(await matchesPassword(password,hash)).toBe(true);
  expect(await matchesPassword(password.trim(),hash)).toBe(false);
});
