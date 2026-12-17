import { supabase } from './../../../../../src/services/gtAdapter.js';
const MOVIMIENTOS = 'movimientos_caja';
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export function netoPagadoOc(egresos) {
    const porMoneda = new Map();
    for (const e of egresos) {
        if ((e.categoria ?? 'pago_oc') !== 'pago_oc')
            continue;
        const mon = String(e.moneda ?? '').trim();
        if (!mon)
            continue;
        porMoneda.set(mon, (porMoneda.get(mon) ?? 0) + (Number(e.monto) || 0));
    }
    const conMonto = [...porMoneda.entries()].filter(([, v]) => Math.abs(v) > 0.005);
    if (conMonto.length !== 1)
        return null;
    const [moneda, monto] = conMonto[0];
    return { monto: r2(monto), moneda };
}
export async function montoPagadoDeOrden(ordenId) {
    const { data, error } = await supabase.from(MOVIMIENTOS)
        .select('monto, moneda, categoria, tipo')
        .eq('ref_orden_id', ordenId).eq('tipo', 'salida').eq('categoria', 'pago_oc');
    if (error || !data)
        return null;
    return netoPagadoOc(data);
}
export async function montosPagadosDeOrdenes(ordenIds) {
    const out = new Map();
    const ids = [...new Set(ordenIds)].filter(Boolean);
    if (!ids.length)
        return out;
    const { data, error } = await supabase.from(MOVIMIENTOS)
        .select('ref_orden_id, monto, moneda, categoria, tipo')
        .in('ref_orden_id', ids).eq('tipo', 'salida').eq('categoria', 'pago_oc');
    if (error || !data)
        return out;
    const porOrden = new Map();
    for (const row of data) {
        const id = String(row.ref_orden_id ?? '');
        if (!id)
            continue;
        (porOrden.get(id) ?? porOrden.set(id, []).get(id)).push(row);
    }
    for (const [id, egresos] of porOrden) {
        const neto = netoPagadoOc(egresos);
        if (neto)
            out.set(id, neto);
    }
    return out;
}
