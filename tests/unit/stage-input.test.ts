import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { parseStageInput } from '../../src/server/commands/stage-input';
import en from '../../src/i18n/en.json';
import es from '../../src/i18n/es.json';

function form() {
  const data = new FormData();
  for (const [key, value] of Object.entries({ orderId: 'ro', visitId: 'visit', commandKey: randomUUID(), expectedVersion: '0', action: 'COMPLETE' })) data.set(key, value);
  return data;
}
describe('stage command input', () => {
  it('preserves the observed occurrence, version and affirmative Office check', () => {
    const data = form();
    data.set('officeClear', 'on');
    expect(parseStageInput(data)).toMatchObject({ visitId: 'visit', expectedVersion: 0, officeClear: true });
    data.delete('officeClear');
    expect(parseStageInput(data)?.officeClear).toBe(false);
  });
  it.each([['visitId',''], ['orderId',''], ['expectedVersion',''], ['expectedVersion','-1'], ['expectedVersion','1.2'],
    ['expectedVersion','2147483647'], ['action','RELEASE'], ['commandKey','invalid']])('rejects %s = %s', (field, value) => {
    const data = form(); data.set(field, value);
    expect(parseStageInput(data)).toBeNull();
  });
  it('keeps both languages and substitution fields in sync', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(es[key].match(/\{\w+\}/g)?.sort()).toEqual(en[key].match(/\{\w+\}/g)?.sort());
    }
  });
});
