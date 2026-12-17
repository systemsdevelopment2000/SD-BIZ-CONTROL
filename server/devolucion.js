import { round } from './libro.js';
export async function devolver({
  d,
  e,
  s,
  a,
  uid,
  today,
  one,
  rows,
  query,
  insert,
  finish,
  stock,
  asiento,
  number,
  check,
  str,
}) {
  const f = await one(
    'select * from facturas_venta where id=$1 and empresa_id=$2 and almacen_id=$3 for update',
    d.facturaId,
    e,
    a,
  );
  check(f && ['PENDIENTE', 'PAGADA', 'PARCIAL'].includes(f.estado), 'Factura no disponible para devolución.');
  const detalles = await rows(
    `select l.*,p.tipo_producto,p.maneja_lotes,
 (select costo_unitario_usd from movimientos_kardex where documento_id=l.factura_id and producto_id=p.id and tipo_movimiento='SALIDA_VENTA' limit 1) costo,
 coalesce((select sum(cantidad) from sd_devoluciones where detalle_id=l.id),0) devuelto
 from facturas_venta_detalles l join productos p on p.id=l.producto_id and p.empresa_id=$2 where factura_id=$1 order by p.id,l.id for update of p`,
    f.id,
    e,
  );
  const prev = await one(
    'select coalesce(sum(subtotal_usd+monto_iva_usd),0) base,coalesce(sum(monto_igtf_usd),0) igtf from notas_credito_venta where factura_origen_id=$1',
    f.id,
  );
  const impuestos = {
    baseImponibleGeneralUSD: 0,
    baseImponibleReducidaUSD: 0,
    montoExentoUSD: 0,
    montoExoneradoUSD: 0,
    montoIVAGeneralUSD: 0,
    montoIVAReducidoUSD: 0,
  };
  let subtotal = 0,
    iva = 0,
    costo = 0,
    completa = true;
  const lines = [];
  for (const l of detalles) {
    const cantidad = number(d.cantidades?.[l.id] ?? 0);
    const hasta = round(l.devuelto + cantidad);
    check(hasta <= l.cantidad, 'La cantidad supera el saldo por devolver.');
    if (hasta < l.cantidad) completa = false;
    if (!cantidad) continue;
    const prorrata = (v) => round(round((v * hasta) / l.cantidad) - round((v * l.devuelto) / l.cantidad));
    const base = prorrata(round(l.subtotal_neto_usd - l.monto_iva_usd)),
      tax = prorrata(l.monto_iva_usd);
    subtotal = round(subtotal + base);
    iva = round(iva + tax);
    const key = {
      GRAVADO_GENERAL: 'baseImponibleGeneralUSD',
      GRAVADO_REDUCIDO: 'baseImponibleReducidaUSD',
      EXENTO: 'montoExentoUSD',
      EXONERADO: 'montoExoneradoUSD',
    }[l.clasificacion_fiscal];
    check(key, 'Clasificación incompatible.');
    impuestos[key] += base;
    impuestos[l.alicuota_iva_porcentaje === 8 ? 'montoIVAReducidoUSD' : 'montoIVAGeneralUSD'] += tax;
    if (l.tipo_producto === 'BIEN') {
      check(l.costo != null, 'Falta costo histórico.');
      costo = round(costo + prorrata(round(l.costo * l.cantidad)));
    }
    lines.push({ l, cantidad, base, iva: tax });
  }
  check(subtotal + iva > 0, 'Selecciona al menos una cantidad.');
  const igtf = round(
    (completa
      ? f.monto_igtf_usd
      : round((f.monto_igtf_usd * (prev.base + subtotal + iva)) / (f.total_factura_usd - f.monto_igtf_usd))) -
      prev.igtf,
  );
  impuestos.montoIGTFUSD = igtf;
  const total = round(subtotal + iva + igtf);
  const b = await one(
    'select * from cuentas_por_cobrar where factura_id=$1 and empresa_id=$2 for update',
    f.id,
    e,
  );
  const aplicado = Math.min(b?.saldo_pendiente_usd || 0, total),
    saldo = round((b?.saldo_pendiente_usd || 0) - aplicado);
  if (aplicado)
    await query(
      'update cuentas_por_cobrar set saldo_pendiente_usd=$1,estado=$2 where id=$3',
      saldo,
      saldo ? 'PARCIAL' : 'PAGADA',
      b.id,
    );
  await query(
    'update facturas_venta set estado=$1 where id=$2',
    completa ? 'ANULADA_POR_NC' : saldo ? 'PENDIENTE' : 'PAGADA',
    f.id,
  );
  const [seq] = await query(
    `insert into series_fiscales(empresa_id,sucursal_id,tipo_documento,medio_emision,serie,correlativo_actual) values($1,$2,'NOTA_CREDITO','DIGITAL','NC',1)
on conflict(sucursal_id,tipo_documento,serie,medio_emision) do update set correlativo_actual=series_fiscales.correlativo_actual+1 where series_fiscales.activo and series_fiscales.empresa_id=$1 returning correlativo_actual`,
    e,
    s,
  );
  check(seq, 'Serie NC desactivada.');
  const numero = 'NC-' + String(seq.correlativo_actual).padStart(8, '0'),
    tasa = f.tasa_bcv_aplicada;
  const id = await insert('notas_credito_venta', {
    empresa_id: e,
    sucursal_id: s,
    factura_origen_id: f.id,
    numero_nota: numero,
    numero_control: numero,
    fecha_emision: today,
    motivo: str(d.motivo),
    tasa_bcv_aplicada: tasa,
    subtotal_usd: subtotal,
    monto_iva_usd: iva,
    monto_igtf_usd: igtf,
    credito_cliente_usd: round(total - aplicado),
    total_nota_usd: total,
    total_nota_ves: Math.round(total * tasa * 100) / 100,
    usuario_id: uid,
  });
  for (const { l, cantidad, base, iva } of lines) {
    await query(
      'insert into sd_devoluciones(nota_id,detalle_id,cantidad,base,iva) values($1,$2,$3,$4,$5)',
      id,
      l.id,
      cantidad,
      base,
      iva,
    );
    if (l.tipo_producto !== 'BIEN') continue;
    if (l.maneja_lotes) {
      let skip = l.devuelto,
        left = cantidad;
      for (const lot of await rows(
        `select x.* from sd_lote_venta x join lotes z on z.id=x.lote_id where detalle_id=$1 and z.almacen_id=$2 and z.empresa_id=$3 order by z.fecha_vencimiento,z.id for update of z`,
        l.id,
        a,
        e,
      )) {
        const qty = Math.min(left, Math.max(0, round(lot.cantidad - skip)));
        skip = Math.max(0, round(skip - lot.cantidad));
        left = round(left - qty);
        if (qty)
          await query('update lotes set cantidad_disponible=cantidad_disponible+$1 where id=$2', qty, lot.lote_id);
      }
      check(!left, 'Lote de origen incompleto.');
    }
    await stock(l.producto_id, cantidad, l.costo, id, numero);
  }
  await asiento('DEVOLUCION', id, numero + ' / ' + f.numero_control, { tasa, total, aplicado, impuestos, costo });
  return finish('notas_credito_venta', id);
}
