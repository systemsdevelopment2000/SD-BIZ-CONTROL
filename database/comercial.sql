begin;
create table if not exists sd_crm(
 id uuid primary key default gen_random_uuid(),empresa_id uuid not null references empresas,cliente_id uuid not null references clientes,
 usuario_id uuid not null references usuarios,etapa text not null,canal text not null,nota text not null,proxima date,importe numeric not null default 0,fecha timestamptz default now());
create index if not exists sd_crm_cliente on sd_crm(empresa_id,cliente_id,fecha desc);
create table if not exists sd_publicaciones(
 id uuid primary key default gen_random_uuid(),empresa_id uuid not null references empresas,almacen_id uuid not null references almacenes,
 producto_id uuid not null references productos,publicado boolean not null default false,telefono text not null,imagen text,descripcion text,unique(almacen_id,producto_id));
create table if not exists sd_movimientos(
 id uuid primary key default gen_random_uuid(),empresa_id uuid not null references empresas,origen uuid not null references almacenes,destino uuid references almacenes,
 usuario_id uuid not null references usuarios,tipo text not null,estado text not null,motivo text not null,items jsonb not null,fecha timestamptz default now(),cierre timestamptz,recibido_por uuid references usuarios);
alter table sd_movimientos add column if not exists temporal boolean not null default false;
alter table sd_movimientos add column if not exists aprobado_por uuid references usuarios;
alter table sd_movimientos add column if not exists ejecutado_por uuid references usuarios;
alter table sd_movimientos add column if not exists ejecutado_en timestamptz;
create index if not exists sd_mov_fecha on sd_movimientos(empresa_id,fecha desc);
create table if not exists sd_fondos(
 empresa_id uuid not null references empresas,almacen_id uuid not null references almacenes,moneda text not null,saldo numeric not null default 0 check(saldo>=0),primary key(almacen_id,moneda));
do $$ declare t text;
begin
foreach t in array array['sd_crm','sd_publicaciones','sd_movimientos','sd_fondos'] loop
 execute format('alter table %I enable row level security',t);
 execute format('revoke all on %I from public,anon,authenticated',t);
 execute format('grant select,insert,update on %I to sd_biz_api',t);
 execute format('drop policy if exists sd_solo_backend on %I',t);
 execute format('create policy sd_solo_backend on %I to sd_biz_api using(true) with check(true)',t);
end loop;
end $$;
commit;
