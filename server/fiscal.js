import { conceptosDeFilaGt } from '../packages/fiscal-gt/1.3.0/conceptos.js';
import {
  enBolivares,
  calcularRetencionIva,
  calcularRetencionIslr,
  CONFIG_RETENCION_DEFECTO,
} from '../packages/fiscal-gt/1.3.0/modules/libroFiscal/retencionesCalculo.js';
import { round } from './libro.js';
export async function conceptos(rows) {
  return (await rows('select * from retenciones_conceptos where activo order by orden,codigo'))
    .flatMap(conceptosDeFilaGt)
    .filter((c) => c.porcentaje > 0);
}
export async function retener({
  e,
  id,
  t,
  d,
  persona,
  fecha,
  today,
  tasa,
  numero,
  one,
  rows,
  insert,
  check,
  empresa,
}) {
  const { iva, islr, ut, especial } = await one(
    `select retencion_empresa_practica($1,'IVA',$2) iva,retencion_empresa_practica($1,'ISLR',$2) islr,
 (select valor from retencion_parametros where clave='ut' and desde<=$2 and (hasta is null or hasta>=$2) order by desde desc limit 1) ut,
 (select valor from retencion_parametros where clave='pct_retencion_art5' and desde<=$2 and (hasta is null or hasta>=$2) order by desde desc limit 1) especial`,
    e,
    today,
  );
  const cfg = {
    ...CONFIG_RETENCION_DEFECTO,
    valorUt: ut,
    esAgenteRetencionIva: iva,
    retieneIslr: islr,
    pctIvaGeneral: empresa.porcentajeRetencionIVA,
  };
  const concepto = d.concepto && (await conceptos(rows)).find((x) => x.id === d.concepto);
  check(
    !d.concepto || (concepto && islr && ut > 0),
    'Revisa el concepto, la vigencia de la UT y la condición de agente ISLR.',
  );
  check(!d.art5 || (iva && especial > 0), 'Revisa la condición y parámetros de IVA.');
  const sujeto = concepto ? concepto.id.split(':')[1] : /^[VE]/.test(persona.rif) ? 'PNR' : 'PJD';
  const a = calcularRetencionIva(
    {
      baseImponible: round(t.baseImponibleGeneralUSD + t.baseImponibleReducidaUSD),
      ivaFactura: t.totalIVAUSD,
      supuesto: d.art5 ? { pct: especial, texto: 'Artículo 5' } : null,
    },
    cfg,
  );
  const b = calcularRetencionIslr({ montoPago: t.subtotalBrutoUSD, concepto, moneda: 'USD', tasa }, cfg);
  const doc = {
    orden_id: id,
    empresa_id: e,
    rol: 'practicada',
    proveedor_id: persona.id,
    rif: persona.rif,
    razon_social: persona.razon_social,
    sujeto,
    factura_nro: numero,
    factura_control: d.control.trim(),
    factura_fecha: fecha,
    factura_total: t.totalUSD,
    exento: round(t.montoExentoUSD + t.montoExoneradoUSD),
    iva_alicuota: a.alicuota,
    iva_monto: t.totalIVAUSD,
    moneda: 'USD',
    tasa,
  };
  const documento_id = await insert('retencion_documentos', { ...doc, compra_sd: id });
  const bs = (v) => enBolivares(v, 'USD', tasa);
  for (const r of [a, b]) {
    if (!r.montoRetenido) continue;
    const quincena = Number(today.slice(-2)) <= 15 ? 1 : 2,
      periodo = today.slice(0, 7);
    const rid = await insert('retenciones', {
      ...doc,
      documento_id,
      fecha: today,
      comprobante_periodo: periodo.replace('-', ''),
      quincena,
      tipo: r.tipo.toUpperCase(),
      base: r.baseImponible,
      monto: r.montoRetenido,
      porcentaje: r.porcentaje,
      base_bs: bs(r.baseImponible),
      monto_bs: bs(r.montoRetenido),
      impuesto_causado: r.impuestoCausado,
      descripcion: r.explicacion,
      ...(r === b
        ? { concepto_codigo: concepto.codigo, concepto: concepto.nombre, sustraendo: r.sustraendo, valor_ut: ut }
        : {}),
    });
    const { comprobante_nro } = await one('select comprobante_nro from retenciones where id=$1', rid);
    const common = {
      empresa_id: e,
      factura_compra_id: id,
      numero_comprobante: comprobante_nro,
      periodo_fiscal: periodo,
      fecha_comprobante: today,
      porcentaje_retencion: r.porcentaje,
    };
    if (r === a)
      await insert('comprobantes_retencion_iva', {
        ...common,
        quincena,
        total_iva_factura_ves: bs(t.totalIVAUSD),
        monto_iva_retenido_ves: bs(r.montoRetenido),
        tasa_bcv_aplicada: tasa,
      });
    else
      await insert('comprobantes_retencion_islr', {
        ...common,
        codigo_gt: concepto.codigo,
        base_imponible_ves: bs(r.baseImponible),
        monto_sustraendo_ves: bs(r.sustraendo),
        monto_islr_retenido_ves: bs(r.montoRetenido),
      });
  }
  check(round(a.montoRetenido + b.montoRetenido) <= t.totalUSD, 'Retenciones superiores a la factura.');
  return [a.montoRetenido, b.montoRetenido];
}
