import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { officeInput, phoneNumber } from '../../src/server/commands/office-input';

function intake() {
  const form = new FormData();
  for (const [key, value] of Object.entries({ commandKey: randomUUID(), name: '  María León  ',
    phone: '(661) 555-0101', vin: '1hgcm82633a004352' })) form.set(key, value);
  return form;
}

describe('desk input', () => {
  it('normalizes the three required fields and preserves absent optional details', () => {
    expect(officeInput(intake(), 'intake')).toMatchObject({ value: {
      name: 'María León', phone: '+16615550101', vin: '1HGCM82633A004352', email: null, language: null,
    } });
    expect(phoneNumber('+52 55 1234 5678')).toBe('+525512345678');
  });
  it.each([
    ['vin', '1HGCM82633I004352', 'vinError'], ['vin', 'short', 'vinError'],
    ['name', ' ', 'nameError'], ['phone', '', 'phoneError'], ['email', 'invalid', 'emailError'],
    ['language', 'fr', 'languageError'], ['commandKey', '', 'invalid'],
  ])('validates %s=%s', (field, value, error) => {
    const form = intake();
    form.set('email', 'desk@example.test');
    form.set(field, value);
    expect(officeInput(form, 'intake')).toEqual({ error });
  });
  it('requires department membership for enrollment and normalizes optional email', () => {
    const form = intake();
    expect(officeInput(form, 'enroll')).toEqual({ error: 'departmentError' });
    form.set('department', 'paint');
    form.set('email', ' Test@Example.Test ');
    expect(officeInput(form, 'enroll')).toMatchObject({ value: { email: 'test@example.test', departments: ['paint'] } });
  });
});
