import pg from 'pg';
import { connection } from '../server/postgres.js';

const [plan, flag, ...extra] = process.argv.slice(2);
if ((plan && !['pro','lite'].includes(plan)) || (flag && flag !== '--apply') || extra.length)
  throw Error('Uso: plan.mjs [pro|lite [--apply]]');
const db = new pg.Client(connection());
await db.connect();
try {
  await db.query('begin');
  if (plan) {
    await db.query('lock table public.empresas in share mode');
    await db.query('update public.sd_suscripcion set plan=$1 where singleton and producto=$2', [plan, 'sd-biz-control']);
  }
  const result = await db.query('select producto,plan from public.sd_suscripcion where singleton');
  if (result.rows[0]?.producto !== 'sd-biz-control') throw Error('Instalación incompatible');
  await db.query(flag ? 'commit' : 'rollback');
  console.log(flag ? 'Aplicado' : plan ? 'Simulación' : 'Actual', result.rows[0]);
} finally {
  await db.end();
}
