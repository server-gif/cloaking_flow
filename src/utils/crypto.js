import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const digest = (value) => createHash('sha256').update(value).digest();

export const sha256 = (value) => digest(value).toString('hex');
export const safeEqual = (a, b) => timingSafeEqual(digest(a), digest(b));
export const randomToken = (bytes = 32, encoding = 'hex') => randomBytes(bytes).toString(encoding);

export async function hashPassword(password, salt = randomBytes(16)) {
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const salt = Buffer.from(stored.split(':')[0], 'hex');
  return safeEqual(await hashPassword(password, salt), stored);
}
