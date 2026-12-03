import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const algorithm = 'scrypt-32768-8-3';
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export const dummyHash = [algorithm, '00'.repeat(16), '00'.repeat(32)].join('$');

export function validPassword(password: string) {
  const length = Array.from(password).length;
  return length >= 15 && length <= 128;
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 32, options,
    (error, result) => error ? reject(error) : resolve(result)));
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return [algorithm, salt.toString('hex'), (await derive(password, salt)).toString('hex')].join('$');
}

export async function matchesPassword(password: string, stored: string) {
  const [version, salt, hash] = stored.split('$');
  if (version !== algorithm || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(hash)) return false;
  const actual = await derive(password, Buffer.from(salt, 'hex'));
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}
