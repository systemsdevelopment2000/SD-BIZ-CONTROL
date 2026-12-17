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
