-- Variante de SD-BIZ con tres tablas operativas simplificadas.
-- Preservar la estructura original y detenerse ante datos o variantes desconocidas.
begin;
do $$
begin
  if exists(select from information_schema.columns where table_schema='public' and table_name='productos' and column_name='stock_actual')
    and not exists(select from information_schema.columns where table_schema='public' and table_name='facturas_venta' and column_name='sucursal_id') then
    lock table public.empresas,public.productos,public.facturas_venta in access exclusive mode;
    if exists(select from public.empresas) or exists(select from public.productos) or exists(select from public.facturas_venta)
      or to_regclass('public.sucursales') is not null or to_regnamespace('sd_legado') is not null then
      raise exception 'Variante con datos o dependencias. Requiere mapeo explícito.';
    end if;
    create schema sd_legado;
    revoke all on schema sd_legado from public,anon,authenticated;
    alter table public.empresas set schema sd_legado;
    alter table public.productos set schema sd_legado;
    alter table public.facturas_venta set schema sd_legado;
    revoke all on all tables in schema sd_legado from public,anon,authenticated;
  end if;
end $$;
commit;
