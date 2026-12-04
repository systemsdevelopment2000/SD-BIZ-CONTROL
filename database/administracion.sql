begin;

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(50) not null unique,
  descripcion text,
  nivel_jerarquico integer default 1,
  activo boolean default true
);
alter table public.roles add column if not exists clave text unique;
alter table public.roles add column if not exists color text not null default '#38bdf8';

create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid,
  email varchar(150) not null unique,
  nombre_completo varchar(200) not null,
  cedula varchar(20),
  telefono varchar(50),
  rol_id uuid references public.roles(id),
  activo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create unique index if not exists usuarios_auth_uidx on public.usuarios(auth_user_id);
alter table public.usuarios add column if not exists departamento text;
alter table public.usuarios add column if not exists archivado_en timestamptz;
alter table public.usuarios add column if not exists preferencias jsonb not null default '{}';

create table if not exists public.roles_permisos (
  rol_id uuid primary key references public.roles(id) on delete cascade,
  permisos jsonb not null default '{}'
);
create table if not exists public.config (
  clave text primary key,
  valor jsonb not null,
  actualizado_en timestamptz not null default now()
);
create table if not exists public.respaldos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios(id),
  generado_en timestamptz not null default now()
);

alter table public.roles enable row level security;
alter table public.usuarios enable row level security;
alter table public.roles_permisos enable row level security;
alter table public.config enable row level security;
alter table public.respaldos enable row level security;
revoke all on public.roles, public.usuarios, public.roles_permisos, public.config, public.respaldos from anon, authenticated;
grant select, insert, update, delete on public.roles, public.usuarios, public.roles_permisos, public.config, public.respaldos to service_role;

update public.roles set clave = 'admin' where clave is null and nombre = 'Superadministrador';
insert into public.roles (clave, nombre, descripcion, color)
values ('admin','Superadministrador','Administración del sistema','#00d2ff'),
       ('finanzas','Administrador de Finanzas','Tesorería y cobranzas','#10b981'),
       ('facturacion','Cajero / Facturación','Facturación y punto de venta','#38bdf8'),
       ('almacen','Jefe de Inventario','Almacenes y existencias','#f59e0b'),
       ('contador','Auditor Fiscal / Contador','Libros fiscales y contabilidad','#a855f7')
on conflict do nothing;

create or replace function public.sd_guardar_ajustes(
  p_usuario uuid, p_nombre text, p_telefono text, p_preferencias jsonb, p_empresa jsonb
) returns void language plpgsql set search_path = '' as $$
begin
  update public.usuarios
    set nombre_completo = p_nombre, telefono = p_telefono,
        preferencias = p_preferencias, updated_at = now()
    where id = p_usuario and activo and archivado_en is null;
  if not found then raise exception 'Cuenta sin acceso'; end if;
  if p_empresa is not null then
    insert into public.config(clave, valor) values ('empresa', p_empresa)
      on conflict (clave) do update set valor = excluded.valor, actualizado_en = now();
  end if;
end;
$$;
revoke all on function public.sd_guardar_ajustes(uuid,text,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.sd_guardar_ajustes(uuid,text,text,jsonb,jsonb) to service_role;

create or replace function public.sd_respaldo_sql()
returns text language plpgsql stable set search_path = '' as $$
declare
  tabla record;
  filas jsonb;
  columnas text;
  secuencia record;
  resultado text := E'-- Datos del esquema public de SD-BIZ. Aplicar sobre el esquema correspondiente vacío.
-- Las cuentas de Supabase Auth y los archivos de Storage se respaldan por separado.
BEGIN;
SET standard_conforming_strings = on;
SET CONSTRAINTS ALL DEFERRED;
';
begin
  for tabla in
    with recursive inventario as (
      select c.oid, c.relname
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relispartition
    ), dependencias as (
      select oid, array[oid] as ruta from inventario
      union all
      select d.oid, d.ruta || f.confrelid from dependencias d
        join pg_catalog.pg_constraint f on f.conrelid = d.ruta[array_length(d.ruta, 1)]
        join inventario i on i.oid = f.confrelid
        where f.contype = 'f' and not f.confrelid = any(d.ruta)
    )
    select i.oid, i.relname
    from inventario i join dependencias d using (oid)
    group by i.oid, i.relname
    order by max(array_length(d.ruta, 1)), i.relname
  loop
    execute format('select jsonb_agg(to_jsonb(t)) from public.%I t', tabla.relname) into filas;
    if filas is null then continue; end if;
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into columnas
      from pg_catalog.pg_attribute a
      where a.attrelid = tabla.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
    if columnas is null then continue; end if;
    resultado := resultado || format(
      E'INSERT INTO public.%1$I (%2$s) OVERRIDING SYSTEM VALUE SELECT %2$s FROM jsonb_populate_recordset(NULL::public.%1$I, %3$L::jsonb);
',
      tabla.relname, columnas, filas::text
    );
    for secuencia in
      select a.attname, pg_get_serial_sequence(format('public.%I', tabla.relname), a.attname) as nombre
      from pg_catalog.pg_attribute a
      where a.attrelid = tabla.oid and a.attnum > 0 and not a.attisdropped
    loop
      if secuencia.nombre is not null then
        resultado := resultado || format(
          E'SELECT setval(%L, max(%I)) FROM public.%I HAVING max(%I) IS NOT NULL;
',
          secuencia.nombre, secuencia.attname, tabla.relname, secuencia.attname
        );
      end if;
    end loop;
  end loop;
  return resultado || E'COMMIT;
';
end;
$$;
revoke all on function public.sd_respaldo_sql() from public, anon, authenticated;
grant execute on function public.sd_respaldo_sql() to service_role;

commit;
