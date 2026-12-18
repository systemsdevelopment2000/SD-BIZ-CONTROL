export const MOTIVOS_SUELDO = [
    'Aumento',
    'Ajuste por inflación',
    'Ascenso',
    'Cambio de cargo',
    'Acuerdo con el trabajador',
    'Corrección de carga',
    'Reducción acordada',
    'Otro',
];
export const MOTIVO_SIN_REGISTRAR = 'Cambio sin motivo registrado (se guardó por otra vía)';
const n = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
};
const round2 = (v) => Math.round(v * 100) / 100;
export function variacionSueldo(anterior, nuevo) {
    const a = round2(n(anterior));
    const b = round2(n(nuevo));
    const monto = round2(b - a);
    const sentido = monto > 0 ? 'sube' : monto < 0 ? 'baja' : 'igual';
    const porcentaje = a > 0 ? Math.round((monto / a) * 1000) / 10 : null;
    return { monto, porcentaje, sentido };
}
export function errorCambioSueldo(actual, nuevo, motivo) {
    if (nuevo === null || nuevo === undefined)
        return 'Escribe el sueldo nuevo.';
    const b = Number(nuevo);
    if (!Number.isFinite(b))
        return 'Escribe el sueldo nuevo.';
    if (b < 0)
        return 'El sueldo no puede ser negativo.';
    if (round2(n(actual)) === round2(b))
        return 'El sueldo es el mismo que ya tenía. No hay cambio que registrar.';
    if (!String(motivo ?? '').trim())
        return 'Indica el motivo del cambio de sueldo.';
    return null;
}
export function etiquetaVariacion(v) {
    if (v.sentido === 'igual')
        return 'Sin cambio';
    const signo = v.monto > 0 ? '+' : '−';
    const monto = Math.abs(v.monto).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (v.porcentaje === null)
        return `${signo}${monto} USD`;
    const pct = Math.abs(v.porcentaje).toLocaleString('es-VE', { maximumFractionDigits: 1 });
    return `${signo}${monto} USD (${signo}${pct}%)`;
}
export function motivoFinal(elegido, escrito) {
    if (elegido === 'Otro')
        return String(escrito ?? '').trim();
    return String(elegido ?? '').trim();
}
