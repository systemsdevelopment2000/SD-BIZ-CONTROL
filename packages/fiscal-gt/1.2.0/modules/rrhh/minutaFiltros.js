import { norm } from './../../shared/lib/texto.js';
import { hoyVE, tieneAcuerdosPendientes } from './minutaModelo.js';
export const FILTROS_VACIOS = {
    desde: '', hasta: '', estado: '', persona: '', soloPendientes: false, palabra: '',
    numero: '', tema: '', lugar: '', origen: '', conAdjuntos: false,
};
function involucra(m, q) {
    return (m.participantes ?? []).some((p) => norm(p.nombre).includes(q))
        || (m.acuerdos ?? []).some((a) => norm(a.responsable).includes(q));
}
export function filtrarMinutas(lista, f, hoy = new Date()) {
    const persona = norm(f.persona).trim();
    const palabra = norm(f.palabra).trim();
    const numero = norm(f.numero ?? '').trim();
    const tema = norm(f.tema ?? '').trim();
    const lugar = norm(f.lugar ?? '').trim();
    return lista.filter((m) => {
        if (numero && !norm(m.numero).includes(numero))
            return false;
        if (tema && !norm(m.objetivo ?? '').includes(tema))
            return false;
        if (lugar && !norm(m.lugar ?? '').includes(lugar))
            return false;
        if (f.origen && (m.origen ?? 'sistema') !== f.origen)
            return false;
        if (f.conAdjuntos && !m.tiene_adjuntos)
            return false;
        if (f.desde && m.fecha < f.desde)
            return false;
        if (f.hasta && m.fecha > f.hasta)
            return false;
        if (f.estado && m.estado !== f.estado)
            return false;
        if (persona && !involucra(m, persona))
            return false;
        if (f.soloPendientes && !tieneAcuerdosPendientes(m, hoy))
            return false;
        if (palabra && !(m.busq ?? '').includes(palabra))
            return false;
        return true;
    });
}
export function contarMinutas(lista, hoy = new Date()) {
    const anio = hoyVE(hoy).slice(0, 4);
    return {
        delAnio: lista.filter((m) => m.fecha.startsWith(anio)).length,
        borradores: lista.filter((m) => m.estado === 'borrador').length,
        pendientes: lista.filter((m) => tieneAcuerdosPendientes(m, hoy)).length,
    };
}
export function recortar(s, max = 60) {
    const t = (s ?? '').trim();
    return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
