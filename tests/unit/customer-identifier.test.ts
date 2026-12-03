import { expect, it } from 'vitest';
import { customerIdentifier } from '../../src/server/commands/customer-sign-in';

it.each([
  ['phone','(661) 555-0147','+16615550147'],
  ['email','  Tracker@EXAMPLE.TEST ','tracker@example.test'],
  ['phone','tracker@example.test',null],
  ['email','6615550147',null],
  ['email','a@b@example.test',null],
  ['other','tracker@example.test',null],
])('normalizes only the chosen customer identifier (%s, %s)', (channel,value,expected) => {
  expect(customerIdentifier(channel!,value!)).toBe(expected);
});
