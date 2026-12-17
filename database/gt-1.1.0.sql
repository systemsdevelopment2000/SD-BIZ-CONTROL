-- Distribución fiscal GT 1.1.0 (incremental).
begin;
insert into actividades_economicas select * from jsonb_populate_recordset(null::actividades_economicas,'[{"codigo":"0100-0299","descripcion":"Agricultura, Ganadería, Caza y Silvicultura","tipo":"seccion","activa":true},{"codigo":"0500-0599","descripcion":"Pesca y Acuicultura","tipo":"seccion","activa":true},{"codigo":"1000-1499","descripcion":"Explotación de Minas y Canteras (Petróleo, Carbón, Hierro)","tipo":"seccion","activa":true},{"codigo":"1500-3799","descripcion":"Industrias Manufactureras (Alimentos, Bebidas, Químicos, Textiles)","tipo":"seccion","activa":true},{"codigo":"4000-4199","descripcion":"Suministros de Electricidad, Gas y Agua","tipo":"seccion","activa":true},{"codigo":"4500-4599","descripcion":"Construcción (Edificaciones e infraestructura civil)","tipo":"seccion","activa":true},{"codigo":"5000-5299","descripcion":"Comercio al por Mayor y al por Menor; Reparación de Vehículos","tipo":"seccion","activa":true},{"codigo":"5110","descripcion":"Comercio al por mayor a cambio de una retribución o por contrata","tipo":"actividad","activa":true},{"codigo":"5122","descripcion":"Comercio al por mayor de alimentos, bebidas y tabaco","tipo":"actividad","activa":true},{"codigo":"5141","descripcion":"Comercio al por mayor de combustibles sólidos, líquidos y gaseosos","tipo":"actividad","activa":true},{"codigo":"5211","descripcion":"Comercio al por menor en comercios no especializados (Supermercados/Abastos)","tipo":"actividad","activa":true},{"codigo":"5231","descripcion":"Comercio al por menor de productos farmacéuticos y médicos","tipo":"actividad","activa":true},{"codigo":"5239","descripcion":"Comercio al por menor de otros productos en almacenes especializados (Hardware, tecnología)","tipo":"actividad","activa":true},{"codigo":"5500-5599","descripcion":"Hoteles y Restaurantes (Alojamiento y Expendio de comidas)","tipo":"seccion","activa":true},{"codigo":"6000-6499","descripcion":"Transporte, Almacenamiento y Comunicaciones","tipo":"seccion","activa":true},{"codigo":"6500-6799","descripcion":"Intermediación Financiera y Seguros","tipo":"seccion","activa":true},{"codigo":"7000-7499","descripcion":"Actividades Inmobiliarias, Empresariales y de Alquiler (Servicios jurídicos, contables, software)","tipo":"seccion","activa":true},{"codigo":"7220","descripcion":"Consultores en programas de informática y suministro de programas de informática (Desarrollo de Software)","tipo":"actividad","activa":true},{"codigo":"7411","descripcion":"Actividades jurídicas (Servicios de abogados)","tipo":"actividad","activa":true},{"codigo":"7412","descripcion":"Actividades de contabilidad, teneduría de libros y auditoría; asesoramiento fiscal","tipo":"actividad","activa":true},{"codigo":"7414","descripcion":"Actividades de asesoramiento empresarial y en materia de gestión","tipo":"actividad","activa":true},{"codigo":"7494","descripcion":"Actividades de fotografía","tipo":"actividad","activa":true},{"codigo":"7500-7599","descripcion":"Administración Pública y Defensa; Afiliación Obligatoria","tipo":"seccion","activa":true},{"codigo":"8000-8099","descripcion":"Educación (Privada y pública)","tipo":"seccion","activa":true},{"codigo":"8500-8599","descripcion":"Servicios Sociales y de Salud (Clínicas, laboratorios, veterinarias)","tipo":"seccion","activa":true},{"codigo":"9000-9399","descripcion":"Otras Actividades de Servicios Comunitarios, Sociales y Personales (Desechos, peluquerías)","tipo":"seccion","activa":true},{"codigo":"9500-9599","descripcion":"Hogares Privados con Servicio Doméstico","tipo":"seccion","activa":true},{"codigo":"9900-9999","descripcion":"Organizaciones y Órganos Extraterritoriales","tipo":"seccion","activa":true}]') on conflict(codigo) do nothing;
create or replace function public.retencion_reintegros_permiso(p_accion text) returns boolean language sql stable security invoker set search_path='' as $$
select case p_accion when 'lectura' then public.sd_fiscal_permiso('ver') or public.sd_fiscal_permiso('ver','finanzas')
when 'gestionar' then public.sd_fiscal_permiso('crear') or public.sd_fiscal_permiso('crear','finanzas')
when 'cobrar' then public.sd_fiscal_permiso('crear','finanzas') else false end $$;
CREATE OR REPLACE FUNCTION public.retencion_agente_condiciones_al_json()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare empresa text; begin
  for empresa in select distinct empresa_id from public.retencion_agente_condiciones loop
  update public.sd_fiscal_config
     set value = jsonb_set(jsonb_set(value,
                   '{agente_retencion_iva}', to_jsonb(public.retencion_agente_condicion(empresa,'IVA', 'agente_retencion', current_date))),
                   '{contribuyente_especial}', to_jsonb(public.retencion_agente_condicion(empresa,null, 'contribuyente_especial', current_date))),
         updated_by = 'retencion_agente_condiciones (R1)',
         updated_at = now()
   where key = 'retenciones.parametros.'||empresa; end loop;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_buzon_tocar()
 RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare quien text := coalesce(nullif(auth.jwt() ->> 'email', ''), current_user); nombre_empresa text; nombre_actor text;
begin
  new.updated_at := now();
  new.actualizado_por := quien;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if tg_table_name = 'retencion_facturas_externas' then
      if new.estatus <> 'recibida' then
        raise exception using errcode = 'P0001', message = 'RET_BUZON_ESTATUS: una factura nueva entra como «recibida».';
      end if;
      new.created_by := quien;
      -- el nombre a mostrar lo pone la base, no el cliente: el del usuario de la sesión (nombre + apellido)
      select nullif(btrim(u.nombre_completo), '') into nombre_actor from public.usuarios u where u.auth_user_id = auth.uid();
      new.created_by_name := nombre_actor;  -- nulo si no se encuentra: el correo en created_by basta de respaldo
      -- la foto del nombre; si la sesión no ve la empresa, deciden la RLS y la clave foránea
      select e.nombre into nombre_empresa from public.retencion_empresas_receptoras e where e.id = new.empresa_id;
      if found then new.empresa_nombre := nombre_empresa; end if;
    end if;
  else
    if new.id <> old.id then
      raise exception using errcode = 'P0001', message = 'RET_BUZON_ID: el identificador no se cambia.';
    end if;
    new.created_at := old.created_at;
    if tg_table_name = 'retencion_facturas_externas' then
      new.created_by := old.created_by;
      new.created_by_name := old.created_by_name;
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documento_origenes_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare a public.adjuntos_directos;
begin
  if num_nonnulls(new.orden_id, new.compra_directa_id, new.servicio_directo_id) <> 1 then
    raise exception using errcode = 'P0001', message = 'RET_ORIGEN_UNO: cada enlace va a exactamente una orden, compra directa o servicio directo.';
  end if;
  if new.adjunto_id is not null then
    select * into a from public.adjuntos_directos where id = new.adjunto_id;
    if found then
      if not (a.es_factura is true or (a.es_factura is null and a.modulo in ('compra', 'servicio'))) then
        raise exception using errcode = 'P0001', message = 'RET_ADJUNTO_NO_FACTURA: ese archivo no está marcado como factura (es un pago, una solicitud u otro papel).';
      end if;
      if not ((a.modulo = 'orden_factura' and a.ref_id = new.orden_id)
           or (a.modulo = 'compra' and a.ref_id = new.compra_directa_id)
           or (a.modulo = 'servicio' and a.ref_id = new.servicio_directo_id)) then
        raise exception using errcode = 'P0001', message = 'RET_ADJUNTO_ORIGEN: ese archivo de factura es de otro documento de origen.';
      end if;
    end if;
  end if;
  if tg_op = 'INSERT' then
    new.creado_por := coalesce(auth.jwt() ->> 'email', current_user);
    new.created_at := now();
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documento_origenes_proveedor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare d public.retencion_documentos; op uuid;
begin
  select * into d from public.retencion_documentos where id = new.documento_id;
  if not found or d.rol <> 'practicada' or d.proveedor_id is null then return new; end if;
  op := public.retencion_origen_proveedor(new.orden_id, new.compra_directa_id, new.servicio_directo_id);
  if op is not null and op <> d.proveedor_id then
    raise exception using errcode = 'P0001',
      message = 'RET_ORIGEN_OTRO_PROVEEDOR: esa orden, compra o servicio es de otro proveedor; la factura no se enlaza ahí.';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_documentos_proveedor_enlaces()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if new.rol = 'practicada' and new.proveedor_id is not null
     and exists (select 1 from public.retencion_documento_origenes p
                  where p.documento_id = new.id
                    and public.retencion_origen_proveedor(p.orden_id, p.compra_directa_id, p.servicio_directo_id) <> new.proveedor_id) then
    raise exception using errcode = 'P0001',
      message = 'RET_ORIGEN_OTRO_PROVEEDOR: el documento está enlazado con órdenes, compras o servicios de otro proveedor; no se le cambia el proveedor.';
  end if;
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_empresa_asegurar_condiciones_base(p_empresa_id text, p_es_especial boolean, p_desde date DEFAULT '2026-10-01'::date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
BEGIN
  INSERT INTO public.retencion_agente_condiciones (
    empresa_id, impuesto_clave, condicion, valor, desde, hasta, motivo, fuente
  )
  SELECT p_empresa_id, s.impuesto_clave, s.condicion, s.valor, p_desde, NULL, s.motivo, s.fuente
  FROM (VALUES
    ('ISLR',      'agente_retencion',       true,                        'Obligación legal como agente de retención de ISLR (Decreto 1.808)', 'Decreto 1.808'),
    ('MUNICIPAL', 'agente_retencion',       true,                        'Agente de retención municipal de actividades económicas (ISAE)',   'Ordenanza Municipal ISAE'),
    (NULL,        'contribuyente_especial', coalesce(p_es_especial, false), 'Régimen inicial de la empresa',                                   'Ficha de empresa'),
    ('IVA',       'agente_retencion',       coalesce(p_es_especial, false), 'Agente de retención de IVA',                                      'Providencia SNAT/2025/000054'),
    ('IGTF',      'agente_percepcion',      coalesce(p_es_especial, false), 'Agente de percepción de IGTF',                                    'Ley IGTF')
  ) AS s(impuesto_clave, condicion, valor, motivo, fuente)
  WHERE NOT EXISTS (
    SELECT 1
      FROM public.retencion_agente_condiciones x
     WHERE x.empresa_id::text = p_empresa_id
       AND coalesce(x.impuesto_clave, '*') = coalesce(s.impuesto_clave, '*')
       AND x.condicion = s.condicion
  )
  ON CONFLICT DO NOTHING;
END $function$;
CREATE OR REPLACE FUNCTION public.retencion_empresa_inicializar_regimen_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
BEGIN
 if exists(select from public.empresas where id::text=new.id) then return new;end if;
  PERFORM public.retencion_empresa_asegurar_condiciones_base(
    NEW.id::text,
    coalesce(NEW.es_contribuyente_especial, false),
    DATE '2026-10-01'
  );
  RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION public.retencion_origen_con_documento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  if exists (select 1 from public.retencion_documento_origenes p
              where (tg_table_name = 'ordenes' and p.orden_id = old.id)
                 or (tg_table_name = 'compras_directas' and p.compra_directa_id = old.id)
                 or (tg_table_name = 'servicios_directos' and p.servicio_directo_id = old.id)) then
    raise exception using errcode = 'P0001',
      message = 'RET_ORIGEN_CON_DOCUMENTO: tiene una factura registrada en Retenciones; para borrarlo, primero hay que borrar ese documento fiscal (solo si está libre).';
  end if;
  return old;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_origen_proveedor(p_orden uuid, p_compra uuid, p_servicio uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
  select case when p_orden is not null then (select o.proveedor_id from public.sd_gt_ordenes o where o.id = p_orden)
              when p_compra is not null then (select c.proveedor_id from public.sd_gt_ordenes c where c.id = p_compra)
              else (select s.proveedor_id from public.sd_gt_ordenes s where s.id = p_servicio) end
$function$;
CREATE OR REPLACE FUNCTION public.retencion_parametros_al_json()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
begin
  update public.sd_fiscal_config
     set value = value || jsonb_strip_nulls(jsonb_build_object(
                   'unidad_tributaria',  public.retencion_parametro(null, 'ut', current_date),
                   'iva_alicuota',       public.retencion_parametro('IVA', 'alicuota', current_date),
                   'iva_retencion',      public.retencion_parametro('IVA', 'pct_retencion', current_date),
                   'igtf_alicuota',      public.retencion_parametro('IGTF', 'alicuota', current_date),
                   'municipal_alicuota', public.retencion_parametro('MUNICIPAL', 'alicuota', current_date),
                   'estadal_alicuota',   public.retencion_parametro('ESTADAL', 'alicuota', current_date))),
         updated_by = 'retencion_parametros (R3)',
         updated_at = now()
   where key = 'retenciones.parametros';
  return null;
end $function$;
CREATE OR REPLACE FUNCTION public.retencion_periodo_declarar(p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  p public.retencion_periodos; n int; quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
CREATE OR REPLACE FUNCTION public.retencion_periodo_reabrir(p_id uuid, p_motivo text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  p public.retencion_periodos; n int; quien text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
  i public.retencion_impuestos; v public.retencion_impuesto_versiones;
  m int; q int; d1 date; d2 date; n int := 0; k int; venc date;
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
CREATE OR REPLACE FUNCTION public.retencion_regla_activar(p_regla uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas; previa public.retencion_reglas;
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas; nuevo uuid; v int;
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
CREATE OR REPLACE FUNCTION public.retencion_regla_retirar(p_regla uuid, p_hasta date, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reglas;
begin
  if not (public.sd_fiscal_permiso('editar')) then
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
CREATE OR REPLACE FUNCTION public.retencion_reintegro_guardar(p_datos jsonb, p_original jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare
 r public.retencion_reintegros%rowtype; empresa text; clave text; oid uuid; did uuid; importe numeric; bs numeric; usd numeric;
 historial boolean; v_huella text; v_codigo text;
begin
 if not public.retencion_reintegros_permiso('gestionar') then raise exception 'Sin permiso para gestionar reintegros de Retenciones'; end if;
 empresa:=coalesce(nullif(p_datos->>'empresa_id',''),'sin-empresa');
 if empresa in ('sd_biz','gt-default','gt') then empresa:='sin-empresa'; end if;
 if not exists(select from public.retencion_empresas_receptoras where id=empresa) then raise exception 'Selecciona una empresa fiscal';end if;
 clave:=nullif(p_datos->>'clave_origen',''); oid:=nullif(p_datos->>'orden_id','')::uuid; did:=nullif(p_datos->>'documento_id','')::uuid;
 v_codigo:=nullif(p_datos->'datos'->>'codigoOc','');
 if oid is null and v_codigo is not null and empresa='sin-empresa' then
  select o.id into oid from public.sd_gt_ordenes o where upper(coalesce(o.oc_codigo,o.codigo))=upper(v_codigo) limit 1;
 end if;
 if oid is not null then clave:='oc:'||oid; elsif did is not null then clave:='documento:'||did; end if;
 if clave is null or length(clave)>512 then raise exception 'No se pudo identificar la deuda de reintegro'; end if;
 if oid is not null and not exists(select from public.facturas_compra where id=oid and empresa_id::text=empresa) then raise exception 'Orden ajena a la empresa'; end if;
 if did is not null and not exists(select 1 from public.retencion_documentos d where d.id=did and coalesce(d.empresa_id,'sin-empresa')=empresa) then
  raise exception 'La factura no corresponde a la empresa del reintegro'; end if;
 importe:=round((p_datos->>'monto')::numeric,2); bs:=round((p_datos->>'monto_bs')::numeric,2); usd:=round((p_datos->>'monto_usd')::numeric,2);
 if importe is null or bs is null or importe<0 or bs<0 or importe::text in ('NaN','Infinity','-Infinity') or bs::text in ('NaN','Infinity','-Infinity')
  or (usd is not null and (usd<0 or usd::text in ('NaN','Infinity','-Infinity'))) then raise exception 'El importe del reintegro no es válido'; end if;
 if jsonb_typeof(p_datos->'datos') is distinct from 'object' then raise exception 'Faltan los datos del reintegro'; end if;
 historial:=p_original is not null and (coalesce(p_original->>'estado','') in ('reintegrado','por_verificar') or p_datos->'datos'->>'estado'='por_verificar' or nullif(p_original->>'fechaReintegro','') is not null);
 if p_original is null and importe<=0 then raise exception 'El importe debe ser positivo'; end if;
 perform pg_advisory_xact_lock(hashtextextended(empresa||'|'||clave,0));
 if p_original is not null then
  v_huella:=md5(empresa||'|'||p_original::text);
  select rr.* into r from public.retencion_reintegros rr join public.retencion_reintegros_importados i on i.reintegro_id=rr.id
   where i.huella=v_huella for update of rr;
  if found then return to_jsonb(r); end if;
 end if;

 select * into r from public.retencion_reintegros where empresa_id=empresa and clave_origen=clave for update;
 if not found then
  insert into public.retencion_reintegros(empresa_id,clave_origen,orden_id,documento_id,monto,moneda,monto_bs,monto_usd,datos,estado,creado_por)
  values(empresa,clave,oid,did,importe,p_datos->>'moneda',bs,usd,p_datos->'datos',case when historial or importe=0 then 'historico_por_verificar' else 'pendiente' end,auth.uid()) returning * into r;
 elsif r.estado<>'recibido' and (historial or (p_original is not null and (r.monto<>importe or r.moneda<>p_datos->>'moneda'))) then
  update public.retencion_reintegros set estado='historico_por_verificar',updated_at=now() where id=r.id returning * into r;
 end if;
 if p_original is not null then
  v_huella:=md5(empresa||'|'||p_original::text);
  insert into public.retencion_reintegros_importados(huella,reintegro_id,original,importado_por)
  values(v_huella,r.id,p_original,auth.uid()) on conflict(huella) do nothing;
 end if;
 return to_jsonb(r);
end $function$;
CREATE OR REPLACE FUNCTION public.tesoreria_cobrar_reintegro_retencion(p_id uuid, p_caja uuid, p_cuenta text, p_referencia text, p_comprobante text, p_monto numeric, p_moneda text, p_fecha date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reintegros%rowtype; c public.cajas%rowtype; s public.caja_saldos%rowtype;
 v_mov uuid; antes numeric; despues numeric;
begin
 if not public.retencion_reintegros_permiso('cobrar') then raise exception 'El ingreso debe confirmarlo Tesorería'; end if;
 select * into r from public.retencion_reintegros where id=p_id for update;
 if not found then raise exception 'El reintegro no existe o no está disponible'; end if;
 if r.monto is distinct from p_monto or r.moneda is distinct from p_moneda then raise exception using errcode='P4090',message='El importe cambió. Actualiza la lista antes de confirmar'; end if;
 if r.estado='recibido' then
  if r.caja_id=p_caja and r.cuenta=p_cuenta and r.referencia=trim(p_referencia) then return r.movimiento_id; end if;
  raise exception 'El reintegro ya se recibió en otra cuenta o referencia';
 end if;
 if r.estado<>'pendiente' then raise exception 'El histórico debe cotejarse con un ingreso existente; no se acredita dinero nuevamente'; end if;
 if r.monto<=0 or nullif(trim(p_cuenta),'') is null or nullif(trim(p_referencia),'') is null or nullif(trim(p_comprobante),'') is null
  or p_fecha is null or p_fecha>(now() at time zone 'America/Caracas')::date then raise exception 'Indica cuenta, referencia, comprobante y una fecha válida'; end if;
 select * into c from public.cajas where id=p_caja and activo and codigo in ('RET-USD','RET-VES') and empresa_id::text=r.empresa_id for update;
 if not found or (case when c.moneda_principal='VES' then 'Bs' else 'USD' end)<>r.moneda then raise exception 'Selecciona una caja activa de Tesorería en la moneda del reintegro'; end if;
 select * into s from public.caja_saldos where caja_id=p_caja and cuenta=p_cuenta and moneda=r.moneda for update;
 if found then
  antes:=s.saldo; despues:=antes+r.monto;
  update public.caja_saldos set saldo=despues,updated_at=now() where id=s.id;
 else
  if exists(select 1 from public.caja_saldos where caja_id=p_caja and moneda=r.moneda) or p_cuenta<>'general' then raise exception 'La cuenta seleccionada no existe en esa caja'; end if;
  antes:=c.saldo; despues:=antes+r.monto;
 end if;
 update public.cajas set saldo=saldo+r.monto where id=p_caja;
 insert into public.movimientos_caja(caja_id,tipo,monto,moneda,saldo_antes,saldo_despues,cuenta,motivo,categoria,ref_orden_id,actor,nota_entrega)
 values(p_caja,'ingreso',r.monto,r.moneda,antes,despues,p_cuenta,
  'REINTEGRO RETENCION · '||coalesce(r.datos->>'codigoOc',r.datos->>'numeroComprobante',r.id::text)||' · '||trim(p_referencia),
  'reintegro_proveedor',r.orden_id,auth.jwt()->>'email',p_comprobante) returning id into v_mov;
 update public.retencion_reintegros set estado='recibido',movimiento_id=v_mov,caja_id=p_caja,cuenta=p_cuenta,
  referencia=trim(p_referencia),comprobante_path=p_comprobante,fecha_reintegro=p_fecha,updated_at=now() where id=r.id;
 return v_mov;
end $function$;
CREATE OR REPLACE FUNCTION public.tesoreria_revisar_reintegro_retencion(p_id uuid, p_monto numeric, p_motivo text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reintegros%rowtype;
begin
 if not public.retencion_reintegros_permiso('cobrar') then raise exception 'La revisión debe confirmarla Tesorería'; end if;
 if p_monto is null or p_monto<=0 or p_monto::text in ('NaN','Infinity','-Infinity') or length(trim(coalesce(p_motivo,'')))<10 then
  raise exception 'Indica el importe verificado y explica por qué no existe un ingreso correspondiente'; end if;
 select * into r from public.retencion_reintegros where id=p_id for update;
 if not found or r.estado<>'historico_por_verificar' or r.movimiento_id is not null then raise exception 'El registro ya no está pendiente de revisión'; end if;
 update public.retencion_reintegros set estado='pendiente',monto=round(p_monto,2),
  monto_bs=case when moneda='Bs' then round(p_monto,2) when r.monto>0 then round(r.monto_bs*p_monto/r.monto,2) else r.monto_bs end,
  monto_usd=case when moneda='USD' then round(p_monto,2) when r.monto>0 then round(r.monto_usd*p_monto/r.monto,2) else r.monto_usd end,
  datos=jsonb_set(datos,'{revisiones}',coalesce(datos->'revisiones','[]'::jsonb)||jsonb_build_array(jsonb_build_object(
   'fecha',now(),'actor',auth.uid(),'motivo',trim(p_motivo),'importe_anterior',r.monto,'importe_verificado',round(p_monto,2)))),updated_at=now()
 where id=p_id;
 return p_id;
end $function$;
CREATE OR REPLACE FUNCTION public.tesoreria_vincular_reintegro_retencion(p_id uuid, p_movimiento uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog,public,pg_temp
AS $function$
declare r public.retencion_reintegros%rowtype; m public.movimientos_caja%rowtype;
begin
 if not public.retencion_reintegros_permiso('cobrar') then raise exception 'La revisión debe confirmarla Tesorería'; end if;
 select * into r from public.retencion_reintegros where id=p_id for update;
 if not found then raise exception 'Reintegro inexistente'; end if;
 if r.estado='recibido' and r.movimiento_id=p_movimiento then return p_movimiento; end if;
 if r.estado<>'historico_por_verificar' then raise exception 'El reintegro ya no está pendiente de revisión'; end if;
 select * into m from public.movimientos_caja where id=p_movimiento and caja_id in (select id from public.cajas where empresa_id::text=r.empresa_id) for update;
 if not found or m.tipo::text<>'ingreso' or m.moneda<>r.moneda or m.monto<>r.monto or (r.orden_id is not null and m.ref_orden_id is distinct from r.orden_id) then
  raise exception 'El ingreso seleccionado no corresponde al importe, moneda u orden del reintegro'; end if;
 if exists(select 1 from public.retencion_reintegros where movimiento_id=p_movimiento)  then
  raise exception 'Ese ingreso ya está vinculado a otro reintegro'; end if;
 update public.retencion_reintegros set estado='recibido',movimiento_id=m.id,caja_id=m.caja_id,cuenta=m.cuenta,
  referencia=coalesce(r.datos->>'referencia',m.motivo),comprobante_path=m.nota_entrega,fecha_reintegro=(m.at at time zone 'America/Caracas')::date,updated_at=now() where id=r.id;
 return m.id;
end $function$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_contraparte_actividades'::regclass and conname='retencion_contraparte_actividades_ciiu_codigo_fkey') then alter table public.retencion_contraparte_actividades add constraint retencion_contraparte_actividades_ciiu_codigo_fkey FOREIGN KEY (ciiu_codigo) REFERENCES actividades_economicas(codigo) ON DELETE RESTRICT;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documento_origenes'::regclass and conname='retencion_documento_origenes_adjunto_id_fkey') then alter table public.retencion_documento_origenes add constraint retencion_documento_origenes_adjunto_id_fkey FOREIGN KEY (adjunto_id) REFERENCES adjuntos_directos(id) ON DELETE SET NULL;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documento_origenes'::regclass and conname='retencion_documento_origenes_compra_directa_id_fkey') then alter table public.retencion_documento_origenes add constraint retencion_documento_origenes_compra_directa_id_fkey FOREIGN KEY (compra_directa_id) REFERENCES facturas_compra(id) ON DELETE RESTRICT;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documento_origenes'::regclass and conname='retencion_documento_origenes_orden_id_fkey') then alter table public.retencion_documento_origenes add constraint retencion_documento_origenes_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES facturas_compra(id) ON DELETE RESTRICT;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documento_origenes'::regclass and conname='retencion_documento_origenes_servicio_directo_id_fkey') then alter table public.retencion_documento_origenes add constraint retencion_documento_origenes_servicio_directo_id_fkey FOREIGN KEY (servicio_directo_id) REFERENCES facturas_compra(id) ON DELETE RESTRICT;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documentos'::regclass and conname='retencion_documentos_compra_directa_fk') then alter table public.retencion_documentos add constraint retencion_documentos_compra_directa_fk FOREIGN KEY (compra_directa_id) REFERENCES facturas_compra(id) ON DELETE SET NULL;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documentos'::regclass and conname='retencion_documentos_orden_id_fkey') then alter table public.retencion_documentos add constraint retencion_documentos_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES facturas_compra(id) ON DELETE SET NULL;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_documentos'::regclass and conname='retencion_documentos_servicio_directo_id_fkey') then alter table public.retencion_documentos add constraint retencion_documentos_servicio_directo_id_fkey FOREIGN KEY (servicio_directo_id) REFERENCES facturas_compra(id) ON DELETE SET NULL;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_reintegros'::regclass and conname='retencion_reintegros_caja_id_fkey') then alter table public.retencion_reintegros add constraint retencion_reintegros_caja_id_fkey FOREIGN KEY (caja_id) REFERENCES cajas(id);end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_reintegros'::regclass and conname='retencion_reintegros_movimiento_id_fkey') then alter table public.retencion_reintegros add constraint retencion_reintegros_movimiento_id_fkey FOREIGN KEY (movimiento_id) REFERENCES movimientos_caja(id);end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retencion_reintegros'::regclass and conname='retencion_reintegros_orden_id_fkey') then alter table public.retencion_reintegros add constraint retencion_reintegros_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES facturas_compra(id);end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retenciones'::regclass and conname='retenciones_orden_id_fkey') then alter table public.retenciones add constraint retenciones_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES facturas_compra(id) ON DELETE SET NULL;end if;end $$;
do $$begin if not exists(select from pg_constraint where conrelid='public.retenciones'::regclass and conname='retenciones_servicio_directo_id_fkey') then alter table public.retenciones add constraint retenciones_servicio_directo_id_fkey FOREIGN KEY (servicio_directo_id) REFERENCES facturas_compra(id) ON DELETE SET NULL;end if;end $$;
drop trigger if exists trg_retencion_agente_condiciones_al_json on public.retencion_agente_condiciones;
CREATE TRIGGER trg_retencion_agente_condiciones_al_json AFTER INSERT OR UPDATE ON public.retencion_agente_condiciones FOR EACH STATEMENT EXECUTE FUNCTION retencion_agente_condiciones_al_json();
drop trigger if exists trg_retencion_documento_origenes_guarda on public.retencion_documento_origenes;
CREATE TRIGGER trg_retencion_documento_origenes_guarda BEFORE INSERT OR UPDATE ON public.retencion_documento_origenes FOR EACH ROW EXECUTE FUNCTION retencion_documento_origenes_guarda();
drop trigger if exists trg_retencion_documento_origenes_proveedor on public.retencion_documento_origenes;
CREATE TRIGGER trg_retencion_documento_origenes_proveedor BEFORE INSERT OR UPDATE OF documento_id, orden_id, compra_directa_id, servicio_directo_id ON public.retencion_documento_origenes FOR EACH ROW EXECUTE FUNCTION retencion_documento_origenes_proveedor();
drop trigger if exists trg_retencion_documentos_proveedor_enlaces on public.retencion_documentos;
CREATE TRIGGER trg_retencion_documentos_proveedor_enlaces AFTER UPDATE OF proveedor_id, rol ON public.retencion_documentos FOR EACH ROW EXECUTE FUNCTION retencion_documentos_proveedor_enlaces();
drop trigger if exists trg_retencion_empresas_receptoras_regimen on public.retencion_empresas_receptoras;
CREATE TRIGGER trg_retencion_empresas_receptoras_regimen AFTER INSERT ON public.retencion_empresas_receptoras FOR EACH ROW EXECUTE FUNCTION retencion_empresa_inicializar_regimen_trg();
drop trigger if exists trg_retencion_empresas_receptoras_tocar on public.retencion_empresas_receptoras;
CREATE TRIGGER trg_retencion_empresas_receptoras_tocar BEFORE INSERT OR UPDATE ON public.retencion_empresas_receptoras FOR EACH ROW EXECUTE FUNCTION retencion_buzon_tocar();
drop trigger if exists trg_retencion_facturas_externas_tocar on public.retencion_facturas_externas;
CREATE TRIGGER trg_retencion_facturas_externas_tocar BEFORE INSERT OR UPDATE ON public.retencion_facturas_externas FOR EACH ROW EXECUTE FUNCTION retencion_buzon_tocar();
drop trigger if exists trg_retencion_parametros_al_json on public.retencion_parametros;
CREATE TRIGGER trg_retencion_parametros_al_json AFTER INSERT OR UPDATE ON public.retencion_parametros FOR EACH STATEMENT EXECUTE FUNCTION retencion_parametros_al_json();
do $$declare f record;begin
for f in select oid::regprocedure sig,proname,prorettype='trigger'::regtype trg from pg_proc where pronamespace='public'::regnamespace and (proname like 'retenc%' or proname like 'tesoreria_%reintegro_retencion') loop
 execute format('revoke all on function %s from public,anon,authenticated,sd_biz_api',f.sig);
 if not f.trg and f.proname<>'retencion_empresa_asegurar_condiciones_base' then execute format('grant execute on function %s to authenticated',f.sig);end if;
 if f.proname in ('retencion_empresa_practica','retencion_agente_condicion','retencion_rif_valido','retencion_parametro') then execute format('grant execute on function %s to sd_biz_api',f.sig);end if;
end loop;end $$;
drop policy if exists sd_gt_admin on public.retencion_agente_condiciones;
revoke all on public.retencion_agente_condiciones from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_agente_condiciones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_agente_imagenes;
revoke all on public.retencion_agente_imagenes from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_agente_imagenes to authenticated;
drop policy if exists sd_gt_admin on public.retencion_ajustes;
revoke all on public.retencion_ajustes from authenticated;
grant SELECT,UPDATE,INSERT,DELETE on public.retencion_ajustes to authenticated;
drop policy if exists sd_gt_admin on public.retencion_clasificacion_codigos;
revoke all on public.retencion_clasificacion_codigos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_clasificacion_codigos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_clasificacion_valores;
revoke all on public.retencion_clasificacion_valores from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_clasificacion_valores to authenticated;
drop policy if exists sd_gt_admin on public.retencion_clasificaciones;
revoke all on public.retencion_clasificaciones from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_clasificaciones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_contraparte_actividades;
revoke all on public.retencion_contraparte_actividades from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_contraparte_actividades to authenticated;
drop policy if exists sd_gt_admin on public.retencion_contraparte_perfiles;
revoke all on public.retencion_contraparte_perfiles from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_contraparte_perfiles to authenticated;
drop policy if exists sd_gt_admin on public.retencion_decisiones;
revoke all on public.retencion_decisiones from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_decisiones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_documento_origenes;
revoke all on public.retencion_documento_origenes from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_documento_origenes to authenticated;
drop policy if exists sd_gt_admin on public.retencion_documentos;
revoke all on public.retencion_documentos from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_documentos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_empresas_receptoras;
revoke all on public.retencion_empresas_receptoras from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_empresas_receptoras to authenticated;
drop policy if exists sd_gt_admin on public.retencion_ente_impuestos;
revoke all on public.retencion_ente_impuestos from authenticated;
grant SELECT,UPDATE,INSERT,DELETE on public.retencion_ente_impuestos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_ente_logos;
revoke all on public.retencion_ente_logos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_ente_logos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_entes;
revoke all on public.retencion_entes from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_entes to authenticated;
drop policy if exists sd_gt_admin on public.retencion_facturas_externas;
revoke all on public.retencion_facturas_externas from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_facturas_externas to authenticated;
drop policy if exists sd_gt_admin on public.retencion_formatos;
revoke all on public.retencion_formatos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_formatos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_historial;
revoke all on public.retencion_historial from authenticated;
grant SELECT on public.retencion_historial to authenticated;
drop policy if exists sd_gt_admin on public.retencion_impuesto_versiones;
revoke all on public.retencion_impuesto_versiones from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_impuesto_versiones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_impuestos;
revoke all on public.retencion_impuestos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_impuestos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_licencia_tipos;
revoke all on public.retencion_licencia_tipos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_licencia_tipos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_motivos_no_aplica;
revoke all on public.retencion_motivos_no_aplica from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_motivos_no_aplica to authenticated;
drop policy if exists sd_gt_admin on public.retencion_numeros;
revoke all on public.retencion_numeros from authenticated;
grant SELECT on public.retencion_numeros to authenticated;
drop policy if exists sd_gt_admin on public.retencion_parametro_claves;
revoke all on public.retencion_parametro_claves from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_parametro_claves to authenticated;
drop policy if exists sd_gt_admin on public.retencion_parametros;
revoke all on public.retencion_parametros from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_parametros to authenticated;
drop policy if exists sd_gt_admin on public.retencion_periodos;
revoke all on public.retencion_periodos from authenticated;
grant SELECT,UPDATE on public.retencion_periodos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_regla_condiciones;
revoke all on public.retencion_regla_condiciones from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_regla_condiciones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_regla_pasos;
revoke all on public.retencion_regla_pasos from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_regla_pasos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_reglas;
revoke all on public.retencion_reglas from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_reglas to authenticated;
drop policy if exists sd_gt_admin on public.retencion_reintegros;
revoke all on public.retencion_reintegros from authenticated;
grant SELECT on public.retencion_reintegros to authenticated;
drop policy if exists sd_gt_admin on public.retencion_reintegros_importados;
revoke all on public.retencion_reintegros_importados from authenticated;
grant SELECT on public.retencion_reintegros_importados to authenticated;
drop policy if exists sd_gt_admin on public.retencion_series;
revoke all on public.retencion_series from authenticated;
grant SELECT,UPDATE,INSERT,DELETE on public.retencion_series to authenticated;
drop policy if exists sd_gt_admin on public.retencion_supuestos;
revoke all on public.retencion_supuestos from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_supuestos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_tarifa_tramos;
revoke all on public.retencion_tarifa_tramos from authenticated;
grant DELETE,INSERT,SELECT,UPDATE on public.retencion_tarifa_tramos to authenticated;
drop policy if exists sd_gt_admin on public.retencion_tarifa_versiones;
revoke all on public.retencion_tarifa_versiones from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_tarifa_versiones to authenticated;
drop policy if exists sd_gt_admin on public.retencion_tarifas;
revoke all on public.retencion_tarifas from authenticated;
grant INSERT,SELECT,UPDATE on public.retencion_tarifas to authenticated;
drop policy if exists sd_gt_admin on public.retenciones;
revoke all on public.retenciones from authenticated;
grant INSERT,SELECT,UPDATE,DELETE on public.retenciones to authenticated;
drop policy if exists sd_gt_admin on public.retenciones_conceptos;
revoke all on public.retenciones_conceptos from authenticated;
grant INSERT,SELECT,UPDATE,DELETE on public.retenciones_conceptos to authenticated;
drop policy if exists sd_gt_admin on public.retenciones_secuencia;
revoke all on public.retenciones_secuencia from authenticated;
grant SELECT on public.retenciones_secuencia to authenticated;
drop policy if exists gt_001 on public.retencion_agente_condiciones;
create policy gt_001 on public.retencion_agente_condiciones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_002 on public.retencion_agente_condiciones;
create policy gt_002 on public.retencion_agente_condiciones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_003 on public.retencion_agente_condiciones;
create policy gt_003 on public.retencion_agente_condiciones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_004 on public.retencion_agente_imagenes;
create policy gt_004 on public.retencion_agente_imagenes for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_005 on public.retencion_agente_imagenes;
create policy gt_005 on public.retencion_agente_imagenes for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_006 on public.retencion_agente_imagenes;
create policy gt_006 on public.retencion_agente_imagenes for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_007 on public.retencion_ajustes;
create policy gt_007 on public.retencion_ajustes for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_008 on public.retencion_ajustes;
create policy gt_008 on public.retencion_ajustes for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_009 on public.retencion_clasificacion_codigos;
create policy gt_009 on public.retencion_clasificacion_codigos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_010 on public.retencion_clasificacion_codigos;
create policy gt_010 on public.retencion_clasificacion_codigos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_011 on public.retencion_clasificacion_codigos;
create policy gt_011 on public.retencion_clasificacion_codigos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_012 on public.retencion_clasificacion_valores;
create policy gt_012 on public.retencion_clasificacion_valores for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_013 on public.retencion_clasificacion_valores;
create policy gt_013 on public.retencion_clasificacion_valores for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_014 on public.retencion_clasificacion_valores;
create policy gt_014 on public.retencion_clasificacion_valores for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_015 on public.retencion_clasificaciones;
create policy gt_015 on public.retencion_clasificaciones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_016 on public.retencion_clasificaciones;
create policy gt_016 on public.retencion_clasificaciones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_017 on public.retencion_clasificaciones;
create policy gt_017 on public.retencion_clasificaciones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_018 on public.retencion_contraparte_actividades;
create policy gt_018 on public.retencion_contraparte_actividades for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_019 on public.retencion_contraparte_actividades;
create policy gt_019 on public.retencion_contraparte_actividades for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_020 on public.retencion_contraparte_actividades;
create policy gt_020 on public.retencion_contraparte_actividades for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_021 on public.retencion_contraparte_perfiles;
create policy gt_021 on public.retencion_contraparte_perfiles for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_022 on public.retencion_contraparte_perfiles;
create policy gt_022 on public.retencion_contraparte_perfiles for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_023 on public.retencion_contraparte_perfiles;
create policy gt_023 on public.retencion_contraparte_perfiles for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_024 on public.retencion_decisiones;
create policy gt_024 on public.retencion_decisiones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_025 on public.retencion_decisiones;
create policy gt_025 on public.retencion_decisiones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_026 on public.retencion_decisiones;
create policy gt_026 on public.retencion_decisiones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_027 on public.retencion_documento_origenes;
create policy gt_027 on public.retencion_documento_origenes for DELETE to authenticated using (((select public.sd_fiscal_permiso('anular')) or (select public.sd_fiscal_permiso('anular','finanzas'))));
drop policy if exists gt_028 on public.retencion_documento_origenes;
create policy gt_028 on public.retencion_documento_origenes for INSERT to authenticated with check (((select public.sd_fiscal_permiso('crear')) or (select public.sd_fiscal_permiso('crear','finanzas'))));
drop policy if exists gt_029 on public.retencion_documento_origenes;
create policy gt_029 on public.retencion_documento_origenes for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_030 on public.retencion_documento_origenes;
create policy gt_030 on public.retencion_documento_origenes for UPDATE to authenticated using (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas')))) with check (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas'))));
drop policy if exists gt_031 on public.retencion_documentos;
create policy gt_031 on public.retencion_documentos for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')));
drop policy if exists gt_032 on public.retencion_documentos;
create policy gt_032 on public.retencion_documentos for INSERT to authenticated with check (((select public.sd_fiscal_permiso('crear')) or (select public.sd_fiscal_permiso('crear','finanzas'))));
drop policy if exists gt_033 on public.retencion_documentos;
create policy gt_033 on public.retencion_documentos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_034 on public.retencion_documentos;
create policy gt_034 on public.retencion_documentos for UPDATE to authenticated using (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas')))) with check (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas'))));
drop policy if exists gt_035 on public.retencion_empresas_receptoras;
create policy gt_035 on public.retencion_empresas_receptoras for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')));
drop policy if exists gt_036 on public.retencion_empresas_receptoras;
create policy gt_036 on public.retencion_empresas_receptoras for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_037 on public.retencion_empresas_receptoras;
create policy gt_037 on public.retencion_empresas_receptoras for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_038 on public.retencion_empresas_receptoras;
create policy gt_038 on public.retencion_empresas_receptoras for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_039 on public.retencion_ente_impuestos;
create policy gt_039 on public.retencion_ente_impuestos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_040 on public.retencion_ente_impuestos;
create policy gt_040 on public.retencion_ente_impuestos for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_041 on public.retencion_ente_logos;
create policy gt_041 on public.retencion_ente_logos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_042 on public.retencion_ente_logos;
create policy gt_042 on public.retencion_ente_logos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_043 on public.retencion_ente_logos;
create policy gt_043 on public.retencion_ente_logos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_044 on public.retencion_entes;
create policy gt_044 on public.retencion_entes for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_045 on public.retencion_entes;
create policy gt_045 on public.retencion_entes for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_046 on public.retencion_entes;
create policy gt_046 on public.retencion_entes for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_047 on public.retencion_facturas_externas;
create policy gt_047 on public.retencion_facturas_externas for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')));
drop policy if exists gt_048 on public.retencion_facturas_externas;
create policy gt_048 on public.retencion_facturas_externas for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_049 on public.retencion_facturas_externas;
create policy gt_049 on public.retencion_facturas_externas for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_050 on public.retencion_facturas_externas;
create policy gt_050 on public.retencion_facturas_externas for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_051 on public.retencion_formatos;
create policy gt_051 on public.retencion_formatos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_052 on public.retencion_formatos;
create policy gt_052 on public.retencion_formatos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_053 on public.retencion_formatos;
create policy gt_053 on public.retencion_formatos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_054 on public.retencion_historial;
create policy gt_054 on public.retencion_historial for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_055 on public.retencion_historial;
create policy gt_055 on public.retencion_historial for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_056 on public.retencion_impuesto_versiones;
create policy gt_056 on public.retencion_impuesto_versiones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_057 on public.retencion_impuesto_versiones;
create policy gt_057 on public.retencion_impuesto_versiones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_058 on public.retencion_impuesto_versiones;
create policy gt_058 on public.retencion_impuesto_versiones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_059 on public.retencion_impuestos;
create policy gt_059 on public.retencion_impuestos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_060 on public.retencion_impuestos;
create policy gt_060 on public.retencion_impuestos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_061 on public.retencion_impuestos;
create policy gt_061 on public.retencion_impuestos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_062 on public.retencion_licencia_tipos;
create policy gt_062 on public.retencion_licencia_tipos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_063 on public.retencion_licencia_tipos;
create policy gt_063 on public.retencion_licencia_tipos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_064 on public.retencion_licencia_tipos;
create policy gt_064 on public.retencion_licencia_tipos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_065 on public.retencion_motivos_no_aplica;
create policy gt_065 on public.retencion_motivos_no_aplica for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_066 on public.retencion_motivos_no_aplica;
create policy gt_066 on public.retencion_motivos_no_aplica for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_067 on public.retencion_motivos_no_aplica;
create policy gt_067 on public.retencion_motivos_no_aplica for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_068 on public.retencion_numeros;
create policy gt_068 on public.retencion_numeros for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_069 on public.retencion_numeros;
create policy gt_069 on public.retencion_numeros for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_070 on public.retencion_parametro_claves;
create policy gt_070 on public.retencion_parametro_claves for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_071 on public.retencion_parametro_claves;
create policy gt_071 on public.retencion_parametro_claves for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_072 on public.retencion_parametro_claves;
create policy gt_072 on public.retencion_parametro_claves for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_073 on public.retencion_parametros;
create policy gt_073 on public.retencion_parametros for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_074 on public.retencion_parametros;
create policy gt_074 on public.retencion_parametros for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_075 on public.retencion_parametros;
create policy gt_075 on public.retencion_parametros for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_076 on public.retencion_periodos;
create policy gt_076 on public.retencion_periodos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_077 on public.retencion_periodos;
create policy gt_077 on public.retencion_periodos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_078 on public.retencion_regla_condiciones;
create policy gt_078 on public.retencion_regla_condiciones for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')) AND (EXISTS ( SELECT 1
   FROM retencion_reglas r
  WHERE ((r.id = retencion_regla_condiciones.regla_id) AND (r.estado = 'en_prueba'::text)))));
drop policy if exists gt_079 on public.retencion_regla_condiciones;
create policy gt_079 on public.retencion_regla_condiciones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_080 on public.retencion_regla_condiciones;
create policy gt_080 on public.retencion_regla_condiciones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_081 on public.retencion_regla_condiciones;
create policy gt_081 on public.retencion_regla_condiciones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_082 on public.retencion_regla_pasos;
create policy gt_082 on public.retencion_regla_pasos for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')) AND (EXISTS ( SELECT 1
   FROM retencion_reglas r
  WHERE ((r.id = retencion_regla_pasos.regla_id) AND (r.estado = 'en_prueba'::text)))));
drop policy if exists gt_083 on public.retencion_regla_pasos;
create policy gt_083 on public.retencion_regla_pasos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_084 on public.retencion_regla_pasos;
create policy gt_084 on public.retencion_regla_pasos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_085 on public.retencion_regla_pasos;
create policy gt_085 on public.retencion_regla_pasos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_086 on public.retencion_reglas;
create policy gt_086 on public.retencion_reglas for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_087 on public.retencion_reglas;
create policy gt_087 on public.retencion_reglas for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_088 on public.retencion_reglas;
create policy gt_088 on public.retencion_reglas for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_089 on public.retencion_reintegros;
create policy gt_089 on public.retencion_reintegros for SELECT to authenticated using (retencion_reintegros_permiso('lectura'::text));
drop policy if exists gt_090 on public.retencion_reintegros_importados;
create policy gt_090 on public.retencion_reintegros_importados for SELECT to authenticated using (retencion_reintegros_permiso('lectura'::text));
drop policy if exists gt_091 on public.retencion_series;
create policy gt_091 on public.retencion_series for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_092 on public.retencion_series;
create policy gt_092 on public.retencion_series for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_093 on public.retencion_supuestos;
create policy gt_093 on public.retencion_supuestos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_094 on public.retencion_supuestos;
create policy gt_094 on public.retencion_supuestos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_095 on public.retencion_supuestos;
create policy gt_095 on public.retencion_supuestos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_096 on public.retencion_tarifa_tramos;
create policy gt_096 on public.retencion_tarifa_tramos for DELETE to authenticated using ((select public.sd_fiscal_permiso('anular')) AND (EXISTS ( SELECT 1
   FROM retencion_tarifa_versiones v
  WHERE ((v.id = retencion_tarifa_tramos.version_id) AND (NOT v.cerrada)))));
drop policy if exists gt_097 on public.retencion_tarifa_tramos;
create policy gt_097 on public.retencion_tarifa_tramos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_098 on public.retencion_tarifa_tramos;
create policy gt_098 on public.retencion_tarifa_tramos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_099 on public.retencion_tarifa_tramos;
create policy gt_099 on public.retencion_tarifa_tramos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_100 on public.retencion_tarifa_versiones;
create policy gt_100 on public.retencion_tarifa_versiones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_101 on public.retencion_tarifa_versiones;
create policy gt_101 on public.retencion_tarifa_versiones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_102 on public.retencion_tarifa_versiones;
create policy gt_102 on public.retencion_tarifa_versiones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_103 on public.retencion_tarifas;
create policy gt_103 on public.retencion_tarifas for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_104 on public.retencion_tarifas;
create policy gt_104 on public.retencion_tarifas for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_105 on public.retencion_tarifas;
create policy gt_105 on public.retencion_tarifas for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_106 on public.retenciones;
create policy gt_106 on public.retenciones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_107 on public.retenciones;
create policy gt_107 on public.retenciones for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_108 on public.retenciones;
create policy gt_108 on public.retenciones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_109 on public.retenciones;
create policy gt_109 on public.retenciones for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_110 on public.retenciones;
create policy gt_110 on public.retenciones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_111 on public.retenciones;
create policy gt_111 on public.retenciones for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_112 on public.retenciones;
create policy gt_112 on public.retenciones for ALL to authenticated using (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas')))) with check (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas'))));
drop policy if exists gt_113 on public.retenciones_conceptos;
create policy gt_113 on public.retenciones_conceptos for INSERT to authenticated with check ((select public.sd_fiscal_permiso('crear')));
drop policy if exists gt_114 on public.retenciones_conceptos;
create policy gt_114 on public.retenciones_conceptos for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_115 on public.retenciones_conceptos;
create policy gt_115 on public.retenciones_conceptos for UPDATE to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
drop policy if exists gt_116 on public.retenciones_conceptos;
create policy gt_116 on public.retenciones_conceptos for ALL to authenticated using (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas')))) with check (((select public.sd_fiscal_permiso('editar')) or (select public.sd_fiscal_permiso('editar','finanzas'))));
drop policy if exists gt_117 on public.retenciones_secuencia;
create policy gt_117 on public.retenciones_secuencia for SELECT to authenticated using ((select public.sd_fiscal_permiso('ver')));
drop policy if exists gt_118 on public.retenciones_secuencia;
create policy gt_118 on public.retenciones_secuencia for ALL to authenticated using ((select public.sd_fiscal_permiso('editar'))) with check ((select public.sd_fiscal_permiso('editar')));
do $$ declare t text;begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) then
 foreach t in array array['retencion_agente_condiciones','retencion_agente_imagenes','retencion_clasificacion_codigos','retencion_clasificacion_valores','retencion_clasificaciones','retencion_contraparte_actividades','retencion_contraparte_perfiles','retencion_decisiones','retencion_documento_origenes','retencion_documentos','retencion_empresas_receptoras','retencion_ente_impuestos','retencion_ente_logos','retencion_entes','retencion_facturas_externas','retencion_formatos','retencion_historial','retencion_impuesto_versiones','retencion_impuestos','retencion_licencia_tipos','retencion_motivos_no_aplica','retencion_parametro_claves','retencion_parametros','retencion_periodos','retencion_regla_condiciones','retencion_regla_pasos','retencion_reglas','retencion_reintegros','retencion_supuestos','retencion_tarifa_tramos','retencion_tarifa_versiones','retencion_tarifas','retenciones','retenciones_conceptos'] loop
 if not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
 execute format('alter publication supabase_realtime add table public.%I',t);
 end if;end loop;end if;end $$;
notify pgrst,'reload schema';
commit;
