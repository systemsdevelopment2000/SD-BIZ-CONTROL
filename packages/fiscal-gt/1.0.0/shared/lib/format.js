export function money(n, moneda) {
    if (n == null || isNaN(n))
        return '—';
    const monto = Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const m = String(moneda ?? '').trim().toUpperCase();
    if (m === 'BS' || m === 'BSS' || m === 'BSD')
        return 'Bs ' + monto;
    if (m && m !== 'USD' && m !== '$' && m !== 'DIVISA')
        return `${monto} ${String(moneda).trim()}`;
    return '$ ' + monto;
}
export function montoMoneda(n, moneda) {
    if (n == null || isNaN(n))
        return '—';
    const v = Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return moneda === 'Bs' ? `Bs ${v}` : `$ ${v}`;
}
export function redondearArriba5(n) {
    const x = Number(n) || 0;
    if (x <= 0)
        return 0;
    return Math.ceil((x - 1e-9) / 5) * 5;
}
export function num(n) {
    if (n == null || isNaN(n))
        return '—';
    return Number(n).toLocaleString('es-VE', { maximumFractionDigits: 2 });
}
export function formatoCI(v) {
    if (v == null || v === '')
        return '—';
    const str = String(v).trim();
    if (!str || str === '—')
        return '—';
    const match = str.match(/^([VEJPGvejpg]-?)\s*(.+)$/);
    const prefijo = match ? match[1].toUpperCase().replace('-', '') + '-' : '';
    const resto = match ? match[2] : str;
    const soloDigitos = resto.replace(/\D/g, '');
    if (!soloDigitos)
        return str;
    const conPuntos = Number(soloDigitos).toLocaleString('es-VE');
    return prefijo ? `${prefijo}${conPuntos}` : conPuntos;
}
export function dosDecimales(valor) {
    if (valor == null)
        return '';
    let v = String(valor).replace(/[^\d.,]/g, '');
    v = v.replace(/,/g, '.');
    const i = v.indexOf('.');
    if (i >= 0)
        v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, '').slice(0, 2);
    return v;
}
const TZ = 'America/Caracas';
function partesFecha(d, tz, conHora) {
    if (isNaN(d.getTime()))
        return null;
    const f = new Intl.DateTimeFormat('es-VE', {
        timeZone: tz,
        day: '2-digit', month: '2-digit', year: 'numeric',
        ...(conHora ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
    });
    const p = {};
    for (const parte of f.formatToParts(d))
        p[parte.type] = parte.value;
    const fecha = `${p.day}-${p.month}-${p.year}`;
    return conHora ? `${fecha} ${p.hour}:${p.minute}` : fecha;
}
export function hoyISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function date(iso) {
    if (!iso)
        return '—';
    const soloFecha = typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso);
    return partesFecha(new Date(iso), soloFecha ? 'UTC' : TZ, false) ?? '—';
}
export function dateTime(iso) {
    if (!iso)
        return '—';
    return partesFecha(new Date(iso), TZ, true) ?? '—';
}
export function relTime(iso) {
    if (!iso)
        return '—';
    const diff = Date.now() - new Date(iso).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60)
        return 'hace segundos';
    const m = Math.floor(s / 60);
    if (m < 60)
        return `hace ${m} min`;
    const h = Math.floor(m / 60);
    if (h < 24)
        return `hace ${h} h`;
    const d = Math.floor(h / 24);
    if (d < 30)
        return `hace ${d} d`;
    return date(iso);
}
const STATUS_MAP = {
    revision_almacen: { className: 'info', label: 'En revisión de Almacén' },
    pendiente: { className: 'warning', label: 'Pendiente' },
    aprobada: { className: 'success', label: 'Aprobada' },
    oc_creada: { className: 'warning', label: 'Ordenes pendiente por aprobar' },
    confirmada_metodo: { className: 'warning', label: 'Confirmada (indicar método de pago)' },
    oc_aprobada: { className: 'info', label: 'Confirmada pagar' },
    cuenta_abierta: { className: 'warning', label: 'Crédito · cuenta abierta' },
    por_recibir: { className: 'primary', label: 'Pendiente por recepción' },
    oc_emitida: { className: 'primary', label: 'OC emitida' },
    rechazada: { className: 'danger', label: 'Rechazada' },
    cancelada: { className: 'danger', label: 'Cancelada' },
    recibida: { className: 'info', label: 'Recibida' },
    finalizada: { className: 'success', label: 'Finalizada' },
    desistida_proveedor: { className: 'warning', label: 'Proveedor desistió' },
    reasignada: { className: 'info', label: 'Reasignada' },
    pagada: { className: 'success', label: 'Pagada' },
    anulada: { className: 'danger', label: 'Anulada' },
    activo: { className: 'success', label: 'Activo' },
    inactivo: { className: 'danger', label: 'Inactivo' },
    archivado: { className: '', label: 'Archivado' },
};
export function statusBadge(estado) {
    return STATUS_MAP[estado ?? ''] ?? { className: '', label: estado ?? '—' };
}
