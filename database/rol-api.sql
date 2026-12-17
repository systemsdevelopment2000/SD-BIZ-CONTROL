-- La aplicación valida el usuario de Supabase Auth y autoriza cada solicitud.
-- El rol del pool no administra objetos ni tiene acceso a Auth ni a recuperación.
begin;
do $$
declare
  tabla text;
  permisos text;
begin
  if not exists (select from pg_roles where rolname='sd_biz_api') then
    create role sd_biz_api nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
  end if;
  grant usage on schema public to sd_biz_api;
  grant usage on sequence public.sd_retencion_numero to sd_biz_api;
  foreach tabla in array array[
    'roles','roles_permisos','usuarios','categorias_productos','unidades_medida',
    'empresas','sucursales','almacenes','usuarios_empresas','tasas_cambio_bcv','clientes','proveedores','productos',
    'cajas','sesiones_caja','existencias','movimientos_kardex','series_fiscales','facturas_venta','facturas_venta_detalles',
    'facturas_compra','facturas_compra_detalles','comprobantes_retencion_iva','cuentas_por_cobrar','cuentas_por_pagar',
    'cuentas_contables','asientos_contables','asientos_detalles','pagos_proveedores','cobros','cobros_aplicaciones',
    'bitacora_auditoria','operaciones_sd'
  ] loop
    permisos := case
      when tabla in ('roles','roles_permisos','usuarios','categorias_productos','unidades_medida') then 'select'
      when tabla='usuarios_empresas' then 'select,insert,delete'
      when tabla in ('empresas','productos','tasas_cambio_bcv','sesiones_caja','existencias','series_fiscales','facturas_venta',
        'facturas_compra','cuentas_por_cobrar','cuentas_por_pagar','operaciones_sd') then 'select,insert,update'
      else 'select,insert'
    end;
    execute format('grant %s on public.%I to sd_biz_api',permisos,tabla);
    if not exists(select from pg_policies where schemaname='public' and tablename=tabla and policyname='sd_solo_backend') then
      execute format('create policy sd_solo_backend on public.%I to sd_biz_api using (true) with check (true)',tabla);
    end if;
  end loop;
end $$;
commit;
