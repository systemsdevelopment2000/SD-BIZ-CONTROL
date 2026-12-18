export const UNIDADES_VIGENCIA = [
    { valor: 'dias', label: 'días' },
    { valor: 'semanas', label: 'semanas' },
    { valor: 'meses', label: 'meses' },
    { valor: 'anios', label: 'años' },
];
export const CARNET_VENCE_POR_DEFECTO = '2026-12-31';
export const DIAS_AVISO_VENCE = 30;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function aFecha(isoDia) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDia ?? ''));
    if (!m)
        return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}
export function venceEn(desde, cantidad, unidad) {
    const base = aFecha(desde);
    const n = Math.trunc(Number(cantidad));
    if (!base || !Number.isFinite(n) || n <= 0)
        return null;
    if (unidad === 'dias' || unidad === 'semanas') {
        base.setDate(base.getDate() + n * (unidad === 'semanas' ? 7 : 1));
        return iso(base);
    }
    const meses = unidad === 'anios' ? n * 12 : n;
    const dia = base.getDate();
    const destino = new Date(base.getFullYear(), base.getMonth() + meses, 1);
    const ultimo = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate();
    destino.setDate(Math.min(dia, ultimo));
    return iso(destino);
}
export function estadoCarnet(vence, hoy = iso(new Date())) {
    const v = aFecha(vence ?? '');
    const h = aFecha(hoy);
    if (!v || !h)
        return null;
    const dias = Math.round((v.getTime() - h.getTime()) / 86400000);
    if (dias < 0)
        return 'vencido';
    return dias <= DIAS_AVISO_VENCE ? 'por_vencer' : 'vigente';
}
export function fechaCarnet(vence) {
    const d = String(vence ?? '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '';
}
