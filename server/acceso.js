import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const normalize = value => typeof value === 'string'
  ? value.normalize('NFKC').trim().toLocaleLowerCase('es').replace(/\s+/g, ' ')
  : '';

export function validAnswers(values) {
  return Array.isArray(values) && values.length === 2 &&
    values.every(value => typeof value === 'string' && value.length <= 120 && normalize(value).length >= 4) &&
    normalize(values[0]) !== normalize(values[1]);
}

export async function hashAnswer(value) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(normalize(value), salt, 32);
  return salt + ':' + hash.toString('hex');
}

export async function checkAnswers(answers, hashes) {
  if (hashes.length === 0) return true;
  if (!validAnswers(answers) || hashes.length !== 2) return false;
  const matches = await Promise.all(hashes.map(async (stored, index) => {
    if (!/^[0-9a-f]{32}:[0-9a-f]{64}$/.test(stored)) return false;
    const [salt, expected] = stored.split(':');
    const actual = await derive(normalize(answers[index]), salt, 32);
    return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
  }));
  return matches.every(Boolean);
}

export async function findLoginProfile(db, identifier) {
  if (typeof identifier !== 'string') return null;
  const value = identifier.trim().toLowerCase();
  if (!value || value.length > 150) return null;
  const lookup = db.from('usuarios').select('id,email,auth_user_id,activo,archivado_en');
  if (value.includes('@')) {
    if (!/^[^@\s]+@[^@\s]+$/.test(value)) return null;
    const { data, error } = await lookup.eq('email', value).maybeSingle();
    if (error) throw error;
    return data;
  }
  if (!/^[a-z\d._-]{3,40}$/.test(value)) return null;
  const { data, error } = await lookup.eq('usuario', value).maybeSingle();
  if (error) throw error;
  return data;
}
