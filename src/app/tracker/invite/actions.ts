'use server';
import { digest } from '../../../server/session';
import { database } from '../../../server/db';

export async function recognizeInvite(token: string) {
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return false;
  const invite = await database().trackerInvite.findFirst({where:{tokenDigest:digest(token),
    expiresAt:{gt:new Date()},sentAt:{not:null},suppressedAt:null},select:{orderId:true}});
  return Boolean(invite);
}
