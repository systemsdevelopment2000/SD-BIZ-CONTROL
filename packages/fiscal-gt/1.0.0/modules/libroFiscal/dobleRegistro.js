import { labelImpuesto } from './retencionesCalculo.js';
export function normalizarRif(v) {
    return String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
export function normalizarFactura(v) {
    return String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '');
}
export function retencionYaRegistrada(existentes, nueva) {
    const rif = normalizarRif(nueva.contraparteRif);
    const factura = normalizarFactura(nueva.facturaNumero);
    if (nueva.tipo === 'igtf' || !rif || !factura)
        return null;
    return existentes.find((e) => !e.anulada
        && e.direccion === nueva.direccion && e.tipo === nueva.tipo
        && normalizarRif(e.contraparteRif) === rif && normalizarFactura(e.facturaNumero) === factura) ?? null;
}
export function mensajeDobleRegistro(r) {
    const quien = r.contraparteNombre ? `${r.contraparteNombre} (${r.contraparteRif ?? '—'})` : (r.contraparteRif ?? '—');
    const num = r.numeroComprobante ? `, comprobante ${r.numeroComprobante}` : '';
    return `La factura ${r.facturaNumero ?? '—'} de ${quien} ya tiene una retención de ${labelImpuesto(r.tipo)} vigente${num}. `
        + 'Una factura admite una sola retención por impuesto. Para corregirla, anular primero la retención vigente.';
}
