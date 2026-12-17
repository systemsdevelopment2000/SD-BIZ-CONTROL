import { diaVE } from './../../../../../src/services/gtAdapter.js';
export function mesCargaBuzon(fecha) {
    return (diaVE(fecha) || '').slice(0, 7);
}
export function diaSegunCampoBuzon(f, campo = 'carga') {
    if (campo === 'factura') {
        const raw = (f.facturaFecha ?? '').trim();
        return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
    }
    return diaVE(f.createdAt) || '';
}
export function mesSegunCampoBuzon(f, campo = 'carga') {
    return diaSegunCampoBuzon(f, campo).slice(0, 7);
}
export function cumpleFiltroFechaBuzon(f, { mes = '', desde = '', hasta = '', campoFecha = 'carga' } = {}) {
    const tieneRango = Boolean(desde || hasta);
    const dia = diaSegunCampoBuzon(f, campoFecha);
    if (tieneRango) {
        if (!dia)
            return false;
        if (desde && dia < desde)
            return false;
        if (hasta && dia > hasta)
            return false;
        return true;
    }
    return !mes || dia.slice(0, 7) === mes;
}
export function filtrarPorFechaBuzon(filas, opciones = {}) {
    const campoFecha = opciones.campoFecha ?? 'carga';
    return filas
        .filter((f) => cumpleFiltroFechaBuzon(f, opciones))
        .sort((a, b) => {
        if (campoFecha === 'factura') {
            const da = diaSegunCampoBuzon(a, 'factura');
            const db = diaSegunCampoBuzon(b, 'factura');
            if (da !== db)
                return db.localeCompare(da);
        }
        return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
    });
}
export function ordenarCargasBuzon(filas, mes = '') {
    return filtrarPorFechaBuzon(filas, { mes, campoFecha: 'carga' });
}
export function nombreMesCarga(mes) {
    if (!/^\d{4}-\d{2}$/.test(mes))
        return 'Sin fecha';
    return new Intl.DateTimeFormat('es-VE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mes}-01T12:00:00Z`));
}
