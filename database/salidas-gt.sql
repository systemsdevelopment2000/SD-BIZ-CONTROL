begin;
-- Contratos de GT 3f776a84. El movimiento SD es la única autoridad sobre existencias.
alter table sd_movimientos add column if not exists ficha jsonb not null default '{}';
alter table sd_movimientos add column if not exists historial jsonb not null default '[]';
alter table sd_movimientos add column if not exists aprobado_en timestamptz;
alter table sd_movimientos add column if not exists cancelado_por uuid references usuarios;
alter table sd_movimientos add column if not exists razon_cancelacion text;
create table if not exists salidas_adjuntos(
  id uuid not null default gen_random_uuid(),
  modulo text not null,
  ref_id uuid not null,
  path text not null,
  nombre text not null,
  content_type text,
  tamano bigint,
  created_at timestamp with time zone not null default now(),
  created_by text,
  constraint salidas_adjuntos_modulo_check CHECK ((modulo = ANY (ARRAY['salida'::text, 'traslado'::text, 'salida_temporal'::text]))),
  constraint salidas_adjuntos_nombre_check CHECK ((length(btrim(nombre)) > 0)),
  constraint salidas_adjuntos_path_key UNIQUE (path),
  constraint salidas_adjuntos_pkey PRIMARY KEY (id),
  foreign key (ref_id) references sd_movimientos(id) on delete cascade
);
create table if not exists salidas_temporales(
  id uuid not null default gen_random_uuid(),
  codigo text not null,
  correlativo integer,
  estado text not null default 'pendiente'::text,
  items jsonb not null default '[]'::jsonb,
  solicitante text not null,
  unidad_solicitante text,
  motivo text,
  chofer_id uuid,
  chofer_nombre text,
  chofer_cedula text,
  vehiculo_id uuid,
  vehiculo_descripcion text,
  vehiculo_placa text,
  direccion_despacho text,
  direccion_destino text,
  fecha date,
  aprobada_por text,
  aprobada_por_nombre text,
  aprobada_en timestamp with time zone,
  firma text,
  en_transito_en timestamp with time zone,
  finalizada_en timestamp with time zone,
  duracion_min numeric,
  historial jsonb not null default '[]'::jsonb,
  actor text,
  actor_name text,
  created_by text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone,
  constraint salidas_temporales_estado_check CHECK ((estado = ANY (ARRAY['pendiente'::text, 'en_transito'::text, 'finalizada'::text]))),
  constraint salidas_temporales_firma_check CHECK (((firma IS NULL) OR (firma = ANY (ARRAY['leydis'::text, 'gerente'::text])))),
  constraint salidas_temporales_pkey PRIMARY KEY (id),
  foreign key (id) references sd_movimientos(id) on delete cascade
);
create table if not exists solicitudes_salida(
  id uuid not null default gen_random_uuid(),
  codigo text not null,
  scope text not null,
  tipo text not null,
  estado text not null default 'por_aprobar'::text,
  producto_id uuid,
  producto_nombre text,
  almacen_origen text,
  almacen_destino text,
  cantidad numeric,
  precio_unit numeric,
  fecha_entrega date,
  nota_entrega text,
  caja_id uuid,
  caja_destino_id uuid,
  monto numeric,
  moneda text,
  cuenta text,
  solicitante text not null,
  destino text,
  motivo text,
  historial jsonb not null default '[]'::jsonb,
  aprobada_por text,
  aprobada_en timestamp with time zone,
  ejecutada_por text,
  ejecutada_en timestamp with time zone,
  mov_id uuid,
  mov_ref text,
  actor text,
  actor_name text,
  created_at timestamp with time zone not null default now(),
  unidad_solicitante text,
  items jsonb,
  chofer_id uuid,
  chofer_nombre text,
  chofer_cedula text,
  vehiculo_id uuid,
  vehiculo_descripcion text,
  vehiculo_placa text,
  direccion_despacho text,
  direccion_destino text,
  consumo_interno boolean not null default false,
  correlativo_usuario integer,
  sede_origen text,
  equipo_mant_id uuid,
  equipo_mant_nota text,
  constraint solicitudes_salida_caja_destino_id_fkey FOREIGN KEY (caja_destino_id) REFERENCES cajas(id) ON DELETE SET NULL,
  constraint solicitudes_salida_caja_id_fkey FOREIGN KEY (caja_id) REFERENCES cajas(id) ON DELETE SET NULL,
  constraint solicitudes_salida_cantidad_check CHECK (((cantidad IS NULL) OR (cantidad > (0)::numeric))),
  constraint solicitudes_salida_estado_check CHECK ((estado = ANY (ARRAY['por_aprobar'::text, 'aprobada'::text, 'ejecutada'::text, 'cancelada'::text]))),
  constraint solicitudes_salida_monto_check CHECK (((monto IS NULL) OR (monto > (0)::numeric))),
  constraint solicitudes_salida_pkey PRIMARY KEY (id),
  constraint solicitudes_salida_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE SET NULL,
  constraint solicitudes_salida_scope_check CHECK ((scope = ANY (ARRAY['salida'::text, 'traslado'::text]))),
  constraint solicitudes_salida_tipo_check CHECK ((tipo = ANY (ARRAY['material'::text, 'dinero'::text]))),
  foreign key (id) references sd_movimientos(id) on delete cascade
);
create table if not exists traslados_transito(
  id uuid not null default gen_random_uuid(),
  codigo text not null,
  origen text not null,
  destino text not null,
  items jsonb not null default '[]'::jsonb,
  nota text,
  fotos_envio jsonb not null default '[]'::jsonb,
  enviado_por text,
  enviado_por_nombre text,
  created_at timestamp with time zone not null default now(),
  estado text not null default 'en_transito'::text,
  recibido_por text,
  recibido_por_nombre text,
  recibido_en timestamp with time zone,
  nota_recepcion text,
  fotos_recepcion jsonb not null default '[]'::jsonb,
  resultado jsonb,
  anulado_por text,
  anulado_en timestamp with time zone,
  motivo_anulacion text,
  constraint traslados_transito_codigo_key UNIQUE (codigo),
  constraint traslados_transito_estado_check CHECK ((estado = ANY (ARRAY['en_transito'::text, 'recibido'::text, 'anulado'::text]))),
  constraint traslados_transito_pkey PRIMARY KEY (id),
  foreign key (id) references sd_movimientos(id) on delete cascade
);
create index if not exists idx_salidas_adjuntos_ref ON public.salidas_adjuntos USING btree (modulo, ref_id);
create index if not exists idx_saltemp_created ON public.salidas_temporales USING btree (created_at DESC);
create index if not exists idx_saltemp_estado ON public.salidas_temporales USING btree (estado);
create index if not exists idx_sol_salida_estado ON public.solicitudes_salida USING btree (estado);
create index if not exists idx_sol_salida_scope_tipo ON public.solicitudes_salida USING btree (scope, tipo);
create index if not exists idx_solicitudes_salida_caja_destino_id ON public.solicitudes_salida USING btree (caja_destino_id);
create index if not exists idx_solicitudes_salida_caja_id ON public.solicitudes_salida USING btree (caja_id);
create index if not exists idx_solicitudes_salida_chofer_id ON public.solicitudes_salida USING btree (chofer_id);
create index if not exists idx_solicitudes_salida_producto_id ON public.solicitudes_salida USING btree (producto_id);
create index if not exists idx_solicitudes_salida_vehiculo_id ON public.solicitudes_salida USING btree (vehiculo_id);
create index if not exists traslados_transito_destino_idx ON public.traslados_transito USING btree (destino, estado, created_at DESC);
create index if not exists traslados_transito_origen_idx ON public.traslados_transito USING btree (origen, estado, created_at DESC);

create or replace function sd_acceso_salida(ref text, accion text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
 select from public.sd_movimientos m
 join public.usuarios u on u.auth_user_id=auth.uid() and u.activo and u.archivado_en is null
 join public.roles r on r.id=u.rol_id and r.activo
 join public.almacenes a on a.id in(m.origen,m.destino) and a.activo and a.empresa_id=m.empresa_id
 join public.sucursales s on s.id=a.sucursal_id and s.activo
 join public.empresas e on m.empresa_id=e.id and e.activo
 left join public.roles_permisos p on p.rol_id=r.id
 left join public.usuarios_empresas ue on ue.empresa_id=m.empresa_id and ue.usuario_id=u.id
 where m.id::text=ref and m.tipo in ('salida','traslado')
 and coalesce(auth.jwt()->'app_metadata'->>'cambio_clave','false')='false'
 and (r.clave='admin' or (
 ue.id is not null and (ue.sucursal_predeterminada_id is null or ue.sucursal_predeterminada_id=s.id)
 and (ue.rol_especifico_id is null or ue.rol_especifico_id=r.id)
 and p.permisos->'salidas'->>'ver'='true' and p.permisos->'salidas'->>accion='true'
 and p.permisos->'almacenes'->>a.id::text in ('TOTAL',case when accion='ver' then 'LECTURA' end))))
$$;
revoke all on function sd_acceso_salida from public,anon;
grant execute on function sd_acceso_salida to authenticated;
do $$ declare t text;
begin
foreach t in array array['solicitudes_salida','salidas_temporales','traslados_transito','salidas_adjuntos'] loop
 execute format('alter table %I enable row level security',t);
 execute format('revoke all on %I from public,anon,authenticated,sd_biz_api',t);
 execute format('grant select on %I to authenticated,sd_biz_api',t);
 execute format('drop policy if exists sd_lectura on %I',t);
 execute format('create policy sd_lectura on %I for select to authenticated using(public.sd_acceso_salida(%I::text,''ver''))',t,case when t='salidas_adjuntos' then 'ref_id' else 'id' end);
 execute format('drop policy if exists sd_api on %I',t);
 execute format('create policy sd_api on %I for select to sd_biz_api using(true)',t);
 if exists(select from pg_publication where pubname='supabase_realtime') and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
 execute format('alter publication supabase_realtime add table public.%I',t);
 end if;
end loop;
end $$;

grant insert,delete on salidas_adjuntos to authenticated;
drop policy if exists adj_crear on salidas_adjuntos;
drop policy if exists adj_borrar on salidas_adjuntos;
create policy adj_crear on salidas_adjuntos for insert to authenticated with check(sd_acceso_salida(ref_id::text,'crear'));
create policy adj_borrar on salidas_adjuntos for delete to authenticated using(sd_acceso_salida(ref_id::text,'crear'));
create or replace function sd_tope_adjuntos() returns trigger language plpgsql security definer set search_path='' as $$
declare clase text;
begin
 select case when temporal then 'salida_temporal' else tipo end into strict clase from public.sd_movimientos where id=new.ref_id for update;
 if new.modulo<>clase or split_part(new.path,'/',1)<>new.ref_id::text or new.tamano not between 0 and 10485760 then raise exception 'Adjunto inválido'; end if;
 if (select count(*) from public.salidas_adjuntos where ref_id=new.ref_id)>=4 then raise exception 'Máximo cuatro adjuntos'; end if;
 select nombre_completo into new.created_by from public.usuarios where auth_user_id=auth.uid();
 return new;
end $$;
revoke all on function sd_tope_adjuntos from public,anon,authenticated;
drop trigger if exists trg_salidas_adjuntos_tope on salidas_adjuntos;
create trigger trg_salidas_adjuntos_tope before insert on salidas_adjuntos for each row execute function sd_tope_adjuntos();
do $$ begin
if to_regclass('storage.buckets') is not null then
 insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('salidas-adjuntos','salidas-adjuntos',false,10485760,array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif','application/pdf']) on conflict(id) do nothing;
 drop policy if exists sd_adj_leer on storage.objects;
 drop policy if exists sd_adj_subir on storage.objects;
 drop policy if exists sd_adj_quitar on storage.objects;
 create policy sd_adj_leer on storage.objects for select to authenticated using(bucket_id='salidas-adjuntos' and public.sd_acceso_salida(split_part(name,'/',1),'ver'));
 create policy sd_adj_subir on storage.objects for insert to authenticated with check(bucket_id='salidas-adjuntos' and public.sd_acceso_salida(split_part(name,'/',1),'crear'));
 create policy sd_adj_quitar on storage.objects for delete to authenticated using(bucket_id='salidas-adjuntos' and public.sd_acceso_salida(split_part(name,'/',1),'crear'));
end if; end $$;

create or replace function sd_historial_salida() returns trigger language plpgsql security definer set search_path='' as $$
declare actor text; evento text;
begin
 if new.tipo not in ('salida','traslado') then return new;end if;
 if tg_op='UPDATE' and new.historial is distinct from old.historial then raise exception 'Historial inmutable';end if;
 if tg_op='UPDATE' and old.estado=new.estado and old.motivo=new.motivo and old.ficha=new.ficha and old.items=new.items and new.historial<>'[]' then return new;end if;
 if new.tipo='salida' and length(btrim(new.motivo))<3 and (tg_op='INSERT' or old.motivo<>new.motivo) then raise exception 'Escribe el motivo de la salida';end if;
 evento:=case new.estado when 'Por aprobar' then case when new.historial='[]' then 'creada' else 'editada' end when 'Aprobada' then 'aprobada' when 'Cancelada' then 'cancelada' when 'Cerrado' then case when new.temporal then 'finalizada' else 'recibida' end else 'ejecutada' end;
 select nombre_completo into actor from public.usuarios where id=case evento when 'aprobada' then new.aprobado_por when 'cancelada' then new.cancelado_por when 'ejecutada' then new.ejecutado_por when 'creada' then new.usuario_id when 'editada' then (new.ficha->>'editor')::uuid else new.recibido_por end;
 new.historial:=new.historial||jsonb_build_array(jsonb_build_object('evento',evento,'actor',actor,'at',case when evento='creada' then new.fecha else now() end,'motivo',coalesce(new.razon_cancelacion,new.motivo)));
 return new;
end $$;
revoke all on function sd_historial_salida from public,anon,authenticated;
drop trigger if exists sd_historial_salida on sd_movimientos;
create trigger sd_historial_salida before insert or update on sd_movimientos for each row execute function sd_historial_salida();

create or replace function sd_proyectar_salida() returns trigger language plpgsql security definer set search_path='' as $$
declare f jsonb:=new.ficha; cod text:=upper(left(new.id::text,8)||substring(new.id::text,10,4)||right(new.id::text,4)); persona text; autor text; ejecutor text; receptor text; ori text; dest text; detalles jsonb; solicitado text;
begin
 if new.tipo not in ('salida','traslado') then return null;end if;
 select nombre_completo into persona from public.usuarios where id=new.usuario_id;
 select nombre_completo into autor from public.usuarios where id=new.aprobado_por;
 select nombre_completo into ejecutor from public.usuarios where id=new.ejecutado_por;
 select nombre_completo into receptor from public.usuarios where id=new.recibido_por;
 select nombre into ori from public.almacenes where id=new.origen;
 select nombre into dest from public.almacenes where id=new.destino;
 solicitado:=coalesce(f->>'solicitante',persona,'');
 select jsonb_agg(i||jsonb_build_object('producto_nombre',i->>'nombre','almacen',ori) order by pos) into detalles from jsonb_array_elements(new.items) with ordinality l(i,pos);
 insert into public.solicitudes_salida(id,codigo,scope,tipo,estado,producto_id,producto_nombre,almacen_origen,almacen_destino,cantidad,precio_unit,fecha_entrega,nota_entrega,solicitante,destino,motivo,historial,aprobada_por,aprobada_en,ejecutada_por,ejecutada_en,actor,actor_name,created_at,unidad_solicitante,items,chofer_nombre,chofer_cedula,vehiculo_placa,vehiculo_descripcion,direccion_despacho,direccion_destino,consumo_interno)
 values(new.id,cod,new.tipo,'material',case new.estado when 'Por aprobar' then 'por_aprobar' when 'Aprobada' then 'aprobada' when 'Cancelada' then 'cancelada' else 'ejecutada' end,(detalles->0->>'producto_id')::uuid,detalles->0->>'nombre',ori,dest,(detalles->0->>'cantidad')::numeric,(detalles->0->>'precio_unit')::numeric,(f->>'fecha_entrega')::date,f->>'nota_entrega',solicitado,coalesce(dest,f->>'destino'),new.motivo,new.historial,autor,new.aprobado_en,ejecutor,new.ejecutado_en,persona,persona,new.fecha,f->>'unidad_solicitante',detalles,f->>'chofer_nombre',f->>'chofer_cedula',f->>'vehiculo_placa',f->>'vehiculo_descripcion',f->>'direccion_despacho',f->>'direccion_destino',coalesce((f->>'consumo_interno')::boolean,false))
 on conflict(id) do update set estado=excluded.estado,items=excluded.items,historial=excluded.historial,aprobada_por=excluded.aprobada_por,aprobada_en=excluded.aprobada_en,ejecutada_por=excluded.ejecutada_por,ejecutada_en=excluded.ejecutada_en,motivo=excluded.motivo,nota_entrega=excluded.nota_entrega,producto_id=excluded.producto_id,producto_nombre=excluded.producto_nombre,cantidad=excluded.cantidad,precio_unit=excluded.precio_unit;
 if new.temporal and new.estado<>'Cancelada' then
 insert into public.salidas_temporales(id,codigo,estado,items,solicitante,unidad_solicitante,motivo,chofer_nombre,chofer_cedula,vehiculo_placa,vehiculo_descripcion,direccion_despacho,direccion_destino,fecha,aprobada_por,aprobada_por_nombre,aprobada_en,en_transito_en,finalizada_en,duracion_min,historial,actor,actor_name,created_by,created_at,updated_at)
 values(new.id,cod,case new.estado when 'Temporal' then 'en_transito' when 'Cerrado' then 'finalizada' else 'pendiente' end,detalles,solicitado,f->>'unidad_solicitante',new.motivo,f->>'chofer_nombre',f->>'chofer_cedula',f->>'vehiculo_placa',f->>'vehiculo_descripcion',f->>'direccion_despacho',f->>'direccion_destino',(new.fecha at time zone 'America/Caracas')::date,autor,autor,new.aprobado_en,new.ejecutado_en,new.cierre,extract(epoch from new.cierre-new.ejecutado_en)/60,new.historial,persona,persona,persona,new.fecha,now())
 on conflict(id) do update set estado=excluded.estado,items=excluded.items,historial=excluded.historial,aprobada_por=autor,aprobada_por_nombre=autor,aprobada_en=new.aprobado_en,en_transito_en=new.ejecutado_en,finalizada_en=new.cierre,duracion_min=excluded.duracion_min,updated_at=now(),motivo=new.motivo;
 elsif new.temporal then delete from public.salidas_temporales where id=new.id;
 elsif new.tipo='traslado' and new.ejecutado_en is not null then
 insert into public.traslados_transito(id,codigo,origen,destino,items,nota,enviado_por,enviado_por_nombre,created_at,estado,recibido_por,recibido_por_nombre,recibido_en,resultado)
 values(new.id,cod,ori,dest,detalles,new.motivo,ejecutor,ejecutor,new.ejecutado_en,case when new.cierre is null then 'en_transito' else 'recibido' end,receptor,receptor,new.cierre,case when new.cierre is not null then new.items end)
 on conflict(id) do update set estado=excluded.estado,recibido_por=receptor,recibido_por_nombre=receptor,recibido_en=new.cierre,resultado=excluded.resultado;
 end if;
 return null;
end $$;
revoke all on function sd_proyectar_salida from public,anon,authenticated;
drop trigger if exists sd_proyectar_salida on sd_movimientos;
create trigger sd_proyectar_salida after insert or update on sd_movimientos for each row execute function sd_proyectar_salida();
update sd_movimientos m set ficha=ficha where tipo in ('salida','traslado') and not exists(select from solicitudes_salida where id=m.id);
commit;
