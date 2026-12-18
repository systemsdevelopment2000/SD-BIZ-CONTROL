import { norm } from './../../shared/lib/texto.js';
export function diasEntre(desde, hasta) {
    const a = Date.parse(`${String(desde).slice(0, 10)}T00:00:00Z`);
    const b = Date.parse(`${String(hasta).slice(0, 10)}T00:00:00Z`);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b < a)
        return 0;
    return Math.round((b - a) / 86400000) + 1;
}
export const nombrePersona = (p) => p ? `${p.nombre} ${p.apellido ?? ''}`.trim() : '—';
export function filasAusencias(items, personas, f) {
    const porId = new Map(personas.map((p) => [p.id, p]));
    const d = f.desde ? String(f.desde).slice(0, 10) : null;
    const h = f.hasta ? String(f.hasta).slice(0, 10) : null;
    const q = norm(f.texto ?? '').trim();
    return items
        .filter((a) => a.desde && a.hasta)
        .filter((a) => (!d || String(a.hasta).slice(0, 10) >= d) && (!h || String(a.desde).slice(0, 10) <= h))
        .filter((a) => !f.personalId || a.personal_id === f.personalId)
        .map((a) => {
        const persona = porId.get(a.personal_id) ?? null;
        const diasTotal = Number(a.dias) > 0 ? Number(a.dias) : diasEntre(a.desde, a.hasta);
        return { ...a, persona, diasTotal };
    })
        .filter((a) => {
        if (!q)
            return true;
        const p = a.persona;
        return norm([nombrePersona(p), p?.cedula, p?.cargo, p?.departamento].filter(Boolean).join(' ')).includes(q);
    })
        .sort((x, y) => nombrePersona(x.persona).localeCompare(nombrePersona(y.persona), 'es')
        || String(x.desde).localeCompare(String(y.desde)));
}
export function totalesAusencias(filas) {
    return {
        registros: filas.length,
        personas: new Set(filas.map((f) => f.personal_id)).size,
        dias: filas.reduce((s, f) => s + f.diasTotal, 0),
        monto: Math.round(filas.reduce((s, f) => s + (Number(f.monto) || 0), 0) * 100) / 100,
        procesadas: filas.filter((f) => f.estado === 'Procesada').length,
        pendientes: filas.filter((f) => f.estado === 'Pendiente').length,
        cruces: filas.filter((f) => f.cruce).length,
    };
}
export function rangoDelMes(y, m) {
    const pad = (n) => String(n).padStart(2, '0');
    const ultimo = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return { desde: `${y}-${pad(m + 1)}-01`, hasta: `${y}-${pad(m + 1)}-${pad(ultimo)}` };
}
