import {
  exigeMotivoSalida,
  MOTIVO_SALIDA_MINIMO,
  MSG_MOTIVO_SALIDA,
} from '../packages/fiscal-gt/1.3.0/modules/salidas/salidas.repository.js';
import { randomUUID } from 'node:crypto';
import { validarConteo } from '../packages/fiscal-gt/1.3.0/modules/inventario/recepcionDetalleTraslado.js';
import { efectosInventario } from '../packages/fiscal-gt/1.3.0/modules/salidas/salidaTemporalAjuste.js';
export const acciones = {
  crm: 'clientes',
  publicar: 'catalogo',
  editarSalida: 'salidas',
  aprobar: 'salidas',
  cancelar: 'salidas',
  ejecutar: 'salidas',
  salida: 'salidas',
  traslado: 'salidas',
  entrada: 'salidas',
  retorno: 'salidas',
  recepcion: 'salidas',
  ingreso: 'finanzas',
  egreso: 'finanzas',
  traspaso: 'finanzas',
};
export async function catalogo(db, id) {
  return (
    await db.query(
      `select e.razon_social tienda,p.nombre,b.descripcion,b.imagen,b.telefono,
 coalesce(c.nombre,'General') categoria,p.precio_venta_usd::float8 precio,
 case when p.tipo_producto='SERVICIO' then true when p.maneja_lotes then exists(
 select from lotes l where l.empresa_id=b.empresa_id and l.almacen_id=a.id and l.producto_id=p.id and l.activo and l.cantidad_disponible>0 and l.fecha_vencimiento>=(now() at time zone 'America/Caracas')::date)
 else coalesce(x.cantidad_disponible,0)>0 end disponible
 from sd_publicaciones b join empresas e on e.id=b.empresa_id and e.activo
 join almacenes a on a.id=b.almacen_id and a.empresa_id=e.id and a.activo
 join sucursales s on s.id=a.sucursal_id and s.empresa_id=e.id and s.activo
 join productos p on p.id=b.producto_id and p.empresa_id=e.id and p.activo
 left join categorias_productos c on c.id=p.categoria_id and c.empresa_id=e.id
 left join existencias x on x.almacen_id=a.id and x.producto_id=p.id and x.empresa_id=e.id
 where b.publicado and b.almacen_id=$1 order by p.nombre,p.id`,
      [id],
    )
  ).rows;
}
export async function leerComercial({ allowed, rows, e, a }) {
  return {
    crm: allowed('clientes')
      ? await rows(
          'select c.*,u.nombre_completo responsable from sd_crm c join usuarios u on u.id=c.usuario_id where c.empresa_id=$1 order by fecha desc',
          e,
        )
      : [],
    publicaciones: allowed('catalogo')
      ? await rows(
          'select producto_id,publicado,imagen,descripcion,telefono from sd_publicaciones where empresa_id=$1 and almacen_id=$2',
          e,
          a,
        )
      : [],
    fondos: allowed('finanzas')
      ? await rows('select moneda,saldo from sd_fondos where empresa_id=$1 and almacen_id=$2', e, a)
      : [],
    movimientos: allowed('salidas', 'finanzas')
      ? await rows(
          `select id,origen,destino,tipo,estado,motivo,items,fecha,cierre,temporal,ejecutado_en,(select nombre_completo from usuarios where id=sd_movimientos.usuario_id) registrado_por,(select to_jsonb(g) from solicitudes_salida g where g.id=sd_movimientos.id) solicitud,(select to_jsonb(t) from salidas_temporales t where t.id=sd_movimientos.id) pase,(select count(*) from salidas_adjuntos ad where ad.ref_id=sd_movimientos.id) adjuntos from sd_movimientos
 where empresa_id=$1 and (origen=$2 or destino=$2) and case when tipo in ('ingreso','egreso','traspaso') then $3::boolean else $4::boolean end order by fecha desc`,
          e,
          a,
          allowed('finanzas'),
          allowed('salidas'),
        )
      : [],
  };
}
export async function comercial({
  op,
  d,
  e,
  a,
  uid,
  sedes,
  one,
  query,
  rows,
  insert,
  finish,
  check,
  str,
  number,
  round,
  stock,
  today,
}) {
  if (op === 'crm') {
    check(await one('select id from clientes where id=$1 and empresa_id=$2 and activo', d.cliente, e));
    check(['Prospecto', 'Contacto', 'Propuesta', 'Ganada', 'Perdida'].includes(d.etapa));
    return finish(
      'sd_crm',
      await insert('sd_crm', {
        empresa_id: e,
        usuario_id: uid,
        cliente_id: d.cliente,
        canal: str(d.canal),
        nota: str(d.nota, 2000),
        etapa: d.etapa,
        proxima: d.proxima || null,
        importe: number(d.importe),
      }),
    );
  }
  if (op === 'publicar') {
    check(await one('select id from productos where id=$1 and empresa_id=$2 and activo', d.producto, e));
    check(
      typeof d.publicado === 'boolean' && /^\d{8,15}$/.test(str(d.telefono, 15)),
      'Usa el número de WhatsApp con código de país.',
    );
    const imagen = d.imagen ? str(d.imagen, 1200) : null;
    if (imagen)
      check(/^https:\/\/[^\s]+$/.test(imagen) && !new URL(imagen).username, 'Usa una URL HTTPS pública.');
    const [row] = await query(
      `insert into sd_publicaciones(empresa_id,almacen_id,producto_id,publicado,telefono,imagen,descripcion) values($1,$2,$3,$4,$5,$6,$7)
 on conflict(almacen_id,producto_id) do update set publicado=excluded.publicado,telefono=excluded.telefono,imagen=excluded.imagen,descripcion=excluded.descripcion returning id`,
      e,
      a,
      d.producto,
      d.publicado,
      d.telefono,
      imagen,
      d.descripcion ? str(d.descripcion, 800) : '',
    );
    return finish('sd_publicaciones', row.id);
  }
  const table = 'sd_movimientos',
    cerrar = ['recepcion', 'retorno'].includes(op);
  const ejecutar = op === 'ejecutar',
    solicitud = ['salida', 'traslado'].includes(op);
  if (op === 'editarSalida') {
    const m = await one(
      "select * from sd_movimientos where empresa_id=$1 and origen=$2 and id=$3 and tipo in ('salida','traslado') for update",
      e,
      a,
      d.id,
    );
    check(m && ['Por aprobar', 'Aprobada'].includes(m.estado), 'Solicitud no editable.', 409);
    const motivo = str(d.motivo, 500);
    check(!exigeMotivoSalida(m.tipo, 'material') || motivo.length >= MOTIVO_SALIDA_MINIMO, MSG_MOTIVO_SALIDA);
    const items = m.items.map((p, i) => ({ ...p, cantidad: number(d.cantidades?.[i], 0.0001) }));
    await query(
      "update sd_movimientos set estado='Por aprobar',aprobado_por=null,aprobado_en=null,motivo=$1,items=$2,ficha=$3 where id=$4",
      motivo,
      JSON.stringify(items),
      JSON.stringify({ ...m.ficha, editor: uid, nota_entrega: d.nota ? str(d.nota, 500) : null }),
      m.id,
    );
    return finish(table, m.id);
  }
  if (ejecutar || op === 'aprobar' || op === 'cancelar') {
    const m = await one(
      "select * from sd_movimientos where empresa_id=$1 and origen=$2 and id=$3 and tipo in ('salida','traslado') for update",
      e,
      a,
      d.id,
    );
    check(m && ['Por aprobar', 'Aprobada'].includes(m.estado), 'Solicitud no disponible.', 409);
    if (!ejecutar) {
      check(op === 'cancelar' || m.estado === 'Por aprobar', 'Ya se aprobó.', 409);
      if (op === 'aprobar')
        await query(
          "update sd_movimientos set estado='Aprobada',aprobado_por=$1,aprobado_en=now() where id=$2",
          uid,
          m.id,
        );
      else
        await query(
          "update sd_movimientos set estado='Cancelada',cancelado_por=$1,razon_cancelacion=$2 where id=$3",
          uid,
          str(d.motivo, 500),
          m.id,
        );
      return finish(table, m.id);
    }
    check(m.estado === 'Aprobada', 'Primero se debe aprobar la solicitud.', 409);
    op = m.tipo;
    d = {
      id: m.id,
      motivo: m.motivo,
      destino: m.destino,
      temporal: m.temporal,
      items: m.items.map((p) => ({ id: p.producto_id, cantidad: p.cantidad })),
    };
  }
  const id = cerrar || ejecutar ? d.id : randomUUID(),
    destino = ['traslado', 'traspaso'].includes(op) ? str(d.destino) : null;
  if (destino)
    check(
      destino !== a && sedes.some((s) => s.empresaId === e && s.id === destino && s.acceso === 'TOTAL'),
      'Destino no autorizado',
      403,
    );
  const items = [];
  async function mover(p, qty, almacen, tipo) {
    if (!qty) return;
    if (p.lote) {
      const r = await query(
        `insert into lotes(empresa_id,almacen_id,producto_id,numero_lote,fecha_vencimiento,cantidad_disponible) values($1,$2,$3,$4,$5,$6)
 on conflict(producto_id,almacen_id,numero_lote) do update set cantidad_disponible=lotes.cantidad_disponible+excluded.cantidad_disponible where lotes.empresa_id=excluded.empresa_id and lotes.fecha_vencimiento=excluded.fecha_vencimiento and lotes.activo returning id`,
        e,
        almacen,
        p.producto_id,
        p.lote,
        p.vence,
        qty,
      );
      check(r.length, 'El lote en destino tiene otra fecha o está inactivo.');
    }
    const producto = await one(
      'select costo_promedio_usd costo from productos where id=$1 and empresa_id=$2',
      p.producto_id,
      e,
    );
    await stock(p.producto_id, qty, producto.costo, id, id.slice(0, 8), tipo, almacen);
  }
  if (cerrar) {
    const m = await one('select * from sd_movimientos where empresa_id=$1 and id=$2 for update', e, id);
    check(
      m &&
        (op === 'recepcion'
          ? m.destino === a && m.estado === 'En tránsito'
          : m.origen === a && m.estado === 'Temporal'),
      'Movimiento cerrado o fuera de esta sede.',
      409,
    );
    for (const [i, p] of m.items.entries()) {
      const conteo =
        op === 'retorno'
          ? { cantidad_recibida: p.cantidad }
          : validarConteo(p, String(d.conteo?.[i]), String(d.motivos?.[i] || ''));
      check(conteo, 'Revisa las cantidades y justifica cada diferencia.');
      await mover(p, conteo.cantidad_recibida, a, op === 'retorno' ? 'RETORNO' : 'TRASLADO_ENTRADA');
      await mover(p, round(p.cantidad - conteo.cantidad_recibida), m.origen, 'REVERSO_TRASLADO');
      items.push({ ...p, ...conteo });
    }
    await query(
      "update sd_movimientos set estado='Cerrado',recibido_por=$2,cierre=now(),items=$3 where id=$1",
      id,
      uid,
      JSON.stringify(items),
    );
    return finish(table, id);
  }
  const motivo = str(d.motivo, 500);
  if (acciones[op] === 'finanzas') {
    const cantidad = number(d.cantidad, 0.01),
      moneda = d.moneda;
    check(['USD', 'VES'].includes(moneda));
    async function fondos(s, delta) {
      await query(
        'insert into sd_fondos(empresa_id,almacen_id,moneda) values($1,$2,$3) on conflict do nothing',
        e,
        s,
        moneda,
      );
      check(
        (
          await query(
            'update sd_fondos set saldo=saldo+$4 where empresa_id=$1 and almacen_id=$2 and moneda=$3 and saldo+$4>=0 returning saldo',
            e,
            s,
            moneda,
            delta,
          )
        ).length,
        'Saldo insuficiente.',
      );
    }
    await fondos(a, op === 'ingreso' ? cantidad : -cantidad);
    if (destino) await fondos(destino, cantidad);
    items.push({ nombre: moneda, cantidad });
  } else {
    check(Array.isArray(d.items) && d.items.length && d.items.length <= 100, 'Selecciona los productos.');
    for (const it of d.items) {
      const p = await one(
        "select id producto_id,nombre,maneja_lotes,codigo_interno producto_sku,precio_venta_usd precio_unit,(select codigo from unidades_medida where id=productos.unidad_medida_id) unidad from productos where empresa_id=$1 and id=$2 and activo and tipo_producto='BIEN' for update",
        e,
        it.id,
      );
      check(p, 'Producto no disponible.');
      let qty = number(it.cantidad, 0.0001);
      if (solicitud || !p.maneja_lotes) {
        items.push({ ...p, cantidad: qty });
        continue;
      }
      check(op !== 'entrada', 'Registra la entrada de lotes desde Compras.');
      for (const l of await rows(
        'select id,numero_lote lote,fecha_vencimiento vence,cantidad_disponible n from lotes where empresa_id=$1 and almacen_id=$2 and producto_id=$3 and fecha_vencimiento>=$4 and activo and cantidad_disponible>0 order by fecha_vencimiento,id for update',
        e,
        a,
        it.id,
        today,
      )) {
        const cantidad = Math.min(qty, l.n);
        await query('update lotes set cantidad_disponible=cantidad_disponible-$1 where id=$2', cantidad, l.id);
        items.push({ ...p, cantidad, lote: l.lote, vence: l.vence });
        qty = round(qty - cantidad);
        if (!qty) break;
      }
      check(!qty, 'Lotes vigentes insuficientes.');
    }
    if (solicitud) {
      check(!exigeMotivoSalida(op, 'material') || motivo.length >= MOTIVO_SALIDA_MINIMO, MSG_MOTIVO_SALIDA);
      const ficha = { consumo_interno: op === 'salida' && d.consumo_interno === true };
      for (const k of [
        'solicitante',
        'unidad_solicitante',
        'chofer_nombre',
        'chofer_cedula',
        'vehiculo_placa',
        'vehiculo_descripcion',
        'direccion_despacho',
        'direccion_destino',
        'fecha_entrega',
        'nota_entrega',
      ])
        if (d[k]) ficha[k] = str(d[k], 500);
      await insert(table, {
        id,
        empresa_id: e,
        origen: a,
        destino,
        usuario_id: uid,
        tipo: op,
        ficha: JSON.stringify(ficha),
        estado: 'Por aprobar',
        temporal: op === 'salida' && !!d.temporal,
        motivo,
        items: JSON.stringify(items),
      });
      return finish(table, id);
    }
    const efectos = efectosInventario(
      items.map((i) => ({ ...i, almacen: a })),
      'activa',
    );
    for (const p of efectos.values())
      await mover(p, op === 'entrada' ? p.salida : -p.salida, a, destino ? 'TRASLADO_SALIDA' : op.toUpperCase());
  }
  if (ejecutar) {
    await query(
      'update sd_movimientos set estado=$1,ejecutado_por=$2,ejecutado_en=now(),items=$3 where id=$4',
      destino ? 'En tránsito' : d.temporal ? 'Temporal' : 'Ejecutada',
      uid,
      JSON.stringify(items),
      id,
    );
    return finish(table, id);
  }
  await insert(table, {
    id,
    empresa_id: e,
    origen: a,
    destino,
    usuario_id: uid,
    tipo: op,
    estado: 'Registrado',
    motivo,
    items: JSON.stringify(items),
  });
  return finish(table, id);
}
