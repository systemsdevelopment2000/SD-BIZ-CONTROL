import { readFileSync } from 'node:fs';
import pg from 'pg';
import { operar } from './operaciones.js';

let pool;
export function connection(connectionString = process.env.DATABASE_URL) {
  if (!connectionString)
    throw Object.assign(Error('Falta configurar DATABASE_URL en el servidor.'), { httpStatus: 503 });
  const uri = new URL(connectionString);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname);
  if (
    !local &&
    !(
      uri.hostname === 'db.rdyplxiwuodgsxziauzd.supabase.co' ||
      (uri.hostname.endsWith('.pooler.supabase.com') && uri.username.endsWith('.rdyplxiwuodgsxziauzd'))
    )
  )
    throw Object.assign(Error('La conexión no corresponde a SD-BIZ.'), { httpStatus: 503 });
  if (!local)
    for (const key of ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey']) uri.searchParams.delete(key);
  return {
    connectionString: uri.toString(),
    ssl: local
      ? false
      : {
          rejectUnauthorized: true,
          ...(process.env.SUPABASE_CA
            ? { ca: process.env.SUPABASE_CA.replaceAll('\\n', '\n') }
            : { ca: readFileSync(new URL('./supabase-ca.crt', import.meta.url), 'utf8') }),
        },
    connectionTimeoutMillis: 8000,
  };
}
export async function transaccion(db, authId, input) {
  await db.query('begin isolation level repeatable read');
  try {
    await db.query('set local search_path = public, pg_catalog');
    const result = await operar(db, authId, input);
    const data =
      input.op === 'leer'
        ? result
        : {
            ...result,
            estado: await operar(db, authId, {
              op: 'leer',
              almacenId: ['empresa', 'sede'].includes(input.op) ? result.id : input.almacenId,
            }),
          };
    await db.query('commit');
    return data;
  } catch (error) {
    await db.query('rollback');
    throw error;
  }
}
function backendPool() {
  return (pool ??= new pg.Pool({
    ...connection(process.env.SD_DATABASE_URL || process.env.DATABASE_URL),
    max: 3,
    allowExitOnIdle: true,
  }));
}

let verifiedUntil = 0;
export async function disponible() {
  if (Date.now() < verifiedUntil) return true;
  try {
    const result = await backendPool()
      .query(`select exists(select from public.sd_suscripcion where singleton and producto='sd-biz-control') and count(*)=12 and to_regprocedure('public.sd_fiscal_acceso()') is not null and to_regprocedure('public.retencion_reintegro_guardar(jsonb,jsonb)') is not null as ok from pg_tables where schemaname='public' and rowsecurity
       and tablename in ('empresas','almacenes','facturas_venta','operaciones_sd','asientos_detalles','retenciones','retencion_documentos','retenciones_conceptos','sd_devoluciones','sd_lote_venta','notas_credito_venta','lotes')
       and has_table_privilege(current_user,format('public.%I',tablename),'SELECT')`);
    if (!result.rows[0]?.ok) return false;
    verifiedUntil = Date.now() + 60000;
    return true;
  } catch {
    return false;
  }
}
export async function operaciones(authId, input) {
  const db = await backendPool().connect();
  try {
    for (let i = 0; ; i++) {
      try {
        return await transaccion(db, authId, input);
      } catch (err) {
        if (!['40001', '40P01'].includes(err.code) || i >= 2) throw err;
      }
    }
  } finally {
    db.release();
  }
}

export async function tienda(id) {
  const { catalogo } = await import('./comercial.js');
  return catalogo(backendPool(), id);
}
