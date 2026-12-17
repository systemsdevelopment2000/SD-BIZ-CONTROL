begin;
grant select(id,razon_social,rif) on public.proveedores to authenticated;
drop policy if exists sd_fiscal_lectura on public.proveedores;
create policy sd_fiscal_lectura on public.proveedores for select to authenticated using((select public.sd_fiscal_admin()));
alter table sd_fiscal_config add column if not exists updated_at timestamptz default now();
alter table empresas alter column medio_emision_predeterminado set default 'DIGITAL';
insert into series_fiscales(empresa_id,sucursal_id,tipo_documento,medio_emision,serie,correlativo_actual)
 select empresa_id,sucursal_id,'FACTURA','DIGITAL',serie,max(numero_factura::bigint) from facturas_venta where serie in ('A','POS') and numero_factura ~ '^[0-9]{1,12}$' group by empresa_id,sucursal_id,serie
 on conflict(sucursal_id,tipo_documento,serie,medio_emision) do update set correlativo_actual=greatest(series_fiscales.correlativo_actual,excluded.correlativo_actual);
alter table comprobantes_retencion_islr alter column concepto_islr_id drop not null;
alter table comprobantes_retencion_islr add column if not exists codigo_gt text references retenciones_conceptos(codigo);
alter table retencion_documentos add column if not exists compra_sd uuid unique references facturas_compra(id);
alter table notas_credito_venta add column if not exists monto_igtf_usd numeric(18,4) default 0;
alter table notas_credito_venta add column if not exists credito_cliente_usd numeric(18,4) default 0;
create table if not exists sd_lote_venta(
 detalle_id uuid references facturas_venta_detalles(id), lote_id uuid references lotes(id),
 cantidad numeric(14,4) not null check(cantidad>0), primary key(detalle_id,lote_id));
create table if not exists sd_devoluciones(
 nota_id uuid references notas_credito_venta(id), detalle_id uuid references facturas_venta_detalles(id),
 cantidad numeric(14,4) not null check(cantidad>0), base numeric(18,4) not null, iva numeric(18,4) not null,
 primary key(nota_id,detalle_id));
create or replace function sd_empresa_gt() returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare x record; vigente date := (now() at time zone 'America/Caracas')::date;
begin
insert into retencion_empresas_receptoras(id,clave,nombre,rif,email,direccion_fiscal,es_agente_iva,es_contribuyente_especial,retiene_islr,pct_iva_general)
values(new.id,new.id,new.razon_social,case when retencion_rif_valido(new.rif) then new.rif else 'S/RIF' end,nullif(new.email,''),new.domicilio_fiscal,new.es_agente_retencion_iva,new.es_sujeto_pasivo_especial,new.es_agente_retencion_islr,new.porcentaje_retencion_iva)
on conflict(id) do update set nombre=excluded.nombre,rif=excluded.rif,email=excluded.email,direccion_fiscal=excluded.direccion_fiscal,es_agente_iva=excluded.es_agente_iva,es_contribuyente_especial=excluded.es_contribuyente_especial,retiene_islr=excluded.retiene_islr,pct_iva_general=excluded.pct_iva_general;
for x in select * from (values
 ('IVA','agente_retencion',new.es_agente_retencion_iva,old.es_agente_retencion_iva),
 ('ISLR','agente_retencion',new.es_agente_retencion_islr,old.es_agente_retencion_islr),
 ('IGTF','agente_percepcion',new.es_agente_percepcion_igtf,old.es_agente_percepcion_igtf),
 (null,'contribuyente_especial',new.es_sujeto_pasivo_especial,old.es_sujeto_pasivo_especial)
) as t(k,c,v,anterior) loop
if tg_op='UPDATE' and x.v is not distinct from x.anterior and exists(select from retencion_agente_condiciones where empresa_id=new.id::text and impuesto_clave is not distinct from x.k) then continue; end if;
update retencion_agente_condiciones set hasta=vigente-1 where empresa_id=new.id::text and impuesto_clave is not distinct from x.k and desde<vigente and hasta is null;
update retencion_agente_condiciones set valor=x.v where empresa_id=new.id::text and impuesto_clave is not distinct from x.k and desde=vigente;
if not found then
insert into retencion_agente_condiciones(empresa_id,impuesto_clave,condicion,valor,desde,motivo,fuente)
values(new.id,x.k,x.c,x.v,case when x.anterior is null or x.anterior=x.v then date '2000-01-01' else vigente end,'Ficha de empresa','SD-BIZ');
end if; end loop;
return new; end $$;
revoke all on function sd_empresa_gt() from public,authenticated,anon;
drop trigger if exists sd_empresa_gt on empresas;
create trigger sd_empresa_gt after insert or update on empresas for each row execute function sd_empresa_gt();
update empresas e set razon_social=razon_social where not exists(select from retencion_empresas_receptoras r where r.id=e.id::text);
do $$ declare t text; begin
foreach t in array array['sd_devoluciones','sd_lote_venta','lotes','notas_credito_venta','comprobantes_retencion_islr','retenciones','retencion_documentos','retencion_agente_condiciones','retenciones_conceptos','retencion_parametros','retencion_empresas_receptoras'] loop
execute format('alter table %I enable row level security',t);
if t not like 'reten%' then execute format('revoke all on %I from public,authenticated,anon',t);end if;
execute format('grant select on %I to sd_biz_api',t);
if t not in ('retencion_agente_condiciones','retenciones_conceptos','retencion_parametros','retencion_empresas_receptoras') then execute format('grant insert on %I to sd_biz_api',t);end if;
execute format('drop policy if exists sd_solo_backend on %I',t);
execute format('create policy sd_solo_backend on %I to sd_biz_api using(true) with check(true)',t);
end loop;end $$;
grant update on lotes to sd_biz_api;
grant execute on function retencion_empresa_practica(text,text,date),retencion_agente_condicion(text,text,text,date) to sd_biz_api;
grant select(empresa_id,codigo,telefono,email,direccion_fiscal,activo) on proveedores to authenticated;
grant update(razon_social,rif) on proveedores to authenticated;
drop policy if exists sd_fiscal_proveedor on proveedores;
create policy sd_fiscal_proveedor on proveedores for update to authenticated using((select sd_fiscal_admin())) with check((select sd_fiscal_admin()));
create or replace view sd_gt_proveedores with(security_invoker=true) as
select id,empresa_id,razon_social,rif,telefono,email,direccion_fiscal direccion,codigo numero_administracion,null::text actividad_economica,case when activo then 'activo' else 'inactivo' end estado from proveedores;
grant select(fecha_vigencia,tasa,moneda_origen,moneda_destino) on tasas_cambio_bcv to authenticated;
drop policy if exists sd_fiscal_tasas on tasas_cambio_bcv;
create policy sd_fiscal_tasas on tasas_cambio_bcv for select to authenticated using((select sd_fiscal_admin()));
create or replace view sd_gt_tasas with(security_invoker=true) as select fecha_vigencia,tasa from tasas_cambio_bcv where moneda_origen='USD' and moneda_destino='VES';
revoke all on sd_gt_proveedores,sd_gt_tasas from public,anon,authenticated;
grant select on sd_gt_proveedores,sd_gt_tasas to authenticated;
grant update(razon_social,rif) on sd_gt_proveedores to authenticated;

-- La declaración y el adjunto siguen editables. Los importes contabilizados son inmutables.
create or replace function sd_proteger_compra() returns trigger language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
 if tg_table_name='retencion_documentos' then
   if old.compra_sd is null and new.compra_sd is null then return coalesce(new,old); end if;
   if tg_op='INSERT' and current_user='sd_biz_api' then return new;end if;
 else
   if not exists(select from retencion_documentos where id in(old.documento_id,new.documento_id) and compra_sd is not null) then return coalesce(new,old);end if;
   if tg_op='INSERT' and (new.tipo not in ('IVA','ISLR') or current_user='sd_biz_api') then return new;end if;
   if tg_op='UPDATE' and new.estado<>'anulada' and
    (to_jsonb(new)-array['estado','declarada_at','declarada_por','fecha_entrega','comprobante_path','comprobante_nombre','updated_at'])=
    (to_jsonb(old)-array['estado','declarada_at','declarada_por','fecha_entrega','comprobante_path','comprobante_nombre','updated_at']) then return new;end if;
 end if;
 raise exception 'La compra ya está contabilizada. No se puede modificar por separado.';
end $$;
revoke all on function sd_proteger_compra() from public,anon,authenticated;
drop trigger if exists sd_integridad on retencion_documentos;
create trigger sd_integridad before insert or update or delete on retencion_documentos for each row execute function sd_proteger_compra();
drop trigger if exists sd_integridad on retenciones;
create trigger sd_integridad before insert or update or delete on retenciones for each row execute function sd_proteger_compra();

do $$ begin
 if to_regclass('storage.buckets') is not null then
 insert into storage.buckets(id,name,public) select b,b,false from unnest(array['sd-fiscal-externas','sd-fiscal-comprobantes','sd-fiscal-logos']) b on conflict(id) do nothing;
 drop policy if exists sd_adjuntos on storage.objects;
 create policy sd_adjuntos on storage.objects to authenticated using(bucket_id in ('sd-fiscal-externas','sd-fiscal-comprobantes','sd-fiscal-logos') and (select sd_fiscal_admin())) with check(bucket_id in ('sd-fiscal-externas','sd-fiscal-comprobantes','sd-fiscal-logos') and (select sd_fiscal_admin()));
 end if;
end $$;
notify pgrst,'reload schema';
commit;
