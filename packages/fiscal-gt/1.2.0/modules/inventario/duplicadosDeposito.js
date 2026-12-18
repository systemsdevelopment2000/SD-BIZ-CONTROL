import { ALMACEN_DANADOS, ALMACEN_MINA, ALMACEN_REUTILIZABLES, normalizarSlug } from './depositos.js';
export const ALMACENES_CON_DUPLICADOS = [ALMACEN_MINA, ALMACEN_REUTILIZABLES, ALMACEN_DANADOS];
export function requiereValidacionDuplicados(almacen) {
    const slug = normalizarSlug(almacen ?? '');
    if (!slug)
        return false;
    return ALMACENES_CON_DUPLICADOS.some((a) => normalizarSlug(a ?? '') === slug);
}
export function filtrarParecidosDelDeposito(parecidos, almacen) {
    const slug = normalizarSlug(almacen ?? '');
    return parecidos.filter((p) => normalizarSlug(p.almacen ?? '') === slug);
}
export function movimientoSumarStockDuplicado(params) {
    return {
        producto_id: params.productoId,
        tipo: 'entrada',
        delta: params.cantidad,
        almacen: params.almacen,
        actor: params.actor,
        actor_name: params.actorName,
        detalle: params.detalle,
    };
}
