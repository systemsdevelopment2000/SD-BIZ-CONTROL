begin;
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
create table public.anticipos_pagos(
  id uuid not null default gen_random_uuid(),
  anticipo_id uuid not null,
  fecha date not null default CURRENT_DATE,
  monto numeric not null,
  origen text not null default 'manual'::text,
  renglon_id uuid,
  nota text,
  created_at timestamp with time zone not null default now(),
  created_by text,
  actor_name text
);
create table public.anticipos_prestamos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  tipo text not null,
  monto_total numeric not null,
  saldo numeric not null,
  cuota_sugerida numeric,
  estado text not null default 'activo'::text,
  motivo text,
  creado_por text,
  actor_name text,
  created_at timestamp with time zone not null default now(),
  fecha date not null default CURRENT_DATE,
  historico boolean not null default false
);
create table public.minuta_adjuntos(
  id uuid not null default gen_random_uuid(),
  minuta_id uuid not null,
  nombre text not null,
  path text not null,
  tipo text not null,
  bytes integer not null,
  subido_por text,
  subido_en timestamp with time zone not null default now()
);
create table public.minutas(
  id uuid not null default gen_random_uuid(),
  numero text not null,
  estado text not null default 'borrador'::text,
  lugar text,
  fecha date not null,
  hora_inicio time without time zone,
  objetivo text,
  orden_dia jsonb not null default '[]'::jsonb,
  participantes jsonb not null default '[]'::jsonb,
  acuerdos jsonb not null default '[]'::jsonb,
  otros_asuntos text,
  proxima_fecha date,
  proximos_puntos jsonb not null default '[]'::jsonb,
  avances jsonb not null default '[]'::jsonb,
  observaciones text,
  anexar_adjuntos_pdf boolean not null default false,
  busq text,
  creada_por text,
  creada_en timestamp with time zone not null default now(),
  modificada_por text,
  modificada_en timestamp with time zone,
  origen text not null default 'sistema'::text
);
create table public.nomina_periodos(
  id uuid not null default gen_random_uuid(),
  codigo text not null,
  tipo text not null default 'quincena'::text,
  periodo_desde date,
  periodo_hasta date,
  dias_base integer not null default 15,
  tasa_bcv numeric,
  estado text not null default 'cargada'::text,
  total_usd numeric not null default 0,
  notas text,
  creada_por text,
  actor_name text,
  created_at timestamp with time zone not null default now(),
  empresa text not null default 'SD'::text,
  nombre text,
  sueldo_pct numeric not null default 20,
  eliminado_en timestamp with time zone,
  eliminado_por text,
  eliminado_por_nombre text,
  eliminado_motivo text,
  tasa_brl numeric,
  tasa_brl_fecha date
);
create table public.nomina_renglones(
  id uuid not null default gen_random_uuid(),
  periodo_id uuid not null,
  personal_id uuid,
  nombre text not null,
  cargo text,
  departamento text,
  sueldo_base_mensual numeric not null default 0,
  dias_trabajados numeric not null default 15,
  salario_bruto numeric not null default 0,
  asignaciones numeric not null default 0,
  deduc_anticipos numeric not null default 0,
  deduc_prestamos numeric not null default 0,
  deduc_ivss numeric not null default 0,
  deduc_faov numeric not null default 0,
  deducciones jsonb not null default '[]'::jsonb,
  neto_usd numeric not null default 0,
  estado text not null default 'por_pagar'::text,
  pagada_por text,
  pagada_en timestamp with time zone,
  caja_id uuid,
  caja_mov_id uuid,
  monto_pagado numeric,
  moneda_pago text,
  tasa_pago numeric,
  seriales_billetes text[],
  comprobante_path text,
  comprobante_nombre text,
  created_at timestamp with time zone not null default now(),
  sueldo_pct numeric not null default 20,
  dias_descanso numeric not null default 0,
  tasa_bs numeric,
  sueldo_quincena_usd numeric not null default 0,
  bono_quincena_usd numeric not null default 0,
  sueldo_quincena_bs numeric not null default 0
);
create table public.personal(
  id uuid not null default gen_random_uuid(),
  nombre text not null,
  apellido text not null default ''::text,
  cedula text,
  cargo text,
  departamento text,
  sueldo_base numeric not null default 0,
  activo boolean not null default true,
  created_at timestamp with time zone not null default now(),
  created_by text,
  fecha_ingreso date,
  datos_pago jsonb,
  telefono text,
  contacto_emergencia text,
  telefono_emergencia text,
  foto_path text,
  rif text,
  empresa text not null default 'SD'::text,
  ficha_nro text,
  fecha_nacimiento date,
  genero text,
  estado_civil text,
  grupo_sanguineo text,
  nacionalidad text,
  direccion text,
  contacto_emergencia_parentesco text,
  foto_encuadre jsonb,
  correo text,
  tiene_alergias boolean,
  alergias_detalle text,
  tiene_enfermedad boolean,
  enfermedad_detalle text,
  grado_instruccion text,
  titulo_obtenido text,
  trabajo_anterior_empresa text,
  trabajo_anterior_cargo text,
  trabajo_anterior_duracion text,
  trabajo_anterior_sueldo numeric,
  carnet_vence date,
  carnet_token uuid not null default gen_random_uuid()
);
create table public.personal_cargos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  cargo_anterior text,
  cargo_nuevo text,
  departamento_anterior text,
  departamento_nuevo text,
  fecha date not null default CURRENT_DATE,
  motivo text not null,
  nota text,
  created_at timestamp with time zone not null default now(),
  created_by text,
  actor_name text
);
create table public.personal_documentos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  tipo text not null,
  path text not null,
  nombre text not null,
  mime text,
  tamano bigint,
  created_at timestamp with time zone not null default now(),
  created_by text
);
create table public.personal_familiares(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  nombre text not null,
  parentesco text not null,
  fecha_nacimiento date,
  cedula text,
  genero text,
  estudia boolean not null default false,
  discapacidad boolean not null default false,
  observacion text,
  created_at timestamp with time zone not null default now(),
  created_by text
);
create table public.personal_sueldos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  sueldo_anterior numeric(14,2),
  sueldo_nuevo numeric(14,2) not null,
  motivo text not null,
  nota text,
  fecha date not null default CURRENT_DATE,
  created_at timestamp with time zone not null default now(),
  created_by text,
  historico boolean not null default false
);
create table public.rrhh_descansos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  desde date not null,
  hasta date not null,
  origen text not null default 'manual'::text,
  nota text,
  created_at timestamp with time zone not null default now(),
  created_by text,
  actor_name text,
  updated_at timestamp with time zone not null default now()
);
create table public.rrhh_descansos_config(
  empresa text not null,
  dias_trabajo integer not null default 21,
  dias_descanso integer not null default 7,
  max_simultaneos integer not null default 4,
  updated_at timestamp with time zone not null default now(),
  updated_by text,
  seleccion_plan jsonb not null default '[]'::jsonb,
  seleccion_plan_en timestamp with time zone,
  seleccion_plan_por text
);
create table public.rrhh_empresas(
  clave text not null,
  nombre text not null,
  rif text,
  domicilio text,
  ciudad text,
  email text,
  whatsapp text,
  logo_path text,
  icono text not null default '🏢'::text,
  activa boolean not null default true,
  orden integer not null default 0,
  created_by text,
  created_at timestamp with time zone not null default now(),
  updated_by text,
  updated_at timestamp with time zone not null default now(),
  moneda_pago text not null default 'USD'::text
);
create table public.rrhh_eventos(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  tipo text not null,
  fecha_desde date,
  fecha_hasta date,
  dias numeric,
  monto numeric,
  descripcion text,
  estado text not null default 'registrado'::text,
  procesada boolean not null default false,
  nomina_renglon_id uuid,
  creado_por text,
  actor_name text,
  created_at timestamp with time zone not null default now(),
  control_permiso jsonb
);
create table public.rrhh_tabulador(
  id uuid not null default gen_random_uuid(),
  empresa text not null default 'SD'::text,
  cargo text not null,
  monto numeric(12,2) not null,
  nota text,
  created_at timestamp with time zone not null default now(),
  created_by text,
  updated_at timestamp with time zone not null default now(),
  updated_by text
);
create table public.rrhh_tabulador_historial(
  id uuid not null default gen_random_uuid(),
  tabulador_id uuid,
  empresa text not null,
  cargo text not null,
  cargo_anterior text,
  accion text not null,
  monto_anterior numeric(12,2),
  monto_nuevo numeric(12,2),
  motivo text,
  created_at timestamp with time zone not null default now(),
  created_by text
);
create table public.rrhh_transferencias_empresa(
  id uuid not null default gen_random_uuid(),
  personal_id uuid not null,
  desde text not null,
  hacia text not null,
  fecha date not null default CURRENT_DATE,
  ficha_anterior text,
  ficha_nueva text,
  motivo text,
  actor text,
  actor_name text,
  created_at timestamp with time zone not null default now()
);
CREATE OR REPLACE FUNCTION public.anticipos_recalcular(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
declare
  v_total numeric; v_pagado numeric; v_saldo numeric;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  select monto_total into v_total from public.anticipos_prestamos where id = p_id for update;
  if v_total is null then return; end if;
  select coalesce(sum(monto), 0) into v_pagado from public.anticipos_pagos where anticipo_id = p_id;
  if round(v_pagado, 2) > round(v_total, 2) + 0.005 then
    raise exception 'Los abonos (% $) superan el total del préstamo (% $).', round(v_pagado, 2), round(v_total, 2)
      using errcode = 'check_violation';
  end if;
  v_saldo := greatest(0, round(v_total - v_pagado, 2));
  update public.anticipos_prestamos
     set saldo = v_saldo, estado = case when v_saldo <= 0 then 'saldado' else 'activo' end
   where id = p_id and (saldo is distinct from v_saldo or estado is distinct from case when v_saldo <= 0 then 'saldado' else 'activo' end);
end $function$
;
alter function public.anticipos_recalcular set search_path=pg_catalog,public,pg_temp;
revoke all on function public.anticipos_recalcular from public,anon,authenticated;
grant execute on function public.anticipos_recalcular to authenticated;
CREATE OR REPLACE FUNCTION public.personal_es_cargo_chofer(p_cargo text, p_departamento text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select translate(lower(coalesce(p_cargo, '') || ' ' || coalesce(p_departamento, '')),
                   'áéíóúüàèìòùñ', 'aeiouuaeioun')
         ~ '(chofer|conductor|transpor|gandol|camioner|motoriz|volquet)';
$function$
;
alter function public.personal_es_cargo_chofer set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_es_cargo_chofer from public,anon,authenticated;
grant execute on function public.personal_es_cargo_chofer to authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_cargo_clave(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select upper(translate(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g'),
                         'ÁÉÍÓÚÜáéíóúü', 'AEIOUUaeiouu'));
$function$
;
alter function public.rrhh_cargo_clave set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_cargo_clave from public,anon,authenticated;
grant execute on function public.rrhh_cargo_clave to authenticated;
CREATE OR REPLACE FUNCTION public.anticipos_cargar_historico(p_personal_id uuid, p_tipo text, p_fecha date, p_monto_total numeric, p_abonado numeric, p_fecha_abono date, p_motivo text, p_cuota numeric, p_actor text, p_actor_name text)
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
declare v_id uuid;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if p_tipo not in ('anticipo', 'prestamo') then
    raise exception 'Tipo inválido.' using errcode = 'check_violation';
  end if;
  if coalesce(p_abonado, 0) < 0 then
    raise exception 'Lo abonado no puede ser negativo.' using errcode = 'check_violation';
  end if;
  if round(coalesce(p_abonado, 0), 2) > round(p_monto_total, 2) then
    raise exception 'Lo abonado (% $) no puede superar el total (% $).', round(p_abonado, 2), round(p_monto_total, 2)
      using errcode = 'check_violation';
  end if;
  insert into public.anticipos_prestamos (personal_id, tipo, fecha, monto_total, saldo, cuota_sugerida, motivo, historico, creado_por, actor_name)
  values (p_personal_id, p_tipo, coalesce(p_fecha, current_date), p_monto_total, p_monto_total,
          case when p_cuota is null then null else round(p_cuota, 2) end,
          nullif(btrim(coalesce(p_motivo, '')), ''), true, p_actor, p_actor_name)
  returning id into v_id;
  if coalesce(p_abonado, 0) > 0 then
    insert into public.anticipos_pagos (anticipo_id, fecha, monto, origen, nota, created_by, actor_name)
    values (v_id, coalesce(p_fecha_abono, p_fecha, current_date), round(p_abonado, 2), 'historico',
            'Abonado antes de cargar el préstamo en el sistema', p_actor, p_actor_name);
  end if;
  return v_id;
end $function$
;
alter function public.anticipos_cargar_historico set search_path=pg_catalog,public,pg_temp;
revoke all on function public.anticipos_cargar_historico from public,anon,authenticated;
grant execute on function public.anticipos_cargar_historico to authenticated;
CREATE OR REPLACE FUNCTION public.anticipos_pagos_recalcular()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  if tg_op = 'DELETE' then
    perform public.anticipos_recalcular(old.anticipo_id);
    return old;
  end if;
  if tg_op = 'UPDATE' and old.anticipo_id <> new.anticipo_id then
    perform public.anticipos_recalcular(old.anticipo_id);
  end if;
  perform public.anticipos_recalcular(new.anticipo_id);
  return new;
end $function$
;
alter function public.anticipos_pagos_recalcular set search_path=pg_catalog,public,pg_temp;
revoke all on function public.anticipos_pagos_recalcular from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.anticipos_saldo_inicial()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.monto_total := round(new.monto_total, 2);
  if new.monto_total <= 0 then
    raise exception 'El monto debe ser mayor que 0.' using errcode = 'check_violation';
  end if;
  new.saldo := new.monto_total;
  new.estado := 'activo';
  return new;
end $function$
;
alter function public.anticipos_saldo_inicial set search_path=pg_catalog,public,pg_temp;
revoke all on function public.anticipos_saldo_inicial from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.anticipos_total_cambiado()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
declare v_pagado numeric; v_saldo numeric;
begin
  new.monto_total := round(new.monto_total, 2);
  if new.monto_total <= 0 then
    raise exception 'El monto debe ser mayor que 0.' using errcode = 'check_violation';
  end if;
  select coalesce(sum(monto), 0) into v_pagado from public.anticipos_pagos where anticipo_id = new.id;
  if round(v_pagado, 2) > new.monto_total + 0.005 then
    raise exception 'El total (% $) no puede ser menor que lo ya abonado (% $).', new.monto_total, round(v_pagado, 2)
      using errcode = 'check_violation';
  end if;
  v_saldo := greatest(0, round(new.monto_total - v_pagado, 2));
  new.saldo := v_saldo;
  new.estado := case when v_saldo <= 0 then 'saldado' else 'activo' end;
  return new;
end $function$
;
alter function public.anticipos_total_cambiado set search_path=pg_catalog,public,pg_temp;
revoke all on function public.anticipos_total_cambiado from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.aplicar_tabulador(p_empresa text, p_personal_ids uuid[], p_fecha date DEFAULT NULL::date, p_motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r record;
  v_out jsonb := '[]'::jsonb;
  v_motivo text := coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), 'Tabulador por cargo');
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if not (public.sd_fiscal_admin() or public.sd_fiscal_permiso('editar','rrhh')) then
    raise exception 'No tienes permiso para aplicar el tabulador de sueldos.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.rrhh_empresas e where e.clave = p_empresa) then
    raise exception 'La nómina no existe.' using errcode = '23514';
  end if;
  if p_personal_ids is null or cardinality(p_personal_ids) = 0 then
    return v_out;
  end if;

  for r in
    select p.id, p.sueldo_base, t.monto, t.cargo as t_cargo
      from public.personal p
      join public.rrhh_tabulador t
        on t.empresa = p.empresa
       and public.rrhh_cargo_clave(t.cargo) = public.rrhh_cargo_clave(p.cargo)
     where p.empresa = p_empresa
       and p.activo
       and p.id = any(p_personal_ids)
       and round(coalesce(p.sueldo_base, 0), 2) <> round(t.monto, 2)
     order by p.id
       for update of p
  loop
    perform set_config('gt.sueldo_rpc', '1', true);
    update public.personal set sueldo_base = round(r.monto, 2) where id = r.id;
    perform set_config('gt.sueldo_rpc', '', true);

    insert into public.personal_sueldos (personal_id, sueldo_anterior, sueldo_nuevo, motivo, nota, fecha, created_by)
    values (r.id, round(coalesce(r.sueldo_base, 0), 2), round(r.monto, 2), v_motivo,
            format('Tabulador del cargo %s: %s USD', r.t_cargo, to_char(round(r.monto, 2), 'FM999G999G990D00')),
            coalesce(p_fecha, current_date), auth.jwt() ->> 'email');

    v_out := v_out || jsonb_build_object(
      'personal_id', r.id,
      'sueldo_anterior', round(coalesce(r.sueldo_base, 0), 2),
      'sueldo_nuevo', round(r.monto, 2));
  end loop;
  return v_out;
end $function$
;
alter function public.aplicar_tabulador set search_path=pg_catalog,public,pg_temp;
revoke all on function public.aplicar_tabulador from public,anon,authenticated;
grant execute on function public.aplicar_tabulador to authenticated;
CREATE OR REPLACE FUNCTION public.cambiar_cargo(p_personal_id uuid, p_cargo_nuevo text, p_motivo text, p_fecha date DEFAULT NULL::date, p_departamento_nuevo text DEFAULT NULL::text, p_nota text DEFAULT NULL::text, p_actor_name text DEFAULT NULL::text)
 RETURNS personal_cargos
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_cargo text;
  v_depto text;
  v_cargo_n text := upper(nullif(btrim(coalesce(p_cargo_nuevo, '')), ''));
  v_depto_n text;
  v_fila public.personal_cargos;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'Indica el motivo del cambio de cargo.' using errcode = '23514';
  end if;
  if v_cargo_n is null then
    raise exception 'Indica el cargo nuevo.' using errcode = '23514';
  end if;
  if p_fecha is not null and p_fecha > current_date + 31 then
    raise exception 'La fecha del cambio no puede pasar de un mes adelante.' using errcode = '23514';
  end if;

  select cargo, departamento into v_cargo, v_depto from public.personal where id = p_personal_id for update;
  if not found then
    raise exception 'No se encontró esa persona en el personal.' using errcode = '23503';
  end if;
  v_depto_n := coalesce(nullif(btrim(coalesce(p_departamento_nuevo, '')), ''), v_depto);

  if upper(btrim(coalesce(v_cargo, ''))) = v_cargo_n
     and upper(btrim(coalesce(v_depto, ''))) = upper(btrim(coalesce(v_depto_n, ''))) then
    raise exception 'Es el mismo cargo que ya tiene. No hay cambio que registrar.' using errcode = '23514';
  end if;

  perform set_config('gt.cargo_rpc', '1', true);
  update public.personal set cargo = v_cargo_n, departamento = v_depto_n where id = p_personal_id;
  perform set_config('gt.cargo_rpc', '', true);

  insert into public.personal_cargos (
    personal_id, cargo_anterior, cargo_nuevo, departamento_anterior, departamento_nuevo,
    fecha, motivo, nota, created_by, actor_name
  ) values (
    p_personal_id, nullif(btrim(coalesce(v_cargo, '')), ''), v_cargo_n,
    nullif(btrim(coalesce(v_depto, '')), ''), nullif(btrim(coalesce(v_depto_n, '')), ''),
    coalesce(p_fecha, current_date), btrim(p_motivo), nullif(btrim(coalesce(p_nota, '')), ''),
    auth.jwt() ->> 'email', nullif(btrim(coalesce(p_actor_name, '')), '')
  ) returning * into v_fila;

  return v_fila;
end $function$
;
alter function public.cambiar_cargo set search_path=pg_catalog,public,pg_temp;
revoke all on function public.cambiar_cargo from public,anon,authenticated;
grant execute on function public.cambiar_cargo to authenticated;
CREATE OR REPLACE FUNCTION public.cambiar_sueldo(p_personal_id uuid, p_sueldo_nuevo numeric, p_motivo text, p_fecha date DEFAULT NULL::date, p_nota text DEFAULT NULL::text)
 RETURNS personal_sueldos
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_anterior numeric;
  v_fila public.personal_sueldos;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'Indicá el motivo del cambio de sueldo.' using errcode = '23514';
  end if;
  if p_sueldo_nuevo is null or p_sueldo_nuevo < 0 then
    raise exception 'El sueldo no puede ser negativo.' using errcode = '23514';
  end if;

  -- for update: si dos usuarios cambian el sueldo a la vez, el segundo
  -- espera y registra contra el valor que dejó el primero, no contra el viejo.
  select sueldo_base into v_anterior from public.personal where id = p_personal_id for update;
  if not found then
    raise exception 'No se encontró esa persona en el personal.' using errcode = '23503';
  end if;

  if round(coalesce(v_anterior, 0), 2) = round(p_sueldo_nuevo, 2) then
    raise exception 'El sueldo es el mismo que ya tenía. No hay cambio que registrar.' using errcode = '23514';
  end if;

  -- Bandera para que el disparador de auditoría no registre DOS veces
  -- el mismo cambio: acá abajo se escribe el renglón con su motivo real.
  perform set_config('gt.sueldo_rpc', '1', true);
  update public.personal set sueldo_base = round(p_sueldo_nuevo, 2) where id = p_personal_id;
  perform set_config('gt.sueldo_rpc', '', true);

  insert into public.personal_sueldos (
    personal_id, sueldo_anterior, sueldo_nuevo, motivo, nota, fecha, created_by
  ) values (
    p_personal_id,
    round(coalesce(v_anterior, 0), 2),
    round(p_sueldo_nuevo, 2),
    btrim(p_motivo),
    nullif(btrim(coalesce(p_nota, '')), ''),
    coalesce(p_fecha, current_date),
    auth.jwt() ->> 'email'
  ) returning * into v_fila;

  return v_fila;
end $function$
;
alter function public.cambiar_sueldo set search_path=pg_catalog,public,pg_temp;
revoke all on function public.cambiar_sueldo from public,anon,authenticated;
grant execute on function public.cambiar_sueldo to authenticated;
CREATE OR REPLACE FUNCTION public.cargar_sueldos_historicos(p_filas jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  r record; n integer := 0; i integer := 0;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) = 0 then
    raise exception 'No hay filas para cargar.' using errcode = '23514';
  end if;
  for r in
    select (x->>'personal_id')::uuid pid, (x->>'fecha')::date f, (x->>'sueldo')::numeric s,
           x->>'motivo' m, x->>'nota' nt, coalesce((x->>'fila')::int, 0) fila
      from jsonb_array_elements(p_filas) x
     order by 1, 2
  loop
    i := r.fila;
    begin
      perform public.registrar_sueldo_historico(r.pid, r.f, r.s, r.m, r.nt);
    exception when others then
      raise exception 'Fila %: %', i, sqlerrm using errcode = sqlstate;
    end;
    n := n + 1;
  end loop;
  return n;
end $function$
;
alter function public.cargar_sueldos_historicos set search_path=pg_catalog,public,pg_temp;
revoke all on function public.cargar_sueldos_historicos from public,anon,authenticated;
grant execute on function public.cargar_sueldos_historicos to authenticated;
CREATE OR REPLACE FUNCTION public.carnet_publico(p_token uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  select case
    when p.id is null then null
    when not p.activo then jsonb_build_object('activo', false, 'empresa', p.empresa)
    else jsonb_build_object(
      'activo', true,
      'empresa', p.empresa,
      'nombre', p.nombre, 'apellido', p.apellido, 'cedula', p.cedula,
      'cargo', p.cargo, 'departamento', p.departamento,
      'telefono', p.telefono, 'correo', p.correo,
      'contacto_emergencia', p.contacto_emergencia,
      'contacto_emergencia_parentesco', p.contacto_emergencia_parentesco,
      'telefono_emergencia', p.telefono_emergencia,
            'tiene_alergias', p.tiene_alergias, 'alergias_detalle', p.alergias_detalle,
      'tiene_enfermedad', p.tiene_enfermedad, 'enfermedad_detalle', p.enfermedad_detalle,
      'carnet_vence', p.carnet_vence
    )
  end
  from (select 1) x
  left join public.personal p on p.carnet_token = p_token;
$function$
;
alter function public.carnet_publico set search_path=pg_catalog,public,pg_temp;
revoke all on function public.carnet_publico from public,anon,authenticated;
grant execute on function public.carnet_publico to authenticated;
CREATE OR REPLACE FUNCTION public.next_correlativo(p_clave text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v int;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  insert into sd_correlativos(clave, valor) values (p_clave, 1)
  on conflict (clave) do update set valor = sd_correlativos.valor + 1, updated_at = now()
  returning valor into v;
  return v;
end $function$
;
alter function public.next_correlativo set search_path=pg_catalog,public,pg_temp;
revoke all on function public.next_correlativo from public,anon,authenticated;
grant execute on function public.next_correlativo to authenticated;
CREATE OR REPLACE FUNCTION public.nomina_periodos_reglas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_abierta text;
  v_pagados int;
begin
  if TG_OP = 'INSERT' then
    -- Solo la quincena exige que la anterior esté cerrada. Vacaciones y
    -- liquidaciones son pagos de UNA persona que no dependen de la quincena.
    if coalesce(NEW.tipo, 'quincena') = 'quincena' then
      perform pg_advisory_xact_lock(hashtext('nomina_quincena_' || coalesce(NEW.empresa, 'SD')));
      select codigo into v_abierta from public.nomina_periodos
       where empresa = coalesce(NEW.empresa, 'SD') and tipo = 'quincena'
         and estado <> 'pagada' and eliminado_en is null
       order by created_at limit 1;
      if v_abierta is not null then
        raise exception 'No se puede cargar otra nómina: la % todavía no está cerrada (faltan pagos). Termina de pagarla o elimínala primero.', v_abierta
          using errcode = 'P0001';
      end if;
    end if;
    NEW.eliminado_en := null; NEW.eliminado_por := null; NEW.eliminado_por_nombre := null; NEW.eliminado_motivo := null;
    return NEW;
  end if;

  if TG_OP = 'DELETE' then
    if OLD.estado = 'pagada' then
      raise exception 'La nómina % está cerrada (pagada completa): no se puede eliminar.', OLD.codigo using errcode = 'P0001';
    end if;
    -- Borrado definitivo: solo desde la papelera y solo un administrador.
    -- Excepción: un período recién creado sin renglones (rollback de una carga fallida).
    if OLD.eliminado_en is not null then
      if not exists (select 1 from public.sd_respaldo_nomina where periodo_id = OLD.id and respaldada_por = auth.uid()) then
        raise exception 'Solo un administrador puede vaciar la papelera de nómina.' using errcode = '42501';
      end if;
    elsif exists (select 1 from public.nomina_renglones r where r.periodo_id = OLD.id) then
      raise exception 'La nómina % no se borra directamente: se envía a la papelera con un motivo.', OLD.codigo using errcode = 'P0001';
    end if;
    return OLD;
  end if;

  -- UPDATE
  if OLD.estado = 'pagada' then
    if NEW is distinct from OLD then
      raise exception 'La nómina % está cerrada (pagada completa): no se puede modificar.', OLD.codigo using errcode = 'P0001';
    end if;
    return NEW;
  end if;

  if OLD.eliminado_en is null and NEW.eliminado_en is not null then
    -- A la papelera.
    if nullif(btrim(coalesce(NEW.eliminado_motivo, '')), '') is null then
      raise exception 'Indica el motivo para eliminar la nómina.' using errcode = 'P0001';
    end if;
    select count(*) into v_pagados from public.nomina_renglones r where r.periodo_id = OLD.id and r.estado = 'pagada';
    if v_pagados > 0 then
      raise exception 'No se puede eliminar la nómina %: ya tiene % pago(s) hecho(s).', OLD.codigo, v_pagados using errcode = 'P0001';
    end if;
    NEW.eliminado_en := now();
    NEW.eliminado_motivo := btrim(NEW.eliminado_motivo);
    return NEW;
  end if;

  if OLD.eliminado_en is not null and NEW.eliminado_en is null then
    -- Recuperar.
    if not (public.sd_fiscal_admin() or public.sd_fiscal_permiso('anular','rrhh')) then
      raise exception 'Solo un administrador puede recuperar una nómina de la papelera.' using errcode = '42501';
    end if;
    if OLD.tipo = 'quincena' then
      perform pg_advisory_xact_lock(hashtext('nomina_quincena_' || OLD.empresa));
      select codigo into v_abierta from public.nomina_periodos
       where empresa = OLD.empresa and tipo = 'quincena' and id <> OLD.id
         and estado <> 'pagada' and eliminado_en is null
       order by created_at limit 1;
      if v_abierta is not null then
        raise exception 'No se puede recuperar %: la nómina % está abierta (faltan pagos). Ciérrala primero.', OLD.codigo, v_abierta using errcode = 'P0001';
      end if;
    end if;
    NEW.eliminado_por := null; NEW.eliminado_por_nombre := null; NEW.eliminado_motivo := null;
    return NEW;
  end if;

  if OLD.eliminado_en is not null and NEW is distinct from OLD then
    raise exception 'La nómina % está en la papelera: recupérala antes de cambiarla.', OLD.codigo using errcode = 'P0001';
  end if;
  return NEW;
end $function$
;
alter function public.nomina_periodos_reglas set search_path=pg_catalog,public,pg_temp;
revoke all on function public.nomina_periodos_reglas from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.nomina_renglones_reglas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_per record;
  v_cmp public.nomina_renglones;
  v_desvincula boolean;
  v_pid uuid := case when TG_OP = 'DELETE' then OLD.periodo_id else NEW.periodo_id end;
begin
  select codigo, estado, eliminado_en into v_per from public.nomina_periodos where id = v_pid;
  if not found then
    -- Borrado en cascada del período (vaciar papelera / rollback): ya se validó arriba.
    return case when TG_OP = 'DELETE' then OLD else NEW end;
  end if;

  -- Borrar la ficha de una persona deja su renglón sin `personal_id` (SET NULL de
  -- la FK). No es editar la nómina: el renglón queda igual, solo deja de estar
  -- ligado a alguien que ya no existe. Si además cambió cualquier otra cosa, no.
  v_desvincula := TG_OP = 'UPDATE'
    and OLD.personal_id is not null
    and NEW.personal_id is null;
  if v_desvincula then
    v_cmp := NEW;
    v_cmp.personal_id := OLD.personal_id;
    v_cmp.pagada_en := OLD.pagada_en;
    if v_cmp is distinct from OLD then
      if v_per.eliminado_en is not null then
        raise exception 'La nómina % está en la papelera: no se puede pagar ni modificar.', v_per.codigo using errcode = 'P0001';
      end if;
      raise exception 'La nómina % está cerrada (pagada completa): sus renglones no se pueden modificar.', v_per.codigo using errcode = 'P0001';
    end if;
    return NEW;
  end if;

  if v_per.estado = 'pagada' then
    if TG_OP = 'UPDATE' then
      -- Única excepción: Tesorería corrige la FECHA del pago (editarFechaMovimiento)
      -- y la nómina la acompaña. Ningún monto ni dato cambia.
      v_cmp := NEW;
      v_cmp.pagada_en := OLD.pagada_en;
      if v_cmp is distinct from OLD then
        raise exception 'La nómina % está cerrada (pagada completa): sus renglones no se pueden modificar.', v_per.codigo using errcode = 'P0001';
      end if;
      return NEW;
    end if;
    raise exception 'La nómina % está cerrada (pagada completa): no se le pueden agregar ni quitar renglones.', v_per.codigo using errcode = 'P0001';
  end if;

  if v_per.eliminado_en is not null then
    raise exception 'La nómina % está en la papelera: no se puede pagar ni modificar.', v_per.codigo using errcode = 'P0001';
  end if;

  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $function$
;
alter function public.nomina_renglones_reglas set search_path=pg_catalog,public,pg_temp;
revoke all on function public.nomina_renglones_reglas from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.nomina_vaciar_papelera(p_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
  v_n integer := 0;
begin
 if not coalesce(public.sd_fiscal_permiso('anular','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if not public.sd_fiscal_permiso('anular','rrhh') then
    raise exception 'Tu rol no tiene permiso para vaciar la papelera de RRHH.' using errcode = '42501';
  end if;

  if p_ids is null then
    raise exception 'Indica las nóminas que quieres retirar de la papelera.';
  end if;

  for v_id in
    select p.id from public.nomina_periodos as p
    where p.eliminado_en is not null and p.id = any(p_ids)
    order by p.id for update
  loop
    perform 1 from public.nomina_renglones as r where r.periodo_id = v_id for update;
    if exists (select 1 from public.nomina_periodos as p where p.id = v_id and p.estado = 'pagada')
      or exists (
        select 1 from public.nomina_renglones as r where r.periodo_id = v_id
          and (r.estado = 'pagada' or r.pagada_en is not null or r.caja_mov_id is not null or r.comprobante_path is not null
            or exists (select 1 from public.movimientos_caja as m where m.ref_nomina_renglon_id = r.id)
            or exists (select 1 from public.anticipos_pagos as a where a.renglon_id = r.id))
      )
    then
      raise exception 'La selección contiene una nómina con pagos, anticipos o comprobantes. Recupérala para revisar su historial.';
    end if;

    insert into public.sd_respaldo_nomina (periodo_id, respaldada_por, periodo, renglones)
    select p.id, auth.uid(), to_jsonb(p),
      coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from public.nomina_renglones as r where r.periodo_id = p.id), '[]'::jsonb)
    from public.nomina_periodos as p where p.id = v_id;

    delete from public.nomina_periodos where id = v_id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$function$
;
alter function public.nomina_vaciar_papelera set search_path=pg_catalog,public,pg_temp;
revoke all on function public.nomina_vaciar_papelera from public,anon,authenticated;
grant execute on function public.nomina_vaciar_papelera to authenticated;
CREATE OR REPLACE FUNCTION public.personal_asigna_ficha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  siguiente integer;
begin
  if new.ficha_nro is not null and btrim(new.ficha_nro) <> '' then
    new.ficha_nro := upper(regexp_replace(new.ficha_nro, '\s+', '', 'g'));
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('personal_ficha_' || coalesce(new.empresa, 'SD')));
  select coalesce(max(ficha_nro::integer), 0) + 1
    into siguiente
    from public.personal
   where empresa = coalesce(new.empresa, 'SD')
     and ficha_nro ~ '^[0-9]+$';

  -- lpad a 3 para que el automático también cumpla el mínimo.
  new.ficha_nro := lpad(siguiente::text, 3, '0');
  return new;
end $function$
;
alter function public.personal_asigna_ficha set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_asigna_ficha from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_cargo_auditoria()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(current_setting('gt.cargo_rpc', true), '') = '1' then
    return null;
  end if;
  insert into public.personal_cargos (personal_id, cargo_anterior, cargo_nuevo, departamento_anterior, departamento_nuevo, motivo, fecha, created_by)
  values (new.id, nullif(btrim(coalesce(old.cargo, '')), ''), nullif(btrim(coalesce(new.cargo, '')), ''),
          nullif(btrim(coalesce(old.departamento, '')), ''), nullif(btrim(coalesce(new.departamento, '')), ''),
          'Cambio sin motivo registrado (se guardó por otra vía)', current_date, auth.jwt() ->> 'email');
  return null;
end $function$
;
alter function public.personal_cargo_auditoria set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_cargo_auditoria from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_ficha_al_editar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  -- Igual que en el alta: sin espacios y en mayúsculas.
  if new.ficha_nro is not null then
    new.ficha_nro := nullif(upper(regexp_replace(new.ficha_nro, '\s+', '', 'g')), '');
  end if;
  if new.ficha_nro is null and old.ficha_nro is not null and btrim(old.ficha_nro) <> '' then
    raise exception using
      errcode = 'check_violation',
      message = format('El número de ficha no puede quedar vacío (es %s).', old.ficha_nro),
      hint = 'Se puede cambiar por otro número, pero no borrar.';
  end if;
  return new;
end $function$
;
alter function public.personal_ficha_al_editar set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_ficha_al_editar from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_normaliza_correo()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.correo := nullif(btrim(lower(coalesce(new.correo, ''))), '');
  return new;
end;
$function$
;
alter function public.personal_normaliza_correo set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_normaliza_correo from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_normaliza_salud()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.alergias_detalle := nullif(btrim(coalesce(new.alergias_detalle, '')), '');
  new.enfermedad_detalle := nullif(btrim(coalesce(new.enfermedad_detalle, '')), '');
  if new.tiene_alergias is not true then new.alergias_detalle := null; end if;
  if new.tiene_enfermedad is not true then new.enfermedad_detalle := null; end if;
  return new;
end;
$function$
;
alter function public.personal_normaliza_salud set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_normaliza_salud from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_resumen_borrado(p_id uuid)
 RETURNS TABLE(documentos integer, familiares integer, sueldos integer, eventos integer, anticipos integer, renglones_nomina integer)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select
    (select count(*) from personal_documentos   where personal_id = p_id)::int,
    (select count(*) from personal_familiares   where personal_id = p_id)::int,
    (select count(*) from personal_sueldos      where personal_id = p_id)::int,
    (select count(*) from rrhh_eventos          where personal_id = p_id)::int,
    (select count(*) from anticipos_prestamos   where personal_id = p_id)::int,
    (select count(*) from nomina_renglones      where personal_id = p_id)::int;
$function$
;
alter function public.personal_resumen_borrado set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_resumen_borrado from public,anon,authenticated;
grant execute on function public.personal_resumen_borrado to authenticated;
CREATE OR REPLACE FUNCTION public.personal_sincroniza_conductor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_actor text := nullif(coalesce(auth.jwt() ->> 'email', ''), '');
begin
  if tg_op = 'UPDATE' and new.activo is distinct from old.activo then
    update public.sd_conductores
       set activo = new.activo
     where personal_id = new.id
       and activo is distinct from new.activo;
  end if;

  if new.activo and public.personal_es_cargo_chofer(new.cargo, new.departamento) then
    insert into public.sd_conductores (personal_id, tarifa_viaje_usd, activo, created_by, observaciones)
    values (new.id, 0, true, v_actor, 'Expediente creado automáticamente desde RRHH por cargo de chofer/conductor.')
    on conflict (personal_id) do nothing;
  end if;

  return null;
end;
$function$
;
alter function public.personal_sincroniza_conductor set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_sincroniza_conductor from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_sueldo_auditoria()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(current_setting('gt.sueldo_rpc', true), '') = '1' then
    return null;  -- lo está registrando cambiar_sueldo(), con su motivo
  end if;
  insert into public.personal_sueldos (personal_id, sueldo_anterior, sueldo_nuevo, motivo, fecha, created_by)
  values (new.id, old.sueldo_base, round(new.sueldo_base, 2),
          'Cambio sin motivo registrado (se guardó por otra vía)', current_date, auth.jwt() ->> 'email');
  return null;
end $function$
;
alter function public.personal_sueldo_auditoria set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_sueldo_auditoria from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.personal_sueldo_inicial()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(new.sueldo_base, 0) > 0 then
    insert into public.personal_sueldos (personal_id, sueldo_anterior, sueldo_nuevo, motivo, fecha, created_by)
    values (new.id, null, round(new.sueldo_base, 2), 'Sueldo inicial (alta del trabajador)',
            coalesce(new.fecha_ingreso, current_date), coalesce(new.created_by, auth.jwt() ->> 'email'));
  end if;
  return null;
end $function$
;
alter function public.personal_sueldo_inicial set search_path=pg_catalog,public,pg_temp;
revoke all on function public.personal_sueldo_inicial from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.registrar_sueldo_historico(p_personal_id uuid, p_fecha date, p_sueldo numeric, p_motivo text, p_nota text DEFAULT NULL::text)
 RETURNS personal_sueldos
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_tope date;
  v_anterior numeric;
  v_fila public.personal_sueldos;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if not (is_admin() or puede('rrhh')) then
    raise exception 'No tienes permiso para cargar sueldos en RRHH.' using errcode = '42501';
  end if;
  if p_fecha is null then
    raise exception 'Indica desde qué fecha regía ese sueldo.' using errcode = '23514';
  end if;
  if p_fecha > current_date then
    raise exception 'Un sueldo histórico no puede tener fecha futura (%).', to_char(p_fecha, 'DD/MM/YYYY') using errcode = '23514';
  end if;
  if p_sueldo is null or p_sueldo < 0 then
    raise exception 'El sueldo no puede ser negativo.' using errcode = '23514';
  end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'Indica el motivo del sueldo histórico.' using errcode = '23514';
  end if;
  perform 1 from public.personal where id = p_personal_id;
  if not found then
    raise exception 'No se encontró esa persona en el personal.' using errcode = '23503';
  end if;

  -- Un histórico va ANTES del sueldo vigente: el vigente es el último renglón
  -- que no es histórico. Así cargar el pasado nunca cambia lo que hoy se paga.
  select max(fecha) into v_tope from public.personal_sueldos
   where personal_id = p_personal_id and not historico;
  if v_tope is not null and p_fecha >= v_tope then
    raise exception 'La fecha % no es anterior al sueldo vigente (desde %). Para un cambio de hoy en adelante usa «Cambiar sueldo».',
      to_char(p_fecha, 'DD/MM/YYYY'), to_char(v_tope, 'DD/MM/YYYY') using errcode = '23514';
  end if;
  perform 1 from public.personal_sueldos where personal_id = p_personal_id and fecha = p_fecha;
  if found then
    raise exception 'Ya hay un sueldo registrado con fecha %.', to_char(p_fecha, 'DD/MM/YYYY') using errcode = '23505';
  end if;

  select sueldo_nuevo into v_anterior from public.personal_sueldos
   where personal_id = p_personal_id and fecha < p_fecha
   order by fecha desc, created_at desc limit 1;

  insert into public.personal_sueldos (personal_id, sueldo_anterior, sueldo_nuevo, motivo, nota, fecha, created_by, historico)
  values (p_personal_id, round(v_anterior, 2), round(p_sueldo, 2), btrim(p_motivo),
          nullif(btrim(coalesce(p_nota, '')), ''), p_fecha, auth.jwt() ->> 'email', true)
  returning * into v_fila;
  return v_fila;
end $function$
;
alter function public.registrar_sueldo_historico set search_path=pg_catalog,public,pg_temp;
revoke all on function public.registrar_sueldo_historico from public,anon,authenticated;
grant execute on function public.registrar_sueldo_historico to authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_descansos_aplicar_plan(p_personal_ids uuid[], p_desde date, p_filas jsonb, p_actor text, p_actor_name text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare n int;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if not ((select is_admin()) or (select puede('rrhh'))) then
    raise exception 'Sin permiso para modificar descansos' using errcode = 'insufficient_privilege';
  end if;
  delete from public.rrhh_descansos
   where personal_id = any(p_personal_ids) and origen = 'plan' and desde >= p_desde;
  insert into public.rrhh_descansos (personal_id, desde, hasta, origen, created_by, actor_name)
  select (f->>'personal_id')::uuid, (f->>'desde')::date, (f->>'hasta')::date, 'plan', p_actor, p_actor_name
    from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) f;
  get diagnostics n = row_count;
  return n;
end $function$
;
alter function public.rrhh_descansos_aplicar_plan set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_descansos_aplicar_plan from public,anon,authenticated;
grant execute on function public.rrhh_descansos_aplicar_plan to authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_descansos_sin_solape()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  new.updated_at := now();
  if exists (
    select 1 from public.rrhh_descansos d
     where d.personal_id = new.personal_id and d.id <> new.id
       and d.desde <= new.hasta and new.desde <= d.hasta
  ) then
    raise exception 'Este trabajador ya tiene un descanso que se cruza con esas fechas'
      using errcode = 'check_violation';
  end if;
  return new;
end $function$
;
alter function public.rrhh_descansos_sin_solape set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_descansos_sin_solape from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_tabulador_antes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  new.cargo := upper(regexp_replace(btrim(coalesce(new.cargo, '')), '\s+', ' ', 'g'));
  new.monto := round(new.monto, 2);
  new.nota := nullif(btrim(coalesce(new.nota, '')), '');
  if TG_OP = 'INSERT' then
    new.created_by := coalesce(new.created_by, auth.jwt() ->> 'email');
  end if;
  new.updated_at := now();
  new.updated_by := auth.jwt() ->> 'email';
  return new;
end $function$
;
alter function public.rrhh_tabulador_antes set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_tabulador_antes from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_tabulador_historial_fn()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_motivo text := nullif(btrim(coalesce(current_setting('gt.tabulador_motivo', true), '')), '');
  v_quien text := auth.jwt() ->> 'email';
begin
  if TG_OP = 'INSERT' then
    insert into public.rrhh_tabulador_historial
      (tabulador_id, empresa, cargo, accion, monto_anterior, monto_nuevo, motivo, created_by)
    values (new.id, new.empresa, new.cargo, 'alta', null, new.monto, v_motivo, v_quien);
  elsif TG_OP = 'UPDATE' then
    if new.monto is not distinct from old.monto
       and new.cargo is not distinct from old.cargo
       and new.empresa is not distinct from old.empresa then
      return null;
    end if;
    insert into public.rrhh_tabulador_historial
      (tabulador_id, empresa, cargo, cargo_anterior, accion, monto_anterior, monto_nuevo, motivo, created_by)
    values (new.id, new.empresa, new.cargo,
            case when old.cargo is distinct from new.cargo then old.cargo end,
            'cambio', old.monto, new.monto, v_motivo, v_quien);
  else
    insert into public.rrhh_tabulador_historial
      (tabulador_id, empresa, cargo, accion, monto_anterior, monto_nuevo, motivo, created_by)
    values (old.id, old.empresa, old.cargo, 'baja', old.monto, null, v_motivo, v_quien);
  end if;
  return null;
end $function$
;
alter function public.rrhh_tabulador_historial_fn set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_tabulador_historial_fn from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.rrhh_transferir_empresa(p_personal_id uuid, p_empresa text, p_fecha date DEFAULT NULL::date, p_ficha_nro text DEFAULT NULL::text, p_motivo text DEFAULT NULL::text, p_actor_name text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_p record;
  v_ficha text;
  v_actor text := coalesce(auth.jwt() ->> 'email', 'sistema');
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if not (public.sd_fiscal_admin() or public.sd_fiscal_permiso('editar','rrhh')) then
    raise exception 'No tienes permiso para transferir personal entre empresas.' using errcode = '42501';
  end if;
  select id, empresa, ficha_nro, nombre, apellido into v_p from public.personal where id = p_personal_id for update;
  if not found then raise exception 'La persona no existe.' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.rrhh_empresas where clave = p_empresa and activa) then
    raise exception 'La empresa de destino no existe o está inactiva.' using errcode = '23514';
  end if;
  if v_p.empresa = p_empresa then
    raise exception 'La persona ya está en esa empresa.' using errcode = '23514';
  end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'Escribe el motivo de la transferencia.' using errcode = '23514';
  end if;
  v_ficha := nullif(btrim(coalesce(p_ficha_nro, v_p.ficha_nro, '')), '');
  if v_ficha is not null and exists (
    select 1 from public.personal x where x.empresa = p_empresa and x.id <> v_p.id and x.ficha_nro is not null
      and (case when x.ficha_nro ~ '^[0-9]+$' then ltrim(x.ficha_nro, '0') else x.ficha_nro end)
        = (case when v_ficha ~ '^[0-9]+$' then ltrim(v_ficha, '0') else v_ficha end)
  ) then
    raise exception 'La ficha % ya está usada en la nómina %. Indica otro número de ficha.', v_ficha, p_empresa using errcode = '23505';
  end if;
  update public.personal set empresa = p_empresa, ficha_nro = v_ficha where id = v_p.id;
  insert into public.rrhh_transferencias_empresa(personal_id, desde, hacia, fecha, ficha_anterior, ficha_nueva, motivo, actor, actor_name)
  values (v_p.id, v_p.empresa, p_empresa, coalesce(p_fecha, current_date), v_p.ficha_nro, v_ficha, btrim(p_motivo), v_actor, p_actor_name);
  return jsonb_build_object('desde', v_p.empresa, 'hacia', p_empresa, 'ficha', v_ficha);
end $function$
;
alter function public.rrhh_transferir_empresa set search_path=pg_catalog,public,pg_temp;
revoke all on function public.rrhh_transferir_empresa from public,anon,authenticated;
grant execute on function public.rrhh_transferir_empresa to authenticated;
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin new.updated_at = now(); return new; end;
$function$
;
alter function public.set_updated_at set search_path=pg_catalog,public,pg_temp;
revoke all on function public.set_updated_at from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.tabulador_borrar(p_id uuid, p_motivo text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
 if not coalesce(public.sd_fiscal_permiso('anular','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  perform set_config('gt.tabulador_motivo', coalesce(p_motivo, ''), true);
  delete from public.rrhh_tabulador where id = p_id;
  get diagnostics v_n = row_count;
  perform set_config('gt.tabulador_motivo', '', true);
  if v_n = 0 then
    raise exception 'No se encontró ese cargo en el tabulador (o no tienes permiso).' using errcode = '23503';
  end if;
end $function$
;
alter function public.tabulador_borrar set search_path=pg_catalog,public,pg_temp;
revoke all on function public.tabulador_borrar from public,anon,authenticated;
grant execute on function public.tabulador_borrar to authenticated;
CREATE OR REPLACE FUNCTION public.tabulador_guardar(p_id uuid, p_empresa text, p_cargo text, p_monto numeric, p_motivo text DEFAULT NULL::text, p_nota text DEFAULT NULL::text)
 RETURNS rrhh_tabulador
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare v_fila public.rrhh_tabulador;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if coalesce(btrim(p_cargo), '') = '' then
    raise exception 'Escribe el cargo.' using errcode = '23514';
  end if;
  if p_monto is null or p_monto < 0 then
    raise exception 'El monto del cargo no puede quedar vacío ni ser negativo.' using errcode = '23514';
  end if;
  if not exists (select 1 from public.rrhh_empresas e where e.clave = p_empresa) then
    raise exception 'La nómina no existe.' using errcode = '23514';
  end if;
  perform set_config('gt.tabulador_motivo', coalesce(p_motivo, ''), true);
  begin
    if p_id is null then
      insert into public.rrhh_tabulador (empresa, cargo, monto, nota)
      values (p_empresa, p_cargo, p_monto, p_nota) returning * into v_fila;
    else
      update public.rrhh_tabulador
         set cargo = p_cargo, monto = p_monto, nota = p_nota
       where id = p_id and empresa = p_empresa
      returning * into v_fila;
      if v_fila.id is null then
        raise exception 'No se encontró ese cargo en el tabulador (o no tienes permiso).' using errcode = '23503';
      end if;
    end if;
  exception when unique_violation then
    raise exception 'Ese cargo ya está en el tabulador de esta nómina.' using errcode = '23505';
  end;
  perform set_config('gt.tabulador_motivo', '', true);
  return v_fila;
end $function$
;
alter function public.tabulador_guardar set search_path=pg_catalog,public,pg_temp;
revoke all on function public.tabulador_guardar from public,anon,authenticated;
grant execute on function public.tabulador_guardar to authenticated;
CREATE OR REPLACE FUNCTION public.tabulador_guardar_lote(p_empresa text, p_filas jsonb, p_motivo text DEFAULT NULL::text)
 RETURNS SETOF rrhh_tabulador
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  r jsonb;
  v_actual public.rrhh_tabulador;
  v_id uuid;
  v_cargo text;
  v_monto numeric;
  v_nota text;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh'),false) then raise exception 'Sin permisos de RRHH'; end if;
  if jsonb_typeof(p_filas) is distinct from 'array' or jsonb_array_length(p_filas) = 0 then
    raise exception 'No hay cargos para guardar.' using errcode = '23514';
  end if;
  for r in select * from jsonb_array_elements(p_filas) loop
    v_id := nullif(r->>'id', '')::uuid;
    v_cargo := upper(regexp_replace(btrim(coalesce(r->>'cargo', '')), '\s+', ' ', 'g'));
    v_monto := round((r->>'monto')::numeric, 2);
    v_nota := nullif(btrim(coalesce(r->>'nota', '')), '');
    if v_id is not null then
      select * into v_actual from public.rrhh_tabulador where id = v_id and empresa = p_empresa;
      -- Sin cambios: no se escribe (no ensucia el historial).
      if v_actual.id is not null and v_actual.cargo = v_cargo and v_actual.monto = v_monto
         and coalesce(v_actual.nota, '') = coalesce(v_nota, '') then
        return next v_actual;
        continue;
      end if;
    end if;
    return next public.tabulador_guardar(v_id, p_empresa, v_cargo, v_monto, p_motivo, v_nota);
  end loop;
end $function$
;
alter function public.tabulador_guardar_lote set search_path=pg_catalog,public,pg_temp;
revoke all on function public.tabulador_guardar_lote from public,anon,authenticated;
grant execute on function public.tabulador_guardar_lote to authenticated;
alter table anticipos_pagos add constraint anticipos_pagos_monto_check CHECK ((monto > (0)::numeric));
alter table anticipos_pagos add constraint anticipos_pagos_origen_check CHECK ((origen = ANY (ARRAY['nomina'::text, 'manual'::text, 'historico'::text])));
alter table anticipos_pagos add constraint anticipos_pagos_pkey PRIMARY KEY (id);
alter table anticipos_prestamos add constraint anticipos_prestamos_estado_check CHECK ((estado = ANY (ARRAY['activo'::text, 'saldado'::text])));
alter table anticipos_prestamos add constraint anticipos_prestamos_monto_total_check CHECK ((monto_total > (0)::numeric));
alter table anticipos_prestamos add constraint anticipos_prestamos_pkey PRIMARY KEY (id);
alter table anticipos_prestamos add constraint anticipos_prestamos_tipo_check CHECK ((tipo = ANY (ARRAY['anticipo'::text, 'prestamo'::text])));
alter table minuta_adjuntos add constraint minuta_adjuntos_pkey PRIMARY KEY (id);
alter table minutas add constraint minutas_estado_check CHECK ((estado = ANY (ARRAY['borrador'::text, 'finalizada'::text])));
alter table minutas add constraint minutas_numero_key UNIQUE (numero);
alter table minutas add constraint minutas_origen_chk CHECK ((origen = ANY (ARRAY['sistema'::text, 'cargada'::text])));
alter table minutas add constraint minutas_pkey PRIMARY KEY (id);
alter table nomina_periodos add constraint nomina_periodos_estado_check CHECK ((estado = ANY (ARRAY['cargada'::text, 'en_pago'::text, 'pagada'::text])));
alter table nomina_periodos add constraint nomina_periodos_pkey PRIMARY KEY (id);
alter table nomina_periodos add constraint nomina_periodos_tasa_brl_check CHECK (((tasa_brl IS NULL) OR (tasa_brl > (0)::numeric)));
alter table nomina_renglones add constraint nomina_renglones_estado_check CHECK ((estado = ANY (ARRAY['por_pagar'::text, 'pagada'::text])));
alter table nomina_renglones add constraint nomina_renglones_pkey PRIMARY KEY (id);
alter table personal add constraint personal_alergias_ck CHECK (((alergias_detalle IS NULL) OR (tiene_alergias IS TRUE)));
alter table personal add constraint personal_contacto_parentesco_ck CHECK (((contacto_emergencia_parentesco IS NULL) OR (contacto_emergencia_parentesco = ANY (ARRAY['hijo'::text, 'conyuge'::text, 'padre'::text, 'madre'::text, 'hermano'::text, 'otro'::text]))));
alter table personal add constraint personal_correo_ck CHECK (((correo IS NULL) OR (correo ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'::text)));
alter table personal add constraint personal_enfermedad_ck CHECK (((enfermedad_detalle IS NULL) OR (tiene_enfermedad IS TRUE)));
alter table personal add constraint personal_estado_civil_ck CHECK (((estado_civil IS NULL) OR (estado_civil = ANY (ARRAY['soltero'::text, 'casado'::text, 'divorciado'::text, 'viudo'::text, 'concubinato'::text]))));
alter table personal add constraint personal_ficha_nro_min CHECK (((ficha_nro IS NULL) OR ((char_length(ficha_nro) >= 3) AND (char_length(ficha_nro) <= 12))));
alter table personal add constraint personal_foto_encuadre_valido CHECK (((foto_encuadre IS NULL) OR ((jsonb_typeof(foto_encuadre) = 'object'::text) AND ((((foto_encuadre ->> 'zoom'::text))::numeric >= (1)::numeric) AND (((foto_encuadre ->> 'zoom'::text))::numeric <= (4)::numeric)) AND ((((foto_encuadre ->> 'x'::text))::numeric >= (0)::numeric) AND (((foto_encuadre ->> 'x'::text))::numeric <= (1)::numeric)) AND ((((foto_encuadre ->> 'y'::text))::numeric >= (0)::numeric) AND (((foto_encuadre ->> 'y'::text))::numeric <= (1)::numeric)))));
alter table personal add constraint personal_genero_ck CHECK (((genero IS NULL) OR (genero = ANY (ARRAY['M'::text, 'F'::text, 'O'::text]))));
alter table personal add constraint personal_grado_instruccion_check CHECK (((grado_instruccion IS NULL) OR (grado_instruccion = ANY (ARRAY['primaria'::text, 'bachiller'::text, 'universitario'::text]))));
alter table personal add constraint personal_pkey PRIMARY KEY (id);
alter table personal_cargos add constraint personal_cargos_pkey PRIMARY KEY (id);
alter table personal_documentos add constraint personal_documentos_nombre_no_vacio CHECK ((char_length(btrim(nombre)) >= 1));
alter table personal_documentos add constraint personal_documentos_pkey PRIMARY KEY (id);
alter table personal_documentos add constraint personal_documentos_tipo_check CHECK ((tipo = ANY (ARRAY['rif'::text, 'ci'::text, 'cv'::text, 'otro'::text])));
alter table personal_familiares add constraint personal_familiares_genero_check CHECK (((genero IS NULL) OR (genero = ANY (ARRAY['M'::text, 'F'::text, 'O'::text]))));
alter table personal_familiares add constraint personal_familiares_nombre_check CHECK ((btrim(nombre) <> ''::text));
alter table personal_familiares add constraint personal_familiares_parentesco_check CHECK ((parentesco = ANY (ARRAY['hijo'::text, 'conyuge'::text, 'padre'::text, 'madre'::text, 'hermano'::text, 'otro'::text])));
alter table personal_familiares add constraint personal_familiares_pkey PRIMARY KEY (id);
alter table personal_sueldos add constraint personal_sueldos_motivo_check CHECK ((btrim(motivo) <> ''::text));
alter table personal_sueldos add constraint personal_sueldos_pkey PRIMARY KEY (id);
alter table personal_sueldos add constraint personal_sueldos_sueldo_nuevo_check CHECK ((sueldo_nuevo >= (0)::numeric));
alter table rrhh_descansos add constraint rrhh_descansos_check CHECK ((hasta >= desde));
alter table rrhh_descansos add constraint rrhh_descansos_origen_check CHECK ((origen = ANY (ARRAY['plan'::text, 'manual'::text])));
alter table rrhh_descansos add constraint rrhh_descansos_pkey PRIMARY KEY (id);
alter table rrhh_descansos_config add constraint rrhh_descansos_config_dias_descanso_check CHECK (((dias_descanso >= 1) AND (dias_descanso <= 60)));
alter table rrhh_descansos_config add constraint rrhh_descansos_config_dias_trabajo_check CHECK (((dias_trabajo >= 1) AND (dias_trabajo <= 120)));
alter table rrhh_descansos_config add constraint rrhh_descansos_config_max_simultaneos_check CHECK (((max_simultaneos >= 1) AND (max_simultaneos <= 500)));
alter table rrhh_descansos_config add constraint rrhh_descansos_config_pkey PRIMARY KEY (empresa);
alter table rrhh_empresas add constraint rrhh_empresas_clave_check CHECK ((clave ~ '^[A-Z0-9]{2,8}$'::text));
alter table rrhh_empresas add constraint rrhh_empresas_moneda_pago_check CHECK ((moneda_pago = ANY (ARRAY['USD'::text, 'BRL'::text])));
alter table rrhh_empresas add constraint rrhh_empresas_nombre_check CHECK ((length(btrim(nombre)) >= 3));
alter table rrhh_empresas add constraint rrhh_empresas_pkey PRIMARY KEY (clave);
alter table rrhh_eventos add constraint rrhh_eventos_pkey PRIMARY KEY (id);
alter table rrhh_eventos add constraint rrhh_eventos_tipo_check CHECK ((tipo = ANY (ARRAY['vacacion'::text, 'permiso'::text, 'utilidad'::text, 'nota'::text])));
alter table rrhh_tabulador add constraint rrhh_tabulador_cargo_check CHECK ((btrim(cargo) <> ''::text));
alter table rrhh_tabulador add constraint rrhh_tabulador_monto_check CHECK ((monto >= (0)::numeric));
alter table rrhh_tabulador add constraint rrhh_tabulador_pkey PRIMARY KEY (id);
alter table rrhh_tabulador_historial add constraint rrhh_tabulador_historial_accion_check CHECK ((accion = ANY (ARRAY['alta'::text, 'cambio'::text, 'baja'::text])));
alter table rrhh_tabulador_historial add constraint rrhh_tabulador_historial_pkey PRIMARY KEY (id);
alter table rrhh_transferencias_empresa add constraint rrhh_transferencias_empresa_pkey PRIMARY KEY (id);
alter table anticipos_pagos add constraint anticipos_pagos_anticipo_id_fkey FOREIGN KEY (anticipo_id) REFERENCES anticipos_prestamos(id) ON DELETE CASCADE;
alter table anticipos_pagos add constraint anticipos_pagos_renglon_id_fkey FOREIGN KEY (renglon_id) REFERENCES nomina_renglones(id) ON DELETE SET NULL;
alter table anticipos_prestamos add constraint anticipos_prestamos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table minuta_adjuntos add constraint minuta_adjuntos_minuta_id_fkey FOREIGN KEY (minuta_id) REFERENCES minutas(id) ON DELETE CASCADE;
alter table nomina_periodos add constraint nomina_periodos_empresa_fk FOREIGN KEY (empresa) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table nomina_renglones add constraint nomina_renglones_caja_id_fkey FOREIGN KEY (caja_id) REFERENCES cajas(id) ON DELETE SET NULL;
alter table nomina_renglones add constraint nomina_renglones_caja_mov_id_fkey FOREIGN KEY (caja_mov_id) REFERENCES movimientos_caja(id) ON DELETE SET NULL;
alter table nomina_renglones add constraint nomina_renglones_periodo_id_fkey FOREIGN KEY (periodo_id) REFERENCES nomina_periodos(id) ON DELETE CASCADE;
alter table nomina_renglones add constraint nomina_renglones_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE SET NULL;
alter table personal add constraint personal_empresa_fk FOREIGN KEY (empresa) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table personal_cargos add constraint personal_cargos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table personal_documentos add constraint personal_documentos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table personal_familiares add constraint personal_familiares_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table personal_sueldos add constraint personal_sueldos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table rrhh_descansos add constraint rrhh_descansos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table rrhh_descansos_config add constraint rrhh_descansos_config_empresa_fk FOREIGN KEY (empresa) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table rrhh_eventos add constraint rrhh_eventos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
alter table rrhh_tabulador add constraint rrhh_tabulador_empresa_fk FOREIGN KEY (empresa) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table rrhh_transferencias_empresa add constraint rrhh_transferencias_empresa_desde_fkey FOREIGN KEY (desde) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table rrhh_transferencias_empresa add constraint rrhh_transferencias_empresa_hacia_fkey FOREIGN KEY (hacia) REFERENCES rrhh_empresas(clave) ON UPDATE CASCADE;
alter table rrhh_transferencias_empresa add constraint rrhh_transferencias_empresa_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE;
create table sd_conductores(personal_id uuid primary key references personal on delete cascade,tarifa_viaje_usd numeric,activo boolean,created_by text,observaciones text);
CREATE INDEX idx_anticipos_pagos_anticipo ON public.anticipos_pagos USING btree (anticipo_id);
CREATE INDEX idx_anticipos_pagos_fecha ON public.anticipos_pagos USING btree (fecha);
CREATE INDEX idx_anticipos_personal ON public.anticipos_prestamos USING btree (personal_id, estado);
CREATE INDEX idx_anticipos_prestamos_fecha ON public.anticipos_prestamos USING btree (fecha);
CREATE INDEX idx_anticipos_prestamos_personal ON public.anticipos_prestamos USING btree (personal_id);
CREATE INDEX idx_nom_reng_estado ON public.nomina_renglones USING btree (estado);
CREATE INDEX idx_nom_reng_periodo ON public.nomina_renglones USING btree (periodo_id);
CREATE INDEX idx_nom_reng_personal ON public.nomina_renglones USING btree (personal_id, created_at DESC);
CREATE INDEX idx_nomina_periodos_estado ON public.nomina_periodos USING btree (estado, created_at DESC);
CREATE INDEX idx_nomina_renglones_caja_id ON public.nomina_renglones USING btree (caja_id);
CREATE INDEX idx_nomina_renglones_caja_mov_id ON public.nomina_renglones USING btree (caja_mov_id);
CREATE INDEX idx_personal_activo ON public.personal USING btree (activo);
CREATE INDEX idx_rrhh_eventos_personal ON public.rrhh_eventos USING btree (personal_id, tipo, created_at DESC);
CREATE INDEX minuta_adjuntos_minuta_idx ON public.minuta_adjuntos USING btree (minuta_id);
CREATE INDEX minutas_estado_idx ON public.minutas USING btree (estado);
CREATE INDEX minutas_fecha_idx ON public.minutas USING btree (fecha DESC);
CREATE INDEX nomina_periodos_empresa_ix ON public.nomina_periodos USING btree (empresa, created_at DESC);
CREATE INDEX personal_cargos_persona_idx ON public.personal_cargos USING btree (personal_id, fecha DESC, created_at DESC);
CREATE UNIQUE INDEX personal_carnet_token_uk ON public.personal USING btree (carnet_token);
CREATE UNIQUE INDEX personal_cedula_uk ON public.personal USING btree (upper(regexp_replace(cedula, '[^A-Za-z0-9]'::text, ''::text, 'g'::text))) WHERE ((cedula IS NOT NULL) AND (btrim(cedula) <> ''::text));
CREATE UNIQUE INDEX personal_documentos_uk ON public.personal_documentos USING btree (personal_id, tipo) WHERE (tipo <> 'otro'::text);
CREATE INDEX personal_familiares_persona_ix ON public.personal_familiares USING btree (personal_id, parentesco);
CREATE UNIQUE INDEX personal_ficha_clave_uk ON public.personal USING btree (empresa, (
CASE
    WHEN (ficha_nro ~ '^[0-9]+$'::text) THEN ltrim(ficha_nro, '0'::text)
    ELSE ficha_nro
END)) WHERE (ficha_nro IS NOT NULL);
CREATE UNIQUE INDEX personal_ficha_uk ON public.personal USING btree (empresa, ficha_nro);
CREATE UNIQUE INDEX personal_rif_uk ON public.personal USING btree (upper(regexp_replace(rif, '[^A-Za-z0-9]'::text, ''::text, 'g'::text))) WHERE ((rif IS NOT NULL) AND (btrim(rif) <> ''::text));
CREATE INDEX personal_sueldos_persona_ix ON public.personal_sueldos USING btree (personal_id, fecha DESC, created_at DESC);
CREATE INDEX rrhh_descansos_fechas_idx ON public.rrhh_descansos USING btree (desde, hasta);
CREATE INDEX rrhh_descansos_personal_idx ON public.rrhh_descansos USING btree (personal_id, desde);
CREATE UNIQUE INDEX rrhh_tabulador_empresa_cargo_uq ON public.rrhh_tabulador USING btree (empresa, rrhh_cargo_clave(cargo));
CREATE INDEX rrhh_tabulador_historial_fecha_idx ON public.rrhh_tabulador_historial USING btree (empresa, created_at DESC);
CREATE INDEX rrhh_transferencias_empresa_personal_idx ON public.rrhh_transferencias_empresa USING btree (personal_id, created_at DESC);
CREATE TRIGGER trg_anticipos_pagos_recalcular AFTER INSERT OR DELETE OR UPDATE ON public.anticipos_pagos FOR EACH ROW EXECUTE FUNCTION anticipos_pagos_recalcular();
CREATE TRIGGER trg_anticipos_saldo_inicial BEFORE INSERT ON public.anticipos_prestamos FOR EACH ROW EXECUTE FUNCTION anticipos_saldo_inicial();
CREATE TRIGGER trg_anticipos_total_cambiado BEFORE UPDATE OF monto_total ON public.anticipos_prestamos FOR EACH ROW WHEN ((old.monto_total IS DISTINCT FROM new.monto_total)) EXECUTE FUNCTION anticipos_total_cambiado();
CREATE TRIGGER trg_aud_minutas AFTER INSERT OR DELETE OR UPDATE ON public.minutas FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
CREATE TRIGGER trg_aud_nomina_periodos AFTER INSERT OR DELETE OR UPDATE ON public.nomina_periodos FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
CREATE TRIGGER trg_nomina_periodos_reglas BEFORE INSERT OR DELETE OR UPDATE ON public.nomina_periodos FOR EACH ROW EXECUTE FUNCTION nomina_periodos_reglas();
CREATE TRIGGER trg_aud_nomina_renglones AFTER INSERT OR DELETE OR UPDATE ON public.nomina_renglones FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
CREATE TRIGGER trg_nomina_renglones_reglas BEFORE INSERT OR DELETE OR UPDATE ON public.nomina_renglones FOR EACH ROW EXECUTE FUNCTION nomina_renglones_reglas();
CREATE TRIGGER personal_asigna_ficha BEFORE INSERT ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_asigna_ficha();
CREATE TRIGGER personal_cargo_auditoria AFTER UPDATE OF cargo ON public.personal FOR EACH ROW WHEN ((upper(btrim(COALESCE(old.cargo, ''::text))) IS DISTINCT FROM upper(btrim(COALESCE(new.cargo, ''::text))))) EXECUTE FUNCTION personal_cargo_auditoria();
CREATE TRIGGER personal_sueldo_auditoria AFTER UPDATE OF sueldo_base ON public.personal FOR EACH ROW WHEN ((old.sueldo_base IS DISTINCT FROM new.sueldo_base)) EXECUTE FUNCTION personal_sueldo_auditoria();
CREATE TRIGGER personal_sueldo_inicial AFTER INSERT ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_sueldo_inicial();
CREATE TRIGGER trg_personal_ficha_al_editar BEFORE UPDATE OF ficha_nro ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_ficha_al_editar();
CREATE TRIGGER trg_personal_normaliza_correo BEFORE INSERT OR UPDATE OF correo ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_normaliza_correo();
CREATE TRIGGER trg_personal_normaliza_salud BEFORE INSERT OR UPDATE OF tiene_alergias, alergias_detalle, tiene_enfermedad, enfermedad_detalle ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_normaliza_salud();
CREATE TRIGGER trg_personal_sincroniza_conductor AFTER INSERT OR UPDATE OF activo, cargo, departamento ON public.personal FOR EACH ROW EXECUTE FUNCTION personal_sincroniza_conductor();
CREATE TRIGGER trg_rrhh_descansos_sin_solape BEFORE INSERT OR UPDATE ON public.rrhh_descansos FOR EACH ROW EXECUTE FUNCTION rrhh_descansos_sin_solape();
CREATE TRIGGER trg_aud_rrhh_empresas AFTER INSERT OR DELETE OR UPDATE ON public.rrhh_empresas FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
CREATE TRIGGER trg_rrhh_empresas_updated_at BEFORE UPDATE ON public.rrhh_empresas FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_aud_rrhh_tabulador AFTER INSERT OR DELETE OR UPDATE ON public.rrhh_tabulador FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
CREATE TRIGGER trg_rrhh_tabulador_antes BEFORE INSERT OR UPDATE ON public.rrhh_tabulador FOR EACH ROW EXECUTE FUNCTION rrhh_tabulador_antes();
CREATE TRIGGER trg_rrhh_tabulador_historial AFTER INSERT OR DELETE OR UPDATE ON public.rrhh_tabulador FOR EACH ROW EXECUTE FUNCTION rrhh_tabulador_historial_fn();
CREATE TRIGGER trg_aud_rrhh_transferencias_empresa AFTER INSERT OR DELETE OR UPDATE ON public.rrhh_transferencias_empresa FOR EACH ROW EXECUTE FUNCTION sd_rrhh_log();
alter table anticipos_pagos enable row level security;
revoke all on anticipos_pagos from public,anon,authenticated;
grant select,insert,update,delete on anticipos_pagos to authenticated;
create policy rrhh_select on anticipos_pagos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on anticipos_pagos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on anticipos_pagos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on anticipos_pagos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table anticipos_prestamos enable row level security;
revoke all on anticipos_prestamos from public,anon,authenticated;
grant select,insert,update,delete on anticipos_prestamos to authenticated;
create policy rrhh_select on anticipos_prestamos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on anticipos_prestamos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on anticipos_prestamos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on anticipos_prestamos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table minuta_adjuntos enable row level security;
revoke all on minuta_adjuntos from public,anon,authenticated;
grant select,insert,update,delete on minuta_adjuntos to authenticated;
create policy rrhh_select on minuta_adjuntos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on minuta_adjuntos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on minuta_adjuntos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on minuta_adjuntos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table minutas enable row level security;
revoke all on minutas from public,anon,authenticated;
grant select,insert,update,delete on minutas to authenticated;
create policy rrhh_select on minutas for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on minutas for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on minutas for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on minutas for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table nomina_periodos enable row level security;
revoke all on nomina_periodos from public,anon,authenticated;
grant select,insert,update,delete on nomina_periodos to authenticated;
create policy rrhh_select on nomina_periodos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on nomina_periodos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on nomina_periodos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on nomina_periodos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table nomina_renglones enable row level security;
revoke all on nomina_renglones from public,anon,authenticated;
grant select,insert,update,delete on nomina_renglones to authenticated;
create policy rrhh_select on nomina_renglones for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on nomina_renglones for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on nomina_renglones for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on nomina_renglones for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table personal enable row level security;
revoke all on personal from public,anon,authenticated;
grant select,insert,update,delete on personal to authenticated;
create policy rrhh_select on personal for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on personal for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on personal for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on personal for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table personal_cargos enable row level security;
revoke all on personal_cargos from public,anon,authenticated;
grant select,insert,update,delete on personal_cargos to authenticated;
create policy rrhh_select on personal_cargos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on personal_cargos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on personal_cargos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on personal_cargos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table personal_documentos enable row level security;
revoke all on personal_documentos from public,anon,authenticated;
grant select,insert,update,delete on personal_documentos to authenticated;
create policy rrhh_select on personal_documentos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on personal_documentos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on personal_documentos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on personal_documentos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table personal_familiares enable row level security;
revoke all on personal_familiares from public,anon,authenticated;
grant select,insert,update,delete on personal_familiares to authenticated;
create policy rrhh_select on personal_familiares for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on personal_familiares for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on personal_familiares for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on personal_familiares for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table personal_sueldos enable row level security;
revoke all on personal_sueldos from public,anon,authenticated;
grant select,insert,update,delete on personal_sueldos to authenticated;
create policy rrhh_select on personal_sueldos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on personal_sueldos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on personal_sueldos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on personal_sueldos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_descansos enable row level security;
revoke all on rrhh_descansos from public,anon,authenticated;
grant select,insert,update,delete on rrhh_descansos to authenticated;
create policy rrhh_select on rrhh_descansos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_descansos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_descansos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_descansos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_descansos_config enable row level security;
revoke all on rrhh_descansos_config from public,anon,authenticated;
grant select,insert,update,delete on rrhh_descansos_config to authenticated;
create policy rrhh_select on rrhh_descansos_config for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_descansos_config for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_descansos_config for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_descansos_config for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_empresas enable row level security;
revoke all on rrhh_empresas from public,anon,authenticated;
grant select,insert,update,delete on rrhh_empresas to authenticated;
create policy rrhh_select on rrhh_empresas for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_empresas for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_empresas for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_empresas for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_eventos enable row level security;
revoke all on rrhh_eventos from public,anon,authenticated;
grant select,insert,update,delete on rrhh_eventos to authenticated;
create policy rrhh_select on rrhh_eventos for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_eventos for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_eventos for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_eventos for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_tabulador enable row level security;
revoke all on rrhh_tabulador from public,anon,authenticated;
grant select,insert,update,delete on rrhh_tabulador to authenticated;
create policy rrhh_select on rrhh_tabulador for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_tabulador for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_tabulador for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_tabulador for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_tabulador_historial enable row level security;
revoke all on rrhh_tabulador_historial from public,anon,authenticated;
grant select,insert,update,delete on rrhh_tabulador_historial to authenticated;
create policy rrhh_select on rrhh_tabulador_historial for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_tabulador_historial for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_tabulador_historial for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_tabulador_historial for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table rrhh_transferencias_empresa enable row level security;
revoke all on rrhh_transferencias_empresa from public,anon,authenticated;
grant select,insert,update,delete on rrhh_transferencias_empresa to authenticated;
create policy rrhh_select on rrhh_transferencias_empresa for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on rrhh_transferencias_empresa for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on rrhh_transferencias_empresa for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on rrhh_transferencias_empresa for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table sd_rrhh_config enable row level security;
revoke all on sd_rrhh_config from public,anon,authenticated;
grant select,insert,update,delete on sd_rrhh_config to authenticated;
create policy rrhh_select on sd_rrhh_config for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on sd_rrhh_config for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on sd_rrhh_config for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on sd_rrhh_config for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
alter table sd_rrhh_audit enable row level security;
revoke all on sd_rrhh_audit from public,anon,authenticated;
alter table sd_respaldo_nomina enable row level security;
revoke all on sd_respaldo_nomina from public,anon,authenticated;
alter table sd_correlativos enable row level security;
revoke all on sd_correlativos from public,anon,authenticated;
alter table sd_conductores enable row level security;
revoke all on sd_conductores from public,anon,authenticated;
grant select,insert,update,delete on sd_conductores to authenticated;
create policy rrhh_select on sd_conductores for select to authenticated using ((select public.sd_fiscal_permiso('ver','rrhh')));
create policy rrhh_insert on sd_conductores for insert to authenticated with check ((select public.sd_fiscal_permiso('crear','rrhh')));
create policy rrhh_update on sd_conductores for update to authenticated using ((select public.sd_fiscal_permiso('editar','rrhh')));
create policy rrhh_delete on sd_conductores for delete to authenticated using ((select public.sd_fiscal_permiso('anular','rrhh')));
create function sd_rrhh_empresa() returns trigger language plpgsql security definer set search_path='' as $$
begin
insert into public.rrhh_empresas(clave,nombre,rif,domicilio)
values(case when exists(select from public.rrhh_empresas where clave='SD') then upper(left(new.id::text,8)) else 'SD' end,new.razon_social,new.rif,new.domicilio_fiscal);
return new; end $$;
create trigger sd_rrhh_empresa after insert on empresas for each row execute function sd_rrhh_empresa();
insert into rrhh_empresas(clave,nombre,rif,domicilio) select case when row_number() over(order by id)=1 then 'SD' else upper(left(id::text,8)) end,razon_social,rif,domicilio_fiscal from empresas;
do $$ begin
if to_regclass('storage.buckets') is not null then
insert into storage.buckets(id,name,public) select b,b,b='rrhh-empresas-logos' from unnest(array['personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos']) b;
create policy sd_rrhh_select on storage.objects for select to authenticated using (bucket_id in ('personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos') and (select public.sd_fiscal_permiso('ver','rrhh')));
create policy sd_rrhh_insert on storage.objects for insert to authenticated with check (bucket_id in ('personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos') and (select public.sd_fiscal_permiso('crear','rrhh')));
create policy sd_rrhh_update on storage.objects for update to authenticated using (bucket_id in ('personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos') and (select public.sd_fiscal_permiso('editar','rrhh')));
create policy sd_rrhh_delete on storage.objects for delete to authenticated using (bucket_id in ('personal-fotos','personal-documentos','minutas-adjuntos','nomina-comprobantes','rrhh-empresas-logos') and (select public.sd_fiscal_permiso('anular','rrhh')));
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
