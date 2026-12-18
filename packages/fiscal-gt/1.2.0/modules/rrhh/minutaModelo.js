import { norm } from './../../shared/lib/texto.js';
export function filaParticipanteVacia() {
    return { personal_id: null, nombre: '', cargo: '' };
}
export function filaAcuerdoVacia() {
    return { responsable: '', actividad: '', fecha_compromiso: null };
}
export function filaAvanceVacia() {
    return {
        actividad: '', responsable: '', fecha_programada: null,
        revision_fecha: null, pct_inicial: null, revision_final: '', pct_avance: null,
    };
}
export function errorPorcentaje(v) {
    if (v === null || v === undefined)
        return null;
    if (typeof v === 'string' && v.trim() === '')
        return null;
    const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n))
        return 'El porcentaje tiene que ser un número.';
    if (n < 0 || n > 100)
        return 'El porcentaje tiene que estar entre 0 y 100.';
    return null;
}
export function errorMinuta(m) {
    if (!m.fecha)
        return 'Indicá la fecha de la reunión.';
    if (!m.objetivo.trim())
        return 'Escribí el objetivo de la reunión.';
    for (const a of m.avances) {
        const e = errorPorcentaje(a.pct_inicial) ?? errorPorcentaje(a.pct_avance);
        if (e)
            return e;
    }
    return null;
}
export function componerBusq(m) {
    const partes = [
        m.objetivo, m.lugar, m.otros_asuntos, m.observaciones,
        ...m.orden_dia,
        ...m.proximos_puntos,
        ...m.participantes.flatMap((p) => [p.nombre, p.cargo]),
        ...m.acuerdos.flatMap((a) => [a.responsable, a.actividad]),
        ...m.avances.flatMap((a) => [a.actividad, a.responsable, a.revision_final]),
    ];
    return norm(partes.filter(Boolean).join(' ')).trim();
}
export function hoyVE(ahora = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas' }).format(ahora);
}
const acuerdoConContenido = (a) => !!(a.actividad?.trim() || a.responsable?.trim());
export function tieneAcuerdosPendientes(m, _hoy = new Date()) {
    return (m.acuerdos ?? []).some(acuerdoConContenido);
}
export function tieneAcuerdosVencidos(m, hoy = new Date()) {
    const corte = hoyVE(hoy);
    return (m.acuerdos ?? []).some((a) => acuerdoConContenido(a) && !!a.fecha_compromiso && a.fecha_compromiso < corte);
}
export function numeroMinuta(anio, n) {
    return `MIN-${anio}-${String(n).padStart(4, '0')}`;
}
