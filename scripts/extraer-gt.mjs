// Lectura exclusiva de metadatos y catálogos sin operaciones ni usuarios.
import { writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw Error('Falta SUPABASE_ACCESS_TOKEN');
const dir = join(tmpdir(), 'sd-fiscal-meta');
mkdirSync(dir, { recursive: true });
async function get(name, query) {
  const r = await fetch('https://api.supabase.com/v1/projects/rroohciwhpfonklxuoev/database/query/read-only', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw Error(name + ' ' + r.status + ' ' + (await r.text()).slice(0, 120));
  const rows = await r.json();
  console.log(name, rows.length);
  writeFileSync(join(dir, name + '.json'), JSON.stringify(rows));
  return rows;
}
if (process.argv.includes('--contrato')) {
  const { consultaColumnas } = await import('./contrato-gt.mjs');
  const datos = await get('columnas', consultaColumnas);
  writeFileSync(
    join(dir, 'gt-columnas-1.3.json'),
    JSON.stringify(Object.fromEntries(datos.map(({ t, c }) => [t, c.split(',')])), null, 2) + '\n',
  );
  process.exit(0);
}
if (process.argv.includes('--rrhh')) {
  const queries = {
    cols: "select c.relname t,attname n,format_type(atttypid,atttypmod) typ,attnotnull nn,attidentity ident,attgenerated gen,pg_get_expr(d.adbin,d.adrelid) def from pg_attribute a join pg_class c on c.oid=attrelid left join pg_attrdef d on d.adrelid=c.oid and d.adnum=attnum where c.relnamespace='public'::regnamespace and c.relname in ('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') and attnum>0 and not attisdropped order by 1,attnum",
    cons: "select conrelid::regclass::text t,conname n,contype k,pg_get_constraintdef(oid) def,confrelid::regclass::text f from pg_constraint where conrelid::regclass::text in ('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') and contype in ('p','u','c','f','x') order by 1,2",
    trg: "select tgrelid::regclass::text t,tgname n,pg_get_triggerdef(oid) def from pg_trigger where tgrelid::regclass::text in ('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') and not tgisinternal order by 1,2",
    idx: "select indexdef def from pg_indexes where schemaname='public' and tablename in('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') and indexname not in(select conname from pg_constraint) order by indexname",
    fns: "select proname n,pg_get_functiondef(oid) def from pg_proc where pronamespace='public'::regnamespace and (proname in ('anticipos_cargar_historico','aplicar_tabulador','cambiar_cargo','cambiar_sueldo','cargar_sueldos_historicos','carnet_publico','next_correlativo','nomina_vaciar_papelera','personal_resumen_borrado','registrar_sueldo_historico','rrhh_descansos_aplicar_plan','rrhh_transferir_empresa','tabulador_borrar','tabulador_guardar_lote','tabulador_guardar') or oid in(select tgfoid from pg_trigger where tgrelid::regclass::text in('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') and not tgisinternal)) order by proname",
    rls: "select tablename t,cmd,qual,with_check from pg_policies where schemaname='public' and tablename in('personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa') order by 1,2",
    more: "select proname n, pg_get_functiondef(oid) def from pg_proc where pronamespace='public'::regnamespace and proname in ('anticipos_recalcular','personal_es_cargo_chofer','rrhh_cargo_clave') order by proname",
  };
  const meta = {};
  for (const [k, query] of Object.entries(queries)) meta[k] = await get('rrhh-' + k, query);
  writeFileSync(join(tmpdir(), 'sd-rrhh.json'), JSON.stringify(meta));
  process.exit(0);
}
await get(
  'cols',
  `select c.relname t,attname n,format_type(atttypid,atttypmod) typ,attnotnull nn,pg_get_expr(adbin,adrelid) def,attgenerated gen,attidentity ident
from pg_attribute a join pg_class c on c.oid=attrelid left join pg_attrdef d on adrelid=attrelid and adnum=attnum where c.relname like 'retenc%' and c.relnamespace='public'::regnamespace and attnum>0 and not attisdropped and c.relkind='r' order by t,attnum`,
);
await get(
  'cons',
  `select conrelid::regclass::text t,conname n,contype k,pg_get_constraintdef(oid) def,confrelid::regclass::text f from pg_constraint where conrelid::regclass::text like 'retenc%' order by t,n`,
);
await get(
  'idx',
  `select indexdef def from pg_indexes where schemaname='public' and tablename like 'retenc%' and indexname not in (select conname from pg_constraint) order by indexname`,
);
await get(
  'views',
  `select viewname n,definition def from pg_views where schemaname='public' and viewname like 'retenc%' order by viewname`,
);
await get(
  'trg',
  `select tgrelid::regclass::text t, tgname n,pg_get_triggerdef(oid) def from pg_trigger where tgrelid::regclass::text like 'retenc%' and not tgisinternal order by t,n`,
);
await get(
  'fns',
  `select proname n,pg_get_functiondef(oid) def from pg_proc where pronamespace='public'::regnamespace and proname like 'retenc%' order by proname,oid`,
);
await get(
  'rls',
  `select tablename,cmd,qual,with_check,roles from pg_policies where schemaname='public' and tablename like 'retenc%' order by tablename,policyname`,
);
const names =
  'retencion_impuestos retencion_impuesto_versiones retencion_entes retencion_ente_impuestos retencion_parametro_claves retencion_parametros retencion_clasificaciones retencion_clasificacion_codigos retencion_clasificacion_valores retencion_tarifas retencion_tarifa_versiones retencion_tarifa_tramos retencion_reglas retencion_regla_condiciones retencion_regla_pasos retencion_supuestos retencion_motivos_no_aplica retencion_licencia_tipos retenciones_conceptos retencion_formatos'.split(
    ' ',
  );
await get(
  'seed',
  names
    .map(
      (t) =>
        `select '${t}' t,coalesce(jsonb_agg(to_jsonb(s)-'actualizado_por'-'actualizado_en'-'created_at' order by to_jsonb(s)::text),'[]') data from public.${t} s`,
    )
    .join(' union all '),
);

await get(
  'actividades',
  'select codigo,descripcion,tipo,activa from public.actividades_economicas order by codigo',
);
await get(
  'tesoreria',
  "select proname n,pg_get_functiondef(oid) def from pg_proc where pronamespace='public'::regnamespace and proname like 'tesoreria_%reintegro_retencion' order by proname",
);
await get(
  'realtime',
  "select tablename from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename like 'retenc%' order by tablename",
);
