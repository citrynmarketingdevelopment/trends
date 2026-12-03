import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { database } from '../../../server/db';
import { sessionStaff } from '../../../server/session';
import { currentSessionDigest } from '../../../server/web-session';
import { approveLostPhone } from '../../../server/commands/lost-phone';

async function approve(form: FormData) {
  'use server';
  const result = await approveLostPhone(await currentSessionDigest(), form);
  redirect('/desk/lost-phone?result=' + result);
}

export default async function LostPhonePage({ searchParams }: { searchParams: Promise<{result?:string}> }) {
  const db = database();
  const actor = await sessionStaff(db, await currentSessionDigest());
  if (!actor?.canEnroll) redirect('/?notice=denied');
  const employees = await db.staffEnrollment.findMany({where:{shopId:actor.shopId,staffId:{not:actor.id},
    staff:{enabled:true},phoneVerifiedAt:{not:null},password:{isNot:null}},
    select:{staffId:true,phone:true,staff:{select:{name:true}}},orderBy:{staff:{name:'asc'}}});
  const t = await getTranslations();
  const {result} = await searchParams;
  return <main className="shop-shell desk-shell">
    <a className="shop-link" href="/">{t('queue')}</a>
    <h1>{t('lostPhone')}</h1>
    {result === 'approved' ? <p role="status">{t('recoveryApproved')}</p> : <>
      {result && <p role="alert">{t(result === 'unavailable' ? 'recoveryNumberTaken' : 'recoveryInvalid')}</p>}
      {employees.length ? <form className="shop-login desk-form" action={approve}>
        <input type="hidden" name="approvalId" value={randomUUID()} />
        <label className="tr-field">{t('staffName')}
          <select className="tr-control" name="staffId" required defaultValue="">
            <option value="" disabled>{t('chooseEmployee')}</option>
            {employees.map(e => <option key={e.staffId} value={e.staffId}>{e.staff.name} · •••• {e.phone.slice(-4)}</option>)}
          </select></label>
        <label className="tr-field">{t('replacementPhone')}<input type="tel" name="newPhone" className="tr-control" maxLength={32} required /></label>
        <label className="desk-choice"><input name="identityChecked" type="checkbox" required />{t('recoveryIdentity')}</label>
        <button className="tr-button tr-button--primary">{t('approveLostPhone')}</button>
      </form> : <p>{t('noRecoveryStaff')}</p>}
    </>}
  </main>;
}
