const normClave = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
export function normalizarNombreSolicitante(valor) {
    return String(valor ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
}
export function unirNombresSolicitantes(...listas) {
    const mapa = new Map();
    for (const lista of listas) {
        if (!lista)
            continue;
        for (const item of lista) {
            const limpio = normalizarNombreSolicitante(item);
            if (!limpio)
                continue;
            const clave = normClave(limpio);
            if (!mapa.has(clave)) {
                mapa.set(clave, limpio);
            }
        }
    }
    return Array.from(mapa.values()).sort((a, b) => a.localeCompare(b, 'es-VE'));
}
const PREFIJO_SOLICITADO = /^Solicitado por:\s*([^·\n]+?)(?:\s*·\s*([\s\S]*))?$/i;
export function armarNotaConSolicitadoPor(nota, solicitadoPor) {
    const sol = normalizarNombreSolicitante(solicitadoPor);
    const n = String(nota ?? '').trim();
    if (sol && n)
        return `Solicitado por: ${sol} · ${n}`;
    if (sol)
        return `Solicitado por: ${sol}`;
    return n || null;
}
export function extraerSolicitadoPorDeNota(nota) {
    const raw = String(nota ?? '').trim();
    if (!raw)
        return { solicitadoPor: null, notaLimpia: null };
    const m = PREFIJO_SOLICITADO.exec(raw);
    if (!m)
        return { solicitadoPor: null, notaLimpia: raw };
    const solicitadoPor = normalizarNombreSolicitante(m[1]) || null;
    const resto = String(m[2] ?? '').trim() || null;
    return { solicitadoPor, notaLimpia: resto };
}
