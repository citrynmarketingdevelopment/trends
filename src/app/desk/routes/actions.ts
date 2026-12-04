'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { assignPreset, publishPreset } from '../../../server/commands/routes';
import { currentSessionDigest } from '../../../server/web-session';

export async function saveRoutePreset(_state: string, form: FormData) {
  const result = await publishPreset(await currentSessionDigest(), form);
  if (result !== 'saved') return result;
  revalidatePath('/desk/routes');
  redirect('/desk/routes?notice=saved');
}

export async function attachRoute(_state: string, form: FormData) {
  const result = await assignPreset(await currentSessionDigest(), form);
  if (result !== 'assigned') return result;
  revalidatePath('/');
  revalidatePath('/desk/routes');
  redirect('/desk/routes?order=' + encodeURIComponent(String(form.get('orderId'))) + '&notice=assigned');
}
