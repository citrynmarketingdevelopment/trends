import { randomUUID } from 'node:crypto';
import { notFound, redirect } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { database } from '../../../server/db';
import { sessionStaff } from '../../../server/session';
import { currentSessionDigest } from '../../../server/web-session';
import { OfficeForm } from '../office-form';

export default async function DeskPage({ params }: { params: Promise<{task:string}> }) {
  const { task } = await params;
  if (task !== 'intake' && task !== 'enroll') notFound();
  const db = database();
  const staff = await sessionStaff(db, await currentSessionDigest());
  if (!staff || !(task === 'intake' ? staff.canIntake : staff.canEnroll)) redirect('/?notice=denied');
  const t = await getTranslations();
  const locale = await getLocale();
  const departments = task === 'enroll' ? await db.department.findMany({
    where: {shopId:staff.shopId}, orderBy:{nameEn:'asc'}, select:{id:true,nameEn:true,nameEs:true},
  }) : [];
  return <main className="shop-shell desk-shell">
    <a className="shop-link" href="/">{t('queue')}</a>
    <h1>{t(task)}</h1>
    <NextIntlClientProvider>
      <OfficeForm kind={task} commandKey={randomUUID()} canOverride={staff.canApproveDuplicate}
        departments={departments.map(d => ({id:d.id,name:locale === 'es' ? d.nameEs : d.nameEn}))} />
    </NextIntlClientProvider>
  </main>;
}
