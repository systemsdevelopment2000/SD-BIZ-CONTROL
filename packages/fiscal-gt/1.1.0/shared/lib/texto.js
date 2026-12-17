export function norm(s) {
    return (s ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim();
}
export function contiene(campo, buscado) {
    const q = norm(buscado);
    if (!q)
        return true;
    return norm(campo).includes(q);
}
export function igual(a, b) {
    return norm(a) === norm(b);
}
