import { limiteEntregaComprobante } from './retencionesCalculo.js';
export function faltaEnDatosFactura(d, hoy) {
    const nro = (d.nro ?? '').trim();
    const control = (d.control ?? '').trim();
    if (!nro)
        return 'Indica el número de la factura.';
    if (nro.length > 30)
        return 'El número de la factura tiene más de 30 caracteres.';
    if (/[\r\n]/.test(d.nro ?? ''))
        return 'El número de la factura no lleva saltos de línea.';
    if (!control)
        return 'Indica el número de control de la factura.';
    if (control.length > 30)
        return 'El número de control tiene más de 30 caracteres.';
    if (/[\r\n]/.test(d.control ?? ''))
        return 'El número de control no lleva saltos de línea.';
    const fecha = (d.fecha ?? '').slice(0, 10);
    const valida = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && new Date(`${fecha}T00:00:00Z`).toISOString().slice(0, 10) === fecha;
    if (!valida)
        return 'Indica la fecha de la factura.';
    if (fecha < '2000-01-01')
        return 'La fecha de la factura es anterior al 2000.';
    if (fecha > hoy)
        return 'La fecha de la factura no puede ser futura.';
    return null;
}
export const puedeOfrecerBorrar = (f) => f.lineas.length === 0;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const fechaValida = (f) => FECHA_ISO.test(f) && new Date(`${f}T00:00:00Z`).toISOString().slice(0, 10) === f;
export function faltaEnFechaRetencion(fechaRetencion, fechaFactura, hoy) {
    const fr = (fechaRetencion ?? '').slice(0, 10);
    if (!fechaValida(fr))
        return 'Indica la fecha de la retención (emisión del comprobante).';
    const ff = (fechaFactura ?? '').slice(0, 10);
    if (ff && fr < ff)
        return 'La fecha de la retención no puede ser anterior a la de la factura.';
    if (fr > hoy)
        return 'La fecha de la retención no puede ser futura.';
    return null;
}
export function faltaEnFechaEntrega(fechaEntrega, fechaEmision, hoy) {
    const fe = (fechaEntrega ?? '').slice(0, 10);
    if (!fe)
        return null;
    if (!fechaValida(fe))
        return 'La fecha de entrega no es válida.';
    const fem = (fechaEmision ?? '').slice(0, 10);
    if (fem && fe < fem)
        return 'La fecha de entrega no puede ser anterior a la de emisión.';
    if (fe > hoy)
        return 'La fecha de entrega no puede ser futura.';
    return null;
}
export function avisoEntregaIvaTardia(fechaFactura, fechaEmision, fechaEntrega) {
    const limite = limiteEntregaComprobante((fechaFactura ?? '').slice(0, 10));
    if (!limite)
        return null;
    const emision = (fechaEmision ?? '').slice(0, 10);
    const entrega = (fechaEntrega ?? '').slice(0, 10);
    if ((!emision || emision <= limite) && (!entrega || entrega <= limite))
        return null;
    return `Fuera de plazo del Art. 16: emitir y entregar dentro de los primeros 2 días hábiles del período siguiente (hasta ${limite}, sin contar feriados).`;
}
export function faltaEnBaseImponible(base) {
    if (base == null)
        return null;
    if (!Number.isFinite(base) || base < 0)
        return 'La base imponible no puede ser negativa.';
    return null;
}
export function faltaEnTotalFactura(total) {
    if (total == null)
        return null;
    if (!Number.isFinite(total) || total < 0)
        return 'La base imponible no puede ser negativa.';
    return null;
}
export function avisoRetenidoSuperaBase(retenido, base, iva) {
    if (!(Number(retenido) > 0))
        return null;
    const superaBase = base > 0 && retenido > base + 0.005;
    const superaIva = iva > 0 && retenido > iva + 0.005;
    if (superaBase || superaIva)
        return 'El retenido supera la base o el IVA: verifica el comprobante.';
    return null;
}
export function errorBaseIncluyeIvaDecreto1808(params) {
    if (params.direccion !== 'practicada')
        return null;
    if (params.tipo !== 'islr' && params.tipo !== 'municipal')
        return null;
    if (!(params.totalFactura > 0) || !(params.ivaFactura > 0))
        return null;
    const exento = Math.max(0, Number(params.exento) || 0);
    const baseNeta = Math.max(0, Math.round((params.totalFactura - params.ivaFactura - exento) * 100) / 100);
    const maxPermitido = Math.round((params.totalFactura - params.ivaFactura) * 100) / 100;
    if (params.base > maxPermitido + 0.01) {
        const fmt = (n) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return `La base imponible (Bs ${fmt(params.base)}) supera el subtotal sin IVA permitido (Bs ${fmt(baseNeta)} = Total menos IVA${exento > 0 ? ' y exento' : ''}). Ajusta la base gravable según el Decreto 1.808.`;
    }
    return null;
}
export function avisoIvaPareceAlicuota(totalFactura, ivaMontoEscrito, alicuotaIvaPct = 16, exento = 0) {
    if (!(totalFactura > 500) || !(ivaMontoEscrito > 0) || exento > 0)
        return null;
    const candidatos = new Set([16, 8, Math.round(alicuotaIvaPct)]);
    if (!candidatos.has(ivaMontoEscrito))
        return null;
    const ivaSugerido = Math.round(((totalFactura * ivaMontoEscrito) / (100 + ivaMontoEscrito)) * 100) / 100;
    if (!(ivaSugerido > ivaMontoEscrito * 5))
        return null;
    const fmt = (n) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return {
        ivaSugerido,
        mensaje: `Escribiste «${ivaMontoEscrito}» como monto del IVA. Si es el ${ivaMontoEscrito}%, el monto aproximado del IVA de esta factura sería Bs ${fmt(ivaSugerido)} (no el porcentaje).`,
    };
}
export function avisoTotalPareceSubtotal(totalFactura, ivaFactura, exento = 0, alicuotaIvaPct = 16) {
    if (!(totalFactura > 0) || !(ivaFactura > 0) || !(alicuotaIvaPct > 0))
        return null;
    const baseSinExento = Math.max(0, totalFactura - Math.max(0, Number(exento) || 0));
    const ivaEsperadoDeBase = Math.round(((baseSinExento * alicuotaIvaPct) / 100) * 100) / 100;
    if (Math.abs(ivaEsperadoDeBase - ivaFactura) > 0.05)
        return null;
    const totalSugerido = Math.round((totalFactura + ivaFactura) * 100) / 100;
    const fmt = (n) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return {
        totalSugerido,
        mensaje: `Ojo: ${fmt(ivaFactura)} es exactamente el ${alicuotaIvaPct}% de ${fmt(totalFactura)}. Si ${fmt(totalFactura)} es el subtotal sin IVA, el Total bruto de la factura sería ${fmt(totalSugerido)}.`,
    };
}
export function errorDesgloseExcedeTotal(totalFactura, ivaFactura, exento = 0) {
    if (!(totalFactura > 0))
        return null;
    const suma = Math.round((Math.max(0, ivaFactura) + Math.max(0, exento)) * 100) / 100;
    if (suma > totalFactura + 0.01) {
        const fmt = (n) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return `El IVA + exento (${fmt(suma)}) supera el Total de la factura (${fmt(totalFactura)}). Verifica los importes.`;
    }
    return null;
}
export const TIPOS_DOCUMENTO_RETENCION = ['factura', 'nota_debito', 'nota_credito'];
export function faltaEnTipoDocumentoRetencion(tipo) {
    const t = (tipo ?? 'factura').trim() || 'factura';
    if (!TIPOS_DOCUMENTO_RETENCION.includes(t)) {
        return 'Solo se puede retener sobre una factura, nota de crédito o nota de débito; no sobre comprobantes de pago, notas de entrega u otros documentos.';
    }
    return null;
}
