begin;

-- Los perfiles anteriores conservan su identidad de Auth y reciben un alias visible.
update public.usuarios
set usuario = 'cuenta-' || replace(id::text, '-', '')
where usuario is null;

commit;
