import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { connection } from '../server/postgres.js';
const db = new pg.Client(connection());
try {
  await db.connect();
  await db.query('begin');
  await db.query("set local lock_timeout='8s'");
  for (const file of [
    'compatibilidad',
    'schema',
    'administracion',
    'acceso',
    'recuperacion-por-usuario',
    'respaldo-manual',
    'operaciones',
    'rol-api',
    'gt-1.0.0',
    'ampliacion',
    'planes','fiscal-sd',
    'gt-1.1.0',
    'fiscal-enlaces',
    'comercial',
    'rrhh-1.0',
    'pagos-rrhh',
    'salidas-gt',
  ]) {
    if (
      file === 'gt-1.0.0' &&
      (await db.query("select to_regclass('public.sd_fiscal_config') as tabla")).rows[0].tabla
    )
      continue;
    if (
      file === 'rrhh-1.0' &&
      (await db.query("select to_regclass('public.rrhh_empresas') as tabla")).rows[0].tabla
    )
      continue;
    const sql = await readFile(new URL('../database/' + file + '.sql', import.meta.url), 'utf8');
    await db.query(sql.replace(/^begin;\s*/i, '').replace(/commit;\s*$/i, ''));
    console.log(file, 'OK');
  }
  const { rows } = await db.query("select tablename,rowsecurity from pg_tables where schemaname='public'");
  console.log(
    'Tablas públicas',
    rows.length,
    'sin RLS',
    rows.filter((x) => !x.rowsecurity).map((x) => x.tablename),
  );
  const {
    rows: [admin],
  } = await db.query(
    "select count(*) from usuarios u join roles r on r.id=u.rol_id where r.clave='admin' and u.activo",
  );
  console.log('Administradores activos', admin.count);
  const apply = process.argv.includes('--apply');
  await db.query(apply ? 'commit' : 'rollback');
  console.log(apply ? 'Migración aplicada' : 'Simulación revertida');
} catch (err) {
  await db.query('rollback').catch(() => {});
  console.error(
    'Falló la migración',
    err.code,
    err.table,
    err.column,
    err.constraint,
    err.position,
    err.message.slice(0, 110),
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
