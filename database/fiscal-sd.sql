-- Adaptador de persistencia SD-BIZ. Se ejecuta antes de la distribución fiscal 1.1.
begin;
alter table sd_fiscal_config add column if not exists updated_by text;
-- Los reportes consolidados y la configuración son globales en GT.
-- Se exige cobertura de todas las empresas y almacenes para exponerlos directamente.
create or replace function public.sd_fiscal_permiso(accion text, modulo text default 'retenciones')
returns boolean language sql stable security definer set search_path='' as $$
select public.sd_fiscal_admin() or exists(
 select from public.usuarios u join public.roles r on r.id=u.rol_id join public.roles_permisos p on p.rol_id=r.id
 where u.auth_user_id=auth.uid() and u.activo and r.activo and u.archivado_en is null
 and coalesce(auth.jwt()->'app_metadata'->>'cambio_clave','false')='false'
 and p.permisos->modulo->>'ver'='true' and p.permisos->modulo->>accion='true'
 and exists(select from public.almacenes)
 and not exists(select from public.empresas e where not exists(
 select from public.usuarios_empresas ue where ue.usuario_id=u.id and ue.empresa_id=e.id
 and ue.sucursal_predeterminada_id is null and (ue.rol_especifico_id is null or ue.rol_especifico_id=r.id)))
 and not exists(select from public.almacenes a where coalesce(p.permisos->'almacenes'->>a.id::text,'') not in ('TOTAL',case when accion='ver' then 'LECTURA' else 'TOTAL' end))
)
$$;
revoke all on function sd_fiscal_permiso(text,text) from public,anon;
grant execute on function sd_fiscal_permiso(text,text) to authenticated;
create or replace function sd_fiscal_acceso() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('ver',public.sd_fiscal_permiso('ver'),'crear',public.sd_fiscal_permiso('crear'),'editar',public.sd_fiscal_permiso('editar'),'anular',public.sd_fiscal_permiso('anular'),'tesoreria',public.sd_fiscal_permiso('crear','finanzas'))
$$;
revoke all on function sd_fiscal_acceso() from public,anon;
grant execute on function sd_fiscal_acceso() to authenticated;

create table if not exists actividades_economicas(codigo text primary key,descripcion text not null,tipo text,activa boolean default true);
create table if not exists adjuntos_directos(id uuid primary key default gen_random_uuid(),modulo text not null,ref_id uuid references facturas_compra not null,es_factura boolean,bucket text not null,path text not null,nombre text,created_at timestamptz default now());
alter table facturas_compra add column if not exists retencion_finalizada boolean default false,
 add column if not exists retencion_finalizada_por text,add column if not exists retencion_finalizada_en timestamptz,
 add column if not exists retencion_iva_path text,add column if not exists retencion_iva_nombre text,
 add column if not exists retencion_islr_path text,add column if not exists retencion_islr_nombre text,
 add column if not exists retencion_municipal_path text,add column if not exists retencion_municipal_nombre text;
create or replace view sd_gt_ordenes with(security_invoker=true) as select
 id,empresa_id,proveedor_id,numero_factura_proveedor codigo,numero_factura_proveedor oc_codigo,
 numero_factura_proveedor factura_numero,numero_control_proveedor factura_control,fecha_emision factura_fecha,
 'factura'::text comprobante_tipo,created_at,created_at oc_creada_en,created_at oc_emitida_en,
 null::text factura_recepcion_path,'recibida'::text estado,'USD'::text total_moneda,'USD'::text moneda,total_factura_usd total,
 monto_iva_general_usd+monto_iva_reducido_usd iva_monto,0::numeric igtf_monto,
 'antes_de_pagar'::text retencion_momento,retencion_finalizada,retencion_finalizada_por,retencion_finalizada_en,
 retencion_iva_path,retencion_iva_nombre,retencion_islr_path,retencion_islr_nombre,retencion_municipal_path,retencion_municipal_nombre
 from facturas_compra;
create or replace view sd_gt_compras with(security_invoker=true) as select o.*,p.razon_social proveedor_nombre,o.total gasto from sd_gt_ordenes o join proveedores p on p.id=o.proveedor_id;
create or replace view sd_gt_servicios with(security_invoker=true) as select * from sd_gt_compras where id in(select factura_id from facturas_compra_detalles l join productos p on p.id=l.producto_id where p.tipo_producto='SERVICIO');
create or replace view origen_facturas_adjuntos_estado with(security_invoker=true) as
 select a.id adjunto_id,a.modulo,a.ref_id origen_id,case a.modulo when 'compra' then 'compra_directa' when 'servicio' then 'servicio_directo' else 'oc' end origen_tipo,
 a.bucket,a.path,a.nombre,a.created_at,o.codigo,o.proveedor_id,o.proveedor_nombre,exists(select from retencion_documento_origenes r where r.adjunto_id=a.id) registrado
 from adjuntos_directos a join sd_gt_compras o on o.id=a.ref_id where a.es_factura is not false;
create or replace view origenes_sin_factura with(security_invoker=true) as select o.id origen_id,'oc'::text origen_tipo,o.codigo,o.proveedor_id,o.proveedor_nombre,o.created_at desde from sd_gt_compras o where not exists(select from retencion_documentos d where d.compra_sd=o.id or d.orden_id=o.id);
grant select(id,nombre_completo,email,departamento,activo,archivado_en) on usuarios to authenticated;
drop policy if exists sd_gt_directorio on usuarios;
create policy sd_gt_directorio on usuarios for select to authenticated using((select sd_fiscal_permiso('ver')) and activo and archivado_en is null);
create or replace view sd_gt_usuarios with(security_invoker=true) as select id,nombre_completo nombre,email,departamento,activo from usuarios where sd_fiscal_permiso('ver') and activo and archivado_en is null;
create or replace view sd_gt_empresas with(security_invoker=true) as select id,nombre,nombre razon_social,rif,activo,direccion_fiscal,telefono,email,clave,orden from retencion_empresas_receptoras;

alter table cajas add column if not exists saldo numeric default 0 not null;
create table if not exists caja_saldos(id uuid primary key default gen_random_uuid(),caja_id uuid not null references cajas,cuenta text not null,moneda text not null,saldo numeric not null default 0,updated_at timestamptz default now(),unique(caja_id,cuenta,moneda));
create table if not exists movimientos_caja(id uuid primary key default gen_random_uuid(),caja_id uuid references cajas not null,tipo text not null,monto numeric not null,moneda text not null,saldo_antes numeric,saldo_despues numeric,cuenta text,motivo text,categoria text,ref_orden_id uuid references facturas_compra,actor text,nota_entrega text,at timestamptz default now());
create or replace function sd_cajas_fiscales() returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
 insert into cajas(empresa_id,sucursal_id,codigo,nombre,moneda_principal)
 select new.empresa_id,new.id,'RET-'||m,'Reintegros '||left(new.nombre,80)||' '||m,m from unnest(array['USD','VES']) m
 where not exists(select from cajas c where c.sucursal_id=new.id and c.codigo='RET-'||m);
 return new;
end $$;
revoke all on function sd_cajas_fiscales() from public,anon,authenticated;
drop trigger if exists sd_cajas_fiscales on sucursales;
create trigger sd_cajas_fiscales after insert on sucursales for each row execute function sd_cajas_fiscales();
insert into cajas(empresa_id,sucursal_id,codigo,nombre,moneda_principal)
 select s.empresa_id,s.id,'RET-'||m,'Reintegros '||left(s.nombre,80)||' '||m,m from sucursales s cross join unnest(array['USD','VES']) m
 where not exists(select from cajas c where c.sucursal_id=s.id and c.codigo='RET-'||m);
create or replace view sd_gt_cajas with(security_invoker=true) as select id,empresa_id,nombre,case when moneda_principal='VES' then 'Bs' else 'USD' end moneda,false externo from cajas where activo and codigo in('RET-USD','RET-VES');
do $$ declare t text;begin
foreach t in array array['actividades_economicas','adjuntos_directos','movimientos_caja','caja_saldos','cajas','facturas_compra_detalles','productos','facturas_compra','sd_fiscal_config','proveedores','tasas_cambio_bcv'] loop
 execute format('alter table %I enable row level security',t);
 execute format('drop policy if exists sd_gt_leer on %I',t);
 execute format('create policy sd_gt_leer on %I for select to authenticated using((select sd_fiscal_permiso(''ver'')))',t);
 if t in ('actividades_economicas','adjuntos_directos','movimientos_caja','caja_saldos') then
 execute format('revoke all on %I from public,anon,authenticated',t);
 execute format('grant select on %I to authenticated',t);
 end if;
end loop;
foreach t in array array['sd_gt_servicios','sd_gt_usuarios','sd_gt_ordenes','sd_gt_compras','origen_facturas_adjuntos_estado','origenes_sin_factura','sd_gt_cajas','sd_gt_empresas'] loop
 execute format('revoke all on %I from public,anon,authenticated',t);
 execute format('grant select on %I to authenticated',t);
end loop;
end $$;
grant select(factura_id,producto_id) on facturas_compra_detalles to authenticated;
grant select(id,tipo_producto) on productos to authenticated;
grant select(id,empresa_id,nombre,moneda_principal,codigo,activo) on cajas to authenticated;
grant select(id,empresa_id,proveedor_id,numero_factura_proveedor,numero_control_proveedor,fecha_emision,created_at,total_factura_usd,monto_iva_general_usd,monto_iva_reducido_usd,retencion_finalizada,retencion_finalizada_por,retencion_finalizada_en,retencion_iva_path,retencion_iva_nombre,retencion_islr_path,retencion_islr_nombre,retencion_municipal_path,retencion_municipal_nombre) on facturas_compra to authenticated;
grant update(retencion_finalizada,retencion_finalizada_por,retencion_finalizada_en,retencion_iva_path,retencion_iva_nombre,retencion_islr_path,retencion_islr_nombre,retencion_municipal_path,retencion_municipal_nombre) on facturas_compra,sd_gt_ordenes to authenticated;
drop policy if exists sd_gt_finalizar on facturas_compra;
create policy sd_gt_finalizar on facturas_compra for update to authenticated using((select sd_fiscal_permiso('editar'))) with check((select sd_fiscal_permiso('editar')));
drop policy if exists sd_gt_config on sd_fiscal_config;
create policy sd_gt_config on sd_fiscal_config to authenticated using((select sd_fiscal_permiso('editar'))) with check((select sd_fiscal_permiso('editar')));
-- Los ajustes fiscales de cada sede y los datos compartidos conservan claves distintas.
create or replace function sd_preparar_ficha() returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
 insert into sd_fiscal_config(key,value) values('retenciones.parametros.'||new.id,'{}') on conflict do nothing;
 return new;
end $$;
revoke all on function sd_preparar_ficha() from public,anon,authenticated;
drop trigger if exists sd_preparar_ficha on retencion_empresas_receptoras;
create trigger sd_preparar_ficha before insert on retencion_empresas_receptoras for each row execute function sd_preparar_ficha();
insert into sd_fiscal_config(key,value) select 'retenciones.parametros.'||id,'{}' from retencion_empresas_receptoras on conflict do nothing;
update sd_fiscal_config set value=jsonb_strip_nulls(jsonb_build_object('unidad_tributaria',retencion_parametro(null,'ut',current_date),'iva_retencion',retencion_parametro('IVA','pct_retencion',current_date),'iva_alicuota',retencion_parametro('IVA','alicuota',current_date),'igtf_alicuota',retencion_parametro('IGTF','alicuota',current_date)))||value where key='retenciones.parametros';
do $$declare b text;begin
 if to_regclass('storage.objects') is not null then
  b:='bucket_id in (''sd-fiscal-externas'',''sd-fiscal-comprobantes'',''sd-fiscal-logos'')';
  drop policy if exists sd_gt_adjuntos_lectura on storage.objects;
  drop policy if exists sd_gt_adjuntos_alta on storage.objects;
  drop policy if exists sd_gt_adjuntos_edicion on storage.objects;
  drop policy if exists sd_gt_adjuntos_baja on storage.objects;
  execute 'create policy sd_gt_adjuntos_lectura on storage.objects for select to authenticated using ('||b||' and (select public.sd_fiscal_permiso(''ver'')))';
  execute 'create policy sd_gt_adjuntos_alta on storage.objects for insert to authenticated with check ('||b||' and (select public.sd_fiscal_permiso(''crear'')))';
  execute 'create policy sd_gt_adjuntos_edicion on storage.objects for update to authenticated using ('||b||' and (select public.sd_fiscal_permiso(''editar'')))';
  execute 'create policy sd_gt_adjuntos_baja on storage.objects for delete to authenticated using ('||b||' and (select public.sd_fiscal_permiso(''anular'')))';
 end if;
end $$;
commit;
