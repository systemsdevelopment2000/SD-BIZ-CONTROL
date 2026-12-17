begin;
alter table public.facturas_venta add column if not exists medio_cobro text,
  add column if not exists cliente_historico jsonb;
alter table public.facturas_compra add column if not exists monto_exonerado_usd numeric(18,4) default 0;
alter table public.asientos_contables add column if not exists almacen_id uuid references public.almacenes(id);
alter table public.cobros add column if not exists factura_id uuid references public.facturas_venta(id);
alter table public.empresas add column if not exists porcentaje_retencion_iva numeric(5,2) default 75;
create sequence if not exists public.sd_retencion_numero;
revoke all on sequence public.sd_retencion_numero from public,anon,authenticated;
create table if not exists public.facturas_compra_detalles (
 id uuid primary key default gen_random_uuid(), factura_id uuid not null references public.facturas_compra(id),
 producto_id uuid not null references public.productos(id), cantidad numeric(14,4) not null check(cantidad>0),
 precio_unitario_usd numeric(18,4) not null check(precio_unitario_usd>0), clasificacion_fiscal text not null,
 monto_iva_usd numeric(18,4) not null, subtotal_neto_usd numeric(18,4) not null
);
create table if not exists public.pagos_proveedores (
 id uuid primary key default gen_random_uuid(), cuenta_id uuid not null references public.cuentas_por_pagar(id),
 usuario_id uuid not null references public.usuarios(id), monto_usd numeric(18,4) not null check(monto_usd>0),
 fecha date not null, tasa numeric(18,6) not null, metodo text not null
);
create table if not exists public.operaciones_sd (
 id uuid primary key, usuario_id uuid not null references public.usuarios(id),
 almacen_id uuid not null references public.almacenes(id), huella text not null, resultado jsonb
);
create unique index if not exists sd_caja_pos on public.cajas(sucursal_id,codigo) where codigo like 'POS-%';
create unique index if not exists sd_sesion_activa on public.sesiones_caja(caja_id) where estado='ABIERTA';
create index if not exists sd_kardex_alm on public.movimientos_kardex(almacen_id,fecha_hora);
create index if not exists sd_det_venta on public.facturas_venta_detalles(factura_id);
create index if not exists sd_det_asiento on public.asientos_detalles(asiento_id);
create index if not exists sd_venta_alm on public.facturas_venta(almacen_id,fecha_emision);
create index if not exists sd_compra_alm on public.facturas_compra(almacen_id,fecha_recepcion);

-- Solo el backend verifica identidad, pertenencia, permisos y ámbito.
do $$
declare t text;
begin
 foreach t in array array[
  'empresas',
  'sucursales',
  'almacenes',
  'roles',
  'usuarios',
  'usuarios_empresas',
  'tasas_cambio_bcv',
  'unidad_tributaria_historico',
  'reglas_fiscales',
  'conceptos_retencion_islr',
  'series_fiscales',
  'clientes',
  'proveedores',
  'categorias_productos',
  'unidades_medida',
  'productos',
  'existencias',
  'lotes',
  'movimientos_kardex',
  'facturas_venta',
  'facturas_venta_detalles',
  'notas_credito_venta',
  'facturas_compra',
  'comprobantes_retencion_iva',
  'comprobantes_retencion_islr',
  'cajas',
  'sesiones_caja',
  'cuentas_por_cobrar',
  'cuentas_por_pagar',
  'cobros',
  'cobros_aplicaciones',
  'cuentas_contables',
  'asientos_contables',
  'asientos_detalles',
  'bitacora_auditoria',
  'roles_permisos',
  'config',
  'respaldos',
  'facturas_compra_detalles',
  'pagos_proveedores',
  'operaciones_sd'
 ] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;
alter table sd_privado.recuperacion enable row level security;

commit;
