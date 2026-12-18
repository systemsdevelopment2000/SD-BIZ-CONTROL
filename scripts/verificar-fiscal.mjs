import { verificarContratoGT } from '../scripts/contrato-gt.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';
import { connection } from '../server/postgres.js';

const dir = 'packages/fiscal-gt/1.3.0';
const { fuentes, hashes, sql, rev } = JSON.parse(await readFile(join(dir, 'manifest.json')));
async function comprobar(archivo, esperado) {
  const text = (await readFile(archivo, 'utf8')).replaceAll('\r', '');
  assert.equal(createHash('sha256').update(text).digest('hex'), esperado, archivo);
}
for (const [p, h] of Object.entries(hashes)) await comprobar(join(dir, p), h);
for (const [name, h] of Object.entries(sql)) await comprobar('database/' + name + '.sql', h);
const gt = process.argv[2];
if (gt) {
  for (const [p, h] of Object.entries(fuentes)) await comprobar(join(gt, 'src', p), h);
  console.log(Object.keys(fuentes).length, 'fuentes verificadas frente a', rev);
}
if (process.env.DATABASE_URL) {
  const c = new pg.Client(connection());
  try {
    await c.connect();
    await c.query('begin read only');
    console.log(await verificarContratoGT(c));
    const {
      rows: [r],
    } = await c.query(`select
(select count(*)::int from pg_tables where schemaname='public' and tablename like 'retenc%') tablas,
(select count(*)::int from pg_proc where pronamespace='public'::regnamespace and proname like 'retenc%') funciones,
(select count(*)::int from pg_trigger where not tgisinternal and tgname like 'trg_retenc%' and tgrelid::regclass::text like 'retenc%') disparadores,
(select count(*)::int from pg_views where schemaname='public' and viewname like 'retenc%') vistas,
(select count(*)::int from pg_constraint where conrelid in(select oid from pg_class where relnamespace='public'::regnamespace and relname like 'retenc%') and contype='f') fk,
(select count(*)::int from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename like 'retenc%') realtime,
(select count(*)::int from pg_policies where schemaname='public' and tablename like 'retenc%' and policyname<>'sd_solo_backend') rls,
(select count(*)::int from pg_proc where pronamespace='public'::regnamespace and proname like 'tesoreria_%reintegro_retencion') tesoreria,
 (select count(*)::int from pg_trigger where tgrelid='public.facturas_compra'::regclass and tgname='trg_retencion_origen_con_documento' and tgenabled='O') enlace,
 (select count(*)::int from pg_tables where schemaname='public' and tablename like 'retenc%' and (not rowsecurity or has_table_privilege('anon',format('public.%I',tablename),'select'))) expuestas`);
    console.log(r);
    assert.deepEqual(r, {
      tablas: 39,
      funciones: 89,
      disparadores: 71,
      vistas: 3,
      fk: 61,
      realtime: 34,
      rls: 118,
      tesoreria: 3,
      enlace: 1,
      expuestas: 0,
    });
    await c.query('rollback');
  } finally {
    await c.end();
  }
}
