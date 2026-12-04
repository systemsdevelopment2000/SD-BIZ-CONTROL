begin;

alter table public.respaldos
  alter column usuario_id drop not null,
  add column if not exists canal text not null default 'descarga' check (canal in ('descarga','correo','automatico')),
  add column if not exists estado text not null default 'completado' check (estado in ('en_proceso','completado','fallido')),
  add column if not exists confirmado_en timestamptz,
  add column if not exists intento uuid;

create or replace function public.sd_reclamar_respaldo_automatico()
returns table(id bigint, intento uuid) language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(12659177);
  if exists (
    select 1 from public.respaldos r
    where r.canal = 'automatico' and (
      (r.estado = 'completado' and r.confirmado_en > now() - interval '30 days')
      or (r.estado = 'en_proceso' and r.generado_en > now() - interval '15 minutes')
    )
  ) then return; end if;
  update public.respaldos r set estado = 'fallido'
    where r.canal = 'automatico' and r.estado = 'en_proceso';
  return query insert into public.respaldos(canal, estado, intento)
    values ('automatico', 'en_proceso', gen_random_uuid())
    returning respaldos.id, respaldos.intento;
end;
$$;
revoke all on function public.sd_reclamar_respaldo_automatico() from public, anon, authenticated;
grant execute on function public.sd_reclamar_respaldo_automatico() to service_role;

commit;
