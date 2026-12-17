const CLAVE_LOCAL_REINTEGROS = 'gt.retenciones.reintegros';
const CLAVE_REINTEGROS_MANUALES = 'gt.retenciones.pendientes_reintegro';
export function leerReintegrosLocales() {
    try {
        const raw = localStorage.getItem(CLAVE_LOCAL_REINTEGROS);
        return raw ? JSON.parse(raw) : [];
    }
    catch {
        throw new Error('No se pudieron leer los reintegros históricos de este equipo. Los originales se conservan; requieren revisión.');
    }
}
export function guardarReintegrosLocales(items) {
    try {
        localStorage.setItem(CLAVE_LOCAL_REINTEGROS, JSON.stringify(items));
    }
    catch {
        throw new Error('No se pudo conservar el reintegro en este navegador. No cierres la ventana.');
    }
}
export function leerReintegrosManuales() {
    try {
        const raw = localStorage.getItem(CLAVE_REINTEGROS_MANUALES);
        return raw ? JSON.parse(raw) : [];
    }
    catch {
        throw new Error('No se pudieron leer los reintegros pendientes de este equipo. Los originales se conservan; requieren revisión.');
    }
}
export function guardarReintegrosManuales(items) {
    try {
        localStorage.setItem(CLAVE_REINTEGROS_MANUALES, JSON.stringify(items));
    }
    catch {
        throw new Error('No se pudo conservar el reintegro en este navegador. No cierres la ventana.');
    }
}
export function registrarReintegroManual(item) {
    const items = leerReintegrosManuales();
    const nuevo = {
        ...item,
        id: item.id || `reint-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        estado: item.estado || 'esperando_reintegro',
        registradoEn: new Date().toISOString(),
    };
    items.unshift(nuevo);
    guardarReintegrosManuales(items);
    return nuevo;
}
