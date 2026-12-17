import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { leerMonto } from './../libroFiscal/validarCarga.js';
export const empresaReintegro = (id) => !id || ['sd_biz', 'gt-default', 'gt'].includes(id) ? empresaPrincipal().id : id;
const normal = (s) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
const uuid = (s) => !!s && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
export const ordenDeReintegro = (r) => uuid(r.ordenId)
    ? r.ordenId.toLowerCase() : r.id.startsWith('espera-') && uuid(r.id.slice(7)) ? r.id.slice(7).toLowerCase() : null;
export function claveReintegro(r) {
    const ordenId = ordenDeReintegro(r);
    if (ordenId)
        return `oc:${ordenId}`;
    if (r.codigoOc?.trim())
        return `codigo:${normal(r.codigoOc)}`;
    if (r.documentoId)
        return `documento:${r.documentoId}`;
    if (r.numeroComprobante?.trim())
        return `comprobante:${normal(r.numeroComprobante)}`;
    if (r.facturas.length && r.proveedorRif)
        return `factura:${normal(r.proveedorRif)}:${r.facturas.map(normal).sort().join('-')}`;
    return `local:${r.id}`;
}
export function montoReintegro(texto) {
    const monto = leerMonto(texto);
    if (monto == null || monto <= 0)
        throw new Error('Escribe un importe positivo, con punto o coma decimal.');
    const redondeado = Math.round(monto * 100) / 100;
    if (redondeado <= 0)
        throw new Error('El importe mínimo es 0,01.');
    return redondeado;
}
export function respaldoLocales() {
    const claves = ['gt.retenciones.reintegros', 'gt.retenciones.pendientes_reintegro'];
    const snapshot = Object.fromEntries(claves.map((k) => [k, localStorage.getItem(k)]));
    if (Object.values(snapshot).every((s) => !s))
        return;
    const key = 'gt.retenciones.reintegros.respaldos.v1';
    const previos = JSON.parse(localStorage.getItem(key) || '[]');
    if (!previos.some((p) => JSON.stringify(p) === JSON.stringify(snapshot))) {
        localStorage.setItem(key, JSON.stringify([...previos, snapshot]));
    }
    for (const raw of Object.values(snapshot)) {
        if (raw && !Array.isArray(JSON.parse(raw)))
            throw new Error('Un registro local no tiene el formato esperado. Se conservó su respaldo; requiere revisión antes de importar.');
    }
}
