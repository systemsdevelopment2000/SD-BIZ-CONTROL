import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const normalize = value => typeof value === 'string'
  ? value.normalize('NFKC').trim().toLocaleLowerCase('es').replace(/\s+/g, ' ')
  : '';

export function validAnswers(values) {
  return Array.isArray(values) && values.length === 2 &&
    values.every(value => typeof value === 'string' && value.length <= 120 && normalize(value).length >= 16) &&
    normalize(values[0]) !== normalize(values[1]);
}

export async function hashAnswer(value) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(normalize(value), salt, 32);
  return salt + ':' + hash.toString('hex');
}

export async function checkAnswers(answers, hashes) {
  if (!validAnswers(answers) || !Array.isArray(hashes) || hashes.length !== 2) return false;
  const matches = await Promise.all(hashes.map(async (stored, index) => {
    if (!/^[0-9a-f]{32}:[0-9a-f]{64}$/.test(stored)) return false;
    const [salt, expected] = stored.split(':');
    const actual = await derive(normalize(answers[index]), salt, 32);
    return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
  }));
  return matches.every(Boolean);
}

export function normalizeUsername(identifier) {
  if (typeof identifier !== 'string') return null;
  const value = identifier.trim().toLowerCase();
  return /^[a-z\d._-]{3,40}$/.test(value) ? value : null;
}

export function internalAuthIdentifier() {
  return randomBytes(18).toString('hex') + '@cuentas.sd-biz.invalid';
}

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 10 && Buffer.byteLength(password, 'utf8') <= 72;
}

export async function findLoginProfile(db, identifier) {
  const value = normalizeUsername(identifier);
  if (!value) return null;
  const { data, error } = await db.from('usuarios')
    .select('id,email,auth_user_id,activo,archivado_en')
    .eq('usuario', value).maybeSingle();
  if (error) throw error;
  return data;
}
