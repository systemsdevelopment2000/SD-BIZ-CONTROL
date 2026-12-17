import { PERIODICIDADES } from './impuestos.repository.js';
import { nombreColumna } from './erroresRetencion.js';
import { rotuloAutor, rotuloMotivo, rotuloTablaHistorial } from './rotulos.js';
const etiqueta = (xs, k) => xs.find((x) => x.key === k)?.label ?? k;
export function resumenVersion(v) {
    if (!v)
        return 'Sin versión';
    const partes = [etiqueta(PERIODICIDADES, v.periodicidad)];
    if (v.venceDia)
        partes.push(`vence el día ${v.venceDia}`);
    partes.push(`entrega en ${v.plazoEntregaDias} día${v.plazoEntregaDias === 1 ? '' : 's'}${v.plazoDiasHabiles ? ' hábiles' : ''}`);
    if (v.convive)
        partes.push(`convive con ${v.otroSistemaNombre ?? 'otro sistema'}`);
    return partes.join(' · ');
}
const SIN_INTERES = new Set(['created_at', 'updated_at', 'id', 'actualizado_por', 'actualizado_en', 'creado_por', 'creado_en']);
export function cambiosTexto(h) {
    if (!h.antes || !h.despues)
        return '';
    const campos = Object.keys(h.despues).filter((k) => !SIN_INTERES.has(k) && JSON.stringify(h.antes?.[k]) !== JSON.stringify(h.despues?.[k]));
    return campos.length ? ` · cambió: ${campos.map(nombreColumna).join(', ')}` : '';
}
export function lineaHistorial(h) {
    return {
        que: h.tabla ? rotuloTablaHistorial(h.tabla) : null,
        quien: rotuloAutor(h.actor),
        motivo: rotuloMotivo(h.motivo) || 'Sin motivo',
    };
}
