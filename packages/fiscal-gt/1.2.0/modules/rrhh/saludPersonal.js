export function normalizarCondicion(tiene, detalle) {
    const si = tiene === true ? true : tiene === false ? false : null;
    const texto = (detalle ?? '').trim();
    return { tiene: si, detalle: si === true && texto ? texto : null };
}
export function etiquetaSiNo(v) {
    if (v === true)
        return 'Sí';
    if (v === false)
        return 'No';
    return '—';
}
export function textoCondicion(tiene, detalle) {
    const c = normalizarCondicion(tiene, detalle);
    if (c.tiene === null)
        return '—';
    if (c.tiene === false)
        return 'No';
    return c.detalle ? `Sí · ${c.detalle}` : 'Sí (sin detallar)';
}
export function haySalud(p) {
    return p.tiene_alergias !== null && p.tiene_alergias !== undefined
        || p.tiene_enfermedad !== null && p.tiene_enfermedad !== undefined;
}
export function lineasSaludQr(p) {
    const lineas = [];
    const al = normalizarCondicion(p.tiene_alergias, p.alergias_detalle);
    if (al.tiene !== null)
        lineas.push(`Alergias: ${al.tiene ? (al.detalle ?? 'SÍ') : 'no'}`);
    const en = normalizarCondicion(p.tiene_enfermedad, p.enfermedad_detalle);
    if (en.tiene !== null)
        lineas.push(`Enfermedad: ${en.tiene ? (en.detalle ?? 'SÍ') : 'no'}`);
    return lineas;
}
