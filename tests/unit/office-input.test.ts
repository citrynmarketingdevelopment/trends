import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { officeInput, phoneNumber } from '../../src/server/commands/office-input';
import { consentScript, consentVersion } from '../../src/i18n/intake-consent';

function intake() {
  const form = new FormData();
  for (const [key, value] of Object.entries({ commandKey: randomUUID(), name: '  María León  ',
    phone: '(661) 555-0101', vin: '1hgcm82633a004352' })) form.set(key, value);
  return form;
}

describe('desk input', () => {
  it.each(['en', 'es'] as const)('archives the versioned %s script for an explicit answer', locale => {
    const form = intake();
    form.set('smsScriptLanguage', locale);
    form.set('smsScriptVersion', consentVersion);
    form.set('smsRespondent', '  Ana Ruiz  ');
    form.set('smsScriptText', 'Client replacement');
    const untouched = officeInput(form, 'intake');
    expect(untouched).toHaveProperty('value');
    expect(untouched).not.toHaveProperty('value.consent');
    for (const answer of ['yes', 'no']) {
      form.set('smsDecision', answer);
      expect(officeInput(form, 'intake')).toMatchObject({ value: { consent: { smsGranted: answer === 'yes',
        smsRespondent: 'Ana Ruiz', smsScriptText: consentScript[locale], smsScriptVersion: consentVersion, smsScriptLanguage: locale } } });
    }
  });
  it.each([['smsDecision','other'], ['smsRespondent',' '], ['smsScriptLanguage','fr'], ['smsScriptVersion','old']])(
    'rejects invalid consent evidence in %s', (field, value) => {
      const form = intake();
      for (const [key, entry] of Object.entries({smsDecision:'yes', smsRespondent:'Ana Ruiz',
        smsScriptLanguage:'en', smsScriptVersion:consentVersion})) form.set(key, entry);
      form.set(field, value);
      expect(officeInput(form, 'intake')).toEqual({ error:'consentError' });
    });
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
