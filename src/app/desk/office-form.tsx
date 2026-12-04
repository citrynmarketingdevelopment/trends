'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { consentScript, consentVersion } from '../../i18n/intake-consent';
import { saveDeskForm } from './actions';
import type { OfficeResult } from '../../server/commands/office-input';

export function OfficeForm({ kind, commandKey, canOverride, departments }: {
  kind:'intake'|'enroll'; commandKey:string; canOverride:boolean; departments:{id:string;name:string}[];
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [scriptLanguage, setScriptLanguage] = useState<'en'|'es'>(locale === 'es' ? 'es' : 'en');
  const [decision, setDecision] = useState('');
  const [result, setResult] = useState<OfficeResult | null>(null);
  const [review, setReview] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const receipt = useRef<HTMLParagraphElement>(null);
  const intake = kind === 'intake';
  useEffect(() => {
    if (!result) return;
    if (!('error' in result)) {
      receipt.current?.focus();
      return;
    }
    // Focus after the description and any duplicate-review field have rendered.
    const target = form.current?.querySelector<HTMLElement>('[aria-invalid="true"] input, input[aria-invalid="true"], select[aria-invalid="true"]')
      ?? form.current?.querySelector<HTMLElement>('#desk-error');
    const disclosure = target?.closest('details');
    if (disclosure) disclosure.open = true;
    target?.focus();
  }, [result]);
  if (result && !('error' in result)) return <section className="shop-login">
    <p role="status" className="result" tabIndex={-1} ref={receipt}>{'number' in result ? t('checkedIn',{number:String(result.number)}) : t('enrolled',{name:result.enrolled})}</p>
    {'number' in result && <a className="tr-button" href={'/desk/routes?assign='+result.number}>{t('assignRoute')}</a>}
    <button className="tr-button" onClick={() => window.location.reload()}>{t(intake ? 'anotherVehicle' : 'anotherStaff')}</button>
    <a className="shop-link" href="/">{t('queue')}</a>
  </section>;
  const error = result?.error;
  const input = (name:string, label:string, type:string, required:boolean, maxLength:number, invalid?:string) =>
    <label className="tr-field"><span className="tr-label">{t(label)}</span>
      <input className="tr-control" name={name} type={type} required={required} maxLength={maxLength}
        onChange={() => {
          if (name === 'vin' && review) { setReview(false); setResult(null); }
          if (name === 'phone') setDecision('');
        }}
        autoCapitalize={name === 'vin' ? 'characters' : undefined} autoComplete="off"
        aria-invalid={Boolean(error && error === invalid)} aria-describedby={error && error === invalid ? 'desk-error' : undefined} /></label>;
  return <form className="shop-login desk-form" ref={form} onSubmit={e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const response = await saveDeskForm(kind, data);
      setResult(response);
      if ('error' in response && response.error === 'duplicateVin') setReview(true);
    });
  }}>
    <input type="hidden" name="commandKey" value={commandKey} />
    {intake && input('vin','vin','text',true,17,error === 'duplicateVin' && !canOverride ? 'duplicateVin' : 'vinError')}
    {input('name',intake ? 'customerName' : 'staffName','text',true,120,'nameError')}
    {input('phone','phone','tel',true,32,'phoneError')}
    {intake && <details><summary>{t('smsPermission')}</summary>
      <label className="tr-field">{t('scriptLanguage')}
        <select className="tr-control" name="smsScriptLanguage" value={scriptLanguage} onChange={e => {
          setScriptLanguage(e.target.value === 'es' ? 'es' : 'en'); setDecision('');
        }}><option value="en">English</option><option value="es">Español</option></select>
      </label>
      <p lang={scriptLanguage}>{consentScript[scriptLanguage]}</p>
      <input type="hidden" name="smsScriptVersion" value={consentVersion} />
      <label className="tr-field">{t('customerResponse')}
        <select className="tr-control" name="smsDecision" value={decision} onChange={e => setDecision(e.target.value)}>
          <option value="">{t('notAsked')}</option><option value="yes">{t('consentYes')}</option><option value="no">{t('consentNo')}</option>
        </select></label>
      {decision && input('smsRespondent','smsRespondent','text',true,120,'consentError')}
    </details>}
    {!intake && <fieldset aria-invalid={error === 'departmentError'} aria-describedby={error === 'departmentError' ? 'desk-error' : undefined}>
      <legend>{t('departments')}</legend>{departments.map(d =>
      <label className="desk-choice" key={d.id}><input type="checkbox" name="department" value={d.id} />{d.name}</label>)}
    </fieldset>}
    {!intake && <label className="desk-choice"><input type="checkbox" name="canIntake" />{t('allowIntake')}</label>}
    <details><summary>{t('optionalDetails')}</summary>
      {input('email','email','email',false,254,'emailError')}
      <label className="tr-field"><span>{t('preferredLanguage')}</span><select className="tr-control" name="language" defaultValue={intake ? '' : 'en'}>
        {intake && <option value="">{t('unspecified')}</option>}<option value="en">English</option><option value="es">Español</option>
      </select></label>
    </details>
    {error && <p className="result" id="desk-error" role="alert" tabIndex={-1}>{t(error)}</p>}
    {review && canOverride && input('reason','duplicateReason','text',true,500,'duplicateVin')}
    <button className="tr-button tr-button--primary" disabled={pending}>{t(intake ? 'saveIntake' : 'approveStaff')}</button>
  </form>;
}
