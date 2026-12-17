import { norm } from './../../shared/lib/texto.js';
export const TAMANOS_PAGINA = [25, 50, 100];
export function numerosPagina(pag, total) {
    const n = Math.max(1, total);
    const s = new Set([1, n, pag - 1, pag, pag + 1]);
    if (pag <= 3)
        [2, 3, 4].forEach((x) => s.add(x));
    if (pag >= n - 2)
        [n - 1, n - 2, n - 3].forEach((x) => s.add(x));
    const xs = [...s].filter((x) => x >= 1 && x <= n).sort((a, b) => a - b);
    const out = [];
    xs.forEach((x, i) => { if (i && x - xs[i - 1] > 1)
        out.push('…'); out.push(x); });
    return out;
}
export function paginar(xs, pag, tam) {
    const total = xs.length;
    const paginas = Math.max(1, Math.ceil(total / Math.max(1, tam)));
    const p = Math.min(Math.max(1, Math.trunc(pag) || 1), paginas);
    const desde = total ? (p - 1) * tam + 1 : 0;
    const hasta = Math.min(total, p * tam);
    return { filas: xs.slice((p - 1) * tam, p * tam), pag: p, paginas, desde, hasta, total };
}
export function buscaEn(q, ...campos) {
    const n = norm(q);
    return !n || campos.some((c) => norm(c == null ? '' : String(c)).includes(n));
}
export function conteoOpcion(base, filtros, campo, valor) {
    const f = filtros.find((x) => x.campo === campo);
    return base.filter((x) => filtros.every((o) => o.campo === campo || !o.valor || o.pasa(x, o.valor)) && (!f || f.pasa(x, valor))).length;
}
export function aplicarFiltros(base, filtros) {
    return base.filter((x) => filtros.every((o) => !o.valor || o.pasa(x, o.valor)));
}
