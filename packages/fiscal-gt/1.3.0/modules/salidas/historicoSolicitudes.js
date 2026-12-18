import { norm } from './../../shared/lib/texto.js';
export const TOPE_COLUMNA = 10;
const EVENTO_DE_ESTADO = {
    por_aprobar: 'creada',
    aprobada: 'aprobada',
    ejecutada: 'ejecutada',
    cancelada: 'cancelada',
};
export const ETIQUETA_ACCION = {
    creada: 'Creada',
    aprobada: 'Aprobada',
    ejecutada: 'Ejecutada',
    cancelada: 'Cancelada',
    editada: 'Editada',
    nota_editada: 'Nota editada',
};
export function accionDe(s) {
    const buscado = EVENTO_DE_ESTADO[s.estado];
    const eventos = s.historial ?? [];
    for (let i = eventos.length - 1; i >= 0; i--) {
        const ev = eventos[i];
        if (ev && ev.evento === buscado) {
            return { evento: buscado, actor: ev.actor ?? '', at: ev.at || s.created_at, motivo: ev.motivo };
        }
    }
    if (s.estado === 'aprobada' && s.aprobada_por) {
        return { evento: 'aprobada', actor: s.aprobada_por, at: s.aprobada_en || s.created_at };
    }
    if (s.estado === 'ejecutada' && s.ejecutada_por) {
        return { evento: 'ejecutada', actor: s.ejecutada_por, at: s.ejecutada_en || s.created_at };
    }
    return { evento: buscado, actor: s.actor ?? '', at: s.created_at };
}
export function diaVE(iso) {
    if (!iso)
        return '';
    const d = new Date(iso);
    if (isNaN(d.getTime()))
        return '';
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
}
export function recortarColumna(items, tope = TOPE_COLUMNA) {
    if (items.length <= tope)
        return { visibles: items, ocultas: 0 };
    return { visibles: items.slice(0, tope), ocultas: items.length - tope };
}
function textoDe(s) {
    const items = (s.items ?? []).map((it) => `${it.producto_nombre ?? ''} ${it.producto_sku ?? ''}`).join(' ');
    return [
        s.codigo, s.solicitante, s.actor_name, s.actor, s.producto_nombre,
        s.destino, s.unidad_solicitante, s.motivo, s.almacen_origen, s.almacen_destino, items,
    ].map((v) => norm(v)).join(' ');
}
export function filtrarHistorico(sols, f) {
    const q = norm(f.texto ?? '');
    return sols.filter((s) => {
        if (f.estado && s.estado !== f.estado)
            return false;
        const acc = accionDe(s);
        if (f.actor && acc.actor.toLowerCase() !== f.actor.toLowerCase())
            return false;
        if (f.desde || f.hasta) {
            const dia = diaVE(acc.at);
            if (f.desde && dia < f.desde)
                return false;
            if (f.hasta && dia > f.hasta)
                return false;
        }
        if (q && !textoDe(s).includes(q))
            return false;
        return true;
    });
}
export function actoresDeAccion(sols, nombreDe) {
    const m = new Map();
    sols.forEach((s) => {
        const { actor } = accionDe(s);
        if (!actor)
            return;
        const clave = actor.toLowerCase();
        if (!m.has(clave))
            m.set(clave, nombreDe(actor) || actor);
    });
    return Array.from(m.entries())
        .map(([email, nombre]) => ({ email, nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-VE'));
}
