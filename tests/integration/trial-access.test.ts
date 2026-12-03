import { afterAll, expect, it, vi } from 'vitest';
import { database } from '../../src/server/db';
import { issueTrialCode, redeemTrialCode } from '../../src/server/session';
import { fixture, removeFixture } from '../support/trial';

const db = database();
afterAll(() => db.$disconnect());

it.each(['production', undefined, 'preview'])('rejects trial sign-in when APP_ENV is %s', async appEnv => {
  // Only an actual local/staging configuration may create the disposable shop.
  const shop = await fixture();
  try {
    const code = await issueTrialCode(shop.ava);
    vi.stubEnv('APP_ENV', appEnv);
    await expect(issueTrialCode(shop.ava)).rejects.toThrow('Trial codes require');
    expect(await redeemTrialCode(code)).toBeNull();
    expect(await db.trialCode.count({ where: { staffId: shop.ava } })).toBe(1);
    expect(await db.staffSession.count({ where: { staffId: shop.ava } })).toBe(0);

    vi.unstubAllEnvs();
    expect(await redeemTrialCode(code)).toEqual(expect.any(String));
  } finally {
    vi.unstubAllEnvs();
    await removeFixture(shop.shopId);
  }
});
