'use client';
import { useRef, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { saveDeskForm } from './actions';
import type { OfficeResult } from '../../server/commands/office-input';

export function OfficeForm({ kind, commandKey, canOverride, departments }: {
  kind:'intake'|'enroll'; commandKey:string; canOverride:boolean; departments:{id:string;name:string}[];
}) {
  const t = useTranslations();
  const [result, setResult] = useState<OfficeResult | null>(null);
  const [review, setReview] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const intake = kind === 'intake';
  if (result && !('error' in result)) return <section className="shop-login">
    <p role="status" className="result">{'number' in result ? t('checkedIn',{number:String(result.number)}) : t('enrolled',{name:result.enrolled})}</p>
    <button className="tr-button" onClick={() => window.location.reload()}>{t(intake ? 'anotherVehicle' : 'anotherStaff')}</button>
    <a className="shop-link" href="/">{t('queue')}</a>
  </section>;
  const error = result?.error;
  const input = (name:string, label:string, type:string, required:boolean, maxLength:number, invalid?:string) =>
    <label className="tr-field"><span className="tr-label">{t(label)}</span>
      <input className="tr-control" name={name} type={type} required={required} maxLength={maxLength}
        onChange={name === 'vin' && review ? () => { setReview(false); setResult(null); } : undefined}
        autoCapitalize={name === 'vin' ? 'characters' : undefined} autoComplete="off"
        aria-invalid={Boolean(error && error === invalid)} aria-describedby={error && error === invalid ? 'desk-error' : undefined} /></label>;
  return <form className="shop-login desk-form" ref={form} onSubmit={e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const response = await saveDeskForm(kind, data);
      setResult(response);
      if ('error' in response) {
        if (response.error === 'duplicateVin') setReview(true);
        const fields:Record<string,string> = {nameError:'name',phoneError:'phone',emailError:'email',vinError:'vin',departmentError:'department'};
        form.current?.querySelector<HTMLElement>('[name="' + fields[response.error] + '"]')?.focus();
      }
    });
  }}>
    <input type="hidden" name="commandKey" value={commandKey} />
    {intake && input('vin','vin','text',true,17,'vinError')}
    {input('name',intake ? 'customerName' : 'staffName','text',true,120,'nameError')}
    {input('phone','phone','tel',true,32,'phoneError')}
    {!intake && <fieldset><legend>{t('departments')}</legend>{departments.map(d =>
      <label className="desk-choice" key={d.id}><input type="checkbox" name="department" value={d.id} />{d.name}</label>)}
    </fieldset>}
    {!intake && <label className="desk-choice"><input type="checkbox" name="canIntake" />{t('allowIntake')}</label>}
    <details><summary>{t('optionalDetails')}</summary>
      {input('email','email','email',false,254,'emailError')}
      <label className="tr-field"><span>{t('preferredLanguage')}</span><select className="tr-control" name="language" defaultValue={intake ? '' : 'en'}>
        {intake && <option value="">{t('unspecified')}</option>}<option value="en">English</option><option value="es">Español</option>
      </select></label>
    </details>
    {error && <p className="result" id="desk-error" role="alert">{t(error)}</p>}
    {review && canOverride && input('reason','duplicateReason','text',true,500)}
    <button className="tr-button tr-button--primary" disabled={pending}>{t(intake ? 'saveIntake' : 'approveStaff')}</button>
  </form>;
}
