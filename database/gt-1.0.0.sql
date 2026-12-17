-- GT 26882209 · instantánea fiscal 1.0.0. Aplicar mediante migrate.js.
begin;
set local check_function_bodies=off;
create or replace function public.sd_fiscal_admin() returns boolean language sql stable security definer set search_path='' as $$
select exists(select from public.usuarios u join public.roles r on r.id=u.rol_id
where u.auth_user_id=auth.uid() and u.activo and u.archivado_en is null and r.activo and r.clave='admin'
and coalesce(auth.jwt()->'app_metadata'->>'cambio_clave','false')='false');
$$;
revoke all on function public.sd_fiscal_admin() from public,anon;
grant execute on function public.sd_fiscal_admin() to authenticated;
create table public.sd_fiscal_config(key text primary key,value jsonb not null);
insert into public.sd_fiscal_config values('retenciones.parametros','{}');

create table public.retencion_agente_condiciones (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text,
  condicion text not null,
  valor boolean not null,
  desde date not null,
  hasta date,
  motivo text not null,
  fuente text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text,
  empresa_id text not null
);
create table public.retencion_agente_imagenes (
  id uuid default gen_random_uuid() not null,
  clase text not null,
  ruta text not null,
  nombre_archivo text,
  firmante text,
  desde date default CURRENT_DATE not null,
  activo boolean default true not null,
  motivo text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_ajustes (
  id boolean default true not null,
  otro_sistema_nombre text,
  otro_sistema_en_totales boolean default false not null,
  agrupar_iva boolean default false not null,
  motivo_cambio text,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_clasificacion_codigos (
  id uuid default gen_random_uuid() not null,
  clasificacion_id uuid not null,
  codigo text not null,
  descripcion text not null,
  orden integer default 100 not null,
  activo boolean default true not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_clasificacion_valores (
  id uuid default gen_random_uuid() not null,
  codigo_id uuid not null,
  sujeto text,
  pct numeric,
  base_pct numeric default 100 not null,
  minimo numeric,
  minimo_unidad text,
  sustraendo_factor numeric,
  desde date not null,
  hasta date,
  fuente text,
  motivo text not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text,
  tarifa_id uuid
);
create table public.retencion_clasificaciones (
  id uuid default gen_random_uuid() not null,
  clave text,
  nombre text not null,
  impuesto_clave text,
  ente_id uuid,
  descripcion text,
  fuente text,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_contraparte_actividades (
  id uuid default gen_random_uuid() not null,
  proveedor_id uuid not null,
  ciiu_codigo text,
  ente_id uuid,
  ordenanza_codigo text,
  descripcion text,
  principal boolean default false not null,
  desde date default CURRENT_DATE not null,
  hasta date,
  activa boolean default true not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text,
  clasificacion_codigo_id uuid
);
create table public.retencion_contraparte_perfiles (
  id uuid default gen_random_uuid() not null,
  proveedor_id uuid not null,
  tipo_persona text not null,
  residente boolean default true not null,
  sujeto text generated always as (
CASE
    WHEN (tipo_persona = 'natural'::text) THEN
    CASE
        WHEN residente THEN 'PNR'::text
        ELSE 'PNNR'::text
    END
    ELSE
    CASE
        WHEN residente THEN 'PJD'::text
        ELSE 'PJND'::text
    END
END) stored,
  tipo_contribuyente text default 'ordinario'::text not null,
  es_agente_retencion boolean default false not null,
  licencia_tipo text,
  licencia_numero text,
  licencia_estado text default 'por_solicitar'::text not null,
  licencia_vence date,
  licencia_ente_id uuid,
  datos_solicitados_en timestamp with time zone,
  observacion text,
  motivo text,
  desde date default CURRENT_DATE not null,
  hasta date,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_decisiones (
  id uuid default gen_random_uuid() not null,
  documento_id uuid not null,
  impuesto_clave text not null,
  decision text not null,
  motivo_id uuid,
  motivo_texto text,
  detalle text,
  regla_id uuid,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_documento_origenes (
  id uuid default gen_random_uuid() not null,
  documento_id uuid not null,
  orden_id uuid,
  compra_directa_id uuid,
  servicio_directo_id uuid,
  adjunto_id uuid,
  creado_por text,
  created_at timestamp with time zone default now() not null
);
create table public.retencion_documentos (
  id uuid default gen_random_uuid() not null,
  rol text not null,
  tipo_documento text default 'factura'::text not null,
  documento_afectado_id uuid,
  factura_afectada_nro text,
  proveedor_id uuid,
  rif text,
  razon_social text,
  sujeto text,
  factura_nro text,
  factura_control text,
  factura_fecha date,
  factura_total numeric,
  exento numeric,
  iva_alicuota numeric,
  iva_monto numeric,
  moneda text default 'Bs'::text not null,
  tasa numeric,
  orden_id uuid,
  compra_directa_id uuid,
  servicio_directo_id uuid,
  operacion text,
  concepto text,
  nota text,
  actor text,
  actor_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  empresa_id text not null
);
create table public.retencion_empresas_receptoras (
  id text not null,
  clave text not null,
  nombre text not null,
  nombre_corto text,
  rif text not null,
  color_badge text default '#64748b'::text not null,
  activo boolean default true not null,
  orden integer default 10 not null,
  email text,
  telefono text,
  direccion_fiscal text,
  municipio text,
  estado text,
  licencia_municipal text,
  es_agente_iva boolean default true not null,
  es_contribuyente_especial boolean default false not null,
  retiene_islr boolean default true not null,
  retiene_municipal boolean default false not null,
  pct_iva_general numeric(5,2) default 75 not null,
  imprimir_original_y_copia boolean default true not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  actualizado_por text,
  pct_iva_especial numeric default 100 not null,
  pct_igtf numeric default 3 not null,
  iva_alicuota numeric default 16 not null,
  alicuota_municipal numeric default 1 not null
);
create table public.retencion_ente_impuestos (
  id uuid default gen_random_uuid() not null,
  ente_id uuid not null,
  impuesto_clave text not null,
  activo boolean default true not null,
  desde date default CURRENT_DATE not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_ente_logos (
  id uuid default gen_random_uuid() not null,
  ente_id uuid not null,
  ruta text not null,
  nombre_archivo text,
  desde date default CURRENT_DATE not null,
  activo boolean default true not null,
  motivo text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_entes (
  id uuid default gen_random_uuid() not null,
  nombre text not null,
  tipo text not null,
  estado text,
  municipio text,
  rif text,
  activo boolean default true not null,
  desde date default CURRENT_DATE not null,
  hasta date,
  motivo text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_facturas_externas (
  id text not null,
  empresa_id text not null,
  empresa_nombre text not null,
  proveedor_nombre text not null,
  proveedor_rif text,
  factura_numero text,
  factura_control text,
  factura_fecha date,
  monto_total numeric(14,2),
  moneda text default 'Bs'::text not null,
  tasa numeric(12,4),
  monto_bs numeric(14,2) default 0 not null,
  monto_usd numeric(14,2),
  descripcion text,
  observaciones text,
  estatus text default 'recibida'::text not null,
  adjuntos jsonb default '[]'::jsonb not null,
  created_by text,
  created_by_name text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  actualizado_por text,
  tipo_documento text default 'factura'::text not null
);
create table public.retencion_formatos (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text,
  documento text not null,
  desde date not null,
  hasta date,
  orientacion text default 'vertical'::text not null,
  textos jsonb,
  rotulos jsonb,
  columnas jsonb,
  muestra_logo_ente boolean default true not null,
  muestra_logo_agente boolean default true not null,
  muestra_firma boolean default true not null,
  muestra_sello boolean default true not null,
  de_fabrica boolean default false not null,
  motivo text not null,
  fuente text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_historial (
  id bigint generated always as identity not null,
  tabla text not null,
  clave text not null,
  antes jsonb,
  despues jsonb,
  motivo text,
  actor text,
  at timestamp with time zone default now() not null
);
create table public.retencion_impuesto_versiones (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text not null,
  desde date not null,
  hasta date,
  periodicidad text not null,
  vence_dia smallint,
  vence_si_inhabil text default 'siguiente_habil'::text not null,
  plazo_entrega_dias smallint default 2 not null,
  plazo_dias_habiles boolean default true not null,
  convive boolean default false not null,
  otro_sistema_nombre text,
  otro_sistema_en_totales boolean default false not null,
  base_legal text,
  fuente text,
  motivo text not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_impuestos (
  clave text not null,
  nombre text not null,
  ente_id uuid,
  admite_practicada boolean default true not null,
  admite_sufrida boolean default true not null,
  numera boolean default true not null,
  serie_formato text,
  serie_modo text default 'automatica'::text not null,
  serie_inicial bigint default 1 not null,
  serie_ultimo_otro_sistema bigint,
  numera_operacion boolean default false not null,
  agrupa boolean default false not null,
  exporta text default 'ninguno'::text not null,
  orden smallint default 0 not null,
  activo boolean default true not null,
  motivo_cambio text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_licencia_tipos (
  id uuid default gen_random_uuid() not null,
  nombre text not null,
  ente_id uuid,
  activo boolean default true not null,
  orden smallint default 0 not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_motivos_no_aplica (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text,
  texto text not null,
  requiere_texto boolean default false not null,
  activo boolean default true not null,
  orden smallint default 0 not null,
  desde date default CURRENT_DATE not null,
  hasta date,
  fuente text,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_numeros (
  tipo text not null,
  numero text not null,
  secuencial bigint,
  retencion_id uuid,
  estado text default 'en_uso'::text not null,
  motivo_retiro text,
  registrado_en timestamp with time zone default now() not null,
  registrado_por text,
  retirado_en timestamp with time zone,
  retirado_por text,
  empresa_id text not null
);
create table public.retencion_parametro_claves (
  clave text not null,
  nombre text not null,
  ambito text not null,
  tipo_valor text not null,
  unidad text,
  descripcion text,
  orden smallint default 0 not null,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_parametros (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text,
  clave text not null,
  valor jsonb not null,
  desde date not null,
  hasta date,
  fuente text,
  motivo text not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_periodos (
  id uuid default gen_random_uuid() not null,
  tipo text not null,
  periodo text not null,
  tramo smallint not null,
  periodicidad text not null,
  desde date not null,
  hasta date not null,
  vence date,
  declara text default 'gt'::text not null,
  motivo_cambio text,
  declarado_en timestamp with time zone,
  declarado_por text,
  reabierto_en timestamp with time zone,
  reabierto_por text,
  reabierto_motivo text,
  created_at timestamp with time zone default now() not null
);
create table public.retencion_regla_condiciones (
  id uuid default gen_random_uuid() not null,
  regla_id uuid not null,
  pieza text not null,
  operador text default 'es'::text not null,
  valor jsonb not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_regla_pasos (
  id uuid default gen_random_uuid() not null,
  regla_id uuid not null,
  paso smallint not null,
  operacion text not null,
  valores jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_reglas (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text not null,
  nombre text not null,
  version integer default 1 not null,
  estado text default 'en_prueba'::text not null,
  desde date not null,
  hasta date,
  prioridad smallint default 100 not null,
  motivo text not null,
  fuente text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_reintegros (
  id uuid default gen_random_uuid() not null,
  empresa_id text not null,
  clave_origen text not null,
  orden_id uuid,
  documento_id uuid,
  monto numeric(18,2) not null,
  moneda text not null,
  monto_bs numeric(18,2) not null,
  monto_usd numeric(18,2),
  datos jsonb not null,
  estado text default 'pendiente'::text not null,
  movimiento_id uuid,
  caja_id uuid,
  cuenta text,
  referencia text,
  comprobante_path text,
  fecha_reintegro date,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  creado_por uuid
);
create table public.retencion_reintegros_importados (
  id uuid default gen_random_uuid() not null,
  huella text not null,
  reintegro_id uuid not null,
  original jsonb not null,
  importado_por uuid,
  created_at timestamp with time zone default now() not null
);
create table public.retencion_series (
  tipo text not null,
  numera boolean default true not null,
  formato text default 'N10'::text not null,
  modo text default 'automatica'::text not null,
  inicial bigint default 1 not null,
  periodicidad text default 'mensual'::text not null,
  vence_dia smallint,
  convive boolean default false not null,
  solo_gt_desde date,
  motivo_cambio text,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_supuestos (
  id uuid default gen_random_uuid() not null,
  impuesto_clave text not null,
  codigo text not null,
  texto text not null,
  pct numeric not null,
  activo boolean default true not null,
  orden smallint default 0 not null,
  desde date default CURRENT_DATE not null,
  hasta date,
  fuente text,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_tarifa_tramos (
  id uuid default gen_random_uuid() not null,
  version_id uuid not null,
  desde_monto numeric not null,
  hasta_monto numeric,
  pct numeric not null,
  sustraendo numeric default 0 not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_tarifa_versiones (
  id uuid default gen_random_uuid() not null,
  tarifa_id uuid not null,
  desde date not null,
  hasta date,
  cerrada boolean default false not null,
  motivo text not null,
  fuente text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retencion_tarifas (
  id uuid default gen_random_uuid() not null,
  clave text not null,
  nombre text not null,
  impuesto_clave text,
  unidad text not null,
  activo boolean default true not null,
  fuente text,
  nota text,
  created_at timestamp with time zone default now() not null,
  actualizado_en timestamp with time zone default now() not null,
  actualizado_por text
);
create table public.retenciones (
  id uuid default gen_random_uuid() not null,
  tipo text not null,
  proveedor_id uuid,
  orden_id uuid,
  base numeric default 0 not null,
  porcentaje numeric default 0 not null,
  monto numeric default 0 not null,
  moneda text default 'Bs'::text not null,
  comprobante_nro text,
  fecha date default CURRENT_DATE not null,
  descripcion text,
  actor text,
  actor_name text,
  created_at timestamp with time zone default now() not null,
  compra_directa_id uuid,
  numero integer,
  comprobante_periodo text,
  quincena smallint,
  rif text,
  razon_social text,
  sujeto text,
  factura_nro text,
  factura_control text,
  factura_fecha date,
  factura_total numeric,
  exento numeric,
  iva_alicuota numeric,
  iva_monto numeric,
  motivo text,
  concepto_codigo text,
  concepto text,
  sustraendo numeric,
  municipio text,
  tasa numeric,
  base_bs numeric,
  monto_bs numeric,
  estado text default 'registrada'::text not null,
  declarada_at timestamp with time zone,
  declarada_por text,
  anulada_motivo text,
  servicio_directo_id uuid,
  comprobante_path text,
  comprobante_nombre text,
  updated_at timestamp with time zone default now() not null,
  rol text default 'sufrida'::text not null,
  valor_ut numeric,
  documento_id uuid,
  regla_id uuid,
  regla_version integer,
  foto jsonb,
  numero_origen text,
  operacion_numero integer,
  empresa_id text not null,
  anulada_por text,
  anulada_en timestamp with time zone,
  fecha_entrega date,
  impuesto_causado numeric,
  monto_sin_derecho_credito_iva numeric,
  comprobante_fecha date,
  fecha_emision date default CURRENT_DATE,
  contraparte_nombre text,
  contraparte_rif text,
  factura_numero text,
  base_imponible numeric(14,2) default 0
);
create table public.retenciones_conceptos (
  codigo text not null,
  concepto text not null,
  pjd numeric,
  pjnd numeric,
  pnr numeric,
  pnnr numeric,
  base_pct numeric default 100 not null,
  nota text,
  orden integer default 100 not null,
  activo boolean default true not null
);
create table public.retenciones_secuencia (
  tipo text not null,
  periodo text not null,
  ultimo integer default 0 not null
);
CREATE OR REPLACE FUNCTION public.retencion_actividad_vincular()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if new.clasificacion_codigo_id is null and new.ente_id is not null and nullif(btrim(new.ordenanza_codigo), '') is not null then
    select c.id into new.clasificacion_codigo_id
      from public.retencion_clasificacion_codigos c
      join public.retencion_clasificaciones k on k.id = c.clasificacion_id
     where k.ente_id = new.ente_id and k.activo and c.codigo = btrim(new.ordenanza_codigo)
     order by k.created_at limit 1;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_agente_condicion(p_impuesto text, p_condicion text, p_fecha date)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select public.retencion_agente_condicion('sin-empresa', p_impuesto, p_condicion, p_fecha);
$function$;
CREATE OR REPLACE FUNCTION public.retencion_agente_condicion(p_empresa text, p_impuesto text, p_condicion text, p_fecha date)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare v boolean;
begin
  select c.valor into v from public.retencion_agente_condiciones c
   where c.empresa_id = p_empresa
     and coalesce(c.impuesto_clave, '*') = coalesce(upper(p_impuesto), '*')
     and c.condicion = p_condicion
     and c.desde <= coalesce(p_fecha, current_date)
     and (c.hasta is null or c.hasta >= coalesce(p_fecha, current_date))
   order by c.desde desc limit 1;
  return coalesce(v, false);
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_agente_imagen_vigente(p_clase text, p_fecha date)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select i.ruta from public.retencion_agente_imagenes i
   where i.clase = p_clase and i.activo and i.desde <= coalesce(p_fecha, current_date)
   order by i.desde desc limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_agente_valido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare f date := coalesce(new.factura_fecha, new.fecha, current_date);
begin
  if new.rol <> 'practicada' then return new; end if;
  if public.retencion_empresa_practica(new.empresa_id, new.tipo, f) then return new; end if;
  raise exception using errcode = 'check_violation',
    message = 'La empresa no retiene ' || new.tipo || ' en esa fecha: su Régimen (Parámetros › Régimen) no la habilita.',
    hint = 'Si te la practicaron, registrala como «Nos la practicaron». Si corresponde, ajustá el Régimen de la empresa.';
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_armar_numero(p_formato text, p_periodo text, p_secuencial bigint)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select case when p_formato = 'AAAAMM8' then p_periodo || lpad(p_secuencial::text, 8, '0')
              else lpad(p_secuencial::text, 10, '0') end;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_buzon_adjuntos_validos(p_adjuntos jsonb, p_factura_id text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select jsonb_typeof(p_adjuntos) = 'array'
     and jsonb_array_length(p_adjuntos) <= 6
     and not exists (
           select 1 from jsonb_array_elements(p_adjuntos) a
            where jsonb_typeof(a) <> 'object'
               or coalesce(a ->> 'tipo', '') not in ('imagen', 'pdf')
               or left(coalesce(a ->> 'path', ''), length(p_factura_id) + 1) <> p_factura_id || '/'
               or length(coalesce(a ->> 'path', '')) <= length(p_factura_id) + 1
               or length(a ->> 'path') > 300
               or position('..' in a ->> 'path') > 0
               or (a ? 'tamanoBytes' and (jsonb_typeof(a -> 'tamanoBytes') <> 'number'
                                          or (a ->> 'tamanoBytes')::numeric not between 0 and 12582912)))
     and (select count(*) from jsonb_array_elements(p_adjuntos) a where a ->> 'tipo' = 'imagen') <= 4
     and (select count(*) from jsonb_array_elements(p_adjuntos) a where a ->> 'tipo' = 'pdf') <= 2
$function$;
CREATE OR REPLACE FUNCTION public.retencion_clasificacion_a_conceptos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare c public.retencion_clasificacion_codigos; es_islr boolean;
begin
  if pg_trigger_depth() > 1 or coalesce(current_setting('retenciones.r4_carga', true), '') = 'si' then return null; end if;
  if tg_table_name = 'retencion_clasificacion_codigos' then
    c := new;
  else
    if new.sujeto is null or new.desde > current_date or (new.hasta is not null and new.hasta < current_date) then return null; end if;
    -- Sin % (la tasa sale de una tarifa, R5): la tabla vieja conserva su último %; el cálculo de hoy no se queda sin tasa.
    if new.pct is null then return null; end if;
    select * into c from public.retencion_clasificacion_codigos where id = new.codigo_id;
  end if;
  select exists (select 1 from public.retencion_clasificaciones k where k.id = c.clasificacion_id and k.clave = 'islr_conceptos') into es_islr;
  if not es_islr then return null; end if;
  insert into public.retenciones_conceptos (codigo, concepto, orden, activo, nota)
  values (c.codigo, c.descripcion, c.orden, c.activo, c.nota)
  on conflict (codigo) do update set concepto = excluded.concepto, orden = excluded.orden, activo = excluded.activo, nota = excluded.nota;
  if tg_table_name = 'retencion_clasificacion_valores' then
    update public.retenciones_conceptos
       set pjd  = case when new.sujeto = 'PJD'  then new.pct else pjd  end,
           pjnd = case when new.sujeto = 'PJND' then new.pct else pjnd end,
           pnr  = case when new.sujeto = 'PNR'  then new.pct else pnr  end,
           pnnr = case when new.sujeto = 'PNNR' then new.pct else pnnr end,
           base_pct = new.base_pct
     where codigo = c.codigo;
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_clasificacion_valor(p_codigo_id uuid, p_sujeto text, p_fecha date)
 RETURNS SETOF retencion_clasificacion_valores
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select v.* from public.retencion_clasificacion_valores v
   where v.codigo_id = p_codigo_id and (v.sujeto = upper(p_sujeto) or v.sujeto is null)
     and v.desde <= coalesce(p_fecha, current_date) and (v.hasta is null or v.hasta >= coalesce(p_fecha, current_date))
   order by (v.sujeto is null), v.desde desc limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_clasificacion_valores_versionar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare abierta public.retencion_clasificacion_valores;
begin
  select * into abierta from public.retencion_clasificacion_valores
   where codigo_id = new.codigo_id and sujeto is not distinct from new.sujeto and hasta is null for update;
  if found then
    if new.desde <= abierta.desde then
      raise exception using errcode = 'P0001',
        message = 'RET_CLASIFICACION_DESDE: el valor nuevo tiene que empezar después del ' || to_char(abierta.desde, 'DD/MM/YYYY')
               || '. Para corregir el vigente, edítelo.';
    end if;
    update public.retencion_clasificacion_valores set hasta = new.desde - 1 where id = abierta.id;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_codigo_vincula_actividades()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  update public.retencion_contraparte_actividades a
     set clasificacion_codigo_id = new.id
    from public.retencion_clasificaciones k
   where k.id = new.clasificacion_id and k.ente_id is not null
     and a.clasificacion_codigo_id is null and a.ente_id = k.ente_id and btrim(a.ordenanza_codigo) = new.codigo;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_contraparte_licencia_tipo_valida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  new.licencia_tipo := nullif(btrim(new.licencia_tipo), '');
  if new.licencia_tipo is null then return new; end if;
  if tg_op = 'UPDATE' and lower(new.licencia_tipo) = lower(coalesce(btrim(old.licencia_tipo), '')) then return new; end if;
  if not exists (select 1 from public.retencion_licencia_tipos t
                  where lower(btrim(t.nombre)) = lower(new.licencia_tipo) and t.activo) then
    raise exception using errcode = 'P0001',
      message = 'RET_LICENCIA_TIPO: ese tipo de licencia no está en el catálogo o está inactivo (Parámetros → Tipos de licencia).';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_contraparte_perfiles_versionar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare abierta public.retencion_contraparte_perfiles;
begin
  select * into abierta from public.retencion_contraparte_perfiles
   where proveedor_id = new.proveedor_id and hasta is null for update;
  if found then
    if new.desde <= abierta.desde then
      raise exception using errcode = 'P0001',
        message = 'RET_PERFIL_DESDE: la versión nueva tiene que empezar después del ' || to_char(abierta.desde, 'DD/MM/YYYY') || '.';
    end if;
    update public.retencion_contraparte_perfiles set hasta = new.desde - 1 where id = abierta.id;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_decisiones_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare m public.retencion_motivos_no_aplica;
begin
  if new.decision = 'no_aplica' then
    if new.motivo_id is not null then
      select * into m from public.retencion_motivos_no_aplica where id = new.motivo_id;
      if m.impuesto_clave is not null and m.impuesto_clave <> new.impuesto_clave then
        raise exception using errcode = 'P0001', message = 'RET_DECISION_MOTIVO: ese motivo es de ' || m.impuesto_clave || ', no de ' || new.impuesto_clave || '.';
      end if;
      if m.requiere_texto and nullif(btrim(new.detalle), '') is null then
        raise exception using errcode = 'P0001', message = 'RET_DECISION_DETALLE: el motivo «' || m.texto || '» pide un texto.';
      end if;
      if tg_op = 'INSERT' or new.motivo_id is distinct from old.motivo_id then
        new.motivo_texto := m.texto;   -- la foto del texto: editar el motivo después no lo cambia
      end if;
    end if;
    if nullif(btrim(new.motivo_texto), '') is null then
      raise exception using errcode = 'P0001', message = 'RET_DECISION_MOTIVO: «no aplica» lleva un motivo.';
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_dias_habiles_sumar(p_fecha date, p_dias integer)
 RETURNS date
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare d date := p_fecha; n int := 0;
begin
  if p_fecha is null or coalesce(p_dias, 0) <= 0 then return p_fecha; end if;
  while n < p_dias loop
    d := d + 1;
    if extract(isodow from d) < 6 then n := n + 1; end if;
  end loop;
  return d;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documento_origenes_al_borrar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare d public.retencion_documentos;
begin
  select * into d from public.retencion_documentos where id = old.documento_id;
  if not found then return old; end if;   -- el documento se está borrando (cascada de un documento libre): el enlace se va con él
  if coalesce(old.orden_id, old.compra_directa_id, old.servicio_directo_id)
     = coalesce(d.orden_id, d.compra_directa_id, d.servicio_directo_id) then
    raise exception using errcode = 'P0001',
      message = 'RET_ENLACE_PRINCIPAL: es el origen principal del documento fiscal; se corrige en el documento, o se borra el documento si está libre.';
  end if;
  if old.adjunto_id is not null then
    raise exception using errcode = 'P0001',
      message = 'RET_ENLACE_CON_ARCHIVO: este enlace dice de qué archivo salió la factura; primero quite el archivo del enlace.';
  end if;
  return old;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documentos_a_lineas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if (to_jsonb(new) - 'updated_at' - 'nota' - 'concepto' - 'operacion' - 'iva_alicuota' - 'iva_monto' - 'moneda' - 'tasa')
     is distinct from
     (to_jsonb(old) - 'updated_at' - 'nota' - 'concepto' - 'operacion' - 'iva_alicuota' - 'iva_monto' - 'moneda' - 'tasa') then
    perform set_config('retenciones.desde_cabecera', 'si', true);
    update public.retenciones set updated_at = now() where documento_id = new.id and estado <> 'anulada';
    perform set_config('retenciones.desde_cabecera', '', true);
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documentos_a_origenes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if tg_op = 'UPDATE'
     and coalesce(old.orden_id, old.compra_directa_id, old.servicio_directo_id) is distinct from
         coalesce(new.orden_id, new.compra_directa_id, new.servicio_directo_id) then
    delete from public.retencion_documento_origenes p
     where p.documento_id = old.id
       and coalesce(p.orden_id, p.compra_directa_id, p.servicio_directo_id) = coalesce(old.orden_id, old.compra_directa_id, old.servicio_directo_id)
       and p.adjunto_id is null;
  end if;
  if num_nonnulls(new.orden_id, new.compra_directa_id, new.servicio_directo_id) = 1 then
    insert into public.retencion_documento_origenes (documento_id, orden_id, compra_directa_id, servicio_directo_id)
    values (new.id, new.orden_id, new.compra_directa_id, new.servicio_directo_id)
    on conflict (documento_id, (coalesce(orden_id, compra_directa_id, servicio_directo_id))) do nothing;
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documentos_borrado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if exists (select 1 from public.retenciones r where r.documento_id = old.id)
     or exists (select 1 from public.retencion_decisiones d where d.documento_id = old.id)
     or exists (select 1 from public.retencion_documentos x where x.documento_afectado_id = old.id) then
    raise exception using errcode = 'P0001',
      message = 'RET_DOCUMENTO_NO_LIBRE: esta factura tiene retenciones (aunque estén anuladas), decisiones o notas que la afectan: no se borra.';
  end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name, coalesce(old.factura_nro, '?') || ':' || old.id, to_jsonb(old), null, 'borrado',
          coalesce(auth.jwt() ->> 'email', current_user));
  return old;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documentos_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if tg_op = 'INSERT' then
    new.actor := coalesce(new.actor, auth.jwt() ->> 'email', current_user);
    new.created_at := now();
  else
    new.actor := old.actor;
    new.actor_name := old.actor_name;
    new.created_at := old.created_at;
    if (to_jsonb(new) - 'updated_at' - 'nota') is distinct from (to_jsonb(old) - 'updated_at' - 'nota')
       and exists (select 1 from public.retenciones r where r.documento_id = old.id and r.estado = 'declarada') then
      raise exception using errcode = 'P0001',
        message = 'RET_FACTURA_DECLARADA: la factura tiene retenciones declaradas; sus datos no se cambian (solo la nota).';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_empresa_practica(p_impuesto text, p_fecha date DEFAULT CURRENT_DATE)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select public.retencion_empresa_practica('sin-empresa', p_impuesto, p_fecha);
$function$;
CREATE OR REPLACE FUNCTION public.retencion_empresa_practica(p_empresa text, p_impuesto text, p_fecha date DEFAULT CURRENT_DATE)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select case upper(coalesce(p_impuesto, ''))
    when 'IVA'  then public.retencion_agente_condicion(p_empresa, 'IVA', 'agente_retencion', p_fecha)
                  or public.retencion_agente_condicion(p_empresa, null, 'contribuyente_especial', p_fecha)
    when 'IGTF' then public.retencion_agente_condicion(p_empresa, null, 'contribuyente_especial', p_fecha)
                  or public.retencion_agente_condicion(p_empresa, 'IGTF', 'agente_percepcion', p_fecha)
    when ''     then false
    else public.retencion_agente_condicion(p_empresa, upper(p_impuesto), 'agente_retencion', p_fecha)
  end
$function$;
CREATE OR REPLACE FUNCTION public.retencion_ente_logo_vigente(p_ente uuid, p_fecha date)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select l.ruta from public.retencion_ente_logos l
   where l.ente_id = p_ente and l.activo and l.desde <= coalesce(p_fecha, current_date)
   order by l.desde desc limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_factura_registrar(p_factura jsonb, p_lineas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
DECLARE
  f public.retencion_documentos;
  dk text := coalesce(nullif(p_factura ->> 'doc_kind', ''), 'manual');
  did uuid := nullif(p_factura ->> 'doc_id', '')::uuid;
  solo boolean := coalesce((p_factura ->> 'solo_documento')::boolean, false);
  v_empresa_id text := coalesce(nullif(btrim(p_factura ->> 'empresa_id'), ''), 'sin-empresa');
BEGIN
  IF jsonb_typeof(p_lineas) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_FACTURA_SIN_LINEAS: la factura necesita al menos una línea de impuesto.';
  END IF;
  IF jsonb_array_length(p_lineas) = 0 AND NOT solo THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001',
      MESSAGE = 'RET_FACTURA_SIN_LINEAS: la factura necesita al menos una línea de impuesto (o registrarla sola, con solo_documento).';
  END IF;
  IF coalesce(p_factura ->> 'rol', '') NOT IN ('practicada', 'sufrida') THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_FACTURA_ROL: rol debe ser «practicada» o «sufrida».';
  END IF;
  IF coalesce(nullif(p_factura ->> 'tipo_documento', ''), 'factura') NOT IN ('factura', 'nota_debito', 'nota_credito') THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_DOCUMENTO_TIPO: tipo_documento debe ser factura, nota_debito o nota_credito.';
  END IF;
  IF coalesce(nullif(p_factura ->> 'tipo_documento', ''), 'factura') <> 'factura'
     AND nullif(btrim(p_factura ->> 'factura_afectada_nro'), '') IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_DOCUMENTO_AFECTADO: una nota de débito o de crédito lleva el N° de la factura que ajusta.';
  END IF;
  IF dk NOT IN ('oc', 'compra_directa', 'servicio_directo', 'manual') THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_FACTURA_DOC: doc_kind debe ser oc, compra_directa, servicio_directo o manual.';
  END IF;
  IF dk <> 'manual' AND did IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_FACTURA_DOC: falta doc_id para ' || dk || '.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.retencion_empresas_receptoras e WHERE e.id::text = v_empresa_id) THEN
    RAISE EXCEPTION USING ERRCODE = '23503',
      MESSAGE = 'La empresa receptora seleccionada no existe en el catálogo (empresa_id=' || v_empresa_id || ').';
  END IF;

  INSERT INTO public.retencion_documentos (
    empresa_id, rol, tipo_documento, documento_afectado_id, factura_afectada_nro,
    proveedor_id, rif, razon_social, sujeto, factura_nro, factura_control, factura_fecha, factura_total,
    exento, iva_alicuota, iva_monto, moneda, tasa, orden_id, compra_directa_id, servicio_directo_id,
    operacion, concepto, nota, actor, actor_name)
  VALUES (
    v_empresa_id,
    p_factura ->> 'rol',
    coalesce(nullif(p_factura ->> 'tipo_documento', ''), 'factura'),
    nullif(p_factura ->> 'documento_afectado_id', '')::uuid,
    nullif(btrim(p_factura ->> 'factura_afectada_nro'), ''),
    nullif(p_factura ->> 'proveedor_id', '')::uuid,
    nullif(btrim(p_factura ->> 'rif'), ''),
    nullif(btrim(p_factura ->> 'razon_social'), ''),
    nullif(p_factura ->> 'sujeto', ''),
    nullif(btrim(p_factura ->> 'factura_nro'), ''),
    nullif(btrim(p_factura ->> 'factura_control'), ''),
    nullif(p_factura ->> 'factura_fecha', '')::date,
    nullif(p_factura ->> 'factura_total', '')::numeric,
    nullif(p_factura ->> 'exento', '')::numeric,
    nullif(p_factura ->> 'iva_alicuota', '')::numeric,
    nullif(p_factura ->> 'iva_monto', '')::numeric,
    coalesce(nullif(p_factura ->> 'moneda', ''), 'Bs'),
    nullif(p_factura ->> 'tasa', '')::numeric,
    CASE WHEN dk = 'oc' THEN did END,
    CASE WHEN dk = 'compra_directa' THEN did END,
    CASE WHEN dk = 'servicio_directo' THEN did END,
    nullif(p_factura ->> 'operacion', ''),
    nullif(btrim(p_factura ->> 'concepto'), ''),
    nullif(btrim(p_factura ->> 'nota'), ''),
    coalesce(nullif(p_factura ->> 'actor', ''), auth.jwt() ->> 'email'),
    nullif(p_factura ->> 'actor_name', ''))
  RETURNING * INTO f;

  IF nullif(p_factura ->> 'adjunto_id', '') IS NOT NULL THEN
    IF num_nonnulls(f.orden_id, f.compra_directa_id, f.servicio_directo_id) = 0 THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_ADJUNTO_SIN_ORIGEN: un archivo de factura solo se enlaza a un documento de una OC, compra directa o servicio directo.';
    END IF;
    UPDATE public.retencion_documento_origenes
       SET adjunto_id = (p_factura ->> 'adjunto_id')::uuid
     WHERE documento_id = f.id
       AND coalesce(orden_id, compra_directa_id, servicio_directo_id) = coalesce(f.orden_id, f.compra_directa_id, f.servicio_directo_id);
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'RET_ADJUNTO_SIN_ORIGEN: no se encontró el enlace del documento con su origen.';
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'factura', to_jsonb(f),
    'lineas', public.retencion_lineas_insertar(f, p_lineas, p_factura ->> 'periodo', f.actor, f.actor_name)
  );
END $function$;
CREATE OR REPLACE FUNCTION public.retencion_fecha_habil(p_fecha date, p_regla text)
 RETURNS date
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select case
    when p_fecha is null or p_regla = 'igual' or extract(isodow from p_fecha) < 6 then p_fecha
    when p_regla = 'anterior_habil' then p_fecha - (extract(isodow from p_fecha)::int - 5)
    else p_fecha + (8 - extract(isodow from p_fecha)::int) end;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_formato_vigente(p_impuesto text, p_documento text, p_fecha date)
 RETURNS SETOF retencion_formatos
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select f.* from public.retencion_formatos f
   where f.impuesto_clave is not distinct from upper(nullif(p_impuesto, '')) and f.documento = p_documento
     and f.desde <= coalesce(p_fecha, current_date) and (f.hasta is null or f.hasta >= coalesce(p_fecha, current_date))
   order by f.desde desc limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_formatos_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare abierta public.retencion_formatos;
begin
  if (new.textos is not null and jsonb_typeof(new.textos) <> 'object')
     or (new.rotulos is not null and jsonb_typeof(new.rotulos) <> 'object')
     or (new.columnas is not null and jsonb_typeof(new.columnas) <> 'array') then
    raise exception using errcode = 'P0001',
      message = 'RET_FORMATO_FORMA: textos y rótulos van como objeto ({…}) y columnas como lista ([…]).';
  end if;
  if new.de_fabrica then
    -- Volver a fábrica: el contenido es el del código.
    new.textos := null; new.rotulos := null; new.columnas := null;
  end if;
  if tg_op = 'INSERT' then
    select * into abierta from public.retencion_formatos
     where impuesto_clave is not distinct from new.impuesto_clave and documento = new.documento and hasta is null for update;
    if found then
      if new.desde <= abierta.desde then
        raise exception using errcode = 'P0001',
          message = 'RET_FORMATO_DESDE: la versión nueva del formato tiene que empezar después del '
                 || to_char(abierta.desde, 'DD/MM/YYYY') || '. Para corregir la vigente, edítela.';
      end if;
      update public.retencion_formatos set hasta = new.desde - 1 where id = abierta.id;
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_impuesto_version(p_clave text, p_fecha date)
 RETURNS retencion_impuesto_versiones
 LANGUAGE plpgsql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare v public.retencion_impuesto_versiones;
begin
  select * into v from public.retencion_impuesto_versiones
   where impuesto_clave = upper(p_clave) and desde <= coalesce(p_fecha, current_date)
   order by desde desc limit 1;
  if not found then
    select * into v from public.retencion_impuesto_versiones
     where impuesto_clave = upper(p_clave) order by desde asc limit 1;
  end if;
  return v;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_impuesto_versiones_versionar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare abierta public.retencion_impuesto_versiones;
begin
  select * into abierta from public.retencion_impuesto_versiones
   where impuesto_clave = new.impuesto_clave and hasta is null for update;
  if found then
    if new.desde <= abierta.desde then
      raise exception using errcode = 'P0001',
        message = 'RET_VERSION_DESDE: la versión nueva de ' || new.impuesto_clave || ' tiene que empezar después del '
               || to_char(abierta.desde, 'DD/MM/YYYY') || '. Para corregir la vigente, edítela.';
    end if;
    update public.retencion_impuesto_versiones set hasta = new.desde - 1 where id = abierta.id;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_impuestos_serie_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if new.serie_formato is distinct from old.serie_formato
     and exists (select 1 from public.retencion_numeros r where r.tipo = new.clave) then
    raise exception using errcode = 'P0001',
      message = 'RET_SERIE_EN_USO: la serie de ' || new.clave || ' ya dio números: no cambia de formato.';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_lineas_insertar(p_doc retencion_documentos, p_lineas jsonb, p_periodo text, p_actor text, p_actor_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  r public.retenciones;
  l jsonb;
  salida jsonb := '[]'::jsonb;
  t text;
  m numeric;
  fl date;
  i int := 0;
begin
  for l in select value from jsonb_array_elements(coalesce(p_lineas, '[]'::jsonb)) loop
    i := i + 1;
    t := upper(coalesce(l ->> 'tipo', ''));
    if t = 'REGIONAL' then t := 'ESTADAL'; end if;
    if t not in ('IVA', 'ISLR', 'MUNICIPAL', 'ESTADAL', 'IGTF') then
      raise exception using errcode = 'P0001', message = 'RET_LINEA_TIPO: línea ' || i || ': tipo no válido (' || coalesce(l ->> 'tipo', 'vacío') || ').';
    end if;
    m := coalesce(nullif(l ->> 'monto', '')::numeric, 0);
    if m < 0 then
      raise exception using errcode = 'P0001', message = 'RET_MONTO_NEGATIVO: línea ' || i || ': la retención no puede ser negativa.';
    end if;
    if m = 0 and coalesce(btrim(l ->> 'descripcion'), '') = '' then
      raise exception using errcode = 'P0001', message = 'RET_CERO_SIN_MOTIVO: línea ' || i || ': una retención en 0 debe llevar el motivo (por qué no se retiene).';
    end if;
    fl := coalesce(nullif(l ->> 'fecha', '')::date, current_date);
    insert into public.retenciones (
      tipo, documento_id, fecha, fecha_entrega, base, porcentaje, sustraendo, monto, moneda, tasa,
      base_bs, monto_bs, iva_alicuota, iva_monto, impuesto_causado,
      monto_sin_derecho_credito_iva, motivo, concepto_codigo, concepto, municipio, descripcion,
      comprobante_nro, comprobante_periodo, quincena, valor_ut, actor, actor_name, regla_id, foto)
    values (
      t, p_doc.id, fl,
      -- Opcional: sin entrega confirmada queda NULL; no se iguala a la emisión.
      nullif(l ->> 'fecha_entrega', '')::date,
      coalesce(nullif(l ->> 'base', '')::numeric, 0),
      coalesce(nullif(l ->> 'porcentaje', '')::numeric, 0),
      nullif(l ->> 'sustraendo', '')::numeric,
      m,
      coalesce(nullif(l ->> 'moneda', ''), p_doc.moneda),
      coalesce(nullif(l ->> 'tasa', '')::numeric, p_doc.tasa),
      nullif(l ->> 'base_bs', '')::numeric,
      nullif(l ->> 'monto_bs', '')::numeric,
      nullif(l ->> 'iva_alicuota', '')::numeric,
      nullif(l ->> 'iva_monto', '')::numeric,
      coalesce(nullif(l ->> 'impuesto_causado', '')::numeric,
               nullif(l ->> 'iva_monto', '')::numeric, 0),
      case when t = 'IVA'
           then coalesce(nullif(l ->> 'monto_sin_derecho_credito_iva', '')::numeric, 0)
      end,
      nullif(btrim(l ->> 'motivo'), ''),
      nullif(l ->> 'concepto_codigo', ''),
      nullif(btrim(l ->> 'concepto'), ''),
      nullif(btrim(l ->> 'municipio'), ''),
      nullif(btrim(l ->> 'descripcion'), ''),
      nullif(btrim(l ->> 'comprobante_nro'), ''),
      coalesce(nullif(l ->> 'comprobante_periodo', ''), nullif(p_periodo, ''), to_char(p_doc.factura_fecha, 'YYYYMM')),
      coalesce(nullif(l ->> 'quincena', '')::smallint,
               case when extract(day from coalesce(p_doc.factura_fecha, fl)) <= 15 then 1 else 2 end),
      nullif(l ->> 'valor_ut', '')::numeric,
      p_actor, p_actor_name,
      nullif(l ->> 'regla_id', '')::uuid,
      case when jsonb_typeof(l -> 'foto') = 'object' then l -> 'foto' end)
    returning * into r;
    salida := salida || jsonb_build_array(to_jsonb(r));
  end loop;
  return salida;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_lineas_registrar(p_documento_id uuid, p_lineas jsonb, p_periodo text DEFAULT NULL::text, p_actor_name text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare f public.retencion_documentos;
begin
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception using errcode = 'P0001', message = 'RET_FACTURA_SIN_LINEAS: hace falta al menos una línea de impuesto para retener.';
  end if;
  select * into f from public.retencion_documentos where id = p_documento_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'RET_DOCUMENTO_NO_EXISTE: esa factura no está registrada (o no la puede ver).';
  end if;
  return jsonb_build_object('factura', to_jsonb(f),
                            'lineas', public.retencion_lineas_insertar(f, p_lineas, p_periodo, auth.jwt() ->> 'email', nullif(btrim(p_actor_name), '')));
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_log_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  jnew jsonb := CASE WHEN tg_op = 'DELETE' THEN NULL ELSE to_jsonb(new) END;
  jold jsonb := CASE WHEN tg_op = 'INSERT' THEN NULL ELSE to_jsonb(old) END;
  jref jsonb := coalesce(jnew, jold);
  quien text := coalesce(nullif(auth.jwt() ->> 'email', ''), current_user);
  limpio text[] := ARRAY['motivo_cambio', 'actualizado_en', 'actualizado_por', 'updated_at', 'created_at'];
  v_clave text;
  v_motivo text;
BEGIN
  IF tg_table_name = 'retenciones' THEN
    v_clave := upper(coalesce(jref ->> 'tipo', '?')) || ':' || coalesce(nullif(btrim(jref ->> 'comprobante_nro'), ''), jref ->> 'id', '?');
  ELSIF tg_table_name = 'retencion_agente_condiciones' THEN
    v_clave := coalesce(jref ->> 'impuesto_clave', '*') || ':' || coalesce(jref ->> 'condicion', '?');
  ELSIF tg_table_name = 'retencion_facturas_externas' THEN
    v_clave := coalesce(nullif(btrim(jref ->> 'proveedor_rif'), ''), '?')
      || ':' || coalesce(nullif(btrim(jref ->> 'factura_numero'), ''), jref ->> 'id', '?');
  ELSIF tg_table_name = 'retencion_empresas_receptoras' THEN
    v_clave := coalesce(nullif(btrim(jref ->> 'clave'), ''), jref ->> 'id', '?');
  ELSIF tg_table_name = 'retencion_documentos' THEN
    v_clave := coalesce(nullif(btrim(jref ->> 'factura_nro'), ''), '?') || ':' || coalesce(jref ->> 'id', '?');
  ELSE
    v_clave := coalesce(jref ->> 'id', '?');
  END IF;

  IF tg_table_name = 'retencion_facturas_externas' THEN
    IF tg_op = 'DELETE' THEN
      v_motivo := 'eliminada del buzón (' || coalesce(nullif(btrim(jold ->> 'proveedor_nombre'), ''), '?')
        || ' · Fact. ' || coalesce(nullif(btrim(jold ->> 'factura_numero'), ''), 'sin N°') || ')';
    ELSIF tg_op = 'INSERT' THEN
      v_motivo := 'cargada en buzón (' || coalesce(nullif(btrim(jnew ->> 'proveedor_nombre'), ''), '?') || ')';
    ELSIF jnew ->> 'estatus' IS DISTINCT FROM jold ->> 'estatus' THEN
      v_motivo := 'estatus buzón: ' || coalesce(jold ->> 'estatus', '?') || ' → ' || coalesce(jnew ->> 'estatus', '?');
    ELSE
      v_motivo := 'editada en buzón';
    END IF;
  ELSIF tg_op = 'DELETE' THEN
    v_motivo := coalesce(nullif(jold ->> 'motivo', ''), 'borrada');
  ELSIF tg_table_name = 'retenciones' THEN
    v_motivo := CASE
      WHEN tg_op = 'INSERT' THEN 'emitida'
      WHEN jnew ->> 'estado' = 'anulada' AND jold ->> 'estado' IS DISTINCT FROM 'anulada'
        THEN coalesce(nullif(jnew ->> 'anulada_motivo', ''), 'anulada')
      WHEN jnew ->> 'estado' IS DISTINCT FROM jold ->> 'estado'
        THEN 'estado: ' || coalesce(jnew ->> 'estado', '?')
      ELSE 'editada'
    END;
  ELSE
    v_motivo := coalesce(nullif(jref ->> 'motivo', ''), CASE WHEN tg_op = 'INSERT' THEN 'alta' ELSE 'cambio' END);
  END IF;

  INSERT INTO public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  VALUES (
    tg_table_name,
    v_clave,
    CASE WHEN jold IS NULL THEN NULL ELSE jold - limpio END,
    CASE WHEN jnew IS NULL THEN NULL ELSE jnew - limpio END,
    v_motivo,
    quien
  );

  RETURN NULL;
END $function$;
CREATE OR REPLACE FUNCTION public.retencion_motivos_vigentes(p_impuesto text, p_fecha date)
 RETURNS SETOF retencion_motivos_no_aplica
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select m.* from public.retencion_motivos_no_aplica m
   where m.activo and (m.impuesto_clave is null or m.impuesto_clave = upper(p_impuesto))
     and m.desde <= coalesce(p_fecha, current_date) and (m.hasta is null or m.hasta >= coalesce(p_fecha, current_date))
   order by m.impuesto_clave nulls last, m.orden, m.texto;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_parametro(p_impuesto text, p_clave text, p_fecha date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select p.valor from public.retencion_parametros p
   where p.impuesto_clave is not distinct from upper(nullif(p_impuesto, '')) and p.clave = p_clave
     and p.desde <= coalesce(p_fecha, current_date) and (p.hasta is null or p.hasta >= coalesce(p_fecha, current_date))
   order by p.desde desc limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_parametros_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare k public.retencion_parametro_claves; abierta public.retencion_parametros;
begin
  select * into k from public.retencion_parametro_claves where clave = new.clave;
  if not found then return new; end if;   -- la FK la rechaza con su propio error
  if (k.ambito = 'general' and new.impuesto_clave is not null) or (k.ambito = 'impuesto' and new.impuesto_clave is null) then
    raise exception using errcode = 'P0001',
      message = 'RET_PARAMETRO_AMBITO: «' || new.clave || '» es ' || case when k.ambito = 'general' then 'general (sin impuesto).' else 'de un impuesto (indique cuál).' end;
  end if;
  -- (el CASE va entre paréntesis: dentro de un IF, su THEN cortaría la condición)
  if jsonb_typeof(new.valor) is distinct from (case k.tipo_valor when 'numero' then 'number' when 'texto' then 'string' when 'si_no' then 'boolean' end) then
    raise exception using errcode = 'P0001',
      message = 'RET_PARAMETRO_TIPO: «' || new.clave || '» lleva un valor de tipo ' || k.tipo_valor || '.';
  end if;
  if tg_op = 'INSERT' then
    select * into abierta from public.retencion_parametros
     where impuesto_clave is not distinct from new.impuesto_clave and clave = new.clave and hasta is null for update;
    if found then
      if new.desde <= abierta.desde then
        raise exception using errcode = 'P0001',
          message = 'RET_PARAMETRO_DESDE: el valor nuevo de «' || new.clave || '» tiene que empezar después del '
                 || to_char(abierta.desde, 'DD/MM/YYYY') || '. Para corregir el vigente, edítelo.';
      end if;
      update public.retencion_parametros set hasta = new.desde - 1 where id = abierta.id;
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_parametros_vigentes(p_fecha date)
 RETURNS TABLE(impuesto_clave text, clave text, nombre text, valor jsonb, unidad text, desde date, fuente text)
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select p.impuesto_clave, p.clave, k.nombre, p.valor, k.unidad, p.desde, p.fuente
    from public.retencion_parametros p join public.retencion_parametro_claves k on k.clave = p.clave
   where p.desde <= coalesce(p_fecha, current_date) and (p.hasta is null or p.hasta >= coalesce(p_fecha, current_date))
   order by p.impuesto_clave nulls first, k.orden, p.clave;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_periodo_de(p_tipo text, p_periodo text, p_quincena smallint, p_fecha date)
 RETURNS retencion_periodos
 LANGUAGE plpgsql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare p public.retencion_periodos; t text := upper(p_tipo);
begin
  if nullif(p_periodo, '') is not null then
    select * into p from public.retencion_periodos x
     where x.tipo = t and x.periodo = p_periodo
       and (x.tramo = 0
            or x.tramo = coalesce(p_quincena,
                                  case when to_char(p_fecha, 'YYYYMM') = p_periodo and extract(day from p_fecha) > 15 then 2 else 1 end))
     order by x.tramo limit 1;
    return p;   -- vacío si ese período no se ha generado
  end if;
  select * into p from public.retencion_periodos x
   where x.tipo = t and coalesce(p_fecha, current_date) between x.desde and x.hasta
   order by x.desde desc limit 1;
  return p;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_periodo_declarar(p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  p public.retencion_periodos; n int; quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  select * into p from public.retencion_periodos where id = p_id for update;
  if not found then raise exception using errcode = 'P0001', message = 'RET_PERIODO_NO_EXISTE'; end if;
  if p.declarado_en is not null then
    raise exception using errcode = 'P0001', message = 'RET_PERIODO_YA_DECLARADO: el período ya está declarado.';
  end if;
  perform pg_advisory_xact_lock(public.retencion_periodo_llave(p.id));
  perform set_config('retenciones.periodo_por_funcion', 'si', true);
  update public.retencion_periodos set declarado_en = now(), declarado_por = quien where id = p_id;
  perform set_config('retenciones.periodo_por_funcion', '', true);
  update public.retenciones r
     set estado = 'declarada', declarada_at = now(), declarada_por = quien, updated_at = now()
   where r.rol = 'practicada' and r.estado = 'registrada' and upper(r.tipo) = p.tipo
     and (public.retencion_periodo_de(r.tipo, r.comprobante_periodo, r.quincena, coalesce(r.factura_fecha, r.fecha))).id = p.id;
  get diagnostics n = row_count;
  return n;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_periodo_llave(p_id uuid)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select hashtextextended('retencion_periodo:' || p_id::text, 0);
$function$;
CREATE OR REPLACE FUNCTION public.retencion_periodo_reabrir(p_id uuid, p_motivo text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  p public.retencion_periodos; n int; quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception using errcode = 'P0001', message = 'RET_MOTIVO_OBLIGATORIO: indique por qué se reabre el período.';
  end if;
  select * into p from public.retencion_periodos where id = p_id for update;
  if not found then raise exception using errcode = 'P0001', message = 'RET_PERIODO_NO_EXISTE'; end if;
  if p.declarado_en is null then
    raise exception using errcode = 'P0001', message = 'RET_PERIODO_NO_DECLARADO: el período no está declarado.';
  end if;
  perform pg_advisory_xact_lock(public.retencion_periodo_llave(p.id));
  perform set_config('retenciones.periodo_por_funcion', 'si', true);
  update public.retencion_periodos
     set declarado_en = null, declarado_por = null, reabierto_en = now(), reabierto_por = quien,
         reabierto_motivo = btrim(p_motivo), motivo_cambio = btrim(p_motivo)
   where id = p_id;
  perform set_config('retenciones.periodo_por_funcion', '', true);
  update public.retenciones r
     set estado = 'registrada', declarada_at = null, declarada_por = null, updated_at = now()
   where r.rol = 'practicada' and r.estado = 'declarada' and upper(r.tipo) = p.tipo
     and (public.retencion_periodo_de(r.tipo, r.comprobante_periodo, r.quincena, coalesce(r.factura_fecha, r.fecha))).id = p.id;
  get diagnostics n = row_count;
  return n;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_periodos_generar(p_anio integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  i public.retencion_impuestos; v public.retencion_impuesto_versiones;
  m int; q int; d1 date; d2 date; n int := 0; k int; venc date;
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  if p_anio not between 2020 and 2100 then
    raise exception using errcode = 'P0001', message = 'RET_ANIO_INVALIDO: ' || p_anio;
  end if;
  for i in select * from public.retencion_impuestos where activo and admite_practicada order by orden, clave loop
    <<meses>>
    for m in 1..12 loop
      -- La periodicidad del mes es la de la versión vigente el día 1 (o la primera, si la fecha es anterior).
      v := public.retencion_impuesto_version(i.clave, make_date(p_anio, m, 1));
      continue when v.id is null;   -- un impuesto sin versión no genera períodos
      for q in (case when v.periodicidad = 'quincenal' then 1 else 0 end)..(case when v.periodicidad = 'quincenal' then 2 else 0 end) loop
        d1 := make_date(p_anio, m, case when q = 2 then 16 else 1 end);
        d2 := case when v.periodicidad = 'anual' then make_date(p_anio, 12, 31)
                   when q = 1 then make_date(p_anio, m, 15)
                   else (date_trunc('month', d1) + interval '1 month - 1 day')::date end;
        venc := case when v.vence_dia is null then null
                     else public.retencion_fecha_habil(
                            least(date_trunc('month', d2 + 1)::date + (v.vence_dia - 1),
                                  (date_trunc('month', d2 + 1) + interval '1 month - 1 day')::date),
                            v.vence_si_inhabil) end;
        insert into public.retencion_periodos (tipo, periodo, tramo, periodicidad, desde, hasta, vence, declara, motivo_cambio)
        values (i.clave, to_char(d1, 'YYYYMM'), q, v.periodicidad, d1, d2, venc,
                case when v.convive then 'otro_sistema' else 'gt' end,
                'Generado para ' || p_anio)
        on conflict (tipo, periodo, tramo) do nothing;
        get diagnostics k = row_count;
        n := n + k;
      end loop;
      exit meses when v.periodicidad = 'anual';   -- el período anual ya cubre el resto del año
    end loop;
  end loop;
  return n;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_periodos_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if tg_op = 'UPDATE' then
    -- Solo declarar y reabrir ponen esta marca (local a su transacción); set_config no está expuesto como RPC.
    if coalesce(current_setting('retenciones.periodo_por_funcion', true), '') <> 'si' then
      if (new.tipo, new.periodo, new.tramo, new.periodicidad, new.desde, new.hasta, new.declarado_en, new.declarado_por,
          new.reabierto_en, new.reabierto_por, new.reabierto_motivo)
         is distinct from
         (old.tipo, old.periodo, old.tramo, old.periodicidad, old.desde, old.hasta, old.declarado_en, old.declarado_por,
          old.reabierto_en, old.reabierto_por, old.reabierto_motivo) then
        raise exception using errcode = '42501', message = 'RET_PERIODO_SOLO_POR_FUNCION: declarar y reabrir se hacen con sus funciones.';
      end if;
    end if;
    if new.declara is distinct from old.declara then
      if old.declarado_en is not null then
        raise exception using errcode = 'P0001', message = 'RET_PERIODO_DECLARA_DECLARADO: un período declarado no cambia de declarante.';
      end if;
      if coalesce(btrim(new.motivo_cambio), '') = '' then
        raise exception using errcode = 'P0001', message = 'RET_MOTIVO_OBLIGATORIO: indique por qué cambia quién declara el período.';
      end if;
    end if;
  end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values ('retencion_periodos', new.tipo || ':' || new.periodo || ':' || new.tramo,
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'motivo_cambio' end,
          to_jsonb(new) - 'motivo_cambio', new.motivo_cambio, quien);
  new.motivo_cambio := null;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_plazo_entrega(p_clave text, p_fecha date)
 RETURNS date
 LANGUAGE plpgsql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare v public.retencion_impuesto_versiones := public.retencion_impuesto_version(p_clave, p_fecha);
begin
  if v.id is null or p_fecha is null then return null; end if;
  if v.plazo_dias_habiles then return public.retencion_dias_habiles_sumar(p_fecha, v.plazo_entrega_dias); end if;
  return p_fecha + v.plazo_entrega_dias;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r1_tocar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  new.actualizado_en := now();
  new.actualizado_por := coalesce(auth.jwt() ->> 'email', current_user);
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r2_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
begin
  if tg_table_name = 'retencion_impuestos' then
    if new.serie_ultimo_otro_sistema is not null and new.serie_inicial <= new.serie_ultimo_otro_sistema then
      raise exception using errcode = 'P0001',
        message = 'RET_SERIE_INICIAL: el primer número de ' || new.clave || ' tiene que ser mayor que el último del otro sistema ('
               || new.serie_ultimo_otro_sistema || ').';
    end if;
  end if;
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name,
          coalesce(j ->> 'clave', j ->> 'impuesto_clave'),
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'motivo_cambio' - 'actualizado_en' - 'actualizado_por' end,
          j - 'motivo_cambio' - 'actualizado_en' - 'actualizado_por',
          coalesce(j ->> 'motivo_cambio', j ->> 'motivo'),
          quien);
  if tg_table_name = 'retencion_impuestos' then
    new.motivo_cambio := null;   -- el motivo vale para ESTE cambio
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r3_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name,
          case tg_table_name
            when 'retencion_parametros' then coalesce(j ->> 'impuesto_clave', '*') || ':' || (j ->> 'clave')
            when 'retencion_licencia_tipos' then j ->> 'nombre'
            else j ->> 'clave' end,
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por',
          j ->> 'motivo',
          quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r4_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
  clave text;
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  if tg_table_name = 'retencion_clasificacion_valores' then
    select c.codigo into clave from public.retencion_clasificacion_codigos c where c.id = (j ->> 'codigo_id')::uuid;
    clave := coalesce(clave, '?') || ':' || coalesce(j ->> 'sujeto', '*');
  else
    clave := coalesce(j ->> 'clave', j ->> 'codigo', j ->> 'nombre');
  end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name, clave,
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por', coalesce(j ->> 'motivo', j ->> 'nota'), quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r5_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
  clave text;
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  clave := case tg_table_name
             when 'retencion_tarifas' then j ->> 'clave'
             when 'retencion_tarifa_versiones' then
               (select t.clave from public.retencion_tarifas t where t.id = (j ->> 'tarifa_id')::uuid) || ':' || (j ->> 'desde')
             else
               (select t.clave || ':' || v.desde from public.retencion_tarifa_versiones v join public.retencion_tarifas t on t.id = v.tarifa_id
                 where v.id = (j ->> 'version_id')::uuid) || ':' || (j ->> 'desde_monto')
           end;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name, coalesce(clave, '?'),
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por', coalesce(j ->> 'motivo', j ->> 'nota'), quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r6_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name,
          coalesce(j ->> 'impuesto_clave', '*') || ':' || coalesce(j ->> 'codigo', j ->> 'texto'),
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por',
          j ->> 'nota',
          quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r7_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
  clave text;
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  if tg_table_name = 'retencion_reglas' then
    clave := (j ->> 'impuesto_clave') || ':' || (j ->> 'nombre') || ':v' || (j ->> 'version');
  elsif tg_table_name = 'retencion_decisiones' then
    clave := (j ->> 'documento_id') || ':' || (j ->> 'impuesto_clave');
  else
    select r.impuesto_clave || ':' || r.nombre || ':v' || r.version into clave from public.retencion_reglas r where r.id = (j ->> 'regla_id')::uuid;
    clave := coalesce(clave, '?') || ':' || coalesce(j ->> 'paso', j ->> 'pieza');
  end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name, clave,
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por', coalesce(j ->> 'motivo', j ->> 'motivo_texto'), quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_r8_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
  j jsonb := to_jsonb(new);
begin
  new.actualizado_en := now();
  new.actualizado_por := quien;
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
  values (tg_table_name, coalesce(j ->> 'impuesto_clave', '*') || ':' || (j ->> 'documento'),
          case when tg_op = 'UPDATE' then to_jsonb(old) - 'actualizado_en' - 'actualizado_por' end,
          j - 'actualizado_en' - 'actualizado_por', j ->> 'motivo', quien);
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_activar(p_regla uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas; previa public.retencion_reglas;
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  select * into r from public.retencion_reglas where id = p_regla for update;
  if not found then raise exception using errcode = 'P0001', message = 'RET_REGLA_NO_EXISTE'; end if;
  if r.estado <> 'en_prueba' then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_ESTADO: solo se activa una regla «en prueba» (esta está ' || r.estado || ').';
  end if;
  if not exists (select 1 from public.retencion_regla_pasos s where s.regla_id = r.id) then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_PASO: la regla no tiene pasos.';
  end if;
  perform set_config('retenciones.regla_por_funcion', 'si', true);
  for previa in select * from public.retencion_reglas x
                 where x.impuesto_clave = r.impuesto_clave and x.nombre = r.nombre and x.estado = 'vigente' and x.id <> r.id
                   and (x.hasta is null or x.hasta >= r.desde) for update loop
    if previa.desde >= r.desde then
      perform set_config('retenciones.regla_por_funcion', '', true);
      raise exception using errcode = 'P0001',
        message = 'RET_REGLA_ESTADO: la versión ' || previa.version || ' rige desde el ' || to_char(previa.desde, 'DD/MM/YYYY')
               || '; la nueva tiene que empezar después.';
    end if;
    update public.retencion_reglas set hasta = r.desde - 1, motivo = btrim(coalesce(p_motivo, motivo)) where id = previa.id;
  end loop;
  update public.retencion_reglas set estado = 'vigente', motivo = coalesce(nullif(btrim(p_motivo), ''), motivo) where id = r.id;
  perform set_config('retenciones.regla_por_funcion', '', true);
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_nueva_version(p_regla uuid, p_desde date, p_motivo text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas; nuevo uuid; v int;
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  if coalesce(btrim(p_motivo), '') = '' or p_desde is null then
    raise exception using errcode = 'P0001', message = 'RET_MOTIVO_OBLIGATORIO: indique desde cuándo y por qué.';
  end if;
  select * into r from public.retencion_reglas where id = p_regla;
  if not found then raise exception using errcode = 'P0001', message = 'RET_REGLA_NO_EXISTE'; end if;
  select max(x.version) + 1 into v from public.retencion_reglas x where x.impuesto_clave = r.impuesto_clave and x.nombre = r.nombre;
  insert into public.retencion_reglas (impuesto_clave, nombre, version, estado, desde, prioridad, motivo, fuente)
  values (r.impuesto_clave, r.nombre, v, 'en_prueba', p_desde, r.prioridad, btrim(p_motivo), r.fuente)
  returning id into nuevo;
  insert into public.retencion_regla_condiciones (regla_id, pieza, operador, valor)
  select nuevo, c.pieza, c.operador, c.valor from public.retencion_regla_condiciones c where c.regla_id = p_regla;
  insert into public.retencion_regla_pasos (regla_id, paso, operacion, valores)
  select nuevo, s.paso, s.operacion, s.valores from public.retencion_regla_pasos s where s.regla_id = p_regla;
  return nuevo;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_piezas_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare estado text; problema text; j jsonb; por_funcion boolean := coalesce(current_setting('retenciones.regla_por_funcion', true), '') = 'si';
begin
  if tg_op = 'DELETE' then
    select r.estado into estado from public.retencion_reglas r where r.id = old.regla_id;
    if estado is distinct from 'en_prueba' and not por_funcion then
      raise exception using errcode = 'P0001',
        message = 'RET_REGLA_NO_EDITABLE: la regla está ' || coalesce(estado, '?') || '; no se le quita nada; haga una versión nueva.';
    end if;
    insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
    values (tg_table_name,
            coalesce((select r.impuesto_clave || ':' || r.nombre || ':v' || r.version from public.retencion_reglas r where r.id = old.regla_id), '?')
              || ':' || coalesce(to_jsonb(old) ->> 'paso', to_jsonb(old) ->> 'pieza'),
            to_jsonb(old) - 'actualizado_en' - 'actualizado_por', null, 'borrado',
            coalesce(auth.jwt() ->> 'email', current_user));
    return old;
  end if;
  j := to_jsonb(new);
  -- En un cambio, también la regla de ORIGEN tiene que estar en prueba (no se saca una pieza de una regla vigente).
  if tg_op = 'UPDATE' and new.regla_id is distinct from old.regla_id then
    select r.estado into estado from public.retencion_reglas r where r.id = old.regla_id;
    if estado is distinct from 'en_prueba' and not por_funcion then
      raise exception using errcode = 'P0001',
        message = 'RET_REGLA_NO_EDITABLE: la regla de origen está ' || coalesce(estado, '?') || '; haga una versión nueva.';
    end if;
  end if;
  select r.estado into estado from public.retencion_reglas r where r.id = new.regla_id;
  if estado is distinct from 'en_prueba' and not por_funcion then
    raise exception using errcode = 'P0001',
      message = 'RET_REGLA_NO_EDITABLE: la regla está ' || coalesce(estado, '?') || '; para cambiarla, haga una versión nueva.';
  end if;
  if tg_table_name = 'retencion_regla_condiciones' then
    problema := public.retencion_regla_valida_condicion(j ->> 'pieza', j ->> 'operador', j -> 'valor');
    if problema is not null then raise exception using errcode = 'P0001', message = 'RET_REGLA_CONDICION: ' || problema || '.'; end if;
  else
    problema := public.retencion_regla_valida_paso((j ->> 'paso')::int, j ->> 'operacion', j -> 'valores');
    if problema is not null then raise exception using errcode = 'P0001', message = 'RET_REGLA_PASO: ' || problema || '.'; end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_retirar(p_regla uuid, p_hasta date, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas;
begin
  if not (public.sd_fiscal_admin()) then
    raise exception using errcode = '42501', message = 'RET_SIN_PERMISO: hace falta el permiso de Retenciones.';
  end if;
  if coalesce(btrim(p_motivo), '') = '' or p_hasta is null then
    raise exception using errcode = 'P0001', message = 'RET_MOTIVO_OBLIGATORIO: indique hasta cuándo y por qué.';
  end if;
  select * into r from public.retencion_reglas where id = p_regla for update;
  if not found then raise exception using errcode = 'P0001', message = 'RET_REGLA_NO_EXISTE'; end if;
  if r.estado <> 'vigente' then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_ESTADO: solo se retira una regla vigente.';
  end if;
  if p_hasta < r.desde then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_ESTADO: la regla empieza el ' || to_char(r.desde, 'DD/MM/YYYY') || '.';
  end if;
  perform set_config('retenciones.regla_por_funcion', 'si', true);
  update public.retencion_reglas set estado = 'retirada', hasta = p_hasta, motivo = btrim(p_motivo) where id = r.id;
  perform set_config('retenciones.regla_por_funcion', '', true);
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_valida_condicion(p_pieza text, p_operador text, p_valor jsonb)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare lista text[]; e jsonb;
begin
  lista := case p_pieza
    when 'direccion' then array['practicada', 'sufrida']
    when 'tipo_documento' then array['factura', 'nota_debito', 'nota_credito', 'pago']
    when 'tipo_operacion' then array['bienes', 'servicios', 'ambos']
    when 'sujeto' then array['PJD', 'PJND', 'PNR', 'PNNR']
    when 'tipo_contribuyente' then array['ordinario', 'especial', 'formal', 'agente_percepcion']
    when 'condicion_agente' then array['agente_retencion', 'agente_percepcion', 'contribuyente_especial']
  end;
  if lista is not null then
    if p_operador in ('es', 'no_es') then
      if jsonb_typeof(p_valor) <> 'string' or not ((p_valor #>> '{}') = any (lista)) then
        return p_pieza || ' admite: ' || array_to_string(lista, ', ');
      end if;
    else
      if jsonb_typeof(p_valor) <> 'array' or jsonb_array_length(p_valor) = 0 then
        return p_pieza || ' con «' || p_operador || '» lleva una lista';
      end if;
      for e in select * from jsonb_array_elements(p_valor) loop
        if jsonb_typeof(e) <> 'string' or not ((e #>> '{}') = any (lista)) then
          return p_pieza || ' admite: ' || array_to_string(lista, ', ');
        end if;
      end loop;
    end if;
    return null;
  end if;
  if p_operador not in ('es', 'no_es') or jsonb_typeof(p_valor) <> 'object' then
    return p_pieza || ' va con «es» o «no_es» y un objeto';
  end if;
  if p_pieza = 'clasificacion' then
    if not exists (select 1 from public.retencion_clasificaciones k where k.clave = p_valor ->> 'clasificacion') then
      return 'clasificacion: no existe la clasificación «' || coalesce(p_valor ->> 'clasificacion', '') || '»';
    end if;
    if p_valor ? 'codigos' and jsonb_typeof(p_valor -> 'codigos') <> 'array' then return 'clasificacion: «codigos» es una lista'; end if;
  elsif p_pieza = 'monto_minimo' then
    if jsonb_typeof(p_valor -> 'monto') <> 'number' or (p_valor ->> 'monto')::numeric < 0
       or coalesce(p_valor ->> 'unidad', '') not in ('UT', 'Bs') or coalesce(p_valor ->> 'sobre', '') not in ('base', 'pago') then
      return 'monto_minimo: {"monto": n ≥ 0, "unidad": "UT" | "Bs", "sobre": "base" | "pago"}';
    end if;
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_regla_valida_paso(p_paso integer, p_operacion text, p_valores jsonb)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare permitidas text[]; e jsonb; v jsonb := coalesce(p_valores, '{}'::jsonb);
begin
  permitidas := case p_paso
    when 1 then array['componer_base'] when 2 then array['convertir_moneda'] when 3 then array['comparar_minimo']
    when 4 then array['pct_fijo', 'pct_parametro', 'pct_clasificacion', 'tramos', 'monto_fijo']
    when 5 then array['restar_sustraendo'] when 6 then array['retener_pct', 'retener_todo']
    when 7 then array['topes'] when 8 then array['redondear'] end;
  if permitidas is null or not (p_operacion = any (permitidas)) then
    return 'el paso ' || p_paso || ' admite: ' || coalesce(array_to_string(permitidas, ', '), 'nada (pasos 1 a 8)');
  end if;
  if jsonb_typeof(v) <> 'object' then return 'los valores van como objeto'; end if;
  case p_operacion
    when 'componer_base' then
      if jsonb_typeof(v -> 'componentes') <> 'array' or jsonb_array_length(v -> 'componentes') = 0 then
        return 'componer_base lleva «componentes»: [{"campo", "signo"}]';
      end if;
      for e in select * from jsonb_array_elements(v -> 'componentes') loop
        if coalesce(e ->> 'campo', '') not in ('base_imponible', 'exento', 'iva', 'igtf', 'subtotal', 'total', 'pago', 'pago_divisas',
                                               'descuento', 'flete', 'otros')
           or coalesce(e ->> 'signo', '') not in ('+', '-') then
          return 'componer_base: campo de base_imponible, exento, iva, igtf, subtotal, total, pago, pago_divisas, descuento, flete u otros; signo + o -';
        end if;
      end loop;
      if v ? 'porcion' and not ((jsonb_typeof(v -> 'porcion') = 'number' and (v ->> 'porcion')::numeric > 0 and (v ->> 'porcion')::numeric <= 100)
                                or (v ->> 'porcion') = 'clasificacion') then
        return 'componer_base: «porcion» es un % (0-100] o "clasificacion"';
      end if;
    when 'convertir_moneda' then
      if coalesce(v ->> 'tasa', '') <> 'bcv_fecha_factura' then return 'convertir_moneda: {"tasa": "bcv_fecha_factura"}'; end if;
    when 'comparar_minimo' then
      if not ((v ->> 'desde') = 'clasificacion'
              or (jsonb_typeof(v -> 'monto') = 'number' and (v ->> 'monto')::numeric >= 0 and coalesce(v ->> 'unidad', '') in ('UT', 'Bs', 'MMV'))) then
        return 'comparar_minimo: {"desde": "clasificacion"} o {"monto": n, "unidad": "UT" | "Bs" | "MMV"}';
      end if;
    when 'pct_fijo', 'retener_pct' then
      if jsonb_typeof(v -> 'pct') = 'number' then
        if (v ->> 'pct')::numeric < 0 or (v ->> 'pct')::numeric > 100 then return p_operacion || ': el % va de 0 a 100'; end if;
      elsif p_operacion = 'retener_pct' and v ? 'parametro' then
        if not exists (select 1 from public.retencion_parametro_claves k where k.clave = v ->> 'parametro') then
          return 'retener_pct: no existe el parámetro «' || (v ->> 'parametro') || '»';
        end if;
        if v ? 'supuestos' and not exists (select 1 from public.retencion_parametro_claves k where k.clave = v ->> 'supuestos') then
          return 'retener_pct: no existe el parámetro «' || (v ->> 'supuestos') || '»';
        end if;
      else
        return p_operacion || ' lleva {"pct": n}' || case when p_operacion = 'retener_pct' then ' o {"parametro", "supuestos"}' else '' end;
      end if;
    when 'pct_parametro' then
      if not exists (select 1 from public.retencion_parametro_claves k where k.clave = v ->> 'parametro') then
        return 'pct_parametro: no existe el parámetro «' || coalesce(v ->> 'parametro', '') || '»';
      end if;
    when 'pct_clasificacion' then
      if not exists (select 1 from public.retencion_clasificaciones k where k.clave = v ->> 'clasificacion') then
        return 'pct_clasificacion: no existe la clasificación «' || coalesce(v ->> 'clasificacion', '') || '»';
      end if;
    when 'tramos' then
      if not exists (select 1 from public.retencion_tarifas t where t.clave = v ->> 'tarifa') then
        return 'tramos: no existe la tarifa «' || coalesce(v ->> 'tarifa', '') || '»';
      end if;
    when 'monto_fijo' then
      if jsonb_typeof(v -> 'monto') <> 'number' or (v ->> 'monto')::numeric < 0 or coalesce(v ->> 'unidad', '') not in ('UT', 'Bs') then
        return 'monto_fijo: {"monto": n ≥ 0, "unidad": "UT" | "Bs"}';
      end if;
    when 'restar_sustraendo' then
      if not ((v ->> 'desde') = 'clasificacion'
              or (jsonb_typeof(v -> 'factor') = 'number' and (v ->> 'factor')::numeric >= 0)
              or (jsonb_typeof(v -> 'monto') = 'number' and (v ->> 'monto')::numeric >= 0)) then
        return 'restar_sustraendo: {"desde": "clasificacion"}, {"factor": n} o {"monto": n}';
      end if;
    when 'retener_todo' then
      null;
    when 'topes' then
      if (v ? 'minimo' and jsonb_typeof(v -> 'minimo') <> 'number')
         or (v ? 'maximo' and jsonb_typeof(v -> 'maximo') <> 'null' and coalesce(v ->> 'maximo', '') not in ('impuesto_causado', 'base')) then
        return 'topes: {"minimo": n, "maximo": "impuesto_causado" | "base" | null}';
      end if;
    when 'redondear' then
      if jsonb_typeof(v -> 'decimales') <> 'number' or (v ->> 'decimales')::numeric not in (0, 1, 2, 3, 4) then
        return 'redondear: {"decimales": 0 a 4}';
      end if;
  end case;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_reglas_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare por_funcion boolean := coalesce(current_setting('retenciones.regla_por_funcion', true), '') = 'si';
begin
  if tg_op = 'INSERT' then
    if new.estado <> 'en_prueba' and not por_funcion then
      raise exception using errcode = 'P0001', message = 'RET_REGLA_ESTADO: una regla nace «en prueba»; se activa con retencion_regla_activar.';
    end if;
    return new;
  end if;
  if new.estado is distinct from old.estado and not por_funcion then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_ESTADO: el estado se cambia con retencion_regla_activar o retencion_regla_retirar.';
  end if;
  if old.estado <> 'en_prueba' and not por_funcion then
    raise exception using errcode = 'P0001',
      message = 'RET_REGLA_NO_EDITABLE: la regla está ' || old.estado || '; para cambiarla, haga una versión nueva.';
  end if;
  if new.impuesto_clave is distinct from old.impuesto_clave or new.nombre is distinct from old.nombre or new.version is distinct from old.version then
    raise exception using errcode = 'P0001', message = 'RET_REGLA_NO_EDITABLE: el impuesto, el nombre y la versión no cambian.';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_reglas_vigentes(p_impuesto text, p_fecha date, p_incluir_prueba boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'regla', to_jsonb(r),
           'condiciones', coalesce((select jsonb_agg(jsonb_build_object('pieza', c.pieza, 'operador', c.operador, 'valor', c.valor) order by c.pieza)
                                      from public.retencion_regla_condiciones c where c.regla_id = r.id), '[]'::jsonb),
           'pasos', coalesce((select jsonb_agg(jsonb_build_object('paso', s.paso, 'operacion', s.operacion, 'valores', s.valores) order by s.paso)
                                from public.retencion_regla_pasos s where s.regla_id = r.id), '[]'::jsonb))
         order by r.prioridad, r.nombre, r.version), '[]'::jsonb)
    from public.retencion_reglas r
   where r.impuesto_clave = upper(p_impuesto)
     and (r.estado in ('vigente', 'retirada') or (p_incluir_prueba and r.estado = 'en_prueba'))
     and r.desde <= coalesce(p_fecha, current_date) and (r.hasta is null or r.hasta >= coalesce(p_fecha, current_date));
$function$;
CREATE OR REPLACE FUNCTION public.retencion_rif_valido(p_rif text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select p_rif is not null and upper(regexp_replace(p_rif, '[^A-Za-z0-9]', '', 'g')) ~ '^[VEJPG][0-9]{9}$'
$function$;
CREATE OR REPLACE FUNCTION public.retencion_secuencial(p_numero text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  -- 14 dígitos = AAAAMM + 8 (el secuencial son los 8 últimos); 10 dígitos = el secuencial entero.
  select case when p_numero ~ '^[0-9]{14}$' then substr(p_numero, 7)::bigint
              when p_numero ~ '^[0-9]{10}$' then p_numero::bigint end;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_serie_siguiente(p_empresa text, p_tipo text)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select greatest(
           coalesce((select max(r.secuencial) from public.retencion_numeros r
                      where r.empresa_id = p_empresa and r.tipo = upper(p_tipo)), 0),
           coalesce((select max(public.retencion_secuencial(x.comprobante_nro)) from public.retenciones x
                      where x.empresa_id = p_empresa and upper(x.tipo) = upper(p_tipo) and x.rol = 'practicada'), 0),
           coalesce((select s.serie_inicial - 1 from public.retencion_impuestos s where s.clave = upper(p_tipo)), 0)
         ) + 1;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_supuestos_vigentes(p_impuesto text, p_fecha date)
 RETURNS SETOF retencion_supuestos
 LANGUAGE sql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select s.* from public.retencion_supuestos s
   where s.activo and s.impuesto_clave = upper(p_impuesto)
     and s.desde <= coalesce(p_fecha, current_date) and (s.hasta is null or s.hasta >= coalesce(p_fecha, current_date))
   order by s.orden, s.codigo;
$function$;
CREATE OR REPLACE FUNCTION public.retencion_tarifa_aplicar(p_tarifa uuid, p_base numeric, p_ut numeric, p_fecha date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  t public.retencion_tarifas; v public.retencion_tarifa_versiones; x public.retencion_tarifa_tramos; b numeric; factor numeric;
begin
  select * into t from public.retencion_tarifas where id = p_tarifa;
  if not found or p_base is null then return null; end if;
  select * into v from public.retencion_tarifa_versiones
   where tarifa_id = p_tarifa and cerrada and desde <= coalesce(p_fecha, current_date)
     and (hasta is null or hasta >= coalesce(p_fecha, current_date))
   order by desde desc limit 1;
  if not found then return null; end if;
  if t.unidad = 'UT' then
    if coalesce(p_ut, 0) <= 0 then return null; end if;
    factor := p_ut;
  else
    factor := 1;
  end if;
  b := p_base / factor;
  -- Límite inferior exclusivo (salvo el 0) y superior inclusivo: «hasta 2.000» incluye 2.000.
  select * into x from public.retencion_tarifa_tramos
   where version_id = v.id and (desde_monto < b or desde_monto = 0)
   order by desde_monto desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'version_id', v.id, 'desde_monto', x.desde_monto, 'hasta_monto', x.hasta_monto, 'pct', x.pct,
    'sustraendo', round(x.sustraendo * factor, 2),
    'monto', greatest(0, round(p_base * x.pct / 100 - x.sustraendo * factor, 2)));
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_tarifa_revisar(p_version uuid)
 RETURNS text[]
 LANGUAGE plpgsql
 STABLE
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r text[] := '{}'; x record; n int := 0; sin_tope int := 0;
begin
  for x in
    select t.desde_monto, t.hasta_monto, lead(t.desde_monto) over (order by t.desde_monto) as siguiente, row_number() over (order by t.desde_monto) as i
      from public.retencion_tarifa_tramos t where t.version_id = p_version order by t.desde_monto
  loop
    n := n + 1;
    if x.i = 1 and x.desde_monto <> 0 then r := r || ('el primer tramo empieza en ' || x.desde_monto || ', no en 0'); end if;
    if x.hasta_monto is null then sin_tope := sin_tope + 1; end if;
    if x.siguiente is not null and x.hasta_monto is null then
      r := r || ('el tramo que empieza en ' || x.desde_monto || ' no tiene tope y no es el último');
    elsif x.siguiente is not null and x.hasta_monto <> x.siguiente then
      r := r || ('entre ' || x.hasta_monto || ' y ' || x.siguiente || ' hay un hueco o un solape');
    end if;
  end loop;
  if n = 0 then r := r || 'la versión no tiene tramos'::text; end if;
  if n > 0 and sin_tope = 0 then r := r || 'el último tramo tiene tope: un monto mayor no tendría tasa'::text; end if;
  return r;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_tarifa_tramos_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.retencion_tarifa_versiones v where v.id = old.version_id and v.cerrada) then
      raise exception using errcode = 'P0001', message = 'RET_TARIFA_CERRADA: la versión está publicada: sus tramos no se borran; haga una versión nueva.';
    end if;
    insert into public.retencion_historial (tabla, clave, antes, despues, motivo, actor)
    values (tg_table_name,
            coalesce((select t.clave || ':' || v.desde from public.retencion_tarifa_versiones v join public.retencion_tarifas t on t.id = v.tarifa_id
                       where v.id = old.version_id), '?') || ':' || old.desde_monto,
            to_jsonb(old) - 'actualizado_en' - 'actualizado_por', null, 'borrado',
            coalesce(auth.jwt() ->> 'email', current_user));
    return old;
  end if;
  if exists (select 1 from public.retencion_tarifa_versiones v where v.id = new.version_id and v.cerrada)
     or (tg_op = 'UPDATE' and exists (select 1 from public.retencion_tarifa_versiones v where v.id = old.version_id and v.cerrada)) then
    raise exception using errcode = 'P0001', message = 'RET_TARIFA_CERRADA: la versión está publicada: sus tramos no cambian; haga una versión nueva.';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_tarifa_versiones_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare abierta public.retencion_tarifa_versiones; problemas text[];
begin
  if tg_op = 'INSERT' then
    new.cerrada := false;   -- se publica después de cargar los tramos
    select * into abierta from public.retencion_tarifa_versiones where tarifa_id = new.tarifa_id and hasta is null for update;
    if found then
      if new.desde <= abierta.desde then
        raise exception using errcode = 'P0001',
          message = 'RET_TARIFA_DESDE: la versión nueva tiene que empezar después del ' || to_char(abierta.desde, 'DD/MM/YYYY') || '.';
      end if;
      update public.retencion_tarifa_versiones set hasta = new.desde - 1 where id = abierta.id;
    end if;
  else
    if old.cerrada and not new.cerrada then
      raise exception using errcode = 'P0001', message = 'RET_TARIFA_CERRADA: una versión publicada no se despublica; haga una versión nueva.';
    end if;
    if old.cerrada and (new.desde is distinct from old.desde or new.tarifa_id is distinct from old.tarifa_id) then
      raise exception using errcode = 'P0001', message = 'RET_TARIFA_CERRADA: una versión publicada no cambia de fecha; haga una versión nueva.';
    end if;
    if new.cerrada and not old.cerrada then
      problemas := public.retencion_tarifa_revisar(new.id);
      if cardinality(problemas) > 0 then
        raise exception using errcode = 'P0001', message = 'RET_TARIFA_TRAMOS: no se puede publicar: ' || array_to_string(problemas, '; ') || '.';
      end if;
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_anulada_sello()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.estado = 'anulada' and old.estado is distinct from 'anulada' then
    new.anulada_por := coalesce(new.anulada_por, nullif(auth.jwt() ->> 'email', ''), current_user);
    new.anulada_en  := coalesce(new.anulada_en, now());
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_conceptos_a_clasificacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  k uuid; cid uuid; s text; p numeric; v public.retencion_clasificacion_valores;
begin
  if pg_trigger_depth() > 1 then return null; end if;
  select id into k from public.retencion_clasificaciones where clave = 'islr_conceptos';
  if k is null then return null; end if;
  insert into public.retencion_clasificacion_codigos (clasificacion_id, codigo, descripcion, orden, activo, nota)
  values (k, new.codigo, new.concepto, new.orden, new.activo, new.nota)
  on conflict (clasificacion_id, codigo) do update
     set descripcion = excluded.descripcion, orden = excluded.orden, activo = excluded.activo, nota = excluded.nota
  returning id into cid;
  foreach s in array array['PJD', 'PJND', 'PNR', 'PNNR'] loop
    p := case s when 'PJD' then new.pjd when 'PJND' then new.pjnd when 'PNR' then new.pnr else new.pnnr end;
    continue when p is null;
    select * into v from public.retencion_clasificacion_valores x
     where x.codigo_id = cid and x.sujeto = s and x.desde <= current_date and (x.hasta is null or x.hasta >= current_date)
     order by x.desde desc limit 1;
    if not found then
      insert into public.retencion_clasificacion_valores (codigo_id, sujeto, pct, base_pct, minimo, minimo_unidad, sustraendo_factor, desde, motivo)
      values (cid, s, p, new.base_pct,
              case when s = 'PNR' then 83.3334 end, case when s = 'PNR' then 'UT' end, case when s = 'PNR' then 83.3334 end,
              current_date, 'Desde Conceptos (pantalla de hoy o Tesorería)');
    elsif v.pct is distinct from p or v.base_pct is distinct from new.base_pct then
      if v.desde = current_date then
        update public.retencion_clasificacion_valores set pct = p, base_pct = new.base_pct,
               motivo = 'Desde Conceptos (pantalla de hoy o Tesorería)' where id = v.id;
      else
        insert into public.retencion_clasificacion_valores (codigo_id, sujeto, pct, base_pct, minimo, minimo_unidad, sustraendo_factor, fuente, desde, motivo)
        values (cid, s, p, new.base_pct, v.minimo, v.minimo_unidad, v.sustraendo_factor, v.fuente,
                current_date, 'Desde Conceptos (pantalla de hoy o Tesorería)');
      end if;
    end if;
  end loop;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_documento_copia()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare f public.retencion_documentos;
begin
  if new.documento_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.documento_id is not distinct from old.documento_id
     and current_setting('retenciones.desde_cabecera', true) is distinct from 'si' then
    return new;   -- la línea no cambió de factura: no se recopia (sus datos solo cambian desde la cabecera)
  end if;
  select * into f from public.retencion_documentos where id = new.documento_id;
  if not found then return new; end if;   -- la FK lo rechaza después
  new.rol := f.rol;
  new.proveedor_id := f.proveedor_id;
  new.rif := f.rif;
  new.razon_social := f.razon_social;
  new.sujeto := f.sujeto;
  new.factura_nro := f.factura_nro;
  new.factura_control := f.factura_control;
  new.factura_fecha := f.factura_fecha;
  new.factura_total := f.factura_total;
  new.exento := f.exento;
  new.orden_id := f.orden_id;
  new.compra_directa_id := f.compra_directa_id;
  new.servicio_directo_id := f.servicio_directo_id;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_empresa_del_documento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare emp_doc text;
begin
  if new.documento_id is not null then
    select d.empresa_id into emp_doc from public.retencion_documentos d where d.id = new.documento_id;
    if emp_doc is not null and new.empresa_id is distinct from emp_doc then
      new.empresa_id := emp_doc;   -- la línea no puede ir en otra empresa que su documento
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_numeros_anotar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if tg_op in ('UPDATE', 'DELETE') and old.rol = 'practicada' and old.comprobante_nro is not null
     and (tg_op = 'DELETE' or new.comprobante_nro is distinct from old.comprobante_nro
          or upper(new.tipo) <> upper(old.tipo) or new.rol <> old.rol) then
    update public.retencion_numeros
       set estado = 'retirado',
           motivo_retiro = case when tg_op = 'DELETE' then 'borrado' else 'cambiado' end,
           retirado_en = now(), retirado_por = quien
     where empresa_id = old.empresa_id and tipo = upper(old.tipo) and numero = old.comprobante_nro
       and retencion_id = old.id and estado = 'en_uso';
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.rol = 'practicada' and new.comprobante_nro is not null
     and exists (select 1 from public.retencion_impuestos s where s.clave = upper(new.tipo) and s.numera)
     and (tg_op = 'INSERT' or new.comprobante_nro is distinct from old.comprobante_nro
          or upper(new.tipo) <> upper(old.tipo) or new.rol <> old.rol) then
    insert into public.retencion_numeros (empresa_id, tipo, numero, secuencial, retencion_id, registrado_por)
    values (new.empresa_id, upper(new.tipo), new.comprobante_nro, public.retencion_secuencial(new.comprobante_nro), new.id, quien);
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_numeros_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  t text := upper(new.tipo);
  e text := new.empresa_id;
  s public.retencion_impuestos;
  hay_impuesto boolean;
  hay_serie boolean;
  n bigint;
  per text;
  sec_old bigint;
  cambia boolean;
  anio int;
begin
  if new.rol <> 'practicada' then return new; end if;
  cambia := tg_op = 'INSERT'
            or new.comprobante_nro is distinct from old.comprobante_nro
            or upper(new.tipo) <> upper(old.tipo)
            or new.rol <> old.rol;
  -- Un UPDATE que no toca el número (estado, declarar, anular, adjuntar…) no pide ningún candado.
  if not cambia then return new; end if;

  select * into s from public.retencion_impuestos where clave = t;
  hay_impuesto := found;
  hay_serie := hay_impuesto and s.numera;

  if hay_serie then
    -- Una serie POR EMPRESA a la vez. Orden fijo de candados: SERIE(empresa) → OPERACIÓN(empresa) del ISAE.
    perform pg_advisory_xact_lock(hashtextextended('retencion_serie:' || e || ':' || t, 0));

    -- Cambiar el número de una que ya lo tenía (dentro de la serie de SU empresa).
    if tg_op = 'UPDATE' and old.rol = 'practicada' and old.comprobante_nro is not null then
      if new.comprobante_nro is null then
        raise exception using errcode = 'P0001', message = 'RET_NUMERO_NO_SE_QUITA: una retención practicada no se queda sin número.';
      end if;
      if old.estado in ('declarada', 'anulada') then
        raise exception using errcode = 'P0001', message = 'RET_NUMERO_NO_EDITABLE: una retención declarada o anulada conserva su número.';
      end if;
      sec_old := public.retencion_secuencial(old.comprobante_nro);
      if exists (select 1 from public.retencion_numeros r
                  where r.empresa_id = e and r.tipo = upper(old.tipo) and r.retencion_id is distinct from old.id
                    and ((sec_old is not null and r.secuencial > sec_old)
                         or (sec_old is null and r.registrado_en > old.created_at))) then
        raise exception using errcode = 'P0001', message = 'RET_NUMERO_NO_ES_EL_ULTIMO: solo se cambia el número de la última de su serie. Anúlela y regístrela de nuevo.';
      end if;
    end if;

    if new.comprobante_nro is null then
      -- En «manual» (el número lo da el otro sistema) no se deja una practicada sin número en silencio.
      if tg_op = 'INSERT' and s.serie_modo = 'manual' then
        raise exception using errcode = 'P0001',
          message = 'RET_NUMERO_FALTA: la serie de ' || t || ' la numera el otro sistema: escriba el número de su comprobante.';
      end if;
      if tg_op = 'INSERT' and s.serie_modo = 'automatica' then
        per := coalesce(nullif(new.comprobante_periodo, ''), to_char(coalesce(new.factura_fecha, new.fecha, current_date), 'YYYYMM'));
        if per !~ '^[0-9]{4}(0[1-9]|1[0-2])$' then
          raise exception using errcode = 'P0001', message = 'RET_PERIODO_INVALIDO: el período debe ser AAAAMM (recibido: ' || per || ').';
        end if;
        n := public.retencion_serie_siguiente(e, t);
        if (s.serie_formato = 'AAAAMM8' and n > 99999999) or (s.serie_formato = 'N10' and n > 9999999999) then
          raise exception using errcode = 'P0001', message = 'RET_SERIE_LLENA: la serie de ' || t || ' llegó a su último número.';
        end if;
        new.comprobante_nro := public.retencion_armar_numero(s.serie_formato, per, n);
        new.numero := case when n <= 2147483647 then n::integer end;
        new.comprobante_periodo := per;
        new.numero_origen := 'sistema';
      end if;
    else
      -- Con número dado: con el formato de la serie y sin haberse dado antes EN ESA EMPRESA.
      if (s.serie_formato = 'AAAAMM8' and new.comprobante_nro !~ '^[0-9]{14}$')
         or (s.serie_formato = 'N10' and new.comprobante_nro !~ '^[0-9]{10}$') then
        raise exception using errcode = 'P0001',
          message = 'RET_NUMERO_FORMATO: el comprobante de ' || t || ' lleva '
                 || case when s.serie_formato = 'AAAAMM8' then '14 dígitos (AAAAMM y 8 de la serie).' else '10 dígitos.' end;
      end if;
      if exists (select 1 from public.retencion_numeros r
                  where r.empresa_id = e and r.tipo = t and r.numero = new.comprobante_nro and r.retencion_id is distinct from new.id) then
        raise exception using errcode = 'P0001', message = 'RET_NUMERO_USADO: el número ' || new.comprobante_nro || ' ya se dio en la serie de ' || t || ' (no se vuelve a dar, aunque se haya anulado o cambiado).';
      end if;
      n := public.retencion_secuencial(new.comprobante_nro);
      new.numero := case when n <= 2147483647 then n::integer end;
      new.numero_origen := 'dado';
    end if;
  end if;

  -- Operación N° (el ISAE): correlativo del AÑO y del impuesto, POR EMPRESA, distinto del número del comprobante.
  if tg_op = 'INSERT' and hay_impuesto and s.numera_operacion and new.operacion_numero is null then
    anio := extract(year from coalesce(new.fecha, current_date))::int;
    perform pg_advisory_xact_lock(hashtextextended('retencion_operacion:' || e || ':' || t || ':' || anio, 0));
    select coalesce(max(x.operacion_numero), 0) + 1 into new.operacion_numero
      from public.retenciones x
     where x.empresa_id = e and upper(x.tipo) = t and x.rol = 'practicada' and extract(year from x.fecha) = anio;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_periodo_candado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  p public.retencion_periodos; mira boolean;
begin
  if new.rol <> 'practicada' or new.estado = 'anulada' then return new; end if;
  mira := tg_op = 'INSERT'
          or upper(new.tipo) <> upper(old.tipo) or new.rol <> old.rol
          or new.comprobante_periodo is distinct from old.comprobante_periodo
          or new.fecha is distinct from old.fecha
          or new.factura_fecha is distinct from old.factura_fecha
          or new.quincena is distinct from old.quincena
          or old.estado = 'anulada';
  if not mira then return new; end if;
  p := public.retencion_periodo_de(new.tipo, new.comprobante_periodo, new.quincena, coalesce(new.factura_fecha, new.fecha, current_date));
  if p.id is null then return new; end if;   -- período no generado todavía: nada que proteger
  perform pg_advisory_xact_lock_shared(public.retencion_periodo_llave(p.id));
  if exists (select 1 from public.retencion_periodos x where x.id = p.id and x.declarado_en is not null) then
    raise exception using errcode = 'P0001',
      message = 'RET_PERIODO_DECLARADO: el período ' || p.periodo || case when p.tramo > 0 then ' (quincena ' || p.tramo || ')' else '' end
             || ' de ' || upper(new.tipo) || ' ya está declarado. Reábralo antes.';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_regla_foto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if tg_op = 'UPDATE' and old.foto is not null
     and (new.foto is distinct from old.foto or new.regla_id is distinct from old.regla_id) then
    raise exception using errcode = 'P0001',
      message = 'RET_FOTO_NO_CAMBIA: la retención ya guarda la regla y la foto con las que se calculó; no cambian.';
  end if;
  if new.regla_id is not null and (tg_op = 'INSERT' or new.regla_id is distinct from old.regla_id or new.regla_version is null) then
    select r.version into new.regla_version from public.retencion_reglas r where r.id = new.regla_id;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retenciones_valor_ut()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare v text;
begin
  if new.valor_ut is null then
    select value ->> 'unidad_tributaria' into v from public.sd_fiscal_config where key = 'retenciones.parametros';
    if v ~ '^[0-9]+(\.[0-9]+)?$' and v::numeric > 0 then
      new.valor_ut := v::numeric;
    end if;
  end if;
  return new;
end $function$;
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_check1" CHECK (((condicion = 'contribuyente_especial'::text) = (impuesto_clave IS NULL)));
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_condicion_check" CHECK ((condicion = ANY (ARRAY['agente_retencion'::text, 'agente_percepcion'::text, 'contribuyente_especial'::text])));
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_impuesto_clave_check" CHECK ((impuesto_clave = ANY (ARRAY['IVA'::text, 'ISLR'::text, 'MUNICIPAL'::text, 'ESTADAL'::text, 'IGTF'::text])));
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_pkey" PRIMARY KEY (id);
alter table public.retencion_agente_imagenes add constraint "retencion_agente_imagenes_clase_check" CHECK ((clase = ANY (ARRAY['logo'::text, 'firma'::text, 'sello'::text])));
alter table public.retencion_agente_imagenes add constraint "retencion_agente_imagenes_clase_desde_key" UNIQUE (clase, desde);
alter table public.retencion_agente_imagenes add constraint "retencion_agente_imagenes_desde_rango" CHECK (((desde >= '2000-01-01'::date) AND (desde <= '2100-12-31'::date)));
alter table public.retencion_agente_imagenes add constraint "retencion_agente_imagenes_pkey" PRIMARY KEY (id);
alter table public.retencion_agente_imagenes add constraint "retencion_agente_imagenes_ruta_check" CHECK ((ruta ~~ 'agente/%'::text));
alter table public.retencion_ajustes add constraint "retencion_ajustes_id_check" CHECK (id);
alter table public.retencion_ajustes add constraint "retencion_ajustes_pkey" PRIMARY KEY (id);
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_clasificacion_id_codigo_key" UNIQUE (clasificacion_id, codigo);
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_codigo_check" CHECK ((length(btrim(codigo)) > 0));
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_descripcion_check" CHECK ((length(btrim(descripcion)) >= 2));
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_forma" CHECK ((((length(codigo) >= 1) AND (length(codigo) <= 30)) AND (codigo = btrim(codigo)) AND (codigo !~ '[\r\n]'::text) AND (codigo = upper(codigo))));
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_pkey" PRIMARY KEY (id);
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_base_pct_check" CHECK (((base_pct > (0)::numeric) AND (base_pct <= (100)::numeric)));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_check1" CHECK (((minimo IS NULL) = (minimo_unidad IS NULL)));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_minimo_check" CHECK (((minimo IS NULL) OR (minimo >= (0)::numeric)));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_minimo_unidad_check" CHECK ((minimo_unidad = ANY (ARRAY['UT'::text, 'Bs'::text, 'MMV'::text])));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_pct_check" CHECK (((pct IS NULL) OR ((pct >= (0)::numeric) AND (pct <= (100)::numeric))));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_pct_o_tarifa" CHECK (((pct IS NULL) OR (tarifa_id IS NULL)));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_pkey" PRIMARY KEY (id);
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_sujeto_check" CHECK ((sujeto = ANY (ARRAY['PJD'::text, 'PJND'::text, 'PNR'::text, 'PNNR'::text])));
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_sustraendo_factor_check" CHECK (((sustraendo_factor IS NULL) OR (sustraendo_factor >= (0)::numeric)));
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_check" CHECK (((impuesto_clave IS NOT NULL) OR (ente_id IS NOT NULL)));
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_clave_check" CHECK ((clave ~ '^[a-z][a-z0-9_]{1,40}$'::text));
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_clave_key" UNIQUE (clave);
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_nombre_check" CHECK ((length(btrim(nombre)) >= 3));
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_pkey" PRIMARY KEY (id);
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_check1" CHECK (((ciiu_codigo IS NOT NULL) OR (ordenanza_codigo IS NOT NULL)));
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_check2" CHECK (((ordenanza_codigo IS NULL) = (ente_id IS NULL)));
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_ordenanza_codigo_check" CHECK (((ordenanza_codigo IS NULL) OR (length(btrim(ordenanza_codigo)) > 0)));
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_ordenanza_forma" CHECK (((ordenanza_codigo IS NULL) OR (((length(ordenanza_codigo) >= 1) AND (length(ordenanza_codigo) <= 30)) AND (ordenanza_codigo = btrim(ordenanza_codigo)) AND (ordenanza_codigo !~ '[\r\n]'::text) AND (ordenanza_codigo = upper(ordenanza_codigo)))));
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_pkey" PRIMARY KEY (id);
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_check1" CHECK (((licencia_estado <> 'vigente'::text) OR (NULLIF(btrim(licencia_numero), ''::text) IS NOT NULL)));
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_licencia_estado_check" CHECK ((licencia_estado = ANY (ARRAY['por_solicitar'::text, 'solicitada'::text, 'vigente'::text, 'vencida'::text, 'no_aplica'::text])));
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_licencia_vence_rango" CHECK (((licencia_vence IS NULL) OR ((licencia_vence >= '2000-01-01'::date) AND (licencia_vence <= '2100-12-31'::date))));
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_pkey" PRIMARY KEY (id);
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_tipo_contribuyente_check" CHECK ((tipo_contribuyente = ANY (ARRAY['ordinario'::text, 'especial'::text, 'formal'::text])));
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_tipo_persona_check" CHECK ((tipo_persona = ANY (ARRAY['natural'::text, 'juridica'::text])));
alter table public.retencion_decisiones add constraint "retencion_decisiones_decision_check" CHECK ((decision = ANY (ARRAY['aplica'::text, 'no_aplica'::text])));
alter table public.retencion_decisiones add constraint "retencion_decisiones_documento_id_impuesto_clave_key" UNIQUE (documento_id, impuesto_clave);
alter table public.retencion_decisiones add constraint "retencion_decisiones_pkey" PRIMARY KEY (id);
alter table public.retencion_documento_origenes add constraint "retencion_documento_origenes_check" CHECK ((num_nonnulls(orden_id, compra_directa_id, servicio_directo_id) = 1));
alter table public.retencion_documento_origenes add constraint "retencion_documento_origenes_pkey" PRIMARY KEY (id);
alter table public.retencion_documentos add constraint "retencion_documentos_check" CHECK (((tipo_documento = 'factura'::text) OR (NULLIF(btrim(factura_afectada_nro), ''::text) IS NOT NULL)));
alter table public.retencion_documentos add constraint "retencion_documentos_check1" CHECK (((tipo_documento <> 'factura'::text) OR ((documento_afectado_id IS NULL) AND (factura_afectada_nro IS NULL))));
alter table public.retencion_documentos add constraint "retencion_documentos_check2" CHECK (((documento_afectado_id IS NULL) OR (documento_afectado_id <> id)));
alter table public.retencion_documentos add constraint "retencion_documentos_forma" CHECK ((((factura_nro IS NULL) OR (((length(factura_nro) >= 1) AND (length(factura_nro) <= 30)) AND (factura_nro = btrim(factura_nro)) AND (factura_nro !~ '[\r\n]'::text))) AND ((factura_control IS NULL) OR (((length(factura_control) >= 1) AND (length(factura_control) <= 30)) AND (factura_control = btrim(factura_control)) AND (factura_control !~ '[\r\n]'::text))) AND ((factura_fecha IS NULL) OR ((factura_fecha >= '2000-01-01'::date) AND (factura_fecha <= '2100-12-31'::date)))));
alter table public.retencion_documentos add constraint "retencion_documentos_moneda" CHECK ((moneda = ANY (ARRAY['Bs'::text, 'USD'::text])));
alter table public.retencion_documentos add constraint "retencion_documentos_montos" CHECK ((((factura_total IS NULL) OR (factura_total >= (0)::numeric)) AND ((exento IS NULL) OR (exento >= (0)::numeric)) AND ((iva_monto IS NULL) OR (iva_monto >= (0)::numeric))));
alter table public.retencion_documentos add constraint "retencion_documentos_operacion_check" CHECK (((operacion IS NULL) OR (operacion = ANY (ARRAY['servicio'::text, 'mercancia'::text]))));
alter table public.retencion_documentos add constraint "retencion_documentos_pkey" PRIMARY KEY (id);
alter table public.retencion_documentos add constraint "retencion_documentos_porcentajes" CHECK (((iva_alicuota IS NULL) OR ((iva_alicuota >= (0)::numeric) AND (iva_alicuota <= (100)::numeric))));
alter table public.retencion_documentos add constraint "retencion_documentos_rol_check" CHECK ((rol = ANY (ARRAY['sufrida'::text, 'practicada'::text])));
alter table public.retencion_documentos add constraint "retencion_documentos_sujeto_check" CHECK (((sujeto IS NULL) OR (sujeto = ANY (ARRAY['PJD'::text, 'PJND'::text, 'PNR'::text, 'PNNR'::text]))));
alter table public.retencion_documentos add constraint "retencion_documentos_tasa_positiva" CHECK (((tasa IS NULL) OR (tasa > (0)::numeric)));
alter table public.retencion_documentos add constraint "retencion_documentos_tipo_documento_check" CHECK ((tipo_documento = ANY (ARRAY['factura'::text, 'nota_debito'::text, 'nota_credito'::text])));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_clave_forma" CHECK ((clave ~ '^[a-z0-9_-]{1,64}$'::text));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_clave_key" UNIQUE (clave);
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_color_forma" CHECK ((color_badge ~ '^#[0-9A-Fa-f]{6}$'::text));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_email_forma" CHECK (((email IS NULL) OR ((length(email) <= 200) AND (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text))));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_id_forma" CHECK ((id ~ '^[a-z0-9][a-z0-9-]{2,63}$'::text));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_nombre_corto_largo" CHECK (((nombre_corto IS NULL) OR ((length(btrim(nombre_corto)) >= 1) AND (length(btrim(nombre_corto)) <= 60))));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_nombre_largo" CHECK (((length(btrim(nombre)) >= 1) AND (length(btrim(nombre)) <= 200)));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_orden_rango" CHECK (((orden >= 0) AND (orden <= 9999)));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_pct_iva_rango" CHECK (((pct_iva_general >= (0)::numeric) AND (pct_iva_general <= (100)::numeric)));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_pkey" PRIMARY KEY (id);
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_rif_forma" CHECK (((rif = 'S/RIF'::text) OR retencion_rif_valido(rif)));
alter table public.retencion_empresas_receptoras add constraint "retencion_empresas_receptoras_textos_largo" CHECK (((COALESCE(length(telefono), 0) <= 40) AND (COALESCE(length(direccion_fiscal), 0) <= 500) AND (COALESCE(length(municipio), 0) <= 100) AND (COALESCE(length(estado), 0) <= 100) AND (COALESCE(length(licencia_municipal), 0) <= 60) AND (COALESCE(length(actualizado_por), 0) <= 200)));
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_desde_rango" CHECK (((desde >= '2000-01-01'::date) AND (desde <= '2100-12-31'::date)));
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_ente_id_impuesto_clave_key" UNIQUE (ente_id, impuesto_clave);
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_impuesto_clave_check" CHECK ((impuesto_clave = ANY (ARRAY['IVA'::text, 'ISLR'::text, 'MUNICIPAL'::text, 'ESTADAL'::text, 'IGTF'::text])));
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_pkey" PRIMARY KEY (id);
alter table public.retencion_ente_logos add constraint "retencion_ente_logos_desde_rango" CHECK (((desde >= '2000-01-01'::date) AND (desde <= '2100-12-31'::date)));
alter table public.retencion_ente_logos add constraint "retencion_ente_logos_ente_id_desde_key" UNIQUE (ente_id, desde);
alter table public.retencion_ente_logos add constraint "retencion_ente_logos_pkey" PRIMARY KEY (id);
alter table public.retencion_ente_logos add constraint "retencion_ente_logos_ruta_check" CHECK ((ruta ~~ 'entes/%'::text));
alter table public.retencion_entes add constraint "retencion_entes_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_entes add constraint "retencion_entes_check1" CHECK (((tipo <> 'municipal'::text) OR ((NULLIF(btrim(estado), ''::text) IS NOT NULL) AND (NULLIF(btrim(municipio), ''::text) IS NOT NULL))));
alter table public.retencion_entes add constraint "retencion_entes_check2" CHECK (((tipo <> 'estadal'::text) OR (NULLIF(btrim(estado), ''::text) IS NOT NULL)));
alter table public.retencion_entes add constraint "retencion_entes_nombre_check" CHECK ((length(btrim(nombre)) >= 3));
alter table public.retencion_entes add constraint "retencion_entes_pkey" PRIMARY KEY (id);
alter table public.retencion_entes add constraint "retencion_entes_rif_forma" CHECK (((rif IS NULL) OR (upper(regexp_replace(rif, '[^A-Za-z0-9]'::text, ''::text, 'g'::text)) ~ '^[VEJPG][0-9]{9}$'::text)));
alter table public.retencion_entes add constraint "retencion_entes_tipo_check" CHECK ((tipo = ANY (ARRAY['nacional'::text, 'estadal'::text, 'municipal'::text])));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_adjuntos_tope" CHECK (retencion_buzon_adjuntos_validos(adjuntos, id));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_estatus_lista" CHECK ((estatus = ANY (ARRAY['recibida'::text, 'en_revision'::text, 'retenida'::text, 'descartada'::text])));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_fecha_rango" CHECK (((factura_fecha IS NULL) OR ((factura_fecha >= '2000-01-01'::date) AND (factura_fecha <= '2100-12-31'::date))));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_id_forma" CHECK ((id ~ '^[a-z0-9][a-z0-9-]{2,63}$'::text));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_moneda_lista" CHECK ((moneda = ANY (ARRAY['Bs'::text, 'USD'::text])));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_monto_moneda" CHECK (((monto_total IS NULL) OR (((moneda <> 'Bs'::text) OR (monto_bs = monto_total)) AND ((moneda <> 'USD'::text) OR (monto_usd = monto_total)))));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_montos_rango" CHECK ((((monto_total IS NULL) OR (monto_total >= (0)::numeric)) AND (monto_bs >= (0)::numeric) AND ((monto_usd IS NULL) OR (monto_usd >= (0)::numeric))));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_pkey" PRIMARY KEY (id);
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_rif_forma" CHECK (((proveedor_rif IS NULL) OR (proveedor_rif = 'S/RIF'::text) OR retencion_rif_valido(proveedor_rif)));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_tasa_rango" CHECK (((tasa IS NULL) OR (tasa > (0)::numeric)));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_textos_largo" CHECK ((((length(btrim(empresa_nombre)) >= 1) AND (length(btrim(empresa_nombre)) <= 200)) AND ((length(btrim(proveedor_nombre)) >= 1) AND (length(btrim(proveedor_nombre)) <= 200)) AND ((factura_numero IS NULL) OR ((length(btrim(factura_numero)) >= 1) AND (length(btrim(factura_numero)) <= 40))) AND ((factura_control IS NULL) OR ((length(btrim(factura_control)) >= 1) AND (length(btrim(factura_control)) <= 40))) AND ((descripcion IS NULL) OR ((length(btrim(descripcion)) >= 1) AND (length(btrim(descripcion)) <= 1000))) AND (COALESCE(length(observaciones), 0) <= 2000) AND (COALESCE(length(created_by), 0) <= 200) AND (COALESCE(length(created_by_name), 0) <= 200) AND (COALESCE(length(actualizado_por), 0) <= 200)));
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_tipo_documento_lista" CHECK ((tipo_documento = ANY (ARRAY['factura'::text, 'nota_debito'::text, 'nota_credito'::text])));
alter table public.retencion_formatos add constraint "retencion_formatos_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_formatos add constraint "retencion_formatos_documento_check" CHECK ((documento ~ '^[a-z][a-z0-9_]{1,30}$'::text));
alter table public.retencion_formatos add constraint "retencion_formatos_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_formatos add constraint "retencion_formatos_orientacion_check" CHECK ((orientacion = ANY (ARRAY['vertical'::text, 'horizontal'::text])));
alter table public.retencion_formatos add constraint "retencion_formatos_pkey" PRIMARY KEY (id);
alter table public.retencion_historial add constraint "retencion_historial_pkey" PRIMARY KEY (id);
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_check1" CHECK (((NOT convive) OR (NULLIF(btrim(otro_sistema_nombre), ''::text) IS NOT NULL)));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_periodicidad_check" CHECK ((periodicidad = ANY (ARRAY['quincenal'::text, 'mensual'::text, 'anual'::text])));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_pkey" PRIMARY KEY (id);
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_plazo_entrega_dias_check" CHECK (((plazo_entrega_dias >= 0) AND (plazo_entrega_dias <= 60)));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_vence_dia_check" CHECK (((vence_dia >= 1) AND (vence_dia <= 31)));
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_vence_si_inhabil_check" CHECK ((vence_si_inhabil = ANY (ARRAY['siguiente_habil'::text, 'anterior_habil'::text, 'igual'::text])));
alter table public.retencion_impuestos add constraint "retencion_impuestos_check" CHECK ((admite_practicada OR admite_sufrida));
alter table public.retencion_impuestos add constraint "retencion_impuestos_check1" CHECK (((NOT numera) OR (serie_formato IS NOT NULL)));
alter table public.retencion_impuestos add constraint "retencion_impuestos_clave_check" CHECK ((clave ~ '^[A-Z][A-Z0-9_]{1,29}$'::text));
alter table public.retencion_impuestos add constraint "retencion_impuestos_exporta_check" CHECK ((exporta = ANY (ARRAY['txt'::text, 'xml'::text, 'planilla'::text, 'ninguno'::text])));
alter table public.retencion_impuestos add constraint "retencion_impuestos_nombre_check" CHECK ((length(btrim(nombre)) >= 2));
alter table public.retencion_impuestos add constraint "retencion_impuestos_pkey" PRIMARY KEY (clave);
alter table public.retencion_impuestos add constraint "retencion_impuestos_serie_formato_check" CHECK ((serie_formato = ANY (ARRAY['AAAAMM8'::text, 'N10'::text])));
alter table public.retencion_impuestos add constraint "retencion_impuestos_serie_inicial_check" CHECK ((serie_inicial >= 1));
alter table public.retencion_impuestos add constraint "retencion_impuestos_serie_modo_check" CHECK ((serie_modo = ANY (ARRAY['automatica'::text, 'manual'::text])));
alter table public.retencion_impuestos add constraint "retencion_impuestos_serie_ultimo_otro_sistema_check" CHECK (((serie_ultimo_otro_sistema IS NULL) OR (serie_ultimo_otro_sistema >= 0)));
alter table public.retencion_licencia_tipos add constraint "retencion_licencia_tipos_nombre_check" CHECK ((length(btrim(nombre)) >= 2));
alter table public.retencion_licencia_tipos add constraint "retencion_licencia_tipos_pkey" PRIMARY KEY (id);
alter table public.retencion_motivos_no_aplica add constraint "retencion_motivos_no_aplica_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_motivos_no_aplica add constraint "retencion_motivos_no_aplica_pkey" PRIMARY KEY (id);
alter table public.retencion_motivos_no_aplica add constraint "retencion_motivos_no_aplica_texto_check" CHECK ((length(btrim(texto)) >= 3));
alter table public.retencion_numeros add constraint "retencion_numeros_estado_check" CHECK ((estado = ANY (ARRAY['en_uso'::text, 'retirado'::text])));
alter table public.retencion_numeros add constraint "retencion_numeros_motivo_retiro_check" CHECK ((motivo_retiro = ANY (ARRAY['cambiado'::text, 'borrado'::text])));
alter table public.retencion_numeros add constraint "retencion_numeros_pkey" PRIMARY KEY (empresa_id, tipo, numero);
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_ambito_check" CHECK ((ambito = ANY (ARRAY['general'::text, 'impuesto'::text])));
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_clave_check" CHECK ((clave ~ '^[a-z][a-z0-9_]{1,40}$'::text));
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_nombre_check" CHECK ((length(btrim(nombre)) >= 2));
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_pkey" PRIMARY KEY (clave);
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_tipo_valor_check" CHECK ((tipo_valor = ANY (ARRAY['numero'::text, 'texto'::text, 'si_no'::text])));
alter table public.retencion_parametro_claves add constraint "retencion_parametro_claves_unidad_check" CHECK ((unidad = ANY (ARRAY['%'::text, 'Bs'::text, 'UT'::text, 'dias'::text])));
alter table public.retencion_parametros add constraint "retencion_parametros_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_parametros add constraint "retencion_parametros_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_parametros add constraint "retencion_parametros_pkey" PRIMARY KEY (id);
alter table public.retencion_periodos add constraint "retencion_periodos_check" CHECK ((hasta >= desde));
alter table public.retencion_periodos add constraint "retencion_periodos_declara_check" CHECK ((declara = ANY (ARRAY['gt'::text, 'otro_sistema'::text])));
alter table public.retencion_periodos add constraint "retencion_periodos_periodicidad_check" CHECK ((periodicidad = ANY (ARRAY['quincenal'::text, 'mensual'::text, 'anual'::text])));
alter table public.retencion_periodos add constraint "retencion_periodos_periodo_check" CHECK ((periodo ~ '^[0-9]{4}(0[1-9]|1[0-2])$'::text));
alter table public.retencion_periodos add constraint "retencion_periodos_pkey" PRIMARY KEY (id);
alter table public.retencion_periodos add constraint "retencion_periodos_tipo_periodo_tramo_key" UNIQUE (tipo, periodo, tramo);
alter table public.retencion_periodos add constraint "retencion_periodos_tramo_check" CHECK ((tramo = ANY (ARRAY[0, 1, 2])));
alter table public.retencion_regla_condiciones add constraint "retencion_regla_condiciones_operador_check" CHECK ((operador = ANY (ARRAY['es'::text, 'no_es'::text, 'en'::text, 'no_en'::text])));
alter table public.retencion_regla_condiciones add constraint "retencion_regla_condiciones_pieza_check" CHECK ((pieza = ANY (ARRAY['direccion'::text, 'tipo_documento'::text, 'tipo_operacion'::text, 'sujeto'::text, 'tipo_contribuyente'::text, 'condicion_agente'::text, 'clasificacion'::text, 'monto_minimo'::text])));
alter table public.retencion_regla_condiciones add constraint "retencion_regla_condiciones_pkey" PRIMARY KEY (id);
alter table public.retencion_regla_pasos add constraint "retencion_regla_pasos_paso_check" CHECK (((paso >= 1) AND (paso <= 8)));
alter table public.retencion_regla_pasos add constraint "retencion_regla_pasos_pkey" PRIMARY KEY (id);
alter table public.retencion_regla_pasos add constraint "retencion_regla_pasos_regla_id_paso_key" UNIQUE (regla_id, paso);
alter table public.retencion_reglas add constraint "retencion_reglas_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_reglas add constraint "retencion_reglas_estado_check" CHECK ((estado = ANY (ARRAY['en_prueba'::text, 'vigente'::text, 'retirada'::text])));
alter table public.retencion_reglas add constraint "retencion_reglas_impuesto_clave_nombre_version_key" UNIQUE (impuesto_clave, nombre, version);
alter table public.retencion_reglas add constraint "retencion_reglas_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_reglas add constraint "retencion_reglas_nombre_check" CHECK ((length(btrim(nombre)) >= 2));
alter table public.retencion_reglas add constraint "retencion_reglas_pkey" PRIMARY KEY (id);
alter table public.retencion_reglas add constraint "retencion_reglas_version_check" CHECK ((version >= 1));
alter table public.retencion_reintegros add constraint "retencion_reintegros_check" CHECK (((estado <> 'recibido'::text) OR (movimiento_id IS NOT NULL)));
alter table public.retencion_reintegros add constraint "retencion_reintegros_empresa_id_clave_origen_key" UNIQUE (empresa_id, clave_origen);
alter table public.retencion_reintegros add constraint "retencion_reintegros_estado_check" CHECK ((estado = ANY (ARRAY['pendiente'::text, 'recibido'::text, 'historico_por_verificar'::text])));
alter table public.retencion_reintegros add constraint "retencion_reintegros_moneda_check" CHECK ((moneda = ANY (ARRAY['Bs'::text, 'USD'::text, 'USDT'::text, 'COP'::text, 'EUR'::text, 'BRL'::text])));
alter table public.retencion_reintegros add constraint "retencion_reintegros_monto_bs_check" CHECK ((monto_bs >= (0)::numeric));
alter table public.retencion_reintegros add constraint "retencion_reintegros_monto_check" CHECK ((monto >= (0)::numeric));
alter table public.retencion_reintegros add constraint "retencion_reintegros_movimiento_id_key" UNIQUE (movimiento_id);
alter table public.retencion_reintegros add constraint "retencion_reintegros_pkey" PRIMARY KEY (id);
alter table public.retencion_reintegros_importados add constraint "retencion_reintegros_importados_huella_key" UNIQUE (huella);
alter table public.retencion_reintegros_importados add constraint "retencion_reintegros_importados_pkey" PRIMARY KEY (id);
alter table public.retencion_series add constraint "retencion_series_formato_check" CHECK ((formato = ANY (ARRAY['AAAAMM8'::text, 'N10'::text])));
alter table public.retencion_series add constraint "retencion_series_inicial_check" CHECK (((inicial >= 1) AND (inicial <= 99999999)));
alter table public.retencion_series add constraint "retencion_series_modo_check" CHECK ((modo = ANY (ARRAY['automatica'::text, 'manual'::text])));
alter table public.retencion_series add constraint "retencion_series_periodicidad_check" CHECK ((periodicidad = ANY (ARRAY['quincenal'::text, 'mensual'::text])));
alter table public.retencion_series add constraint "retencion_series_pkey" PRIMARY KEY (tipo);
alter table public.retencion_series add constraint "retencion_series_tipo_check" CHECK ((tipo = ANY (ARRAY['IVA'::text, 'ISLR'::text, 'MUNICIPAL'::text, 'ESTADAL'::text])));
alter table public.retencion_series add constraint "retencion_series_vence_dia_check" CHECK (((vence_dia >= 1) AND (vence_dia <= 31)));
alter table public.retencion_supuestos add constraint "retencion_supuestos_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_supuestos add constraint "retencion_supuestos_codigo_check" CHECK ((codigo ~ '^[A-Za-z][A-Za-z0-9_]{1,40}$'::text));
alter table public.retencion_supuestos add constraint "retencion_supuestos_impuesto_clave_codigo_key" UNIQUE (impuesto_clave, codigo);
alter table public.retencion_supuestos add constraint "retencion_supuestos_pct_check" CHECK (((pct >= (0)::numeric) AND (pct <= (100)::numeric)));
alter table public.retencion_supuestos add constraint "retencion_supuestos_pkey" PRIMARY KEY (id);
alter table public.retencion_supuestos add constraint "retencion_supuestos_texto_check" CHECK ((length(btrim(texto)) >= 3));
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_check" CHECK (((hasta_monto IS NULL) OR (hasta_monto > desde_monto)));
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_desde_monto_check" CHECK ((desde_monto >= (0)::numeric));
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_pct_check" CHECK (((pct >= (0)::numeric) AND (pct <= (100)::numeric)));
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_pkey" PRIMARY KEY (id);
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_sustraendo_check" CHECK ((sustraendo >= (0)::numeric));
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_version_id_desde_monto_key" UNIQUE (version_id, desde_monto);
alter table public.retencion_tarifa_versiones add constraint "retencion_tarifa_versiones_check" CHECK (((hasta IS NULL) OR (hasta >= desde)));
alter table public.retencion_tarifa_versiones add constraint "retencion_tarifa_versiones_motivo_check" CHECK ((length(btrim(motivo)) > 0));
alter table public.retencion_tarifa_versiones add constraint "retencion_tarifa_versiones_pkey" PRIMARY KEY (id);
alter table public.retencion_tarifas add constraint "retencion_tarifas_clave_check" CHECK ((clave ~ '^[a-z][a-z0-9_]{1,40}$'::text));
alter table public.retencion_tarifas add constraint "retencion_tarifas_clave_key" UNIQUE (clave);
alter table public.retencion_tarifas add constraint "retencion_tarifas_nombre_check" CHECK ((length(btrim(nombre)) >= 3));
alter table public.retencion_tarifas add constraint "retencion_tarifas_pkey" PRIMARY KEY (id);
alter table public.retencion_tarifas add constraint "retencion_tarifas_unidad_check" CHECK ((unidad = ANY (ARRAY['UT'::text, 'Bs'::text])));
alter table public.retenciones add constraint "retenciones_estado_check" CHECK ((estado = ANY (ARRAY['registrada'::text, 'declarada'::text, 'anulada'::text])));
alter table public.retenciones add constraint "retenciones_fechas" CHECK ((((fecha >= '2000-01-01'::date) AND (fecha <= '2100-12-31'::date)) AND ((factura_fecha IS NULL) OR ((factura_fecha >= '2000-01-01'::date) AND (factura_fecha <= '2100-12-31'::date)))));
alter table public.retenciones add constraint "retenciones_forma" CHECK ((((factura_nro IS NULL) OR (((length(factura_nro) >= 1) AND (length(factura_nro) <= 30)) AND (factura_nro = btrim(factura_nro)) AND (factura_nro !~ '[\r\n]'::text))) AND ((factura_control IS NULL) OR (((length(factura_control) >= 1) AND (length(factura_control) <= 30)) AND (factura_control = btrim(factura_control)) AND (factura_control !~ '[\r\n]'::text))) AND ((comprobante_nro IS NULL) OR (((length(comprobante_nro) >= 1) AND (length(comprobante_nro) <= 30)) AND (comprobante_nro = btrim(comprobante_nro)) AND (comprobante_nro !~ '[\r\n]'::text))) AND ((concepto_codigo IS NULL) OR (((length(concepto_codigo) >= 1) AND (length(concepto_codigo) <= 30)) AND (concepto_codigo = btrim(concepto_codigo)) AND (concepto_codigo !~ '[\r\n]'::text)))));
alter table public.retenciones add constraint "retenciones_foto_check" CHECK (((foto IS NULL) OR (jsonb_typeof(foto) = 'object'::text)));
alter table public.retenciones add constraint "retenciones_impuesto_causado_check" CHECK (((impuesto_causado IS NULL) OR (impuesto_causado >= (0)::numeric)));
alter table public.retenciones add constraint "retenciones_moneda" CHECK ((moneda = ANY (ARRAY['Bs'::text, 'USD'::text])));
alter table public.retenciones add constraint "retenciones_monto_sin_derecho_credito_iva_check" CHECK (((monto_sin_derecho_credito_iva IS NULL) OR (monto_sin_derecho_credito_iva >= (0)::numeric)));
alter table public.retenciones add constraint "retenciones_montos_no_negativos" CHECK (((base >= (0)::numeric) AND (monto >= (0)::numeric) AND ((base_bs IS NULL) OR (base_bs >= (0)::numeric)) AND ((monto_bs IS NULL) OR (monto_bs >= (0)::numeric)) AND ((sustraendo IS NULL) OR (sustraendo >= (0)::numeric)) AND ((iva_monto IS NULL) OR (iva_monto >= (0)::numeric)) AND ((exento IS NULL) OR (exento >= (0)::numeric)) AND ((factura_total IS NULL) OR (factura_total >= (0)::numeric))));
alter table public.retenciones add constraint "retenciones_numero_origen_check" CHECK (((numero_origen IS NULL) OR (numero_origen = ANY (ARRAY['sistema'::text, 'dado'::text]))));
alter table public.retenciones add constraint "retenciones_operacion_numero_check" CHECK (((operacion_numero IS NULL) OR (operacion_numero >= 1)));
alter table public.retenciones add constraint "retenciones_periodo_forma" CHECK (((comprobante_periodo IS NULL) OR (comprobante_periodo ~ '^[0-9]{4}(0[1-9]|1[0-2])$'::text)));
alter table public.retenciones add constraint "retenciones_pkey" PRIMARY KEY (id);
alter table public.retenciones add constraint "retenciones_porcentajes" CHECK ((((porcentaje >= (0)::numeric) AND (porcentaje <= (100)::numeric)) AND ((iva_alicuota IS NULL) OR ((iva_alicuota >= (0)::numeric) AND (iva_alicuota <= (100)::numeric)))));
alter table public.retenciones add constraint "retenciones_quincena" CHECK (((quincena IS NULL) OR (quincena = ANY (ARRAY[1, 2]))));
alter table public.retenciones add constraint "retenciones_rol_check" CHECK ((rol = ANY (ARRAY['sufrida'::text, 'practicada'::text])));
alter table public.retenciones add constraint "retenciones_sujeto_check" CHECK (((sujeto IS NULL) OR (sujeto = ANY (ARRAY['PJD'::text, 'PJND'::text, 'PNR'::text, 'PNNR'::text]))));
alter table public.retenciones add constraint "retenciones_tasa_positiva" CHECK (((tasa IS NULL) OR (tasa > (0)::numeric)));
alter table public.retenciones add constraint "retenciones_tipo_check" CHECK ((tipo = ANY (ARRAY['IVA'::text, 'ISLR'::text, 'MUNICIPAL'::text, 'ESTADAL'::text, 'IGTF'::text])));
alter table public.retenciones add constraint "retenciones_valor_ut_positivo" CHECK (((valor_ut IS NULL) OR (valor_ut > (0)::numeric)));
alter table public.retenciones_conceptos add constraint "retenciones_conceptos_pkey" PRIMARY KEY (codigo);
alter table public.retenciones_secuencia add constraint "retenciones_secuencia_pkey" PRIMARY KEY (tipo, periodo);
CREATE INDEX idx_retenciones_orden_id ON public.retenciones USING btree (orden_id);
CREATE INDEX idx_retenciones_proveedor_id ON public.retenciones USING btree (proveedor_id);
CREATE UNIQUE INDEX retencion_agente_condiciones_desde ON public.retencion_agente_condiciones USING btree (empresa_id, COALESCE(impuesto_clave, '*'::text), condicion, desde);
CREATE UNIQUE INDEX retencion_clasificacion_valores_abierto ON public.retencion_clasificacion_valores USING btree (codigo_id, COALESCE(sujeto, '*'::text)) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_clasificacion_valores_desde ON public.retencion_clasificacion_valores USING btree (codigo_id, COALESCE(sujeto, '*'::text), desde);
CREATE INDEX retencion_clasificacion_valores_tarifa_idx ON public.retencion_clasificacion_valores USING btree (tarifa_id) WHERE (tarifa_id IS NOT NULL);
CREATE INDEX retencion_contraparte_actividades_codigo_idx ON public.retencion_contraparte_actividades USING btree (clasificacion_codigo_id);
CREATE UNIQUE INDEX retencion_contraparte_actividades_principal ON public.retencion_contraparte_actividades USING btree (proveedor_id) WHERE (activa AND principal);
CREATE UNIQUE INDEX retencion_contraparte_actividades_unica ON public.retencion_contraparte_actividades USING btree (proveedor_id, COALESCE(ciiu_codigo, ''::text), COALESCE((ente_id)::text, ''::text), COALESCE(ordenanza_codigo, ''::text)) WHERE activa;
CREATE UNIQUE INDEX retencion_contraparte_perfiles_abierto ON public.retencion_contraparte_perfiles USING btree (proveedor_id) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_contraparte_perfiles_desde ON public.retencion_contraparte_perfiles USING btree (proveedor_id, desde);
CREATE INDEX retencion_documento_origenes_adjunto_idx ON public.retencion_documento_origenes USING btree (adjunto_id) WHERE (adjunto_id IS NOT NULL);
CREATE INDEX retencion_documento_origenes_compra_idx ON public.retencion_documento_origenes USING btree (compra_directa_id) WHERE (compra_directa_id IS NOT NULL);
CREATE INDEX retencion_documento_origenes_orden_idx ON public.retencion_documento_origenes USING btree (orden_id) WHERE (orden_id IS NOT NULL);
CREATE INDEX retencion_documento_origenes_servicio_idx ON public.retencion_documento_origenes USING btree (servicio_directo_id) WHERE (servicio_directo_id IS NOT NULL);
CREATE UNIQUE INDEX retencion_documento_origenes_unico ON public.retencion_documento_origenes USING btree (documento_id, COALESCE(orden_id, compra_directa_id, servicio_directo_id));
CREATE INDEX retencion_documentos_afectado_idx ON public.retencion_documentos USING btree (documento_afectado_id) WHERE (documento_afectado_id IS NOT NULL);
CREATE INDEX retencion_documentos_compra_idx ON public.retencion_documentos USING btree (compra_directa_id) WHERE (compra_directa_id IS NOT NULL);
CREATE INDEX retencion_documentos_empresa_idx ON public.retencion_documentos USING btree (empresa_id);
CREATE INDEX retencion_documentos_fecha_idx ON public.retencion_documentos USING btree (rol, factura_fecha DESC);
CREATE INDEX retencion_documentos_orden_idx ON public.retencion_documentos USING btree (orden_id) WHERE (orden_id IS NOT NULL);
CREATE INDEX retencion_documentos_proveedor_idx ON public.retencion_documentos USING btree (proveedor_id);
CREATE INDEX retencion_documentos_servicio_idx ON public.retencion_documentos USING btree (servicio_directo_id) WHERE (servicio_directo_id IS NOT NULL);
CREATE UNIQUE INDEX retencion_documentos_unica_practicada ON public.retencion_documentos USING btree (empresa_id, COALESCE(upper(regexp_replace(rif, '[^A-Za-z0-9]'::text, ''::text, 'g'::text)), (proveedor_id)::text), factura_nro, COALESCE(factura_control, ''::text), tipo_documento) WHERE ((rol = 'practicada'::text) AND (factura_nro IS NOT NULL));
CREATE UNIQUE INDEX retencion_documentos_unica_recibida ON public.retencion_documentos USING btree (empresa_id, factura_nro, COALESCE(factura_control, ''::text), tipo_documento) WHERE ((rol = 'sufrida'::text) AND (factura_nro IS NOT NULL));
CREATE UNIQUE INDEX retencion_entes_unico ON public.retencion_entes USING btree (tipo, lower(btrim(nombre)));
CREATE INDEX retencion_facturas_externas_creada_idx ON public.retencion_facturas_externas USING btree (created_at DESC);
CREATE INDEX retencion_facturas_externas_empresa_idx ON public.retencion_facturas_externas USING btree (empresa_id);
CREATE INDEX retencion_facturas_externas_estatus_idx ON public.retencion_facturas_externas USING btree (estatus);
CREATE INDEX retencion_facturas_externas_fecha_idx ON public.retencion_facturas_externas USING btree (factura_fecha DESC);
CREATE UNIQUE INDEX retencion_formatos_abierto ON public.retencion_formatos USING btree (COALESCE(impuesto_clave, '*'::text), documento) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_formatos_desde ON public.retencion_formatos USING btree (COALESCE(impuesto_clave, '*'::text), documento, desde);
CREATE INDEX retencion_historial_clave_idx ON public.retencion_historial USING btree (tabla, clave, at DESC);
CREATE INDEX retencion_historial_tabla_clave_at_idx ON public.retencion_historial USING btree (tabla, clave, at DESC);
CREATE UNIQUE INDEX retencion_impuesto_versiones_abierta ON public.retencion_impuesto_versiones USING btree (impuesto_clave) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_impuesto_versiones_desde ON public.retencion_impuesto_versiones USING btree (impuesto_clave, desde);
CREATE UNIQUE INDEX retencion_licencia_tipos_nombre ON public.retencion_licencia_tipos USING btree (lower(btrim(nombre)));
CREATE UNIQUE INDEX retencion_motivos_no_aplica_texto ON public.retencion_motivos_no_aplica USING btree (COALESCE(impuesto_clave, '*'::text), lower(btrim(texto)));
CREATE INDEX retencion_numeros_empresa_serie_idx ON public.retencion_numeros USING btree (empresa_id, tipo, secuencial);
CREATE INDEX retencion_numeros_retencion_idx ON public.retencion_numeros USING btree (retencion_id);
CREATE INDEX retencion_numeros_secuencial_idx ON public.retencion_numeros USING btree (tipo, secuencial DESC);
CREATE UNIQUE INDEX retencion_parametros_abierto ON public.retencion_parametros USING btree (COALESCE(impuesto_clave, '*'::text), clave) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_parametros_desde ON public.retencion_parametros USING btree (COALESCE(impuesto_clave, '*'::text), clave, desde);
CREATE INDEX retencion_periodos_declarado_idx ON public.retencion_periodos USING btree (tipo, periodo) WHERE (declarado_en IS NOT NULL);
CREATE INDEX retencion_periodos_rango_idx ON public.retencion_periodos USING btree (tipo, desde, hasta);
CREATE INDEX retencion_regla_condiciones_regla_idx ON public.retencion_regla_condiciones USING btree (regla_id);
CREATE INDEX retencion_reglas_vigencia_idx ON public.retencion_reglas USING btree (impuesto_clave, estado, desde);
CREATE UNIQUE INDEX retencion_supuestos_codigo_unico_sin_mayusculas ON public.retencion_supuestos USING btree (impuesto_clave, lower(codigo));
CREATE UNIQUE INDEX retencion_tarifa_versiones_abierta ON public.retencion_tarifa_versiones USING btree (tarifa_id) WHERE (hasta IS NULL);
CREATE UNIQUE INDEX retencion_tarifa_versiones_desde ON public.retencion_tarifa_versiones USING btree (tarifa_id, desde);
CREATE UNIQUE INDEX retenciones_comprobante_propio_uk ON public.retenciones USING btree (empresa_id, tipo, comprobante_nro) WHERE ((rol = 'practicada'::text) AND (comprobante_nro IS NOT NULL));
CREATE INDEX retenciones_documento_idx ON public.retenciones USING btree (documento_id) WHERE (documento_id IS NOT NULL);
CREATE INDEX retenciones_empresa_idx ON public.retenciones USING btree (empresa_id);
CREATE INDEX retenciones_fecha_ix ON public.retenciones USING btree (fecha DESC);
CREATE INDEX retenciones_orden_idx ON public.retenciones USING btree (orden_id) WHERE (orden_id IS NOT NULL);
CREATE INDEX retenciones_periodo_ix ON public.retenciones USING btree (comprobante_periodo, tipo);
CREATE INDEX retenciones_regla_idx ON public.retenciones USING btree (regla_id) WHERE (regla_id IS NOT NULL);
CREATE INDEX retenciones_rol_ix ON public.retenciones USING btree (rol, tipo, fecha DESC);
CREATE INDEX retenciones_servicio_directo_idx ON public.retenciones USING btree (servicio_directo_id) WHERE (servicio_directo_id IS NOT NULL);
CREATE INDEX retenciones_tipo_estado_idx ON public.retenciones USING btree (tipo, estado);
CREATE INDEX retenciones_tipo_idx ON public.retenciones USING btree (tipo);
insert into public.retencion_impuestos (activo,admite_practicada,admite_sufrida,agrupa,clave,ente_id,exporta,motivo_cambio,nombre,numera,numera_operacion,orden,serie_formato,serie_inicial,serie_modo,serie_ultimo_otro_sistema) select activo,admite_practicada,admite_sufrida,agrupa,clave,ente_id,exporta,motivo_cambio,nombre,numera,numera_operacion,orden,serie_formato,serie_inicial,serie_modo,serie_ultimo_otro_sistema from jsonb_populate_recordset(null::public.retencion_impuestos,'[{"clave":"ESTADAL","orden":4,"activo":false,"agrupa":false,"nombre":"Estadal","numera":true,"ente_id":null,"exporta":"planilla","serie_modo":"automatica","motivo_cambio":null,"serie_formato":"N10","serie_inicial":1,"admite_sufrida":true,"numera_operacion":false,"admite_practicada":true,"serie_ultimo_otro_sistema":null},{"clave":"IGTF","orden":5,"activo":true,"agrupa":false,"nombre":"IGTF","numera":false,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","exporta":"ninguno","serie_modo":"automatica","motivo_cambio":null,"serie_formato":null,"serie_inicial":1,"admite_sufrida":true,"numera_operacion":false,"admite_practicada":true,"serie_ultimo_otro_sistema":null},{"clave":"ISLR","orden":2,"activo":true,"agrupa":false,"nombre":"ISLR","numera":true,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","exporta":"xml","serie_modo":"automatica","motivo_cambio":null,"serie_formato":"AAAAMM8","serie_inicial":1,"admite_sufrida":true,"numera_operacion":false,"admite_practicada":true,"serie_ultimo_otro_sistema":null},{"clave":"IVA","orden":1,"activo":true,"agrupa":false,"nombre":"IVA","numera":true,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","exporta":"txt","serie_modo":"automatica","motivo_cambio":null,"serie_formato":"AAAAMM8","serie_inicial":1,"admite_sufrida":true,"numera_operacion":false,"admite_practicada":true,"serie_ultimo_otro_sistema":null},{"clave":"MUNICIPAL","orden":3,"activo":true,"agrupa":false,"nombre":"ISAE","numera":true,"ente_id":"8208ce09-665b-405d-a87f-fa52f84fe404","exporta":"planilla","serie_modo":"automatica","motivo_cambio":null,"serie_formato":"N10","serie_inicial":1,"admite_sufrida":true,"numera_operacion":true,"admite_practicada":true,"serie_ultimo_otro_sistema":null}]'::jsonb);
insert into public.retencion_impuesto_versiones (base_legal,convive,desde,fuente,hasta,id,impuesto_clave,motivo,otro_sistema_en_totales,otro_sistema_nombre,periodicidad,plazo_dias_habiles,plazo_entrega_dias,vence_dia,vence_si_inhabil) select base_legal,convive,desde,fuente,hasta,id,impuesto_clave,motivo,otro_sistema_en_totales,otro_sistema_nombre,periodicidad,plazo_dias_habiles,plazo_entrega_dias,vence_dia,vence_si_inhabil from jsonb_populate_recordset(null::public.retencion_impuesto_versiones,'[{"id":"3156cf6d-58cb-4ec1-aac7-bd0ef2c3ff6f","desde":"2026-10-21","hasta":null,"fuente":"Valores iniciales del sistema (14/10/2026)","motivo":"Valor inicial. Vale también para fechas anteriores. Falta confirmarlo.","convive":false,"vence_dia":null,"base_legal":null,"periodicidad":"mensual","impuesto_clave":"MUNICIPAL","vence_si_inhabil":"siguiente_habil","plazo_dias_habiles":true,"plazo_entrega_dias":2,"otro_sistema_nombre":null,"otro_sistema_en_totales":false},{"id":"4d8bed69-9978-4b07-a765-b982cf4fded3","desde":"2026-10-21","hasta":null,"fuente":"Valores iniciales del sistema (14/10/2026)","motivo":"Valor inicial. Vale también para fechas anteriores. Falta confirmarlo.","convive":false,"vence_dia":null,"base_legal":null,"periodicidad":"quincenal","impuesto_clave":"IVA","vence_si_inhabil":"siguiente_habil","plazo_dias_habiles":true,"plazo_entrega_dias":2,"otro_sistema_nombre":null,"otro_sistema_en_totales":false},{"id":"5e3aa3d8-90e5-4ea8-9e9d-e262157d422e","desde":"2026-10-21","hasta":null,"fuente":"Valores iniciales del sistema (14/10/2026)","motivo":"Valor inicial. Vale también para fechas anteriores. Falta confirmarlo.","convive":false,"vence_dia":null,"base_legal":null,"periodicidad":"mensual","impuesto_clave":"IGTF","vence_si_inhabil":"siguiente_habil","plazo_dias_habiles":true,"plazo_entrega_dias":2,"otro_sistema_nombre":null,"otro_sistema_en_totales":false},{"id":"78441b56-c271-4746-a345-4759a590299c","desde":"2026-10-21","hasta":null,"fuente":"Valores iniciales del sistema (14/10/2026)","motivo":"Valor inicial. Vale también para fechas anteriores. Falta confirmarlo.","convive":false,"vence_dia":null,"base_legal":null,"periodicidad":"mensual","impuesto_clave":"ESTADAL","vence_si_inhabil":"siguiente_habil","plazo_dias_habiles":true,"plazo_entrega_dias":2,"otro_sistema_nombre":null,"otro_sistema_en_totales":false},{"id":"f9579710-b941-4024-ba0f-676ca407bd81","desde":"2026-10-21","hasta":null,"fuente":"Valores iniciales del sistema (14/10/2026)","motivo":"Valor inicial. Vale también para fechas anteriores. Falta confirmarlo.","convive":false,"vence_dia":null,"base_legal":null,"periodicidad":"mensual","impuesto_clave":"ISLR","vence_si_inhabil":"siguiente_habil","plazo_dias_habiles":true,"plazo_entrega_dias":2,"otro_sistema_nombre":null,"otro_sistema_en_totales":false}]'::jsonb);
insert into public.retencion_entes (activo,desde,estado,hasta,id,motivo,municipio,nombre,rif,tipo) select activo,desde,estado,hasta,id,motivo,municipio,nombre,rif,tipo from jsonb_populate_recordset(null::public.retencion_entes,'[{"id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","rif":null,"tipo":"nacional","desde":"2026-10-21","hasta":null,"activo":true,"estado":null,"motivo":"Carga inicial.","nombre":"SENIAT","municipio":null},{"id":"8208ce09-665b-405d-a87f-fa52f84fe404","rif":null,"tipo":"municipal","desde":"2026-10-21","hasta":null,"activo":true,"estado":"Bolívar","motivo":"Carga inicial: ente del ISAE de Caroní.","nombre":"Alcaldía del Municipio Caroní","municipio":"Caroní"}]'::jsonb);
insert into public.retencion_ente_impuestos (activo,desde,ente_id,id,impuesto_clave) select activo,desde,ente_id,id,impuesto_clave from jsonb_populate_recordset(null::public.retencion_ente_impuestos,'[{"id":"63e64ec0-b566-4b08-8c48-9d51b159f5b8","desde":"2026-10-21","activo":true,"ente_id":"8208ce09-665b-405d-a87f-fa52f84fe404","impuesto_clave":"MUNICIPAL"},{"id":"6f883ec4-620b-4c37-a2e1-839690a3fe66","desde":"2026-10-21","activo":true,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","impuesto_clave":"IVA"},{"id":"b0763cb7-8765-4c12-9a61-d06481a7224b","desde":"2026-10-21","activo":true,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","impuesto_clave":"ISLR"},{"id":"de58e832-0bfb-47aa-b486-bab7c4244c17","desde":"2026-10-21","activo":true,"ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","impuesto_clave":"IGTF"}]'::jsonb);
insert into public.retencion_parametro_claves (activo,ambito,clave,descripcion,nombre,orden,tipo_valor,unidad) select activo,ambito,clave,descripcion,nombre,orden,tipo_valor,unidad from jsonb_populate_recordset(null::public.retencion_parametro_claves,'[{"clave":"alicuota","orden":2,"activo":true,"ambito":"impuesto","nombre":"Alícuota","unidad":"%","tipo_valor":"numero","descripcion":"Alícuota del impuesto"},{"clave":"aviso_licencia_dias","orden":10,"activo":true,"ambito":"general","nombre":"Aviso de vencimiento de licencia","unidad":"dias","tipo_valor":"numero","descripcion":"Cuántos días antes del vencimiento de una licencia se avisa"},{"clave":"avisos_activos","orden":11,"activo":true,"ambito":"general","nombre":"Avisos activos","unidad":null,"tipo_valor":"si_no","descripcion":"Si se muestran los avisos de vencimiento"},{"clave":"pct_retencion_art5","orden":4,"activo":true,"ambito":"impuesto","nombre":"% de retención de los supuestos del art. 5","unidad":"%","tipo_valor":"numero","descripcion":"IVA: 100 % en los supuestos del art. 5"},{"clave":"pct_retencion","orden":3,"activo":true,"ambito":"impuesto","nombre":"% de retención","unidad":"%","tipo_valor":"numero","descripcion":"Porcentaje de retención general (IVA: 75 %)"},{"clave":"ut","orden":1,"activo":true,"ambito":"general","nombre":"Unidad tributaria","unidad":"Bs","tipo_valor":"numero","descripcion":"Valor de la UT en bolívares"}]'::jsonb);
insert into public.retencion_parametros (clave,desde,fuente,hasta,id,impuesto_clave,motivo,valor) select clave,desde,fuente,hasta,id,impuesto_clave,motivo,valor from jsonb_populate_recordset(null::public.retencion_parametros,'[{"id":"104e345e-2a3f-4a2e-a172-0af4e92387af","clave":"pct_retencion_art5","desde":"2020-01-01","hasta":null,"valor":100,"fuente":null,"motivo":"Carga inicial: el 100 % que se venía usando en los supuestos del art. 5. Falta que el contador confirme la fuente.","impuesto_clave":"IVA"},{"id":"3f781265-27be-4a37-ab65-e9a2529c1717","clave":"alicuota","desde":"2020-01-01","hasta":null,"valor":3,"fuente":null,"motivo":"Carga inicial: valor que tenía Parámetros al instalar. Falta que el contador confirme desde cuándo rige.","impuesto_clave":"IGTF"},{"id":"5bff6b26-1644-4395-99aa-01103913169c","clave":"pct_retencion","desde":"2020-01-01","hasta":null,"valor":75,"fuente":null,"motivo":"Carga inicial: valor que tenía Parámetros al instalar. Falta que el contador confirme desde cuándo rige.","impuesto_clave":"IVA"},{"id":"5cbf8f06-2403-4b3b-a45f-705d4ef54d2f","clave":"ut","desde":"2025-06-02","hasta":null,"valor":43,"fuente":"Providencia SNAT/2025/000048, G.O. 43.140","motivo":"Carga inicial: UT vigente desde el 02/06/2025 (antes de esa fecha no hay UT cargada).","impuesto_clave":null},{"id":"6fc29e5b-e03c-40d9-8df8-1a175f8f882c","clave":"alicuota","desde":"2020-01-01","hasta":null,"valor":16,"fuente":null,"motivo":"Carga inicial: valor que tenía Parámetros al instalar. Falta que el contador confirme desde cuándo rige.","impuesto_clave":"IVA"},{"id":"bbae7c60-ee9c-4077-9747-118717954624","clave":"alicuota","desde":"2020-01-01","hasta":null,"valor":1,"fuente":null,"motivo":"Carga inicial: valor que tenía Parámetros al instalar. Falta que el contador confirme desde cuándo rige.","impuesto_clave":"ESTADAL"},{"id":"cebc2288-5d1f-4af7-bc12-596fb1ce8a1e","clave":"alicuota","desde":"2020-01-01","hasta":null,"valor":1,"fuente":null,"motivo":"Carga inicial: valor que tenía Parámetros al instalar. Falta que el contador confirme desde cuándo rige.","impuesto_clave":"MUNICIPAL"},{"id":"e3728cee-cd7b-46ad-bfe6-11fb8157e8e3","clave":"aviso_licencia_dias","desde":"2020-01-01","hasta":null,"valor":30,"fuente":null,"motivo":"Carga inicial: valor por defecto.","impuesto_clave":null},{"id":"f0ce1a9c-fcf3-4b76-ba07-412b1ebf85f7","clave":"avisos_activos","desde":"2020-01-01","hasta":null,"valor":true,"fuente":null,"motivo":"Carga inicial: valor por defecto.","impuesto_clave":null}]'::jsonb);
insert into public.retencion_clasificaciones (activo,clave,descripcion,ente_id,fuente,id,impuesto_clave,nombre) select activo,clave,descripcion,ente_id,fuente,id,impuesto_clave,nombre from jsonb_populate_recordset(null::public.retencion_clasificaciones,'[{"id":"429d558f-0d0c-4605-a289-472594f4391a","clave":"islr_conceptos","activo":true,"fuente":"Decreto 1.808","nombre":"Conceptos del ISLR (Decreto 1.808)","ente_id":"6b7f4ecc-ace1-4103-99a4-ea6cba60397b","descripcion":null,"impuesto_clave":"ISLR"},{"id":"c78b0f41-b612-4743-8d3a-4c401222208d","clave":"isae_caroni","activo":true,"fuente":null,"nombre":"Actividades económicas · Municipio Caroní","ente_id":"8208ce09-665b-405d-a87f-fa52f84fe404","descripcion":null,"impuesto_clave":"MUNICIPAL"}]'::jsonb);
insert into public.retencion_clasificacion_codigos (activo,clasificacion_id,codigo,descripcion,id,nota,orden) select activo,clasificacion_id,codigo,descripcion,id,nota,orden from jsonb_populate_recordset(null::public.retencion_clasificacion_codigos,'[{"id":"05656cfe-522c-4113-a4f6-95447fc09240","nota":null,"orden":70,"activo":true,"codigo":"007","descripcion":"Publicidad y propaganda comercial","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"22b2d53a-4867-4e84-b292-9989d995c73c","nota":null,"orden":130,"activo":true,"codigo":"013","descripcion":"Gastos de transporte conformados por fletes","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"46233d4f-4537-4583-b499-f7d1e8efa810","nota":null,"orden":90,"activo":true,"codigo":"009","descripcion":"Intereses de capitales","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","nota":null,"orden":40,"activo":true,"codigo":"004","descripcion":"Ejecución de obras y prestaciones de servicios en general","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"65ccba51-2841-4248-94f1-2682d28792c7","nota":null,"orden":20,"activo":true,"codigo":"002","descripcion":"Honorarios profesionales pagados a personas jurídicas domiciliadas","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"79f2265c-4b83-4c91-b46c-97fe33d73835","nota":null,"orden":60,"activo":true,"codigo":"006","descripcion":"Fletes y transporte de carga","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","nota":null,"orden":50,"activo":true,"codigo":"005","descripcion":"Arrendamiento de bienes inmuebles","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","nota":"Se retiene sobre el 10% del flete.","orden":80,"activo":true,"codigo":"008","descripcion":"Suministro de combustible y lubricantes","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"bf098977-d106-48a9-b86a-750c71983da0","nota":null,"orden":110,"activo":true,"codigo":"011","descripcion":"Adquisición de fondo de comercio","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"c8b741d1-6686-48b8-8f03-220125acc304","nota":"Premios de lotería y juegos.","orden":120,"activo":true,"codigo":"012","descripcion":"Ganancias fortuitas","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","nota":"Servicio profesional no mercantil.","orden":10,"activo":true,"codigo":"001","descripcion":"Honorarios profesionales pagados a personas naturales residentes","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"e1b71593-b0eb-4629-8461-2882ec4b2ea1","nota":null,"orden":100,"activo":true,"codigo":"010","descripcion":"Primas de seguro y reaseguro","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"},{"id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","nota":"Ejecución de obra o prestación de servicio.","orden":30,"activo":true,"codigo":"003","descripcion":"Comisiones mercantiles","clasificacion_id":"429d558f-0d0c-4605-a289-472594f4391a"}]'::jsonb);
insert into public.retencion_clasificacion_valores (base_pct,codigo_id,desde,fuente,hasta,id,minimo,minimo_unidad,motivo,nota,pct,sujeto,sustraendo_factor,tarifa_id) select base_pct,codigo_id,desde,fuente,hasta,id,minimo,minimo_unidad,motivo,nota,pct,sujeto,sustraendo_factor,tarifa_id from jsonb_populate_recordset(null::public.retencion_clasificacion_valores,'[{"id":"0017d73d-0e85-45a5-9e8d-5f6905dafbee","pct":3,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNR","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"00b746f0-75e2-41e8-970f-ef847dc69e71","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"0d64825e-df86-4ed2-9e49-b307f9124e9d","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"0e9ec728-ee4c-40a7-89b7-98395ed27cc0","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"46233d4f-4537-4583-b499-f7d1e8efa810","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"12b29ad3-08cf-4aeb-80a9-53745ee7ddbb","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"c8b741d1-6686-48b8-8f03-220125acc304","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"14e12243-f184-4340-a7f4-683d0e4032b7","pct":34,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"c8b741d1-6686-48b8-8f03-220125acc304","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"16ad87d8-d62e-4c55-972f-73f59caf1884","pct":1,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNR","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"16d23f2a-973d-4114-aaad-3a0f53bb5bdb","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"1b73d822-3427-4184-af8e-80ef93b8ac06","pct":34,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNNR","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"1c10e9fa-c9d9-4d5b-83c1-b418e257c72d","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"26a506f1-9d04-4b3b-859b-1e13c54bb632","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"26c19d19-f3b1-4af5-b371-390cd4d7bf78","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"27202481-abe3-4622-99d9-e853faf1b9d5","pct":2,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"293d054d-c2c0-4654-8839-2d3b6ae02886","pct":3,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"2d867429-3d5e-4557-b949-74519807a70c","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"32c15388-d70b-4de6-a74f-fbaa56b84af0","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"341e4e87-e4d2-42fe-8cc9-26d6863e8a63","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"356e7229-1044-4f01-a887-e89cf0082302","pct":0,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNR","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"3747fe6d-d749-4d66-9d4a-ccb0d64f2acf","pct":5,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"410fe880-5d3d-4232-834b-9015644a9091","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"22b2d53a-4867-4e84-b292-9989d995c73c","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"460374f5-3b49-4e3a-bdf4-1215d5b115c5","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"4e3b67e8-e8e1-4118-b3e2-6d78e3c5a7b1","pct":3,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"52259310-4627-4de0-bc96-3749f04c9a62","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"bf098977-d106-48a9-b86a-750c71983da0","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"5232a47b-5aa6-41bb-b3f3-f940ca19bb58","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"55d849cc-fc29-40dd-8977-9a1be04f950c","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"57c3de77-3116-45ba-9700-ff21ed353e69","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"58d46048-fca7-4e01-9c5b-3c9f71e02a1c","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"602ae630-7fda-4c78-aca5-5fdeac69009a","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"616029b0-cb73-420f-a344-b1e880636004","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"67880146-e603-4b69-8975-a039dca73cf0","pct":10,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"e1b71593-b0eb-4629-8461-2882ec4b2ea1","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"6b01bf98-6e8a-4ee5-89a5-28f087c4fd46","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"6d88232f-aa0f-491d-9dc3-671af3761ee9","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"71713e7b-b544-41a1-8626-1288f0a3fa1c","pct":3,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNR","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"71e04d0e-4e67-487d-aabb-61b996a759cf","pct":34,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"c8b741d1-6686-48b8-8f03-220125acc304","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"786a599d-b6f3-4add-8e00-19e59efc5ffe","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"bf098977-d106-48a9-b86a-750c71983da0","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"7f8888a7-e3ca-4748-a010-5ef50411d8d3","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"46233d4f-4537-4583-b499-f7d1e8efa810","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"88f74ee5-a46c-4279-aade-2e61fbf618d8","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"8ff20f86-a68c-4850-bc38-36d517fc03a2","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"e1b71593-b0eb-4629-8461-2882ec4b2ea1","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"917ee3ed-eedb-4e63-aa02-733a37039958","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"c8b741d1-6686-48b8-8f03-220125acc304","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"946310a2-1ef2-4a42-84a6-f2f6cea0fa6b","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"e1b71593-b0eb-4629-8461-2882ec4b2ea1","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"955c0c72-c6c9-4820-972c-2802a818e360","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"9f1e28fe-715a-499f-a791-4be7ccdf9ed8","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"bf098977-d106-48a9-b86a-750c71983da0","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"a995b6c2-7e64-4874-9bf7-fb0fe85b0257","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"ab5f764d-63c6-4c79-967c-2b550c2903c9","pct":1,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"ab88af51-77ae-4f3c-b4fe-40c5317d9c3b","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"ad6893de-085b-4abb-aae9-b4baac3cff32","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJND","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b06d403a-42c8-4c09-aea4-f4af9d07de9b","pct":0,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJD","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b107efc0-2786-4ebb-821a-c49ffd0f8232","pct":1,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNR","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"b15baad7-dd56-4de0-ac0b-fbc1c54fac4f","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"a4d09d01-7f88-4b30-ab11-954b2a500b20","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b33d5172-a5fc-4f05-8b75-60552b0f5050","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b6b180f7-2310-4022-a951-8be919da4508","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"46233d4f-4537-4583-b499-f7d1e8efa810","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"b72ec53d-20c5-4a35-a7de-47dece849b3a","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"bf098977-d106-48a9-b86a-750c71983da0","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b7dc519b-daef-46e0-9c8c-b8a7305f2a85","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"b929951f-a95c-45c5-b624-e4809b66a94b","pct":5,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"46233d4f-4537-4583-b499-f7d1e8efa810","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"c1b04a21-644f-4aa8-92b8-a5f2eef72cd7","pct":5,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"c297c1ca-d090-467e-b8b6-9e6d476c0ecf","pct":5,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"c3effb97-0815-4ec9-8fdd-b78c04351140","pct":5,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"c8d3aa1d-f739-4993-8f04-ab80e1cb526e","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"5a29bd6a-263c-4e5a-8e45-c1391e9851f8","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"ca358fac-3c2b-4620-9513-c67a803f7554","pct":10,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"e1b71593-b0eb-4629-8461-2882ec4b2ea1","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"d0435191-720a-492e-8bac-4be00176a2b7","pct":1,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"22b2d53a-4867-4e84-b292-9989d995c73c","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"d04d1299-0246-42fd-ad6f-3bc4f1c8f455","pct":0,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PNNR","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"d447b5b0-1d4a-4908-8ebd-bcda3e73edab","pct":5,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":10,"codigo_id":"a8a99276-be1b-4b9d-a511-5fe88031d7db","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"d9028ceb-1ddc-4eee-82fd-3695e8aaa04a","pct":2,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"da6aface-5fa5-44d2-9201-9d65591ab520","pct":34,"nota":"Tarifa N° 2: faltan sus tramos.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNNR","base_pct":100,"codigo_id":"22b2d53a-4867-4e84-b292-9989d995c73c","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"db37fb4d-bbcf-49b8-9e29-f651f28a3388","pct":3,"nota":null,"desde":"2020-01-01","hasta":null,"fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"22b2d53a-4867-4e84-b292-9989d995c73c","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"e2b04045-b648-4402-9535-06863938f0bf","pct":3,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":null,"fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"ea47c8a1-72a6-4065-808a-500676fdc556","pct":5,"nota":null,"desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":null,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PJD","base_pct":100,"codigo_id":"79f2265c-4b83-4c91-b46c-97fe33d73835","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"eb7940c1-3e59-43ed-95c7-6dcc24c308b8","pct":0,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"d79bcec2-5dfb-46cf-9b00-595fb64c3064","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"f5b35e3b-0714-4d6d-be83-87d7c075a65a","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"f7563eeb-ee03-40a7-a6e9-3f79a9c62f60","pct":5,"nota":null,"desde":"2026-11-27","hasta":null,"fuente":null,"minimo":null,"motivo":"Desde Conceptos (pantalla de hoy o Tesorería)","sujeto":"PJND","base_pct":100,"codigo_id":"65ccba51-2841-4248-94f1-2682d28792c7","tarifa_id":null,"minimo_unidad":null,"sustraendo_factor":null},{"id":"fb79f29e-45dd-43ca-a7d1-e3bd1c806300","pct":1,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"05656cfe-522c-4113-a4f6-95447fc09240","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334},{"id":"fda67a41-3748-4c69-92dd-2a5e309224b3","pct":1,"nota":"Mínimo y sustraendo: 83,3334 UT, los que se venían usando. Falta cotejarlos con el contador.","desde":"2020-01-01","hasta":"2026-11-26","fuente":null,"minimo":83.3334,"motivo":"Carga inicial desde la lista anterior de conceptos de ISLR. Falta que el contador confirme desde cuándo rige.","sujeto":"PNR","base_pct":100,"codigo_id":"f020cfd0-775a-41a5-96dd-af5bfc26f9ed","tarifa_id":null,"minimo_unidad":"UT","sustraendo_factor":83.3334}]'::jsonb);
insert into public.retencion_tarifas (activo,clave,fuente,id,impuesto_clave,nombre,nota,unidad) select activo,clave,fuente,id,impuesto_clave,nombre,nota,unidad from jsonb_populate_recordset(null::public.retencion_tarifas,'[{"id":"995fd2b6-5d42-4d67-aa0f-44cac7cd0be5","nota":"Los tramos los carga el contador; luego se publica la versión.","clave":"islr_tarifa_2","activo":true,"fuente":null,"nombre":"Tarifa N° 2 (ISLR)","unidad":"UT","impuesto_clave":"ISLR"}]'::jsonb);
insert into public.retencion_reglas (desde,estado,fuente,hasta,id,impuesto_clave,motivo,nombre,prioridad,version) select desde,estado,fuente,hasta,id,impuesto_clave,motivo,nombre,prioridad,version from jsonb_populate_recordset(null::public.retencion_reglas,'[{"id":"18bdc3bd-f3c5-4693-88ca-171ff839325c","desde":"2026-10-21","hasta":null,"estado":"en_prueba","fuente":null,"motivo":"Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.","nombre":"ISAE","version":1,"prioridad":100,"impuesto_clave":"MUNICIPAL"},{"id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","desde":"2026-10-21","hasta":null,"estado":"en_prueba","fuente":null,"motivo":"Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.","nombre":"ISLR por concepto","version":1,"prioridad":100,"impuesto_clave":"ISLR"},{"id":"76c5c053-1c3b-42ad-8cd7-b44f478f041f","desde":"2026-10-21","hasta":null,"estado":"en_prueba","fuente":null,"motivo":"Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.","nombre":"Estadal","version":1,"prioridad":100,"impuesto_clave":"ESTADAL"},{"id":"8b0427bb-9cb7-4562-abe5-c4efc0cc8d6e","desde":"2026-10-21","hasta":null,"estado":"en_prueba","fuente":null,"motivo":"Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.","nombre":"IGTF","version":1,"prioridad":100,"impuesto_clave":"IGTF"},{"id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491","desde":"2026-10-21","hasta":null,"estado":"en_prueba","fuente":null,"motivo":"Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.","nombre":"IVA","version":1,"prioridad":100,"impuesto_clave":"IVA"}]'::jsonb);
insert into public.retencion_regla_condiciones (id,operador,pieza,regla_id,valor) select id,operador,pieza,regla_id,valor from jsonb_populate_recordset(null::public.retencion_regla_condiciones,'[{"id":"07134cfa-2014-438d-bd3a-af739b7bd81f","pieza":"direccion","valor":"practicada","operador":"es","regla_id":"18bdc3bd-f3c5-4693-88ca-171ff839325c"},{"id":"70d3476c-92cc-4a45-ba34-9f94efaf8d88","pieza":"condicion_agente","valor":["agente_retencion","contribuyente_especial"],"operador":"en","regla_id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491"},{"id":"82c20cb2-6ef0-437a-a9a7-5ea6452a85fc","pieza":"clasificacion","valor":{"clasificacion":"islr_conceptos"},"operador":"es","regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d"},{"id":"a1fdb9a1-4619-4817-8dd5-6905220a4670","pieza":"direccion","valor":"practicada","operador":"es","regla_id":"76c5c053-1c3b-42ad-8cd7-b44f478f041f"},{"id":"e63a4b44-076d-4553-a4b9-ba84e551c9b1","pieza":"direccion","valor":"practicada","operador":"es","regla_id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491"},{"id":"f6a8aa95-716e-4053-ad8f-09d200acc167","pieza":"direccion","valor":"practicada","operador":"es","regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d"}]'::jsonb);
insert into public.retencion_regla_pasos (id,operacion,paso,regla_id,valores) select id,operacion,paso,regla_id,valores from jsonb_populate_recordset(null::public.retencion_regla_pasos,'[{"id":"0089f1a9-a03d-4417-897d-0518131e0638","paso":5,"valores":{"desde":"clasificacion"},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"restar_sustraendo"},{"id":"046fd44e-f865-4136-ab58-6c72d4d9bef5","paso":1,"valores":{"componentes":[{"campo":"pago","signo":"+"}]},"regla_id":"76c5c053-1c3b-42ad-8cd7-b44f478f041f","operacion":"componer_base"},{"id":"150a4d0d-5df6-4e56-b399-ee6e8cc177d9","paso":8,"valores":{"decimales":2},"regla_id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491","operacion":"redondear"},{"id":"2eb9bb4b-72f0-40ee-b6c1-992134fa12a5","paso":1,"valores":{"porcion":"clasificacion","componentes":[{"campo":"pago","signo":"+"}]},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"componer_base"},{"id":"2ef4218a-1708-4551-bb89-1e28dede9871","paso":1,"valores":{"componentes":[{"campo":"pago","signo":"+"}]},"regla_id":"18bdc3bd-f3c5-4693-88ca-171ff839325c","operacion":"componer_base"},{"id":"4f0d300d-66e2-44f8-907e-3c545e0121f6","paso":6,"valores":{"parametro":"pct_retencion","supuestos":"pct_retencion_art5"},"regla_id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491","operacion":"retener_pct"},{"id":"601cc71a-6b9a-4bb7-84d4-1a6cdf4e2a65","paso":8,"valores":{"decimales":2},"regla_id":"18bdc3bd-f3c5-4693-88ca-171ff839325c","operacion":"redondear"},{"id":"64eefd8e-950a-416c-b5d1-a6dafcc0dbe9","paso":4,"valores":{"clasificacion":"islr_conceptos"},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"pct_clasificacion"},{"id":"71f36ebf-72ae-4403-b90f-cb3d02d8718a","paso":8,"valores":{"decimales":2},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"redondear"},{"id":"7b781ef7-0b87-4dff-8b75-babeb4bd5016","paso":4,"valores":{"parametro":"alicuota"},"regla_id":"76c5c053-1c3b-42ad-8cd7-b44f478f041f","operacion":"pct_parametro"},{"id":"a41708ef-df1a-48f5-98f3-c61faf1c74d5","paso":8,"valores":{"decimales":2},"regla_id":"76c5c053-1c3b-42ad-8cd7-b44f478f041f","operacion":"redondear"},{"id":"b1c0718c-6ac6-4ba4-b0bb-07e61574ee05","paso":3,"valores":{"desde":"clasificacion"},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"comparar_minimo"},{"id":"b22df637-a0f2-46dd-bdd6-7c429dda4c3c","paso":8,"valores":{"decimales":2},"regla_id":"8b0427bb-9cb7-4562-abe5-c4efc0cc8d6e","operacion":"redondear"},{"id":"b63da84f-83cb-452c-a2be-ad022d7abfa9","paso":1,"valores":{"componentes":[{"campo":"pago_divisas","signo":"+"}]},"regla_id":"8b0427bb-9cb7-4562-abe5-c4efc0cc8d6e","operacion":"componer_base"},{"id":"c49c3c9e-c1fe-423c-90f0-cfcabbc3ff2e","paso":4,"valores":{"parametro":"alicuota"},"regla_id":"18bdc3bd-f3c5-4693-88ca-171ff839325c","operacion":"pct_parametro"},{"id":"d44c4123-e059-45e2-a3f2-1d9d4d52c5da","paso":4,"valores":{"parametro":"alicuota"},"regla_id":"8b0427bb-9cb7-4562-abe5-c4efc0cc8d6e","operacion":"pct_parametro"},{"id":"dd40ce77-571a-4fd8-850b-4a68fd46328a","paso":7,"valores":{"minimo":0},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"topes"},{"id":"f4f3f8e4-c39f-4372-af8e-1f4126430554","paso":1,"valores":{"componentes":[{"campo":"iva","signo":"+"}]},"regla_id":"c26eac06-c8b0-41a9-bec1-0e7e4144e491","operacion":"componer_base"},{"id":"f5417fa8-8b1a-4a31-b5ca-657a30d13782","paso":2,"valores":{"tasa":"bcv_fecha_factura"},"regla_id":"49d40b6f-30a4-4e46-ba16-f879e42d973d","operacion":"convertir_moneda"}]'::jsonb);
insert into public.retencion_supuestos (activo,codigo,desde,fuente,hasta,id,impuesto_clave,nota,orden,pct,texto) select activo,codigo,desde,fuente,hasta,id,impuesto_clave,nota,orden,pct,texto from jsonb_populate_recordset(null::public.retencion_supuestos,'[{"id":"18c55619-f7d2-4901-8654-f1210d0d3bdc","pct":100,"nota":"Cotejar con el contador: la Providencia vigente y el art. 5.","desde":"2020-01-01","hasta":null,"orden":3,"texto":"El proveedor está sujeto a retención del 100% según el Portal Fiscal, o no está inscrito en el RIF","activo":true,"codigo":"proveedorNoInscrito","fuente":null,"impuesto_clave":"IVA"},{"id":"486a10fe-8156-41f5-8a03-122cd08c700b","pct":100,"nota":"Cotejar con el contador: la Providencia vigente y el art. 5.","desde":"2020-01-01","hasta":null,"orden":2,"texto":"La factura no cumple los requisitos de facturación","activo":true,"codigo":"facturaNoCumple","fuente":null,"impuesto_clave":"IVA"},{"id":"5842b064-e891-4ade-9ea3-ef18d035c5e7","pct":100,"nota":"Cotejar con el contador: la Providencia vigente y el art. 5.","desde":"2020-01-01","hasta":null,"orden":4,"texto":"El proveedor no está domiciliado en el país","activo":true,"codigo":"proveedorNoDomiciliado","fuente":null,"impuesto_clave":"IVA"},{"id":"c0328e68-0125-413a-836e-9836b939f8c8","pct":100,"nota":"Cotejar con el contador: la Providencia vigente y el art. 5.","desde":"2020-01-01","hasta":null,"orden":5,"texto":"Compra de metales o piedras preciosas","activo":true,"codigo":"metalesPreciosos","fuente":null,"impuesto_clave":"IVA"},{"id":"e479f5bc-d7fa-46e1-a181-d4ecdc01bd5a","pct":100,"nota":"Cotejar con el contador: la Providencia vigente y el art. 5.","desde":"2020-01-01","hasta":null,"orden":1,"texto":"El IVA no está discriminado en la factura","activo":true,"codigo":"ivaNoDiscriminado","fuente":null,"impuesto_clave":"IVA"}]'::jsonb);
insert into public.retenciones_conceptos (activo,base_pct,codigo,concepto,nota,orden,pjd,pjnd,pnnr,pnr) select activo,base_pct,codigo,concepto,nota,orden,pjd,pjnd,pnnr,pnr from jsonb_populate_recordset(null::public.retenciones_conceptos,'[{"pjd":0,"pnr":3,"nota":"Servicio profesional no mercantil.","pjnd":0,"pnnr":34,"orden":10,"activo":true,"codigo":"001","base_pct":100,"concepto":"Honorarios profesionales pagados a personas naturales residentes"},{"pjd":1,"pnr":1,"nota":"Se retiene sobre el 10% del flete.","pjnd":5,"pnnr":34,"orden":80,"activo":true,"codigo":"008","base_pct":10,"concepto":"Suministro de combustible y lubricantes"},{"pjd":2,"pnr":1,"nota":null,"pjnd":5,"pnnr":34,"orden":40,"activo":true,"codigo":"004","base_pct":100,"concepto":"Ejecución de obras y prestaciones de servicios en general"},{"pjd":3,"pnr":1,"nota":null,"pjnd":34,"pnnr":34,"orden":130,"activo":true,"codigo":"013","base_pct":100,"concepto":"Gastos de transporte conformados por fletes"},{"pjd":3,"pnr":3,"nota":null,"pjnd":5,"pnnr":34,"orden":60,"activo":true,"codigo":"006","base_pct":100,"concepto":"Fletes y transporte de carga"},{"pjd":34,"pnr":34,"nota":"Premios de lotería y juegos.","pjnd":34,"pnnr":34,"orden":120,"activo":true,"codigo":"012","base_pct":100,"concepto":"Ganancias fortuitas"},{"pjd":5,"pnr":3,"nota":null,"pjnd":10,"pnnr":10,"orden":100,"activo":true,"codigo":"010","base_pct":100,"concepto":"Primas de seguro y reaseguro"},{"pjd":5,"pnr":3,"nota":null,"pjnd":34,"pnnr":34,"orden":110,"activo":true,"codigo":"011","base_pct":100,"concepto":"Adquisición de fondo de comercio"},{"pjd":5,"pnr":3,"nota":null,"pjnd":34,"pnnr":34,"orden":90,"activo":true,"codigo":"009","base_pct":100,"concepto":"Intereses de capitales"},{"pjd":5,"pnr":0,"nota":null,"pjnd":5,"pnnr":0,"orden":20,"activo":true,"codigo":"002","base_pct":100,"concepto":"Honorarios profesionales pagados a personas jurídicas domiciliadas"},{"pjd":5,"pnr":3,"nota":"Ejecución de obra o prestación de servicio.","pjnd":5,"pnnr":34,"orden":30,"activo":true,"codigo":"003","base_pct":100,"concepto":"Comisiones mercantiles"},{"pjd":5,"pnr":3,"nota":null,"pjnd":5,"pnnr":34,"orden":50,"activo":true,"codigo":"005","base_pct":100,"concepto":"Arrendamiento de bienes inmuebles"},{"pjd":5,"pnr":3,"nota":null,"pjnd":5,"pnnr":34,"orden":70,"activo":true,"codigo":"007","base_pct":100,"concepto":"Publicidad y propaganda comercial"}]'::jsonb);
insert into public.retencion_formatos (columnas,de_fabrica,desde,documento,fuente,hasta,id,impuesto_clave,motivo,muestra_firma,muestra_logo_agente,muestra_logo_ente,muestra_sello,orientacion,rotulos,textos) select columnas,de_fabrica,desde,documento,fuente,hasta,id,impuesto_clave,motivo,muestra_firma,muestra_logo_agente,muestra_logo_ente,muestra_sello,orientacion,rotulos,textos from jsonb_populate_recordset(null::public.retencion_formatos,'[{"id":"9305fb00-e885-43aa-a028-fd5fc32e39ad","desde":"2026-12-16","hasta":null,"fuente":null,"motivo":"SE CONSIDERA EL MONTO EXENTO","textos":null,"rotulos":null,"columnas":[{"ancho":null,"campo":"operacion","orden":1,"rotulo":"OPER. N°","visible":true},{"ancho":null,"campo":"fecha","orden":2,"rotulo":"FECHA DEL DOCUMENTO","visible":true},{"ancho":null,"campo":"factura","orden":3,"rotulo":"NUMERO DE FACTURA","visible":true},{"ancho":null,"campo":"control","orden":4,"rotulo":"NUM. CONTROL DOC.","visible":true},{"ancho":null,"campo":"nd","orden":5,"rotulo":"NUMERO (NOTA DEBITO)","visible":true},{"ancho":null,"campo":"nc","orden":6,"rotulo":"NUMERO (NOTA CREDITO)","visible":true},{"ancho":null,"campo":"clase","orden":7,"rotulo":"CLASE DE OPERACION","visible":true},{"ancho":null,"campo":"afectada","orden":8,"rotulo":"NUMERO DE FACTURA AFECTADA","visible":true},{"ancho":null,"campo":"total_factura","orden":9,"rotulo":"MONTO TOTAL FACTURA / NOTA DEBITO","visible":true},{"ancho":null,"campo":"sin_derecho","orden":10,"rotulo":"SIN DERECHO A CREDITO IVA","visible":true},{"ancho":null,"campo":"base","orden":11,"rotulo":"BASE IMPONIBLE","visible":true},{"ancho":null,"campo":"alicuota","orden":12,"rotulo":"ALICUOTA","visible":true},{"ancho":null,"campo":"iva","orden":13,"rotulo":"IMPUESTO CAUSADO","visible":true},{"ancho":null,"campo":"exento","orden":14,"rotulo":"MONTO EXENTO","visible":true},{"ancho":null,"campo":"monto","orden":15,"rotulo":"IMPUESTO RETENIDO","visible":true},{"ancho":null,"campo":"concepto","orden":16,"rotulo":"CONCEPTO","visible":false}],"documento":"comprobante","de_fabrica":false,"orientacion":"horizontal","muestra_firma":true,"muestra_sello":true,"impuesto_clave":"IVA","muestra_logo_ente":true,"muestra_logo_agente":true},{"id":"a6fe6dfe-2d31-42cf-8d62-ba20be787699","desde":"2026-10-22","hasta":null,"fuente":null,"motivo":"AJUSTE DE ORDEN - COLUMNAS","textos":{"pie":"","nota_legal":"(PARA DAR CUMPLIMIENTO CON LA NORMATIVA ESTABLECIDA EL ARTICULO 24, DECRETO 1808 EN MATERIA DE RETENCIONES ISLR PUBLICADO EN G.O. N°36203 DEL 12 DE MAYO DE 1997)"},"rotulos":{"sujeto":"BENEFICIARIO","firma_sujeto":"BENEFICIARIO"},"columnas":[{"ancho":null,"campo":"factura","orden":1,"rotulo":"DOCUMENTO","visible":true},{"ancho":null,"campo":"control","orden":2,"rotulo":"N° CONTROL","visible":true},{"ancho":null,"campo":"fecha","orden":3,"rotulo":"FECHA","visible":true},{"ancho":null,"campo":"concepto","orden":4,"rotulo":"CONCEPTO","visible":true},{"ancho":null,"campo":"total_factura","orden":5,"rotulo":"TOTAL FACTURA","visible":true},{"ancho":null,"campo":"base","orden":6,"rotulo":"BASE IMPONIBLE","visible":true},{"ancho":null,"campo":"pct","orden":7,"rotulo":"% RET.","visible":true},{"ancho":null,"campo":"causado","orden":8,"rotulo":"IMPUESTO CAUSADO","visible":true},{"ancho":null,"campo":"sustraendo","orden":9,"rotulo":"SUSTRAENDO","visible":true},{"ancho":null,"campo":"exento","orden":10,"rotulo":"MONTO EXENTO","visible":true},{"ancho":null,"campo":"monto","orden":11,"rotulo":"MONTO RETENIDO","visible":true}],"documento":"comprobante","de_fabrica":false,"orientacion":"horizontal","muestra_firma":true,"muestra_sello":true,"impuesto_clave":"ISLR","muestra_logo_ente":true,"muestra_logo_agente":true}]'::jsonb);
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_empresa_fk" FOREIGN KEY (empresa_id) REFERENCES retencion_empresas_receptoras(id) ON UPDATE CASCADE ON DELETE RESTRICT;
alter table public.retencion_agente_condiciones add constraint "retencion_agente_condiciones_impuesto_fk" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_clasificacion_codigos add constraint "retencion_clasificacion_codigos_clasificacion_id_fkey" FOREIGN KEY (clasificacion_id) REFERENCES retencion_clasificaciones(id) ON DELETE RESTRICT;
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_codigo_id_fkey" FOREIGN KEY (codigo_id) REFERENCES retencion_clasificacion_codigos(id) ON DELETE RESTRICT;
alter table public.retencion_clasificacion_valores add constraint "retencion_clasificacion_valores_tarifa_id_fkey" FOREIGN KEY (tarifa_id) REFERENCES retencion_tarifas(id) ON DELETE RESTRICT;
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_clasificaciones add constraint "retencion_clasificaciones_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_clasificacion_codigo_id_fkey" FOREIGN KEY (clasificacion_codigo_id) REFERENCES retencion_clasificacion_codigos(id) ON DELETE RESTRICT;
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_contraparte_actividades add constraint "retencion_contraparte_actividades_proveedor_id_fkey" FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE RESTRICT;
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_licencia_ente_id_fkey" FOREIGN KEY (licencia_ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_contraparte_perfiles add constraint "retencion_contraparte_perfiles_proveedor_id_fkey" FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE RESTRICT;
alter table public.retencion_decisiones add constraint "retencion_decisiones_documento_id_fkey" FOREIGN KEY (documento_id) REFERENCES retencion_documentos(id) ON DELETE RESTRICT;
alter table public.retencion_decisiones add constraint "retencion_decisiones_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_decisiones add constraint "retencion_decisiones_motivo_id_fkey" FOREIGN KEY (motivo_id) REFERENCES retencion_motivos_no_aplica(id) ON DELETE RESTRICT;
alter table public.retencion_decisiones add constraint "retencion_decisiones_regla_id_fkey" FOREIGN KEY (regla_id) REFERENCES retencion_reglas(id) ON DELETE RESTRICT;
alter table public.retencion_documento_origenes add constraint "retencion_documento_origenes_documento_id_fkey" FOREIGN KEY (documento_id) REFERENCES retencion_documentos(id) ON DELETE CASCADE;
alter table public.retencion_documentos add constraint "retencion_documentos_documento_afectado_id_fkey" FOREIGN KEY (documento_afectado_id) REFERENCES retencion_documentos(id) ON DELETE RESTRICT;
alter table public.retencion_documentos add constraint "retencion_documentos_empresa_fk" FOREIGN KEY (empresa_id) REFERENCES retencion_empresas_receptoras(id) ON UPDATE CASCADE ON DELETE RESTRICT;
alter table public.retencion_documentos add constraint "retencion_documentos_proveedor_id_fkey" FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL;
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_ente_impuestos add constraint "retencion_ente_impuestos_impuesto_fk" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_ente_logos add constraint "retencion_ente_logos_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_facturas_externas add constraint "retencion_facturas_externas_empresa_id_fkey" FOREIGN KEY (empresa_id) REFERENCES retencion_empresas_receptoras(id) ON DELETE RESTRICT;
alter table public.retencion_formatos add constraint "retencion_formatos_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_impuesto_versiones add constraint "retencion_impuesto_versiones_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_impuestos add constraint "retencion_impuestos_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_licencia_tipos add constraint "retencion_licencia_tipos_ente_id_fkey" FOREIGN KEY (ente_id) REFERENCES retencion_entes(id) ON DELETE RESTRICT;
alter table public.retencion_motivos_no_aplica add constraint "retencion_motivos_no_aplica_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_numeros add constraint "retencion_numeros_empresa_fk" FOREIGN KEY (empresa_id) REFERENCES retencion_empresas_receptoras(id) ON UPDATE CASCADE ON DELETE RESTRICT;
alter table public.retencion_parametros add constraint "retencion_parametros_clave_fkey" FOREIGN KEY (clave) REFERENCES retencion_parametro_claves(clave) ON DELETE RESTRICT;
alter table public.retencion_parametros add constraint "retencion_parametros_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_periodos add constraint "retencion_periodos_tipo_fkey" FOREIGN KEY (tipo) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_regla_condiciones add constraint "retencion_regla_condiciones_regla_id_fkey" FOREIGN KEY (regla_id) REFERENCES retencion_reglas(id) ON DELETE RESTRICT;
alter table public.retencion_regla_pasos add constraint "retencion_regla_pasos_regla_id_fkey" FOREIGN KEY (regla_id) REFERENCES retencion_reglas(id) ON DELETE RESTRICT;
alter table public.retencion_reglas add constraint "retencion_reglas_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_reintegros add constraint "retencion_reintegros_documento_id_fkey" FOREIGN KEY (documento_id) REFERENCES retencion_documentos(id);
alter table public.retencion_reintegros_importados add constraint "retencion_reintegros_importados_reintegro_id_fkey" FOREIGN KEY (reintegro_id) REFERENCES retencion_reintegros(id);
alter table public.retencion_supuestos add constraint "retencion_supuestos_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retencion_tarifa_tramos add constraint "retencion_tarifa_tramos_version_id_fkey" FOREIGN KEY (version_id) REFERENCES retencion_tarifa_versiones(id) ON DELETE RESTRICT;
alter table public.retencion_tarifa_versiones add constraint "retencion_tarifa_versiones_tarifa_id_fkey" FOREIGN KEY (tarifa_id) REFERENCES retencion_tarifas(id) ON DELETE RESTRICT;
alter table public.retencion_tarifas add constraint "retencion_tarifas_impuesto_clave_fkey" FOREIGN KEY (impuesto_clave) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
alter table public.retenciones add constraint "retenciones_documento_id_fkey" FOREIGN KEY (documento_id) REFERENCES retencion_documentos(id) ON DELETE RESTRICT;
alter table public.retenciones add constraint "retenciones_empresa_fk" FOREIGN KEY (empresa_id) REFERENCES retencion_empresas_receptoras(id) ON UPDATE CASCADE ON DELETE RESTRICT;
alter table public.retenciones add constraint "retenciones_proveedor_id_fkey" FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL;
alter table public.retenciones add constraint "retenciones_regla_id_fkey" FOREIGN KEY (regla_id) REFERENCES retencion_reglas(id) ON DELETE RESTRICT;
alter table public.retenciones add constraint "retenciones_tipo_impuesto_fk" FOREIGN KEY (tipo) REFERENCES retencion_impuestos(clave) ON DELETE RESTRICT;
CREATE TRIGGER trg_retencion_agente_condiciones_tocar BEFORE INSERT OR UPDATE ON public.retencion_agente_condiciones FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_agente_condiciones_zz_log AFTER INSERT OR DELETE OR UPDATE ON public.retencion_agente_condiciones FOR EACH ROW EXECUTE FUNCTION retencion_log_anotar();
CREATE TRIGGER trg_retencion_agente_imagenes_tocar BEFORE INSERT OR UPDATE ON public.retencion_agente_imagenes FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_clasificacion_codigos_a_conceptos AFTER UPDATE ON public.retencion_clasificacion_codigos FOR EACH ROW EXECUTE FUNCTION retencion_clasificacion_a_conceptos();
CREATE TRIGGER trg_retencion_clasificacion_codigos_anotar BEFORE INSERT OR UPDATE ON public.retencion_clasificacion_codigos FOR EACH ROW EXECUTE FUNCTION retencion_r4_anotar();
CREATE TRIGGER trg_retencion_clasificacion_codigos_vincula AFTER INSERT ON public.retencion_clasificacion_codigos FOR EACH ROW EXECUTE FUNCTION retencion_codigo_vincula_actividades();
CREATE TRIGGER trg_retencion_clasificacion_valores_a_conceptos AFTER INSERT OR UPDATE ON public.retencion_clasificacion_valores FOR EACH ROW EXECUTE FUNCTION retencion_clasificacion_a_conceptos();
CREATE TRIGGER trg_retencion_clasificacion_valores_anotar BEFORE INSERT OR UPDATE ON public.retencion_clasificacion_valores FOR EACH ROW EXECUTE FUNCTION retencion_r4_anotar();
CREATE TRIGGER trg_retencion_clasificacion_valores_zz_versionar BEFORE INSERT ON public.retencion_clasificacion_valores FOR EACH ROW EXECUTE FUNCTION retencion_clasificacion_valores_versionar();
CREATE TRIGGER trg_retencion_clasificaciones_anotar BEFORE INSERT OR UPDATE ON public.retencion_clasificaciones FOR EACH ROW EXECUTE FUNCTION retencion_r4_anotar();
CREATE TRIGGER trg_retencion_contraparte_actividades_tocar BEFORE INSERT OR UPDATE ON public.retencion_contraparte_actividades FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_contraparte_actividades_vincular BEFORE INSERT OR UPDATE ON public.retencion_contraparte_actividades FOR EACH ROW EXECUTE FUNCTION retencion_actividad_vincular();
CREATE TRIGGER trg_retencion_contraparte_perfiles_licencia_tipo BEFORE INSERT OR UPDATE OF licencia_tipo ON public.retencion_contraparte_perfiles FOR EACH ROW EXECUTE FUNCTION retencion_contraparte_licencia_tipo_valida();
CREATE TRIGGER trg_retencion_contraparte_perfiles_tocar BEFORE INSERT OR UPDATE ON public.retencion_contraparte_perfiles FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_contraparte_perfiles_versionar BEFORE INSERT ON public.retencion_contraparte_perfiles FOR EACH ROW EXECUTE FUNCTION retencion_contraparte_perfiles_versionar();
CREATE TRIGGER trg_retencion_decisiones_0_guarda BEFORE INSERT OR UPDATE ON public.retencion_decisiones FOR EACH ROW EXECUTE FUNCTION retencion_decisiones_guarda();
CREATE TRIGGER trg_retencion_decisiones_anotar BEFORE INSERT OR UPDATE ON public.retencion_decisiones FOR EACH ROW EXECUTE FUNCTION retencion_r7_anotar();
CREATE TRIGGER trg_retencion_documento_origenes_al_borrar BEFORE DELETE ON public.retencion_documento_origenes FOR EACH ROW EXECUTE FUNCTION retencion_documento_origenes_al_borrar();
CREATE TRIGGER trg_retencion_documentos_a_lineas AFTER UPDATE ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_documentos_a_lineas();
CREATE TRIGGER trg_retencion_documentos_a_origenes AFTER INSERT OR UPDATE OF orden_id, compra_directa_id, servicio_directo_id ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_documentos_a_origenes();
CREATE TRIGGER trg_retencion_documentos_borrado BEFORE DELETE ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_documentos_borrado();
CREATE TRIGGER trg_retencion_documentos_guarda BEFORE INSERT OR UPDATE ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_documentos_guarda();
CREATE TRIGGER trg_retencion_documentos_zz_log AFTER INSERT OR UPDATE ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_log_anotar();
CREATE TRIGGER trg_retencion_empresas_receptoras_zz_log AFTER INSERT OR DELETE OR UPDATE ON public.retencion_empresas_receptoras FOR EACH ROW EXECUTE FUNCTION retencion_log_anotar();
CREATE TRIGGER trg_retencion_ente_impuestos_tocar BEFORE INSERT OR UPDATE ON public.retencion_ente_impuestos FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_ente_logos_tocar BEFORE INSERT OR UPDATE ON public.retencion_ente_logos FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_entes_tocar BEFORE INSERT OR UPDATE ON public.retencion_entes FOR EACH ROW EXECUTE FUNCTION retencion_r1_tocar();
CREATE TRIGGER trg_retencion_facturas_externas_zz_log AFTER INSERT OR DELETE OR UPDATE ON public.retencion_facturas_externas FOR EACH ROW EXECUTE FUNCTION retencion_log_anotar();
CREATE TRIGGER trg_retencion_formatos_0_guarda BEFORE INSERT OR UPDATE ON public.retencion_formatos FOR EACH ROW EXECUTE FUNCTION retencion_formatos_guarda();
CREATE TRIGGER trg_retencion_formatos_anotar BEFORE INSERT OR UPDATE ON public.retencion_formatos FOR EACH ROW EXECUTE FUNCTION retencion_r8_anotar();
CREATE TRIGGER trg_retencion_impuesto_versiones_anotar BEFORE INSERT OR UPDATE ON public.retencion_impuesto_versiones FOR EACH ROW EXECUTE FUNCTION retencion_r2_anotar();
CREATE TRIGGER trg_retencion_impuesto_versiones_zz_versionar BEFORE INSERT ON public.retencion_impuesto_versiones FOR EACH ROW EXECUTE FUNCTION retencion_impuesto_versiones_versionar();
CREATE TRIGGER trg_retencion_impuestos_anotar BEFORE INSERT OR UPDATE ON public.retencion_impuestos FOR EACH ROW EXECUTE FUNCTION retencion_r2_anotar();
CREATE TRIGGER trg_retencion_impuestos_serie_guarda BEFORE UPDATE ON public.retencion_impuestos FOR EACH ROW EXECUTE FUNCTION retencion_impuestos_serie_guarda();
CREATE TRIGGER trg_retencion_licencia_tipos_anotar BEFORE INSERT OR UPDATE ON public.retencion_licencia_tipos FOR EACH ROW EXECUTE FUNCTION retencion_r3_anotar();
CREATE TRIGGER trg_retencion_motivos_no_aplica_anotar BEFORE INSERT OR UPDATE ON public.retencion_motivos_no_aplica FOR EACH ROW EXECUTE FUNCTION retencion_r6_anotar();
CREATE TRIGGER trg_retencion_parametro_claves_anotar BEFORE INSERT OR UPDATE ON public.retencion_parametro_claves FOR EACH ROW EXECUTE FUNCTION retencion_r3_anotar();
CREATE TRIGGER trg_retencion_parametros_anotar BEFORE INSERT OR UPDATE ON public.retencion_parametros FOR EACH ROW EXECUTE FUNCTION retencion_r3_anotar();
CREATE TRIGGER trg_retencion_parametros_zz_guarda BEFORE INSERT OR UPDATE ON public.retencion_parametros FOR EACH ROW EXECUTE FUNCTION retencion_parametros_guarda();
CREATE TRIGGER trg_retencion_periodos_guarda BEFORE INSERT OR UPDATE ON public.retencion_periodos FOR EACH ROW EXECUTE FUNCTION retencion_periodos_guarda();
CREATE TRIGGER trg_retencion_regla_condiciones_anotar BEFORE INSERT OR UPDATE ON public.retencion_regla_condiciones FOR EACH ROW EXECUTE FUNCTION retencion_r7_anotar();
CREATE TRIGGER trg_retencion_regla_condiciones_zz_guarda BEFORE INSERT OR DELETE OR UPDATE ON public.retencion_regla_condiciones FOR EACH ROW EXECUTE FUNCTION retencion_regla_piezas_guarda();
CREATE TRIGGER trg_retencion_regla_pasos_anotar BEFORE INSERT OR UPDATE ON public.retencion_regla_pasos FOR EACH ROW EXECUTE FUNCTION retencion_r7_anotar();
CREATE TRIGGER trg_retencion_regla_pasos_zz_guarda BEFORE INSERT OR DELETE OR UPDATE ON public.retencion_regla_pasos FOR EACH ROW EXECUTE FUNCTION retencion_regla_piezas_guarda();
CREATE TRIGGER trg_retencion_reglas_anotar BEFORE INSERT OR UPDATE ON public.retencion_reglas FOR EACH ROW EXECUTE FUNCTION retencion_r7_anotar();
CREATE TRIGGER trg_retencion_reglas_zz_guarda BEFORE INSERT OR UPDATE ON public.retencion_reglas FOR EACH ROW EXECUTE FUNCTION retencion_reglas_guarda();
CREATE TRIGGER trg_retencion_supuestos_anotar BEFORE INSERT OR UPDATE ON public.retencion_supuestos FOR EACH ROW EXECUTE FUNCTION retencion_r6_anotar();
CREATE TRIGGER trg_retencion_tarifa_tramos_anotar BEFORE INSERT OR UPDATE ON public.retencion_tarifa_tramos FOR EACH ROW EXECUTE FUNCTION retencion_r5_anotar();
CREATE TRIGGER trg_retencion_tarifa_tramos_zz_guarda BEFORE INSERT OR DELETE OR UPDATE ON public.retencion_tarifa_tramos FOR EACH ROW EXECUTE FUNCTION retencion_tarifa_tramos_guarda();
CREATE TRIGGER trg_retencion_tarifa_versiones_anotar BEFORE INSERT OR UPDATE ON public.retencion_tarifa_versiones FOR EACH ROW EXECUTE FUNCTION retencion_r5_anotar();
CREATE TRIGGER trg_retencion_tarifa_versiones_zz_guarda BEFORE INSERT OR UPDATE ON public.retencion_tarifa_versiones FOR EACH ROW EXECUTE FUNCTION retencion_tarifa_versiones_guarda();
CREATE TRIGGER trg_retencion_tarifas_anotar BEFORE INSERT OR UPDATE ON public.retencion_tarifas FOR EACH ROW EXECUTE FUNCTION retencion_r5_anotar();
CREATE TRIGGER trg_retencion_00_empresa_del_documento BEFORE INSERT OR UPDATE OF empresa_id, documento_id ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_empresa_del_documento();
CREATE TRIGGER trg_retencion_0_documento_copia BEFORE INSERT OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_documento_copia();
CREATE TRIGGER trg_retencion_agente_valido BEFORE INSERT OR UPDATE OF rol, tipo, empresa_id ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retencion_agente_valido();
CREATE TRIGGER trg_retencion_anulada_sello BEFORE UPDATE OF estado ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_anulada_sello();
CREATE TRIGGER trg_retenciones_numeros_anotar AFTER INSERT OR DELETE OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_numeros_anotar();
CREATE TRIGGER trg_retenciones_numeros_guarda BEFORE INSERT OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_numeros_guarda();
CREATE TRIGGER trg_retenciones_periodo_candado BEFORE INSERT OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_periodo_candado();
CREATE TRIGGER trg_retenciones_regla_foto BEFORE INSERT OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_regla_foto();
CREATE TRIGGER trg_retenciones_valor_ut BEFORE INSERT ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retenciones_valor_ut();
CREATE TRIGGER trg_retenciones_zz_log AFTER INSERT OR DELETE OR UPDATE ON public.retenciones FOR EACH ROW EXECUTE FUNCTION retencion_log_anotar();
CREATE TRIGGER trg_retenciones_conceptos_a_clasificacion AFTER INSERT OR UPDATE ON public.retenciones_conceptos FOR EACH ROW EXECUTE FUNCTION retenciones_conceptos_a_clasificacion();
create view public.retencion_contraparte_estado with(security_invoker=true) as  SELECT pr.id AS proveedor_id,
    p.id AS perfil_id,
    p.sujeto,
    p.tipo_contribuyente,
    p.licencia_estado,
    p.licencia_vence,
    (( SELECT count(*) AS count
           FROM retencion_contraparte_actividades a
          WHERE ((a.proveedor_id = pr.id) AND a.activa AND ((a.hasta IS NULL) OR (a.hasta >= CURRENT_DATE)))))::integer AS actividades,
    f.faltan,
    (cardinality(f.faltan) = 0) AS completo
   FROM ((proveedores pr
     LEFT JOIN retencion_contraparte_perfiles p ON (((p.proveedor_id = pr.id) AND (p.desde <= CURRENT_DATE) AND ((p.hasta IS NULL) OR (p.hasta >= CURRENT_DATE)))))
     CROSS JOIN LATERAL ( SELECT array_remove(ARRAY[
                CASE
                    WHEN (p.id IS NULL) THEN 'perfil'::text
                    ELSE NULL::text
                END,
                CASE
                    WHEN (NOT (EXISTS ( SELECT 1
                       FROM retencion_contraparte_actividades a
                      WHERE ((a.proveedor_id = pr.id) AND a.activa AND ((a.hasta IS NULL) OR (a.hasta >= CURRENT_DATE)))))) THEN 'actividad'::text
                    ELSE NULL::text
                END,
                CASE
                    WHEN ((p.licencia_estado = 'vencida'::text) OR ((p.licencia_estado = 'vigente'::text) AND (p.licencia_vence < CURRENT_DATE))) THEN 'licencia_vencida'::text
                    ELSE NULL::text
                END], NULL::text) AS faltan) f);
create view public.retencion_documentos_por_origen with(security_invoker=true) as  SELECT p.id AS enlace_id,
        CASE
            WHEN (p.orden_id IS NOT NULL) THEN 'oc'::text
            WHEN (p.compra_directa_id IS NOT NULL) THEN 'compra_directa'::text
            ELSE 'servicio_directo'::text
        END AS origen_tipo,
    COALESCE(p.orden_id, p.compra_directa_id, p.servicio_directo_id) AS origen_id,
    p.adjunto_id,
    d.id AS documento_id,
    d.rol,
    d.tipo_documento,
    d.factura_nro,
    d.factura_control,
    d.factura_fecha,
    d.factura_total,
    d.moneda,
    d.proveedor_id,
    d.rif,
    d.razon_social,
    COALESCE(( SELECT jsonb_object_agg(r.tipo, r.estado) AS jsonb_object_agg
           FROM retenciones r
          WHERE ((r.documento_id = d.id) AND (r.estado <> 'anulada'::text))), '{}'::jsonb) AS retenciones,
    COALESCE(( SELECT jsonb_object_agg(x.impuesto_clave, x.decision) AS jsonb_object_agg
           FROM retencion_decisiones x
          WHERE (x.documento_id = d.id)), '{}'::jsonb) AS decisiones,
    (NOT ((EXISTS ( SELECT 1
           FROM retenciones r
          WHERE (r.documento_id = d.id))) OR (EXISTS ( SELECT 1
           FROM retencion_decisiones x
          WHERE (x.documento_id = d.id))) OR (EXISTS ( SELECT 1
           FROM retencion_documentos y
          WHERE (y.documento_afectado_id = d.id))))) AS libre
   FROM (retencion_documento_origenes p
     JOIN retencion_documentos d ON ((d.id = p.documento_id)));
create view public.retencion_facturas_resumen with(security_invoker=true) as  SELECT d.id AS documento_id,
    d.rol,
    d.tipo_documento,
    d.factura_nro,
    d.factura_control,
    d.factura_fecha,
    d.factura_total,
    d.exento,
    d.iva_monto,
    d.moneda,
    d.tasa,
    d.proveedor_id,
    COALESCE(d.rif, p.rif) AS rif,
    COALESCE(d.razon_social, p.razon_social) AS razon_social,
    d.orden_id,
    d.compra_directa_id,
    d.servicio_directo_id,
    d.created_at,
    COALESCE(ret.retenido, '{}'::jsonb) AS retenido,
    COALESCE("dec".decisiones, '{}'::jsonb) AS decisiones,
    COALESCE(pend.pendientes, '{}'::text[]) AS pendientes,
    ((d.rol = 'practicada'::text) AND (cardinality(COALESCE(pend.pendientes, '{}'::text[])) > 0)) AS retenible,
    lower(concat_ws(' '::text, d.factura_nro, d.factura_control, COALESCE(d.rif, p.rif), COALESCE(d.razon_social, p.razon_social))) AS buscar,
    d.empresa_id
   FROM ((((retencion_documentos d
     LEFT JOIN proveedores p ON ((p.id = d.proveedor_id)))
     LEFT JOIN LATERAL ( SELECT jsonb_object_agg(x.tipo, jsonb_build_object('lineas', x.n, 'monto', x.monto, 'monto_bs', x.monto_bs, 'estados', x.estados)) AS retenido
           FROM ( SELECT upper(r.tipo) AS tipo,
                    count(*) AS n,
                    sum(r.monto) AS monto,
                    sum(r.monto_bs) AS monto_bs,
                    to_jsonb(array_agg(DISTINCT r.estado)) AS estados
                   FROM retenciones r
                  WHERE ((r.documento_id = d.id) AND (r.estado <> 'anulada'::text))
                  GROUP BY (upper(r.tipo))) x) ret ON (true))
     LEFT JOIN LATERAL ( SELECT jsonb_object_agg(x.impuesto_clave, x.decision) AS decisiones
           FROM retencion_decisiones x
          WHERE (x.documento_id = d.id)) "dec" ON (true))
     LEFT JOIN LATERAL ( SELECT array_agg(i.clave ORDER BY i.orden) AS pendientes
           FROM retencion_impuestos i
          WHERE (i.activo AND i.admite_practicada AND retencion_empresa_practica(d.empresa_id, i.clave, COALESCE(d.factura_fecha, (d.created_at)::date)) AND (NOT (EXISTS ( SELECT 1
                   FROM retenciones r
                  WHERE ((r.documento_id = d.id) AND (upper(r.tipo) = i.clave) AND (r.estado <> 'anulada'::text))))) AND (NOT (EXISTS ( SELECT 1
                   FROM retencion_decisiones x
                  WHERE ((x.documento_id = d.id) AND (x.impuesto_clave = i.clave) AND (x.decision = 'no_aplica'::text))))))) pend ON (true));
alter table public.retencion_agente_condiciones enable row level security;
revoke all on public.retencion_agente_condiciones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_agente_condiciones to authenticated;
create policy sd_gt_admin on public.retencion_agente_condiciones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_agente_imagenes enable row level security;
revoke all on public.retencion_agente_imagenes from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_agente_imagenes to authenticated;
create policy sd_gt_admin on public.retencion_agente_imagenes to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_ajustes enable row level security;
revoke all on public.retencion_ajustes from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_ajustes to authenticated;
create policy sd_gt_admin on public.retencion_ajustes to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_clasificacion_codigos enable row level security;
revoke all on public.retencion_clasificacion_codigos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_clasificacion_codigos to authenticated;
create policy sd_gt_admin on public.retencion_clasificacion_codigos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_clasificacion_valores enable row level security;
revoke all on public.retencion_clasificacion_valores from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_clasificacion_valores to authenticated;
create policy sd_gt_admin on public.retencion_clasificacion_valores to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_clasificaciones enable row level security;
revoke all on public.retencion_clasificaciones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_clasificaciones to authenticated;
create policy sd_gt_admin on public.retencion_clasificaciones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_contraparte_actividades enable row level security;
revoke all on public.retencion_contraparte_actividades from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_contraparte_actividades to authenticated;
create policy sd_gt_admin on public.retencion_contraparte_actividades to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_contraparte_perfiles enable row level security;
revoke all on public.retencion_contraparte_perfiles from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_contraparte_perfiles to authenticated;
create policy sd_gt_admin on public.retencion_contraparte_perfiles to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_decisiones enable row level security;
revoke all on public.retencion_decisiones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_decisiones to authenticated;
create policy sd_gt_admin on public.retencion_decisiones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_documento_origenes enable row level security;
revoke all on public.retencion_documento_origenes from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_documento_origenes to authenticated;
create policy sd_gt_admin on public.retencion_documento_origenes to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_documentos enable row level security;
revoke all on public.retencion_documentos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_documentos to authenticated;
create policy sd_gt_admin on public.retencion_documentos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_empresas_receptoras enable row level security;
revoke all on public.retencion_empresas_receptoras from public,anon,authenticated;
grant select on public.retencion_empresas_receptoras to authenticated;
create policy sd_gt_admin on public.retencion_empresas_receptoras to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_ente_impuestos enable row level security;
revoke all on public.retencion_ente_impuestos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_ente_impuestos to authenticated;
create policy sd_gt_admin on public.retencion_ente_impuestos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_ente_logos enable row level security;
revoke all on public.retencion_ente_logos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_ente_logos to authenticated;
create policy sd_gt_admin on public.retencion_ente_logos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_entes enable row level security;
revoke all on public.retencion_entes from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_entes to authenticated;
create policy sd_gt_admin on public.retencion_entes to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_facturas_externas enable row level security;
revoke all on public.retencion_facturas_externas from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_facturas_externas to authenticated;
create policy sd_gt_admin on public.retencion_facturas_externas to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_formatos enable row level security;
revoke all on public.retencion_formatos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_formatos to authenticated;
create policy sd_gt_admin on public.retencion_formatos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_historial enable row level security;
revoke all on public.retencion_historial from public,anon,authenticated;
grant select on public.retencion_historial to authenticated;
create policy sd_gt_admin on public.retencion_historial to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_impuesto_versiones enable row level security;
revoke all on public.retencion_impuesto_versiones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_impuesto_versiones to authenticated;
create policy sd_gt_admin on public.retencion_impuesto_versiones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_impuestos enable row level security;
revoke all on public.retencion_impuestos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_impuestos to authenticated;
create policy sd_gt_admin on public.retencion_impuestos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_licencia_tipos enable row level security;
revoke all on public.retencion_licencia_tipos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_licencia_tipos to authenticated;
create policy sd_gt_admin on public.retencion_licencia_tipos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_motivos_no_aplica enable row level security;
revoke all on public.retencion_motivos_no_aplica from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_motivos_no_aplica to authenticated;
create policy sd_gt_admin on public.retencion_motivos_no_aplica to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_numeros enable row level security;
revoke all on public.retencion_numeros from public,anon,authenticated;
grant select on public.retencion_numeros to authenticated;
create policy sd_gt_admin on public.retencion_numeros to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_parametro_claves enable row level security;
revoke all on public.retencion_parametro_claves from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_parametro_claves to authenticated;
create policy sd_gt_admin on public.retencion_parametro_claves to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_parametros enable row level security;
revoke all on public.retencion_parametros from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_parametros to authenticated;
create policy sd_gt_admin on public.retencion_parametros to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_periodos enable row level security;
revoke all on public.retencion_periodos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_periodos to authenticated;
create policy sd_gt_admin on public.retencion_periodos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_regla_condiciones enable row level security;
revoke all on public.retencion_regla_condiciones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_regla_condiciones to authenticated;
create policy sd_gt_admin on public.retencion_regla_condiciones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_regla_pasos enable row level security;
revoke all on public.retencion_regla_pasos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_regla_pasos to authenticated;
create policy sd_gt_admin on public.retencion_regla_pasos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_reglas enable row level security;
revoke all on public.retencion_reglas from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_reglas to authenticated;
create policy sd_gt_admin on public.retencion_reglas to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_reintegros enable row level security;
revoke all on public.retencion_reintegros from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_reintegros to authenticated;
create policy sd_gt_admin on public.retencion_reintegros to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_reintegros_importados enable row level security;
revoke all on public.retencion_reintegros_importados from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_reintegros_importados to authenticated;
create policy sd_gt_admin on public.retencion_reintegros_importados to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_series enable row level security;
revoke all on public.retencion_series from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_series to authenticated;
create policy sd_gt_admin on public.retencion_series to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_supuestos enable row level security;
revoke all on public.retencion_supuestos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_supuestos to authenticated;
create policy sd_gt_admin on public.retencion_supuestos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_tarifa_tramos enable row level security;
revoke all on public.retencion_tarifa_tramos from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_tarifa_tramos to authenticated;
create policy sd_gt_admin on public.retencion_tarifa_tramos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_tarifa_versiones enable row level security;
revoke all on public.retencion_tarifa_versiones from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_tarifa_versiones to authenticated;
create policy sd_gt_admin on public.retencion_tarifa_versiones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retencion_tarifas enable row level security;
revoke all on public.retencion_tarifas from public,anon,authenticated;
grant select,insert,update,delete on public.retencion_tarifas to authenticated;
create policy sd_gt_admin on public.retencion_tarifas to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retenciones enable row level security;
revoke all on public.retenciones from public,anon,authenticated;
grant select,insert,update,delete on public.retenciones to authenticated;
create policy sd_gt_admin on public.retenciones to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retenciones_conceptos enable row level security;
revoke all on public.retenciones_conceptos from public,anon,authenticated;
grant select,insert,update,delete on public.retenciones_conceptos to authenticated;
create policy sd_gt_admin on public.retenciones_conceptos to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.retenciones_secuencia enable row level security;
revoke all on public.retenciones_secuencia from public,anon,authenticated;
grant select on public.retenciones_secuencia to authenticated;
create policy sd_gt_admin on public.retenciones_secuencia to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
alter table public.sd_fiscal_config enable row level security;
revoke all on public.sd_fiscal_config from public,anon,authenticated;
grant select,insert,update,delete on public.sd_fiscal_config to authenticated;
create policy sd_gt_admin on public.sd_fiscal_config to authenticated using ((select public.sd_fiscal_admin())) with check ((select public.sd_fiscal_admin()));
do $$
declare f record;
begin
 for f in select oid::regprocedure as signature,prorettype='trigger'::regtype as trigger_fn from pg_proc where pronamespace='public'::regnamespace and proname like 'retenc%' loop
   execute format('revoke all on function %s from public,anon,authenticated',f.signature);
   if not f.trigger_fn then execute format('grant execute on function %s to authenticated,sd_biz_api',f.signature); end if;
 end loop;
end $$;
revoke all on public.retencion_contraparte_estado from public,anon;
grant select on public.retencion_contraparte_estado to authenticated;
revoke all on public.retencion_documentos_por_origen from public,anon;
grant select on public.retencion_documentos_por_origen to authenticated;
revoke all on public.retencion_facturas_resumen from public,anon;
grant select on public.retencion_facturas_resumen to authenticated;
set local check_function_bodies=on;
commit;
