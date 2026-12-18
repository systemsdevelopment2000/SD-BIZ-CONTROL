export const MOTIVOS_CARGO = [
    'Ascenso',
    'Promoción interna',
    'Reasignación de área',
    'Cambio por necesidad operativa',
    'Fin de período de prueba',
    'Corrección de datos',
    'Otro',
];
export const MOTIVO_CARGO_SIN_REGISTRAR = 'Cambio sin motivo registrado (se guardó por otra vía)';
export const motivoCargoFinal = (motivo, otro) => (motivo === 'Otro' ? otro.trim() : motivo.trim());
const norm = (s) => String(s ?? '').trim().toUpperCase();
export function errorCambioCargo(d) {
    if (!d.cargoNuevo.trim())
        return 'Indica el cargo nuevo.';
    const depto = d.deptoNuevo.trim() || d.deptoActual || '';
    if (norm(d.cargoNuevo) === norm(d.cargoActual) && norm(depto) === norm(d.deptoActual))
        return 'Es el mismo cargo que ya tiene.';
    if (d.motivo.trim().length < 3)
        return 'Indica el motivo del cambio de cargo.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha))
        return 'Indica desde cuándo rige el cargo nuevo.';
    const tope = new Date(`${d.hoy}T00:00:00Z`);
    tope.setUTCDate(tope.getUTCDate() + 31);
    if (d.fecha > tope.toISOString().slice(0, 10))
        return 'La fecha no puede pasar de un mes adelante.';
    return null;
}
export function textoCambioCargo(r) {
    const c = `${r.cargo_anterior || '—'} → ${r.cargo_nuevo || '—'}`;
    if (norm(r.departamento_anterior) === norm(r.departamento_nuevo))
        return c;
    return `${c} (depto. ${r.departamento_anterior || '—'} → ${r.departamento_nuevo || '—'})`;
}
