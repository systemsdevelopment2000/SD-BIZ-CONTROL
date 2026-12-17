import { leerMonto } from './validarCarga.js';
export function montoEscrito(texto, calculado) {
    if (!String(texto ?? '').trim())
        return calculado;
    return leerMonto(texto);
}
export function sujetoDeLineas(lineas) {
    const sujetos = [...new Set(lineas.filter((l) => l.tipo === 'islr').map((l) => l.sujeto))];
    if (sujetos.length > 1)
        return { sujeto: null, error: 'Las líneas de ISLR van con el mismo sujeto: es el del proveedor.' };
    return { sujeto: sujetos[0] ?? null, error: null };
}
export function municipioDeLinea(tipo, config) {
    return tipo === 'municipal' ? config.municipio?.trim() || null : null;
}
export function faltantesEnRegistro(esperados, registradas) {
    const presentes = new Set(registradas.map((r) => r.tipo));
    const faltantes = [];
    for (const t of esperados) {
        if (!presentes.has(t) && !faltantes.includes(t))
            faltantes.push(t);
    }
    return faltantes;
}
export function resumenLineasRegistradas(lineas) {
    const imprimibles = [];
    const sinComprobante = [];
    for (const l of lineas) {
        if (!l.anulada && Boolean(l.numeroComprobante))
            imprimibles.push(l);
        else
            sinComprobante.push(l);
    }
    return { imprimibles, sinComprobante };
}
