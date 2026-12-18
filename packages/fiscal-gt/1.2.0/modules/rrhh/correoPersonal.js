const RX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normalizarCorreo(v) {
    const limpio = (v ?? '').trim().toLowerCase();
    return limpio || null;
}
export function errorCorreo(v) {
    const correo = normalizarCorreo(v);
    if (!correo)
        return null;
    if (!RX_CORREO.test(correo))
        return 'El correo no parece válido. Revisa que tenga arroba y dominio (ej. nombre@gmail.com).';
    return null;
}
