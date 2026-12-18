export const CONFIG_POR_DEFECTO = { dias_trabajo: 21, dias_descanso: 7, max_simultaneos: 4 };
export function seleccionInicialPlan(guardada, activos) {
    const validos = new Set(activos);
    const g = guardada.filter((id) => validos.has(id));
    return new Set(g.length ? g : activos);
}
const DIA_MS = 86400000;
function aMs(iso) {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, (m || 1) - 1, d || 1);
}
function deMs(ms) {
    return new Date(ms).toISOString().slice(0, 10);
}
export function sumarDias(iso, n) {
    return deMs(aMs(iso) + n * DIA_MS);
}
export function difDias(a, b) {
    return Math.round((aMs(b) - aMs(a)) / DIA_MS);
}
export function diasDe(r) {
    return difDias(r.desde, r.hasta) + 1;
}
export function fechasEntre(desde, hasta) {
    const n = difDias(desde, hasta);
    return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => sumarDias(desde, i));
}
export function seCruzan(a, b) {
    return a.desde <= b.hasta && b.desde <= a.hasta;
}
export function cargaPorDia(descansos, desde, hasta) {
    const carga = new Map(fechasEntre(desde, hasta).map((f) => [f, 0]));
    for (const d of descansos) {
        if (!seCruzan(d, { desde, hasta }))
            continue;
        const ini = d.desde < desde ? desde : d.desde;
        const fin = d.hasta > hasta ? hasta : d.hasta;
        for (const f of fechasEntre(ini, fin))
            carga.set(f, (carga.get(f) ?? 0) + 1);
    }
    return carga;
}
export function diasConChoque(carga, max) {
    return [...carga.entries()].filter(([, n]) => n > max).map(([f]) => f);
}
export function fueraEl(descansos, fecha) {
    return [...new Set(descansos.filter((d) => d.desde <= fecha && fecha <= d.hasta).map((d) => d.personal_id))];
}
export function minimoSimultaneo(n, cfg) {
    const ciclo = cfg.dias_trabajo + cfg.dias_descanso;
    return n <= 0 || ciclo <= 0 ? 0 : Math.ceil((n * cfg.dias_descanso) / ciclo);
}
export function capacidadRotacion(cfg) {
    const ciclo = cfg.dias_trabajo + cfg.dias_descanso;
    return Math.floor((cfg.max_simultaneos * ciclo) / Math.max(cfg.dias_descanso, 1));
}
function bloquesDesde(inicio, hasta, cfg) {
    const ciclo = cfg.dias_trabajo + cfg.dias_descanso;
    const out = [];
    for (let s = inicio; s <= hasta; s = sumarDias(s, ciclo)) {
        out.push({ desde: s, hasta: sumarDias(s, cfg.dias_descanso - 1) });
    }
    return out;
}
export function generarPlan(e) {
    const { cfg, desde, hasta } = e;
    const ciclo = cfg.dias_trabajo + cfg.dias_descanso;
    if (ciclo <= 0 || cfg.dias_descanso <= 0 || hasta < desde)
        return { descansos: [], choques: [], pico: 0 };
    const finCarga = sumarDias(hasta, cfg.dias_descanso);
    const carga = cargaPorDia(e.fijos, desde, finCarga);
    const propios = new Map();
    for (const f of e.fijos)
        propios.set(f.personal_id, [...(propios.get(f.personal_id) ?? []), f]);
    const natural = (p) => {
        if (!p.ultimoHasta)
            return null;
        let s = sumarDias(p.ultimoHasta, cfg.dias_trabajo + 1);
        while (s < desde)
            s = sumarDias(s, ciclo);
        return difDias(desde, s) % ciclo;
    };
    const orden = [...e.personas].sort((a, b) => {
        const na = natural(a), nb = natural(b);
        if (na != null && nb == null)
            return -1;
        if (na == null && nb != null)
            return 1;
        return (na ?? 0) - (nb ?? 0);
    });
    const nuevos = [];
    for (const p of orden) {
        const nat = natural(p);
        const minimoInicio = p.ultimoHasta ? sumarDias(p.ultimoHasta, 1) : desde;
        const suyos = propios.get(p.personal_id) ?? [];
        let mejor = null;
        for (let off = 0; off < ciclo; off++) {
            const inicio = sumarDias(desde, off);
            const bloques = bloquesDesde(inicio, hasta, cfg).filter((b) => b.desde >= minimoInicio && !suyos.some((s) => seCruzan(s, b)));
            if (!bloques.length)
                continue;
            let pico = 0, suma = 0;
            for (const b of bloques)
                for (const f of fechasEntre(b.desde, b.hasta)) {
                    const c = (carga.get(f) ?? 0) + 1;
                    if (c > pico)
                        pico = c;
                    suma += c;
                }
            const esNat = nat === off;
            const gana = !mejor
                || pico < mejor.pico
                || (pico === mejor.pico && esNat && mejor.off !== nat)
                || (pico === mejor.pico && mejor.off !== nat && suma < mejor.suma);
            if (gana)
                mejor = { off, bloques, pico, suma };
        }
        if (!mejor)
            continue;
        for (const b of mejor.bloques) {
            nuevos.push({ personal_id: p.personal_id, desde: b.desde, hasta: b.hasta });
            for (const f of fechasEntre(b.desde, b.hasta))
                carga.set(f, (carga.get(f) ?? 0) + 1);
        }
    }
    const total = cargaPorDia([...e.fijos, ...nuevos], desde, hasta);
    const pico = Math.max(0, ...total.values());
    return {
        descansos: nuevos.sort((a, b) => a.desde.localeCompare(b.desde) || a.personal_id.localeCompare(b.personal_id)),
        choques: diasConChoque(total, cfg.max_simultaneos),
        pico,
    };
}
