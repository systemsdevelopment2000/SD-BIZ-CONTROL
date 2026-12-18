export function formatDuracion(min) {
    const m = Math.max(0, Math.round(Number(min) || 0));
    if (m <= 0)
        return '—';
    const dias = Math.floor(m / 1440);
    const horas = Math.floor((m % 1440) / 60);
    const mins = m % 60;
    const partes = [];
    if (dias)
        partes.push(`${dias} d`);
    if (horas)
        partes.push(`${horas} h`);
    if (mins && !dias)
        partes.push(`${mins} min`);
    return partes.join(' ') || `${m} min`;
}
