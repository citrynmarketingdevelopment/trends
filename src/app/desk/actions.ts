'use server';
import { currentSessionDigest } from '../../server/web-session';
import { submitOffice } from '../../server/commands/office';

export async function saveDeskForm(kind: 'enroll' | 'intake', form: FormData) {
  if (kind !== 'enroll' && kind !== 'intake') throw new Error('Unknown desk operation');
  return submitOffice(await currentSessionDigest(), kind, form);
}
