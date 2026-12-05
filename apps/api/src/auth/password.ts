import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// OWASP scrypt configuration: N=2^15, r=8, p=3; 16-byte random salt.
const parameters = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password, Buffer.from(salt, 'hex'), 64, parameters, (error, key) => {
    if (error) reject(error); else resolve(key);
  });
});

export async function hashPassword(password: string) {
  if (password.length < 12 || password.length > 128) throw new Error('Password must be 12–128 characters.');
  const salt = randomBytes(16).toString('hex');
  return `scrypt$32768$8$3$${salt}$${(await derive(password, salt)).toString('hex')}`;
}

export const dummyHash = `scrypt$32768$8$3$${'0'.repeat(32)}$${'0'.repeat(128)}`;

export async function verifyPassword(password: string, encoded: string) {
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts.slice(0, 4).join('$') !== 'scrypt$32768$8$3'
    || !/^[a-f0-9]{32}$/.test(parts[4]) || !/^[a-f0-9]{128}$/.test(parts[5])) return false;
  return timingSafeEqual(await derive(password, parts[4]), Buffer.from(parts[5], 'hex'));
}
