export const GRADOS = [
    { value: 'primaria', label: 'Primaria', codigo: '01' },
    { value: 'bachiller', label: 'Bachiller', codigo: '02' },
    { value: 'universitario', label: 'Universitario', codigo: '05' },
];
const ETIQUETA = GRADOS.reduce((a, g) => { a[g.value] = g.label; return a; }, {});
export function labelGrado(g) {
    const k = String(g ?? '').trim();
    return ETIQUETA[k] ?? (k || '—');
}
export function esGradoValido(g) {
    return g === 'primaria' || g === 'bachiller' || g === 'universitario';
}
export function normalizarInstruccion(grado, titulo) {
    if (!esGradoValido(grado))
        return { grado: null, titulo: null };
    return { grado, titulo: (titulo ?? '').trim() || null };
}
export const TRABAJO_VACIO = { empresa: null, cargo: null, duracion: null, sueldo: null };
export function normalizarTrabajo(t) {
    const texto = (v) => (v ?? '').trim() || null;
    const crudo = t.sueldo;
    const n = crudo === '' || crudo == null ? NaN : Number(crudo);
    return {
        empresa: texto(t.empresa),
        cargo: texto(t.cargo),
        duracion: texto(t.duracion),
        sueldo: Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null,
    };
}
export function tieneTrabajoAnterior(t) {
    return !!(t.empresa || t.cargo || t.duracion || t.sueldo != null);
}
export function resumenTrabajo(t) {
    return [t.empresa, t.cargo, t.duracion].filter(Boolean).join(' · ');
}
