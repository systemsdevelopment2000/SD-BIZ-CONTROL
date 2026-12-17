import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const get = (n) => JSON.parse(fs.readFileSync(join(tmpdir(), 'sd-fiscal-meta', n + '.json')));
const cols = get('cols'),
  cons = get('cons'),
  tables = [...new Set(cols.map((x) => x.t))];
if (tables.length !== 39) throw Error('Cambió el contrato GT');
const out = [
  '-- GT 26882209 · instantánea fiscal 1.0.0. Aplicar mediante migrate.js.',
  'begin;',
  'set local check_function_bodies=off;',
  `create or replace function public.sd_fiscal_admin() returns boolean language sql stable security definer set search_path='' as $$
select exists(select from public.usuarios u join public.roles r on r.id=u.rol_id
where u.auth_user_id=auth.uid() and u.activo and u.archivado_en is null and r.activo and r.clave='admin'
and coalesce(auth.jwt()->'app_metadata'->>'cambio_clave','false')='false');
$$;
revoke all on function public.sd_fiscal_admin() from public,anon;
grant execute on function public.sd_fiscal_admin() to authenticated;
create table public.sd_fiscal_config(key text primary key,value jsonb not null);
insert into public.sd_fiscal_config values('retenciones.parametros','{}');
`,
];
const emit = (s) => out.push(s.trim() + ';');
for (const t of tables) {
  const defs = cols
    .filter((c) => c.t === t)
    .map((c) => {
      let def = c.ident
        ? ' generated always as identity'
        : c.gen
          ? ' generated always as (' + c.def + ') stored'
          : c.def && !c.def.includes('empresa-golden-touch')
            ? ' default ' + c.def
            : '';
      return '  ' + c.n + ' ' + c.typ + def + (c.nn ? ' not null' : '');
    });
  emit('create table public.' + t + ' (\n' + defs.join(',\n') + '\n)');
}
const omit = new Set([
  'retencion_documentos_proveedor_enlaces',
  'retencion_buzon_tocar',
  'retencion_documento_origenes_guarda',
  'retencion_origen_proveedor',
  'retencion_documento_origenes_proveedor',
  'retencion_reintegros_permiso',
  'retencion_reintegro_guardar',
  'retencion_agente_condiciones_al_json',
  'retencion_parametros_al_json',
  'retencion_empresa_inicializar_regimen_trg',
  'retencion_empresa_asegurar_condiciones_base',
  'retencion_origen_con_documento',
]);
for (const { n, def } of get('fns')) {
  if (omit.has(n)) continue;
  const trigger = /RETURNS trigger/i.test(def);
  let sql = def
    .replaceAll('public.config', 'public.sd_fiscal_config')
    .replaceAll("public.is_admin() or public.puede('retenciones')", 'public.sd_fiscal_admin()')
    .replaceAll("'empresa-golden-touch'", "'sin-empresa'")
    .replaceAll("SET search_path TO 'public'", 'SET search_path TO pg_catalog,public,pg_temp');
  if (!trigger) sql = sql.replace('SECURITY DEFINER', 'SECURITY INVOKER');
  if (/\bexecute\b|\bhttp|\bnet\.|public\.puede\(/i.test(sql)) throw Error(n);
  emit(sql);
}
for (const c of cons.filter((c) => c.k !== 'f'))
  emit('alter table public.' + c.t + ' add constraint "' + c.n + '" ' + c.def);
for (const { def } of get('idx')) emit(def);
for (const { t, data } of get('seed')) {
  if (!data.length) continue;
  const keys = Object.keys(data[0]).sort();
  const json = JSON.stringify(data).replaceAll('GOLDEN TOUCH 1127 C.A.', '').replaceAll("'", "''");
  emit(
    `insert into public.${t} (${keys}) select ${keys} from jsonb_populate_recordset(null::public.${t},'${json}'::jsonb)`,
  );
}
for (const c of cons.filter((c) => c.k === 'f' && (tables.includes(c.f) || c.f === 'proveedores')))
  emit('alter table public.' + c.t + ' add constraint "' + c.n + '" ' + c.def);
for (const { def } of get('trg')) if (!omit.has(def.split('FUNCTION ')[1].split('(')[0])) emit(def);
for (const { n, def } of get('views'))
  emit('create view public.' + n + ' with(security_invoker=true) as ' + def.replace(/;\s*$/, ''));
for (const t of [...tables, 'sd_fiscal_config']) {
  const canEdit = ![
    'retencion_historial',
    'retencion_numeros',
    'retenciones_secuencia',
    'retencion_empresas_receptoras',
  ].includes(t);
  emit(`alter table public.${t} enable row level security;
revoke all on public.${t} from public,anon,authenticated;
grant ${canEdit ? 'select,insert,update,delete' : 'select'} on public.${t} to authenticated;
create policy sd_gt_admin on public.${t} to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()))`);
}
emit(`do $$
declare f record;
begin
 for f in select oid::regprocedure as signature,prorettype='trigger'::regtype as trigger_fn from pg_proc where pronamespace='public'::regnamespace and proname like 'retenc%' loop
   execute format('revoke all on function %s from public,anon,authenticated',f.signature);
   if not f.trigger_fn then execute format('grant execute on function %s to authenticated,sd_biz_api',f.signature); end if;
 end loop;
end $$`);
for (const { n } of get('views'))
  emit(`revoke all on public.${n} from public,anon;
grant select on public.${n} to authenticated`);
emit('set local check_function_bodies=on');
emit('commit');
fs.writeFileSync(
  'database/gt-1.0.0.sql',
  out
    .join('\n')
    .replaceAll('\r', '')
    .replace(/[ \t]+$/gm, '') + '\n',
);
