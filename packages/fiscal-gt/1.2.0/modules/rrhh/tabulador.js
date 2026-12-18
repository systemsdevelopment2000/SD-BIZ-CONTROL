export const ETIQUETA_ACCION = {
    alta: 'Cargo agregado',
    cambio: 'Monto/cargo cambiado',
    baja: 'Cargo eliminado',
};
const r2 = (v) => Math.round(v * 100) / 100;
const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
export function normalizarCargo(cargo) {
    return String(cargo ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
}
export function claveCargo(cargo) {
    return normalizarCargo(cargo)
        .replace(/Á/g, 'A').replace(/É/g, 'E').replace(/Í/g, 'I')
        .replace(/Ó/g, 'O').replace(/[ÚÜ]/g, 'U');
}
export function errorTabulador(cargo, monto, existentes, idEditando) {
    if (!normalizarCargo(cargo))
        return 'Escribe el cargo.';
    if (monto === null || !Number.isFinite(monto))
        return 'Escribe el monto mensual del cargo.';
    if (monto < 0)
        return 'El monto no puede ser negativo.';
    const k = claveCargo(cargo);
    if (existentes.some((t) => t.id !== idEditando && claveCargo(t.cargo) === k)) {
        return 'Ese cargo ya está en el tabulador de esta nómina.';
    }
    return null;
}
export function planAplicarTabulador(personas, tabulador, empresa) {
    const porCargo = new Map();
    for (const t of tabulador) {
        if (t.empresa !== empresa)
            continue;
        porCargo.set(claveCargo(t.cargo), { cargo: t.cargo, monto: r2(num(t.monto)) });
    }
    const plan = { cambios: [], alDia: [], sinTabulador: [] };
    for (const p of personas) {
        if (!p.activo || (p.empresa ?? 'SD') !== empresa)
            continue;
        const t = porCargo.get(claveCargo(p.cargo));
        if (!t) {
            plan.sinTabulador.push(p);
            continue;
        }
        const antes = r2(num(p.sueldo_base));
        if (antes === t.monto)
            plan.alDia.push(p);
        else
            plan.cambios.push({ persona: p, cargo: t.cargo, antes, despues: t.monto });
    }
    plan.cambios.sort((a, b) => a.cargo.localeCompare(b.cargo, 'es') || nombreCompleto(a.persona).localeCompare(nombreCompleto(b.persona), 'es'));
    return plan;
}
export function conteoPorCargo(personas, empresa) {
    const m = new Map();
    for (const p of personas) {
        if (!p.activo || (p.empresa ?? 'SD') !== empresa)
            continue;
        const k = claveCargo(p.cargo);
        if (!k)
            continue;
        const e = m.get(k) ?? { activos: 0, sueldos: [] };
        e.activos += 1;
        e.sueldos.push(r2(num(p.sueldo_base)));
        m.set(k, e);
    }
    return m;
}
export function cargosFaltantes(personas, tabulador, empresa) {
    const hay = new Set(tabulador.map((t) => claveCargo(t.cargo)));
    const vistos = new Map();
    for (const p of personas) {
        if (!p.activo || (p.empresa ?? 'SD') !== empresa)
            continue;
        const k = claveCargo(p.cargo);
        if (!k || hay.has(k) || vistos.has(k))
            continue;
        vistos.set(k, normalizarCargo(p.cargo));
    }
    return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'es'));
}
export function nombreCompleto(p) {
    return `${p.nombre ?? ''} ${p.apellido ?? ''}`.trim();
}
export function filtrarHistorialSalarial(filas, f) {
    const desde = (f.desde ?? '').slice(0, 10);
    const hasta = (f.hasta ?? '').slice(0, 10);
    return filas
        .filter((r) => !f.empresa || f.empresa === 'todas' || (r.persona.empresa ?? 'SD') === f.empresa)
        .filter((r) => !f.personalId || r.personal_id === f.personalId)
        .filter((r) => !desde || String(r.fecha).slice(0, 10) >= desde)
        .filter((r) => !hasta || String(r.fecha).slice(0, 10) <= hasta)
        .sort((a, b) => nombreCompleto(a.persona).localeCompare(nombreCompleto(b.persona), 'es')
        || String(a.personal_id).localeCompare(String(b.personal_id))
        || String(a.fecha).localeCompare(String(b.fecha))
        || String(a.created_at).localeCompare(String(b.created_at)));
}
export function etiquetaRango(desde, hasta) {
    const d = (x) => `${x.slice(8, 10)}/${x.slice(5, 7)}/${x.slice(0, 4)}`;
    const a = (desde ?? '').slice(0, 10);
    const b = (hasta ?? '').slice(0, 10);
    if (a.length === 10 && b.length === 10)
        return `${d(a)} al ${d(b)}`;
    if (a.length === 10)
        return `desde el ${d(a)}`;
    if (b.length === 10)
        return `hasta el ${d(b)}`;
    return 'todo el histórico';
}
export function sueldoMasComun(sueldos) {
    if (!sueldos.length)
        return null;
    const veces = new Map();
    for (const s of sueldos)
        veces.set(r2(s), (veces.get(r2(s)) ?? 0) + 1);
    let mejor = r2(sueldos[0]);
    let n = 0;
    for (const [s, k] of veces)
        if (k > n || (k === n && s > mejor)) {
            mejor = s;
            n = k;
        }
    return mejor;
}
export function leerMonto(texto) {
    let t = String(texto ?? '').trim().replace(/\s/g, '');
    if (!t)
        return null;
    if (t.includes(','))
        t = t.replace(/\./g, '').replace(',', '.');
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
}
export function ajustarPorcentaje(sueldo, pct) {
    return r2(num(sueldo) * (1 + num(pct) / 100));
}
export function filasDesdeCargos(personas, tabulador, empresa) {
    const conteo = conteoPorCargo(personas, empresa);
    const deEsta = tabulador.filter((t) => t.empresa === empresa);
    const hoy = (cargo) => {
        const c = conteo.get(claveCargo(cargo));
        return {
            activos: c?.activos ?? 0,
            minHoy: c?.sueldos.length ? Math.min(...c.sueldos) : null,
            maxHoy: c?.sueldos.length ? Math.max(...c.sueldos) : null,
            sueldos: c?.sueldos ?? [],
        };
    };
    const filas = deEsta.map((t) => {
        const h = hoy(t.cargo);
        return { id: t.id, cargo: t.cargo, nota: t.nota ?? null, activos: h.activos, anterior: r2(num(t.monto)), minHoy: h.minHoy, maxHoy: h.maxHoy };
    });
    for (const cargo of cargosFaltantes(personas, deEsta, empresa)) {
        const h = hoy(cargo);
        filas.push({ id: null, cargo, nota: null, activos: h.activos, anterior: sueldoMasComun(h.sueldos), minHoy: h.minHoy, maxHoy: h.maxHoy });
    }
    return filas.sort((a, b) => a.cargo.localeCompare(b.cargo, 'es'));
}
export function loteParaGuardar(entradas) {
    const guardar = [];
    for (const { fila, nuevo } of entradas) {
        if (nuevo === null || !Number.isFinite(nuevo))
            return { guardar: [], error: `Falta el sueldo nuevo de ${fila.cargo}.` };
        if (nuevo < 0)
            return { guardar: [], error: `El sueldo de ${fila.cargo} no puede ser negativo.` };
        const monto = r2(nuevo);
        if (fila.id && monto === fila.anterior)
            continue;
        guardar.push({ id: fila.id, cargo: fila.cargo, monto, nota: fila.nota });
    }
    if (!guardar.length)
        return { guardar, error: 'No hay cambios que guardar: todos los sueldos nuevos son iguales a los del tabulador.' };
    return { guardar, error: null };
}
export function montoAnteriorDelCargo(t, historial) {
    const ultimo = historial
        .filter((h) => h.tabulador_id === t.id && h.monto_anterior != null && h.monto_nuevo != null
        && r2(num(h.monto_anterior)) !== r2(num(h.monto_nuevo)))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    return ultimo ? r2(num(ultimo.monto_anterior)) : null;
}
export function filasReporteTabulador(tabulador, historial, personas, empresa) {
    const conteo = conteoPorCargo(personas, empresa);
    return tabulador.filter((t) => t.empresa === empresa).map((t) => {
        const c = conteo.get(claveCargo(t.cargo));
        return {
            cargo: t.cargo,
            activos: c?.activos ?? 0,
            anterior: montoAnteriorDelCargo(t, historial),
            nuevo: r2(num(t.monto)),
            minHoy: c?.sueldos.length ? Math.min(...c.sueldos) : null,
            maxHoy: c?.sueldos.length ? Math.max(...c.sueldos) : null,
            nota: t.nota ?? null,
        };
    }).sort((a, b) => a.cargo.localeCompare(b.cargo, 'es'));
}
export function totalesReporteTabulador(filas) {
    let activos = 0;
    let antes = 0;
    let despues = 0;
    for (const f of filas) {
        activos += f.activos;
        antes += f.activos * (f.anterior ?? f.nuevo);
        despues += f.activos * f.nuevo;
    }
    return { activos, antes: r2(antes), despues: r2(despues) };
}
