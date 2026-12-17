begin;
-- GT instala esta protección en órdenes, compras y servicios. En SD comparten cabecera.
create or replace function public.retencion_origen_con_documento()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.retencion_documento_origenes p
           where old.id in (p.orden_id,p.compra_directa_id,p.servicio_directo_id))
    or exists(select from public.retencion_documentos d
           where old.id in (d.compra_sd,d.orden_id,d.compra_directa_id,d.servicio_directo_id)) then
   raise exception 'RET_ORIGEN_CON_DOCUMENTO: la compra está vinculada a un documento fiscal.';
 end if;
 return old;
end $$;
revoke all on function public.retencion_origen_con_documento() from public,anon,authenticated,sd_biz_api;
drop trigger if exists trg_retencion_origen_con_documento on public.facturas_compra;
create trigger trg_retencion_origen_con_documento before delete on public.facturas_compra
for each row execute function public.retencion_origen_con_documento();
notify pgrst,'reload schema';
commit;
