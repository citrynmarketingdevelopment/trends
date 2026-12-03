import { consentScript, consentVersion } from '../../i18n/intake-consent';

export type OfficeError = 'consentError' | 'nameError' | 'phoneError' | 'emailError' | 'vinError' | 'departmentError' |
  'languageError' | 'duplicateVin' | 'contactExists' | 'denied' | 'invalid';
export type OfficeResult = { error: OfficeError } | { enrolled: string } | { number: number };
const field = (form: FormData, key: string) => String(form.get(key) ?? '').trim();

export function phoneNumber(value: string) {
  const compact = value.replace(/[\s().-]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  if (/^1?\d{10}$/.test(compact)) return '+1' + compact.slice(-10);
  return null;
}

export function officeInput(form: FormData, kind: 'intake' | 'enroll') {
  const name = field(form, 'name');
  const phone = phoneNumber(field(form, 'phone'));
  const email = field(form, 'email').toLowerCase() || null;
  const language = field(form, 'language') || null;
  const commandKey = field(form, 'commandKey');
  const vin = field(form, 'vin').toUpperCase();
  const departments = [...new Set(form.getAll('department').map(String))].sort();
  const reason = field(form, 'reason') || null;
  const fail = (error: OfficeError) => ({ error } as const);
  if (!name || name.length > 120) return fail('nameError');
  if (!phone) return fail('phoneError');
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return fail('emailError');
  if (language && !['en', 'es'].includes(language)) return fail('languageError');
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(commandKey)) return fail('invalid');
  if (kind === 'intake' && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return fail('vinError');
  if (kind === 'enroll' && (!departments.length || departments.length > 100)) return fail('departmentError');
  if (reason && reason.length > 500) return fail('invalid');
  const value = { name, phone, email, language, commandKey, vin, departments, reason, canIntake: form.get('canIntake') === 'on' };
  const decision = field(form,'smsDecision');
  if (kind === 'intake' && decision) {
    const respondent = field(form,'smsRespondent');
    const locale = field(form,'smsScriptLanguage');
    if (!['yes','no'].includes(decision) || !respondent || respondent.length > 120 ||
      (locale !== 'en' && locale !== 'es') || field(form,'smsScriptVersion') !== consentVersion) return fail('consentError');
    return { value: { ...value, consent: { smsGranted: decision === 'yes', smsRespondent: respondent,
      smsScriptLanguage: locale, smsScriptVersion: consentVersion, smsScriptText: consentScript[locale] } } };
  }
  return { value };
}
