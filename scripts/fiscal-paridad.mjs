import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const get = (n) =>
  JSON.parse(fs.readFileSync(join(tmpdir(), 'sd-fiscal-meta', n + '.json'), 'utf8').replace(/^\uFEFF/, ''));
const base = fs.readFileSync('database/gt-1.0.0.sql', 'utf8');
const sql = ['-- Distribución fiscal GT 1.1.0 (incremental).', 'begin;'];
const add = (s) => sql.push(s.trim() + ';');
if (get('rls').length !== 118 || get('fns').length !== 89 || get('tesoreria').length !== 3)
  throw Error('Revisar contrato fiscal');
add(
  `insert into actividades_economicas select * from jsonb_populate_recordset(null::actividades_economicas,'${JSON.stringify(get('actividades')).replaceAll("'", "''")}') on conflict(codigo) do nothing`,
);
add(`create or replace function public.retencion_reintegros_permiso(p_accion text) returns boolean language sql stable security invoker set search_path='' as $$
select case p_accion when 'lectura' then public.sd_fiscal_permiso('ver') or public.sd_fiscal_permiso('ver','finanzas')
when 'gestionar' then public.sd_fiscal_permiso('crear') or public.sd_fiscal_permiso('crear','finanzas')
when 'cobrar' then public.sd_fiscal_permiso('crear','finanzas') else false end $$`);
for (const { n, def } of [...get('fns'), ...get('tesoreria')]) {
  if (
    n === 'retencion_reintegros_permiso' ||
    (base.includes('FUNCTION public.' + n + '(') && !def.includes('public.is_admin()'))
  )
    continue;
  let f = def
    .replaceAll('\r', '')
    .replace(/SET search_path TO .*/, 'SET search_path TO pg_catalog,public,pg_temp')
    .replaceAll("public.is_admin() or public.puede('retenciones')", "public.sd_fiscal_permiso('editar')")
    .replaceAll('public.config', 'public.sd_fiscal_config')
    .replaceAll("concat_ws(' ', u.nombre, u.apellido)", 'u.nombre_completo')
    .replaceAll('u.id = auth.uid()', 'u.auth_user_id = auth.uid()')
    .replaceAll('empresa-golden-touch', 'sin-empresa')
    .replaceAll('golden_touch', 'sd_biz')
    .replaceAll(/public\.(ordenes|compras_directas|servicios_directos)\b/g, 'public.sd_gt_ordenes')
    .replace(
      "estado::text='activo'",
      "activo and codigo in ('RET-USD','RET-VES') and empresa_id::text=r.empresa_id",
    )
    .replace(
      "c.moneda<>r.moneda or coalesce(c.externo,false) or c.tipo='centro_acopio'",
      "(case when c.moneda_principal='VES' then 'Bs' else 'USD' end)<>r.moneda",
    )
    .replace('or exists(select 1 from public.compras_reintegros where movimiento_id=p_movimiento)', '')
    .replace(
      'where id=p_movimiento for update',
      'where id=p_movimiento and caja_id in (select id from public.cajas where empresa_id::text=r.empresa_id) for update',
    )
    .replace(
      "if oid is not null and empresa<>'sin-empresa' then raise exception 'La orden de Compras pertenece a Golden Touch'; end if;",
      "if oid is not null and not exists(select from public.facturas_compra where id=oid and empresa_id::text=empresa) then raise exception 'Orden ajena a la empresa'; end if;",
    );
  if (n === 'retencion_buzon_tocar') f = f.replace('LANGUAGE plpgsql', 'LANGUAGE plpgsql SECURITY DEFINER');
  if (n === 'retencion_empresa_inicializar_regimen_trg')
    f = f.replace(
      'BEGIN',
      `BEGIN
 if exists(select from public.empresas where id::text=new.id) then return new;end if;`,
    );
  if (n === 'retencion_agente_condiciones_al_json')
    f = f
      .replace(
        'begin\n  update public.sd_fiscal_config',
        'declare empresa text; begin\n  for empresa in select distinct empresa_id from public.retencion_agente_condiciones loop\n  update public.sd_fiscal_config',
      )
      .replaceAll('public.retencion_agente_condicion(', 'public.retencion_agente_condicion(empresa,')
      .replace(
        "where key = 'retenciones.parametros';",
        "where key = 'retenciones.parametros.'||empresa; end loop;",
      );
  if (n === 'retencion_origen_proveedor') f = f.replace('SECURITY DEFINER', 'SECURITY INVOKER');
  if (n === 'retencion_reintegro_guardar')
    f = f.replace(
      ' clave:=nullif',
      ` if not exists(select from public.retencion_empresas_receptoras where id=empresa) then raise exception 'Selecciona una empresa fiscal';end if;
 clave:=nullif`,
    );
  if (/public\.puede\(|public\.is_admin\(|\bexecute\b/i.test(f)) throw Error(n);
  add(f);
}
for (const c of get('cons').filter((c) => c.k === 'f' && !base.includes(c.n))) {
  const fk = c.def.replace(
    /REFERENCES (ordenes|compras_directas|servicios_directos)\(/,
    'REFERENCES facturas_compra(',
  );
  add(
    `do $$begin if not exists(select from pg_constraint where conrelid='public.${c.t}'::regclass and conname='${c.n}') then alter table public.${c.t} add constraint ${c.n} ${fk};end if;end $$`,
  );
}
for (const { t, def } of get('trg'))
  if (!base.includes(def)) {
    const [_, name, table] = def.match(/^CREATE TRIGGER (\w+).*? ON (?:public\.)?(\w+)/);
    add('drop trigger if exists ' + name + ' on public.' + table);
    add(def);
  }
add(`do $$declare f record;begin
for f in select oid::regprocedure sig,proname,prorettype='trigger'::regtype trg from pg_proc where pronamespace='public'::regnamespace and (proname like 'retenc%' or proname like 'tesoreria_%reintegro_retencion') loop
 execute format('revoke all on function %s from public,anon,authenticated,sd_biz_api',f.sig);
 if not f.trg and f.proname<>'retencion_empresa_asegurar_condiciones_base' then execute format('grant execute on function %s to authenticated',f.sig);end if;
 if f.proname in ('retencion_empresa_practica','retencion_agente_condicion','retencion_rif_valido','retencion_parametro') then execute format('grant execute on function %s to sd_biz_api',f.sig);end if;
end loop;end $$`);
const policies = get('rls');
for (const table of new Set(policies.map((p) => p.tablename))) {
  const t = 'public.' + table;
  add('drop policy if exists sd_gt_admin on ' + t);
  add('revoke all on ' + t + ' from authenticated');
  const cmds = new Set(policies.filter((p) => p.tablename === table).map((p) => p.cmd));
  if (cmds.has('ALL')) {
    cmds.delete('ALL');
    for (const cmd of ['SELECT', 'UPDATE', 'INSERT', 'DELETE']) cmds.add(cmd);
  }
  if (['retencion_historial', 'retencion_numeros', 'retenciones_secuencia'].includes(table)) {
    cmds.clear();
    cmds.add('SELECT');
  }
  add('grant ' + [...cmds].join(',') + ' on ' + t + ' to authenticated');
}
for (const [i, { tablename, cmd, qual, with_check }] of policies.entries()) {
  const name = 'gt_' + String(i + 1).padStart(3, '0'),
    t = 'public.' + tablename;
  const action = { SELECT: 'ver', INSERT: 'crear', UPDATE: 'editar', DELETE: 'anular', ALL: 'editar' }[cmd];
  function adapt(expr) {
    if (!expr) return '';
    if (expr.includes('retencion_reintegros_permiso')) return expr;
    let test = `(select public.sd_fiscal_permiso('${action}'))`;
    if (expr.includes("puede('tesoreria'"))
      test = `(${test} or (select public.sd_fiscal_permiso('${action}','finanzas')))`;
    if (expr.includes('EXISTS')) test += ' AND ' + expr.slice(expr.indexOf('(EXISTS'), -1);
    return test;
  }
  add('drop policy if exists ' + name + ' on ' + t);
  add(
    `create policy ${name} on ${t} for ${cmd} to authenticated${qual ? ' using (' + adapt(qual) + ')' : ''}${with_check ? ' with check (' + adapt(with_check) + ')' : ''}`,
  );
}
const realtime = get('realtime').map((r) => r.tablename);
if (realtime.length !== 34 || realtime.some((t) => !policies.some((p) => p.tablename === t)))
  throw Error('Publicación fiscal diferente');
add(`do $$ declare t text;begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) then
 foreach t in array array['${realtime.join("','")}'] loop
 if not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
 execute format('alter publication supabase_realtime add table public.%I',t);
 end if;end loop;end if;end $$`);
add("notify pgrst,'reload schema'");
add('commit');
fs.writeFileSync('database/gt-1.1.0.sql', sql.join('\n').replace(/[ \t]+$/gm, '') + '\n');
