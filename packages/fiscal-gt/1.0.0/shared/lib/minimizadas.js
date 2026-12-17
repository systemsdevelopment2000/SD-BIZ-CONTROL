import { useSyncExternalStore } from 'react';
export const MAX_MINIMIZADAS = 3;
const VACIO = { modulo: '', ruta: '', items: [], salida: null };
let estado = VACIO;
const oyentes = new Set();
function fijar(nuevo) {
    estado = nuevo;
    oyentes.forEach((f) => f());
}
export function leerMinimizadas() {
    return estado;
}
export function suscribirMinimizadas(f) {
    oyentes.add(f);
    return () => { oyentes.delete(f); };
}
export function useMinimizadas() {
    return useSyncExternalStore(suscribirMinimizadas, leerMinimizadas, leerMinimizadas);
}
function limpiarRuta(destino) {
    return destino.replace(/^#/, '').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}
export function mismoModulo(rutaModulo, destino) {
    if (!rutaModulo)
        return false;
    const base = limpiarRuta(rutaModulo);
    const d = limpiarRuta(destino);
    return d === base || d.startsWith(`${base}/`);
}
export function minimizar(modulo, ruta, item) {
    const base = estado.ruta === ruta ? estado.items : [];
    const i = base.findIndex((x) => x.id === item.id);
    if (i >= 0) {
        const items = base.map((x) => (x.id === item.id ? item : x));
        fijar({ ...estado, modulo, ruta, items });
        return 'ok';
    }
    if (base.length >= MAX_MINIMIZADAS)
        return 'lleno';
    fijar({ modulo, ruta, items: [...base, item], salida: null });
    return 'ok';
}
export function quitarMinimizada(id) {
    if (!estado.items.some((x) => x.id === id))
        return;
    const items = estado.items.filter((x) => x.id !== id);
    fijar(items.length ? { ...estado, items } : VACIO);
}
export function intercambiarMinimizada(id, abierta) {
    if (!estado.items.some((x) => x.id === id))
        return;
    const items = estado.items.filter((x) => x.id !== abierta.id).map((x) => (x.id === id ? abierta : x));
    fijar({ ...estado, items });
}
export function vaciarMinimizadas() {
    if (estado !== VACIO)
        fijar(VACIO);
}
export function intentarSalir(destino) {
    if (!estado.items.length || mismoModulo(estado.ruta, destino))
        return true;
    fijar({ ...estado, salida: destino });
    return false;
}
export function confirmarSalida() {
    const destino = estado.salida;
    fijar(VACIO);
    return destino;
}
export function cancelarSalida() {
    if (estado.salida !== null)
        fijar({ ...estado, salida: null });
}
const NOMBRES_MODULO = {
    dashboard: 'Dashboard', pedidos: 'Pedidos / Compras', proveedores: 'Proveedores', inventario: 'Inventario',
    produccion: 'Producción', salidas: 'Salidas / Traslados', combustible: 'Combustible',
    acopio: 'Centro de Costo PERAMANAL', recepciones: 'Recepciones', cocina: 'Control de Alimentación (Cocina)',
    tesoreria: 'Tesorería', ventas: 'Ventas', retenciones: 'Retenciones', conciliacion: 'Conciliación', documentacion: 'Documentación',
    rrhh: 'RRHH / Nómina', geodesta: 'Geodesta', asignaciones: 'Asignaciones', choferes: 'Choferes / Conductores',
    maquinaria: 'Control de Maquinaria y Vehículos', usuarios: 'Usuarios', auditoria: 'Auditoría', ajustes: 'Ajustes',
    telefono: 'Mis pantallas',
};
export function moduloActual(destino) {
    const hash = destino ?? (typeof window !== 'undefined' ? window.location.hash : '');
    const clave = limpiarRuta(hash).split('/').filter(Boolean)[1] ?? '';
    return { ruta: clave ? `/app/${clave}` : '/app', nombre: NOMBRES_MODULO[clave] ?? (clave || 'Inicio') };
}
let restauradorModulo = null;
export function fijarRestauradorModulo(f) {
    restauradorModulo = f;
}
export function restaurarPestana(id) {
    const it = estado.items.find((x) => x.id === id);
    if (!it)
        return;
    if (it.restaurar)
        it.restaurar();
    else
        restauradorModulo?.(id);
}
export function descartarPestana(id) {
    const it = estado.items.find((x) => x.id === id);
    quitarMinimizada(id);
    it?.descartar?.();
}
const ventanasAbiertas = new Map();
export function registrarVentana(id, minimizarla) {
    ventanasAbiertas.set(id, minimizarla);
    return () => { ventanasAbiertas.delete(id); };
}
export function minimizarUltimaAbierta(excepto) {
    const ids = [...ventanasAbiertas.keys()].filter((k) => k !== excepto);
    const ultima = ids[ids.length - 1];
    if (ultima)
        ventanasAbiertas.get(ultima)?.();
}
