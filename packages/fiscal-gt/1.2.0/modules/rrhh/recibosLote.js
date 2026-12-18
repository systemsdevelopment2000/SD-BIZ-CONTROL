export const SIN_PAGAR = 'sin-pagar';
function diaDePago(r) {
    const s = String(r.pagada_en ?? '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}
export function agruparRecibosPorFecha(renglones) {
    const porClave = new Map();
    for (const r of renglones ?? []) {
        const fecha = diaDePago(r);
        const clave = fecha ?? SIN_PAGAR;
        const grupo = porClave.get(clave) ?? { clave, fecha, renglones: [] };
        grupo.renglones.push(r);
        porClave.set(clave, grupo);
    }
    const grupos = [...porClave.values()];
    grupos.sort((a, b) => {
        if (a.clave === SIN_PAGAR)
            return 1;
        if (b.clave === SIN_PAGAR)
            return -1;
        return (a.fecha ?? '').localeCompare(b.fecha ?? '');
    });
    for (const g of grupos)
        g.renglones.sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es-VE'));
    return grupos;
}
export function renglonesAImprimir(renglones, excluidos) {
    return (renglones ?? []).filter((r) => !excluidos.has(r.id));
}
export function grupoCompleto(grupo, excluidos) {
    return grupo.renglones.length > 0 && grupo.renglones.every((r) => !excluidos.has(r.id));
}
export function grupoAMedias(grupo, excluidos) {
    const marcados = grupo.renglones.filter((r) => !excluidos.has(r.id)).length;
    return marcados > 0 && marcados < grupo.renglones.length;
}
export function alternarGrupo(grupo, excluidos, imprimir) {
    const proximo = new Set(excluidos);
    for (const r of grupo.renglones) {
        if (imprimir)
            proximo.delete(r.id);
        else
            proximo.add(r.id);
    }
    return proximo;
}
export function alternarRenglon(id, excluidos, imprimir) {
    const proximo = new Set(excluidos);
    if (imprimir)
        proximo.delete(id);
    else
        proximo.add(id);
    return proximo;
}
