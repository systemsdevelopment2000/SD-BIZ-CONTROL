const r4 = (n) => Math.round(n * 10000) / 10000;
export function efectosInventario(items, estado) {
    const out = new Map();
    if (estado === 'pendiente')
        return out;
    const sumar = (it, almacen, campo) => {
        const key = `${it.producto_id}|${almacen}`;
        const e = out.get(key) ?? { producto_id: it.producto_id, almacen, nombre: it.producto_nombre ?? '', salida: 0, retorno: 0 };
        e[campo] = r4(e[campo] + (Number(it.cantidad) || 0));
        out.set(key, e);
    };
    for (const it of items ?? []) {
        if (!it.producto_id)
            continue;
        if (!it.es_nuevo && it.almacen)
            sumar(it, it.almacen, 'salida');
        if (estado === 'finalizada')
            sumar(it, it.almacen || 'General', 'retorno');
    }
    return out;
}
export function ajustesPorEdicion(antes, despues) {
    const out = [];
    for (const key of new Set([...antes.keys(), ...despues.keys()])) {
        const a = antes.get(key);
        const d = despues.get(key);
        const base = (d ?? a);
        const dSalida = r4((d?.salida ?? 0) - (a?.salida ?? 0));
        const dRetorno = r4((d?.retorno ?? 0) - (a?.retorno ?? 0));
        if (dSalida)
            out.push({ producto_id: base.producto_id, almacen: base.almacen, nombre: base.nombre, tramo: 'salida', delta: -dSalida });
        if (dRetorno)
            out.push({ producto_id: base.producto_id, almacen: base.almacen, nombre: base.nombre, tramo: 'retorno', delta: dRetorno });
    }
    return out.sort((x, y) => y.delta - x.delta);
}
export function faltantesDeStock(ajustes) {
    const neto = new Map();
    for (const aj of ajustes) {
        const key = `${aj.producto_id}|${aj.almacen}`;
        const e = neto.get(key) ?? { producto_id: aj.producto_id, almacen: aj.almacen, nombre: aj.nombre, salida: 0, retorno: 0 };
        e.salida = r4(e.salida - aj.delta);
        neto.set(key, e);
    }
    return [...neto.values()].filter((e) => e.salida > 0);
}
export function duracionEntre(desde, hasta) {
    if (!desde || !hasta)
        return 0;
    const ms = new Date(hasta).getTime() - new Date(desde).getTime();
    return Number.isFinite(ms) ? Math.max(0, Math.round(ms / 60000)) : 0;
}
