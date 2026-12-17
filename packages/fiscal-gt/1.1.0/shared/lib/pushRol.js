export function normalizarPushRol(raw) {
    const config = raw && typeof raw === 'object' ? raw : {};
    const flags = config.modulos && typeof config.modulos === 'object' && !Array.isArray(config.modulos) ? config.modulos : {};
    return { habilitado: config.habilitado !== false, modulos: Object.fromEntries(Object.entries(flags).filter(([, v]) => typeof v === 'boolean')) };
}
let configuracion = null;
let puedeLeer = () => false;
export function configurarPushSesion(config, can) {
    configuracion = config;
    puedeLeer = can ?? (() => false);
}
export function rolPermitePush(modulos = []) {
    if (!configuracion?.habilitado)
        return false;
    const { modulos: preferencias } = configuracion;
    if (!modulos.length)
        return preferencias.general !== false;
    return modulos.some((modulo) => preferencias[modulo] !== false && puedeLeer(modulo));
}
