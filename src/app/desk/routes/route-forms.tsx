'use client';
import { useActionState, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { attachRoute, saveRoutePreset } from './actions';

type Department = {id: string; name: string};
export type Preset = {presetId: string; version: number; name: string; departmentIds: string[]};

function RouteError({error}: {error: string}) {
  const t = useTranslations();
  return error && <p className="result" role="alert">{t(error === 'conflict' ? 'routeConflict' : error === 'denied' ? 'denied' : 'routeInvalid')}</p>;
}

export function PresetEditor({preset, departments, commandKey}: {preset: Preset; departments: Department[]; commandKey: string}) {
  const t = useTranslations();
  const [error, action, pending] = useActionState(saveRoutePreset, '');
  const [name, setName] = useState(preset.name);
  const initial = preset.departmentIds.length ? preset.departmentIds : [''];
  const [rows, setRows] = useState(initial.map((department, key) => ({key, department})));
  const nextKey = useRef(rows.length);
  return <form className="shop-login desk-form" action={action}>
    <input type="hidden" name="commandKey" value={commandKey}/>
    <input type="hidden" name="presetId" value={preset.presetId}/>
    <input type="hidden" name="presetVersion" value={preset.version}/>
    <label className="tr-field">{t('presetName')}<input className="tr-control" name="name" value={name}
      onChange={e => setName(e.target.value)} required maxLength={120}/></label>
    {rows.map((row, index) => <div key={row.key}>
      <label className="tr-field">{t('routeStep', {number: index+1})}
        <select className="tr-control" name="department" required value={row.department}
          onChange={e => setRows(rows.map(item => item.key === row.key ? {...item, department: e.target.value} : item))}>
          <option value="" disabled>{t('chooseDepartment')}</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select></label>
      {rows.length > 1 && <button type="button" className="shop-link" onClick={() => setRows(rows.filter(item => item.key !== row.key))}>
        {t('removeStep', {number: index+1})}</button>}
    </div>)}
    <button type="button" className="tr-button" disabled={rows.length >= 100}
      onClick={() => setRows([...rows, {key: nextKey.current++, department: ''}])}>{t('addDepartment')}</button>
    <RouteError error={error}/>
    <button className="tr-button tr-button--primary" disabled={pending}>{t('publishPreset')}</button>
  </form>;
}

export function RouteAssignment({orderId, expectedVersion, commandKey, presets, departments}: {
  orderId: string; expectedVersion: number; commandKey: string; presets: Preset[]; departments: Department[];
}) {
  const t = useTranslations();
  const [error, action, pending] = useActionState(attachRoute, '');
  const [presetId, choose] = useState('');
  const selected = presets.find(preset => preset.presetId === presetId);
  return <form className="shop-login" action={action}>
    <input type="hidden" name="commandKey" value={commandKey}/>
    <input type="hidden" name="orderId" value={orderId}/>
    <input type="hidden" name="expectedVersion" value={expectedVersion}/>
    <input type="hidden" name="presetVersion" value={selected?.version ?? ''}/>
    <label className="tr-field">{t('routePreset')}
      <select className="tr-control" name="presetId" required value={presetId} onChange={e => choose(e.target.value)}>
        <option value="" disabled>{t('choosePreset')}</option>
        {presets.map(p => <option key={p.presetId} value={p.presetId}>{p.name} · {t('routeVersion', {number: p.version})}</option>)}
      </select></label>
    {selected && <ol aria-label={t('routePreview')}>{selected.departmentIds.map((id, i) =>
      <li key={i}>{departments.find(d => d.id === id)?.name}</li>)}</ol>}
    <RouteError error={error}/>
    <button disabled={pending || !selected} className="tr-button tr-button--primary">{t('assignRoute')}</button>
  </form>;
}
