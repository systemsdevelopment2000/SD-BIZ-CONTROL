begin;
-- Liquidación interna. Se conserva la referencia privada en el renglón.
alter table nomina_renglones add column if not exists sd_egreso uuid unique references sd_movimientos;
create or replace function public.sd_pagar_nomina(renglon uuid,almacen uuid,importe numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 r public.nomina_renglones;
 p public.nomina_periodos;
 a public.almacenes;
 actor uuid;
 mov uuid;
 d jsonb;
 abono numeric;
begin
 if not coalesce(public.sd_fiscal_permiso('editar','rrhh') and public.sd_fiscal_permiso('crear','finanzas') and public.sd_fiscal_permiso('crear','salidas'),false) then
 raise exception 'Requiere autorización de RRHH, finanzas y salidas';
 end if;
 select id into strict actor from public.usuarios where auth_user_id=auth.uid() and activo;
 select * into strict a from public.almacenes where id=almacen and activo;
 select * into strict p from public.nomina_periodos where id=(select periodo_id from public.nomina_renglones where id=renglon) and eliminado_en is null and estado<>'pagada' for update;
 select * into strict r from public.nomina_renglones where id=renglon and periodo_id=p.id and estado='por_pagar' for update;
 if not exists(select from public.rrhh_empresas h join public.empresas e on e.rif=h.rif and e.activo where e.id=a.empresa_id and h.clave=p.empresa and h.moneda_pago='USD') then
 raise exception 'El RIF de la nómina en USD debe coincidir con la empresa activa';
 end if;
 if importe is distinct from r.neto_usd or importe<=0 then raise exception 'Revisa el importe actualizado'; end if;
 update public.sd_fondos set saldo=saldo-importe where empresa_id=a.empresa_id and almacen_id=a.id and moneda='USD' and saldo>=importe;
 if not found then raise exception 'Fondos USD insuficientes en este almacén'; end if;
 insert into public.sd_movimientos(empresa_id,origen,usuario_id,tipo,estado,motivo,items)
 values(a.empresa_id,a.id,actor,'egreso','Registrado','Pago de nómina',jsonb_build_array(jsonb_build_object('nombre','USD','cantidad',importe))) returning id into mov;
 for d in select * from jsonb_array_elements(r.deducciones) loop
 if d->>'id' is not null and (d->>'monto')::numeric>0 then
 select least(saldo,(d->>'monto')::numeric) into strict abono from public.anticipos_prestamos where id=(d->>'id')::uuid and personal_id=r.personal_id for update;
 if abono<>(d->>'monto')::numeric then raise exception 'Revisa el saldo del anticipo'; end if;
 insert into public.anticipos_pagos(anticipo_id,monto,origen,renglon_id,fecha,created_by) values((d->>'id')::uuid,abono,'nomina',r.id,current_date,actor::text);
 end if;
 end loop;
 update public.nomina_renglones set estado='pagada',pagada_por=actor::text,pagada_en=now(),monto_pagado=importe,moneda_pago='USD',sd_egreso=mov where id=r.id;
 update public.nomina_periodos set estado=case when exists(select from public.nomina_renglones where periodo_id=p.id and estado='por_pagar') then 'en_pago' else 'pagada' end where id=p.id;
 return mov;
end $$;
revoke all on function sd_pagar_nomina from public,anon;
grant execute on function sd_pagar_nomina to authenticated;
revoke insert,update on nomina_renglones from authenticated;
do $$ declare campos text;
begin
select string_agg(quote_ident(column_name),',') into campos from information_schema.columns where table_schema='public' and table_name='nomina_renglones' and column_name not in ('sd_egreso','pagada_en','pagada_por','monto_pagado','caja_id','caja_mov_id','moneda_pago','tasa_pago');
execute format('grant insert(%s) on public.nomina_renglones to authenticated',campos);
execute format('grant update(%s) on public.nomina_renglones to authenticated',(select string_agg(quote_ident(column_name),',') from information_schema.columns where table_schema='public' and table_name='nomina_renglones' and column_name not in ('sd_egreso','pagada_en','pagada_por','monto_pagado','caja_id','caja_mov_id','moneda_pago','tasa_pago','estado','periodo_id','id')));
end $$;
drop policy if exists sd_no_alta_pagada on nomina_renglones;
create policy sd_no_alta_pagada on nomina_renglones as restrictive for insert to authenticated with check(estado='por_pagar');
drop policy if exists sd_no_editar_pagada on nomina_renglones;
create policy sd_no_editar_pagada on nomina_renglones as restrictive for update to authenticated using(estado='por_pagar');
drop policy if exists sd_no_borrar_pagada on nomina_renglones;
create policy sd_no_borrar_pagada on nomina_renglones as restrictive for delete to authenticated using(estado='por_pagar');
commit;
