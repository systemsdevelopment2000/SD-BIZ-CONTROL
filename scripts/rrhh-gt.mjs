import fs from 'node:fs';
const { cols, cons, idx, trg, fns, more } = JSON.parse(
  fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''),
);
const tables = [...new Set(cols.map((c) => c.t))];
let sql = `begin;
set local check_function_bodies=off;
create table sd_rrhh_config(key text primary key,value jsonb,updated_by text,updated_at timestamptz default now());
create table sd_rrhh_audit(actor uuid,fecha timestamptz default now(),tabla text,accion text,registro text);
create table sd_respaldo_nomina(periodo_id uuid, respaldada_por uuid,periodo jsonb,renglones jsonb);
create table sd_correlativos(clave text primary key,valor int,updated_at timestamptz default now());
alter table movimientos_caja add column if not exists ref_nomina_renglon_id uuid;
create function sd_rrhh_log() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.sd_rrhh_audit(actor,tabla,accion,registro) values(auth.uid(),tg_table_name,tg_op,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id'));
return null; end $$;
`;
function add(def) {
  sql += def + ';\n';
}
for (const t of tables)
  add(
    `create table public.${t}(\n${cols
      .filter((c) => c.t === t)
      .map((c) => '  ' + c.n + ' ' + c.typ + (c.nn ? ' not null' : '') + (c.def ? ' default ' + c.def : ''))
      .join(',\n')}\n)`,
  );
for (let { n, def } of [...more, ...fns]) {
  if (n === 'fn_auditar') continue;
  const trigger = def.includes('RETURNS trigger');
  if (n === 'nomina_vaciar_papelera')
    def = def.replace(
      /if auth.uid\(\) is null[\s\S]*?\) then/,
      "if not public.sd_fiscal_permiso('anular','rrhh') then",
    );
  if (!trigger && def.includes('LANGUAGE plpgsql'))
    def = def.replace(
      /\bbegin\b/i,
      `begin
 if not coalesce(public.sd_fiscal_permiso('${n.includes('borrar') || n.includes('vaciar') ? 'anular' : 'editar'}','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;`,
    );
  if (!trigger && def.includes('LANGUAGE sql')) def = def.replace('SECURITY DEFINER', 'SECURITY INVOKER');
  add(
    def
      .replaceAll('public.is_admin()', 'public.sd_fiscal_admin()')
      .replaceAll("public.puede('rrhh')", "public.sd_fiscal_permiso('editar','rrhh')")
      .replaceAll("public.puede_full('rrhh')", "public.sd_fiscal_permiso('anular','rrhh')")
      .replaceAll('backup_20261116_nomina_papelera', 'sd_respaldo_nomina')
      .replaceAll('choferes_conductores', 'sd_conductores')
      .replaceAll('correlativos', 'sd_correlativos'),
  );
  add(`alter function public.${n} set search_path=pg_catalog,public,pg_temp`);
  add(`revoke all on function public.${n} from public,anon,authenticated`);
  if (!trigger) add(`grant execute on function public.${n} to authenticated`);
}
for (const c of cons.sort((a, b) => Number(a.k === 'f') - Number(b.k === 'f')))
  add(`alter table ${c.t} add constraint ${c.n} ${c.def}`);
add(
  'create table sd_conductores(personal_id uuid primary key references personal on delete cascade,tarifa_viaje_usd numeric,activo boolean,created_by text,observaciones text)',
);
for (const c of [...idx, ...trg])
  if (!c.def.includes('gin_trgm_ops')) add(c.def.replace('fn_auditar()', 'sd_rrhh_log()'));
for (const t of [
  ...tables,
  'sd_rrhh_config',
  'sd_rrhh_audit',
  'sd_respaldo_nomina',
  'sd_correlativos',
  'sd_conductores',
]) {
  add(`alter table ${t} enable row level security;
revoke all on ${t} from public,anon,authenticated`);
  if (['sd_rrhh_audit', 'sd_respaldo_nomina', 'sd_correlativos'].includes(t)) continue;
  add(`grant select,insert,update,delete on ${t} to authenticated`);
  for (const [verb, action] of Object.entries({
    select: 'ver',
    insert: 'crear',
    update: 'editar',
    delete: 'anular',
  }))
    add(
      `create policy rrhh_${verb} on ${t} for ${verb} to authenticated ${verb === 'insert' ? 'with check' : 'using'} ((select public.sd_fiscal_permiso('${action}','rrhh')))`,
    );
}
sql += `create function sd_rrhh_empresa() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.rrhh_empresas(clave,nombre,rif,domicilio)
values(case when exists(select from public.rrhh_empresas where clave='SD') then upper(left(new.id::text,8)) else 'SD' end,new.razon_social,new.rif,new.domicilio_fiscal);
return new; end $$;
create trigger sd_rrhh_empresa after insert on empresas for each row execute function sd_rrhh_empresa();
insert into rrhh_empresas(clave,nombre,rif,domicilio) select case when row_number() over(order by id)=1 then 'SD' else upper(left(id::text,8)) end,razon_social,rif,domicilio_fiscal from empresas;
do $$ begin
if to_regclass('storage.buckets') is not null then
insert into storage.buckets(id,name,public) select b,b,b='rrhh-empresas-logos' from unnest(array['personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos']) b;
${Object.entries({ select: 'ver', insert: 'crear', update: 'editar', delete: 'anular' })
  .map(
    ([v, a]) =>
      `create policy sd_rrhh_${v} on storage.objects for ${v} to authenticated ${v === 'insert' ? 'with check' : 'using'} (bucket_id in ('personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos') and (select public.sd_fiscal_permiso('${a}','rrhh')));`,
  )
  .join('\n')}
end if; end $$;
do $$ declare t text;
begin
if exists(select from pg_publication where pubname='supabase_realtime') then
foreach t in array array['personal','personal_cargos','personal_sueldos','personal_familiares','personal_documentos','anticipos_prestamos','anticipos_pagos','minutas','minuta_adjuntos','nomina_periodos','nomina_renglones','rrhh_descansos','rrhh_descansos_config','rrhh_empresas','rrhh_eventos','rrhh_tabulador','rrhh_tabulador_historial','rrhh_transferencias_empresa'] loop
 execute format('alter publication supabase_realtime add table public.%I',t);
end loop;
end if; end $$;
set local check_function_bodies=on;
commit;
`;
fs.writeFileSync('database/rrhh-1.0.sql', sql.replaceAll("'GT'", "'SD'").replace(/[ \t]+$/gm, ''));
