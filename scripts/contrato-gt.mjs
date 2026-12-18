import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Metadatos de GT. No accede a filas del producto de referencia.
export const consultaColumnas =
  "select table_name t,string_agg(column_name,',' order by column_name) c from information_schema.columns where table_schema='public' and (table_name like 'retenc%' or table_name in ('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa','salidas_adjuntos','salidas_temporales','solicitudes_salida','traslados_transito')) group by table_name order by 1";
export async function verificarContratoGT(db) {
  const contrato = JSON.parse(await readFile(new URL('../database/gt-columnas-1.3.json', import.meta.url)));
  assert.equal(Object.keys(contrato).length, 64);
  const { rows } = await db.query(consultaColumnas);
  const sd = new Map(rows.map(({ t, c }) => [t, new Set(c.split(','))]));
  for (const [tabla, campos] of Object.entries(contrato)) {
    assert.ok(sd.has(tabla), tabla);
    assert.deepEqual(
      campos.filter((nombre) => !sd.get(tabla).has(nombre)),
      [],
      tabla,
    );
  }
  const { rows: proteccion } = await db.query(
    `select c.relname nombre,c.relrowsecurity rls,
 exists(select from pg_policy where polrelid=c.oid) politicas,has_table_privilege('anon',c.oid,'select') anon
 from pg_class c where c.relnamespace='public'::regnamespace and c.relname=any($1::text[]) and c.relkind='r'`,
    [Object.keys(contrato)],
  );
  assert.equal(proteccion.length, 61);
  for (const t of proteccion) assert.ok(t.rls && t.politicas && !t.anon, t.nombre);
  return { contratos: sd.size, tablasProtegidas: proteccion.length };
}
