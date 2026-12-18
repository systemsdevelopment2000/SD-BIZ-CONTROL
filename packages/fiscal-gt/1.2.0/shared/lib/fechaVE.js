function diasDelMes(mes, anio) {
    if (mes === 2)
        return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0 ? 29 : 28;
    return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}
export function fechaIsoValida(iso) {
    const s = String(iso ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
        return false;
    const [a, m, d] = s.split('-').map(Number);
    if (a < 1900 || a > 2200)
        return false;
    if (m < 1 || m > 12)
        return false;
    return d >= 1 && d <= diasDelMes(m, a);
}
export function isoAVe(iso) {
    const s = String(iso ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
        return '';
    return `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}`;
}
export function veAIso(texto) {
    const t = String(texto ?? '').trim();
    const m = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4})$/.exec(t);
    if (!m)
        return null;
    const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return fechaIsoValida(iso) ? iso : null;
}
export function formatearMientrasEscribe(texto) {
    const d = String(texto ?? '').replace(/\D/g, '').slice(0, 8);
    if (d.length <= 2)
        return d;
    if (d.length <= 4)
        return `${d.slice(0, 2)}-${d.slice(2)}`;
    return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
}
export function errorFechaVe(texto) {
    const t = String(texto ?? '').trim();
    if (!t)
        return null;
    if (veAIso(t))
        return null;
    if (/^\d{1,2}[/\-. ]\d{1,2}[/\-. ]\d{4}$/.test(t))
        return 'Esa fecha no existe. Revisa el día y el mes.';
    return 'Escribila como DD-MM-AAAA (por ejemplo 21-10-1973).';
}
