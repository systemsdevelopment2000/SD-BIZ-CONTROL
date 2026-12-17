import { TIPOS_IMPUESTO } from './../libroFiscal/retencionesCalculo.js';
const montoVe = (n) => Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function textoPago(r) {
    if (!r.pagada)
        return 'Por pagar';
    if (r.montoPagado != null && r.montoPagado > 0) {
        const mon = r.monedaPago === 'Bs' ? 'Bs' : '$';
        return `✓ Pagada: ${mon} ${montoVe(r.montoPagado)}`;
    }
    return '✓ Pagada';
}
export function rotuloCortoImpuesto(t) {
    return TIPOS_IMPUESTO.find((x) => x.key === t)?.corto ?? t.toUpperCase();
}
export function estadoRetencion(aplicables, hechas, pagada = false) {
    const aplic = [...new Set(aplicables)];
    const hechasDeAplic = aplic.filter((t) => hechas.includes(t));
    const faltantes = aplic.filter((t) => !hechas.includes(t));
    let estado;
    if (aplic.length === 0)
        estado = 'no_aplica';
    else if (faltantes.length === 0)
        estado = 'retenida';
    else if (hechasDeAplic.length === 0)
        estado = 'no_retenida';
    else
        estado = 'parcial';
    return { estado, aplicables: aplic, hechas: hechasDeAplic, faltantes, pagada };
}
export function badgeEstadoRetencion(r) {
    const faltan = r.faltantes.map(rotuloCortoImpuesto).join(', ');
    const hechas = r.hechas.map(rotuloCortoImpuesto).join(', ');
    switch (r.estado) {
        case 'retenida':
            return { label: '✓ Retenida', className: 'badge success', tooltip: hechas ? `Retención hecha: ${hechas}` : 'Retención hecha' };
        case 'parcial':
            return { label: 'Retención parcial', className: 'badge warning', tooltip: `Hecha: ${hechas || '—'} · Falta: ${faltan || '—'}` };
        case 'no_retenida':
            return { label: 'No retenida', className: 'badge danger', tooltip: faltan ? `Falta retener: ${faltan}` : 'Sin retención' };
        default:
            return { label: 'Sin retención', className: 'badge', tooltip: 'Esta factura no lleva retención' };
    }
}
const TIPOS_OC = ['iva', 'islr', 'municipal'];
export function impuestosHechosDeOrden(o, reg) {
    const hechas = new Set(reg ? [...reg] : []);
    if (o.retencion_iva_path)
        hechas.add('iva');
    if (o.retencion_islr_path)
        hechas.add('islr');
    if (o.retencion_municipal_path)
        hechas.add('municipal');
    return TIPOS_OC.filter((t) => hechas.has(t));
}
export function estadoRetencionDeOrden(o, faltantes, reg, pago) {
    const hechas = impuestosHechosDeOrden(o, reg);
    const pagada = !!o.retencion_pagada;
    const conPago = (r) => (pagada && pago ? { ...r, montoPagado: pago.monto, monedaPago: pago.moneda } : r);
    if (o.retencion_finalizada) {
        return conPago({ estado: 'retenida', aplicables: hechas, hechas, faltantes: [], pagada });
    }
    const aplicables = [...new Set([...hechas, ...faltantes])];
    return conPago(estadoRetencion(aplicables, hechas, pagada));
}
export function estadoRetencionSoloOrden(o) {
    const hechas = impuestosHechosDeOrden(o);
    const pagada = !!o.retencion_pagada;
    if (o.retencion_finalizada)
        return { estado: 'retenida', aplicables: hechas, hechas, faltantes: [], pagada };
    if (hechas.length > 0)
        return { estado: 'parcial', aplicables: hechas, hechas, faltantes: [], pagada };
    return { estado: 'no_retenida', aplicables: [], hechas: [], faltantes: [], pagada };
}
export function estadoRetencionDeBuzon(estatus) {
    if (estatus === 'retenida')
        return { estado: 'retenida', aplicables: [], hechas: [], faltantes: [], pagada: false };
    if (estatus === 'descartada')
        return { estado: 'no_aplica', aplicables: [], hechas: [], faltantes: [], pagada: false };
    return { estado: 'no_retenida', aplicables: [], hechas: [], faltantes: [], pagada: false };
}
