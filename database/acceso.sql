begin;

alter table public.usuarios
  add column if not exists usuario text,
  add column if not exists modo_interfaz text not null default 'pro' check (modo_interfaz in ('lite', 'pro'));
create unique index if not exists sd_usuarios_usuario_unique on public.usuarios(lower(usuario)) where usuario is not null;

create schema if not exists sd_privado;
revoke all on schema sd_privado from public, anon, authenticated;

create table if not exists sd_privado.recuperacion (
  usuario_id uuid primary key references public.usuarios(id) on delete cascade,
  respuestas text[] not null check (cardinality(respuestas) in (0, 2)),
  ventana_desde timestamptz not null default now(),
  intentos integer not null default 0
);

create or replace function public.sd_configurar_preguntas(p_usuario uuid, p_respuestas text[])
returns void language sql security definer set search_path = '' as $$
  insert into sd_privado.recuperacion(usuario_id, respuestas) values (p_usuario, p_respuestas)
    on conflict (usuario_id) do update set respuestas = excluded.respuestas,
      ventana_desde = now(), intentos = 0;
$$;

create or replace function public.sd_intento_recuperacion(p_usuario uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare datos sd_privado.recuperacion%rowtype;
begin
  insert into sd_privado.recuperacion(usuario_id, respuestas) values (p_usuario, '{}')
    on conflict (usuario_id) do nothing;

  update sd_privado.recuperacion
    set intentos = case when ventana_desde + interval '30 minutes' <= now() then 1 else intentos + 1 end,
        ventana_desde = case when ventana_desde + interval '30 minutes' <= now() then now() else ventana_desde end
    where usuario_id = p_usuario
      and (intentos < 5 or ventana_desde + interval '30 minutes' <= now())
    returning * into datos;
  if not found then return null; end if;
  return datos.respuestas;
end;
$$;

revoke all on function public.sd_configurar_preguntas(uuid, text[]), public.sd_intento_recuperacion(uuid) from public, anon, authenticated;
grant execute on function public.sd_configurar_preguntas(uuid, text[]), public.sd_intento_recuperacion(uuid) to service_role;

create or replace function public.sd_guardar_modo(p_usuario uuid, p_modo text)
returns void language sql set search_path = '' as $$
  update public.usuarios set modo_interfaz = p_modo
    where id = p_usuario and activo and archivado_en is null;
$$;
revoke all on function public.sd_guardar_modo(uuid, text) from public, anon, authenticated;
grant execute on function public.sd_guardar_modo(uuid, text) to service_role;

commit;
