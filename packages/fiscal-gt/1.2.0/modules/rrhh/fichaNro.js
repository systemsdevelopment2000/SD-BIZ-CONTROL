export const FICHA_MIN = 3;
export const FICHA_MAX = 12;
export function normalizarFicha(v) {
    const limpio = String(v ?? '').replace(/\s+/g, '').toUpperCase();
    return limpio || null;
}
export function errorFicha(v) {
    const f = normalizarFicha(v);
    if (f === null)
        return null;
    if (f.length < FICHA_MIN) {
        return `El número de ficha necesita al menos ${FICHA_MIN} caracteres (por ejemplo 001). `
            + 'Si lo dejas vacío, el sistema le asigna el siguiente.';
    }
    if (f.length > FICHA_MAX) {
        return `El número de ficha no puede pasar de ${FICHA_MAX} caracteres: va impreso en el carnet.`;
    }
    if (!/^[A-Z0-9-]+$/.test(f)) {
        return 'El número de ficha solo admite letras, números y guiones.';
    }
    return null;
}
const TRAMOS = /\d+|\D+/g;
export function compararFicha(a, b) {
    const x = normalizarFicha(a);
    const y = normalizarFicha(b);
    if (x === null || y === null)
        return x === y ? 0 : (x === null ? 1 : -1);
    const tx = x.match(TRAMOS) ?? [];
    const ty = y.match(TRAMOS) ?? [];
    const hasta = Math.min(tx.length, ty.length);
    for (let i = 0; i < hasta; i++) {
        const p = tx[i];
        const q = ty[i];
        const pNum = /^\d/.test(p);
        const qNum = /^\d/.test(q);
        if (pNum !== qNum)
            return pNum ? -1 : 1;
        if (pNum) {
            const d = Number(p) - Number(q);
            if (d !== 0)
                return d;
            if (p.length !== q.length)
                return p.length - q.length;
        }
        else {
            const d = p.localeCompare(q, 'es-VE');
            if (d !== 0)
                return d;
        }
    }
    return tx.length - ty.length;
}
export function etiquetaFicha(v) {
    const f = normalizarFicha(v);
    return f ? `Ficha ${f}` : '';
}
export function claveFicha(v) {
    const f = normalizarFicha(v);
    if (f === null)
        return null;
    return /^\d+$/.test(f) ? f.replace(/^0+/, '') : f;
}
export function mismaFicha(a, b) {
    const x = claveFicha(a);
    return x !== null && x === claveFicha(b);
}
export function errorFichaEdicion(nueva, actual) {
    if (normalizarFicha(nueva) !== null)
        return errorFicha(nueva);
    const antes = normalizarFicha(actual);
    if (antes === null)
        return null;
    return `El número de ficha no puede quedar vacío: esta persona tiene la ${antes}. Se puede cambiar por otro, pero no borrar.`;
}
export function fichaCambia(nueva, actual) {
    const antes = normalizarFicha(actual);
    const ahora = normalizarFicha(nueva);
    return antes !== null && ahora !== null && antes !== ahora;
}
