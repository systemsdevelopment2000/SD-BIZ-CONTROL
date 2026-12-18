import { rolPermitePush } from './../../shared/lib/pushRol.js';
import { reproducirSonidoFacturaNueva } from './soundRetenciones.js';
import { isModuloNotifActivo, isPushHabilitado, normalizarRutaPush, registrarServiceWorkerPush } from '#fiscal-producto';
const PREF_AVISOS_PANTALLA = 'gt.retenciones.avisos_pantalla';
const SESSION_AVISADAS = 'gt.retenciones.buzon_avisadas';
export function yaFueAvisadaFactura(facId) {
    if (!facId || typeof window === 'undefined')
        return false;
    try {
        const raw = sessionStorage.getItem(SESSION_AVISADAS);
        if (!raw)
            return false;
        const set = new Set(JSON.parse(raw));
        return set.has(facId);
    }
    catch {
        return false;
    }
}
export function marcarFacturaAvisada(facId) {
    if (!facId || typeof window === 'undefined')
        return;
    try {
        const raw = sessionStorage.getItem(SESSION_AVISADAS);
        const list = raw ? JSON.parse(raw) : [];
        if (!list.includes(facId)) {
            list.push(facId);
            if (list.length > 100)
                list.splice(0, list.length - 100);
            sessionStorage.setItem(SESSION_AVISADAS, JSON.stringify(list));
        }
    }
    catch { }
}
let _avisosMemoria = true;
let _intervaloTitulo = null;
let _tituloOriginal = null;
export function isNotificacionesSoportadas() {
    if (typeof window === 'undefined')
        return false;
    return 'Notification' in window;
}
export function getEstadoPermisoNotificacion() {
    if (!isNotificacionesSoportadas())
        return 'unsupported';
    try {
        return Notification.permission;
    }
    catch {
        return 'unsupported';
    }
}
export function isAvisosPantallaHabilitados() {
    if (typeof window === 'undefined')
        return _avisosMemoria;
    const v = localStorage.getItem(PREF_AVISOS_PANTALLA);
    return v === null ? true : v === '1';
}
export function setAvisosPantallaHabilitados(habilitado) {
    _avisosMemoria = habilitado;
    if (typeof window === 'undefined')
        return;
    localStorage.setItem(PREF_AVISOS_PANTALLA, habilitado ? '1' : '0');
}
export async function solicitarPermisoAvisos() {
    if (!isNotificacionesSoportadas())
        return 'unsupported';
    try {
        void registrarServiceWorkerPush();
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
            setAvisosPantallaHabilitados(true);
        }
        return perm;
    }
    catch (e) {
        console.warn('Error al solicitar permiso de notificación:', e);
        return 'unsupported';
    }
}
export function detenerAlertaTitulo() {
    if (typeof window === 'undefined')
        return;
    if (_intervaloTitulo !== null) {
        window.clearInterval(_intervaloTitulo);
        _intervaloTitulo = null;
    }
    if (_tituloOriginal && typeof document !== 'undefined') {
        document.title = _tituloOriginal;
        _tituloOriginal = null;
    }
}
function activarAlertaTitulo(textoAviso) {
    if (typeof window === 'undefined' || typeof document === 'undefined')
        return;
    if (_intervaloTitulo !== null)
        return;
    _tituloOriginal = document.title;
    let alternar = false;
    _intervaloTitulo = window.setInterval(() => {
        document.title = alternar ? textoAviso : (_tituloOriginal || 'SD-BIZ');
        alternar = !alternar;
    }, 1000);
    const limpiar = () => {
        detenerAlertaTitulo();
        window.removeEventListener('focus', limpiar);
        window.removeEventListener('click', limpiar);
    };
    window.addEventListener('focus', limpiar);
    window.addEventListener('click', limpiar);
}
export function lanzarAvisoFactura(fac, opciones) {
    marcarFacturaAvisada(fac.id);
    if (opciones?.conSonido !== false) {
        reproducirSonidoFacturaNueva();
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
        try {
            navigator.vibrate([200, 100, 200]);
        }
        catch {
        }
    }
    if (!isAvisosPantallaHabilitados())
        return;
    const empresa = fac.empresaNombre || 'Empresa';
    const proveedor = fac.proveedorNombre || 'Proveedor';
    const enBs = fac.moneda !== 'USD' || (fac.montoBs ?? 0) > 0;
    const monto = (enBs && fac.moneda === 'USD' ? fac.montoBs : fac.montoTotal) ?? 0;
    const montoFmt = Number(monto).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const numero = fac.facturaNumero?.trim() || '—';
    const titulo = `🧾 Factura recibida · ${empresa}`;
    const cuerpo = `${proveedor}\nFactura: ${numero} · ${enBs ? 'Bs' : '$'} ${montoFmt}`;
    activarAlertaTitulo(`(1) 🧾 ${empresa}: ${proveedor}`);
    if (rolPermitePush(['retenciones']) && isPushHabilitado() && isModuloNotifActivo('retenciones') &&
        isNotificacionesSoportadas() && Notification.permission === 'granted') {
        const urlDestino = normalizarRutaPush('/app/retenciones');
        const notifOptions = {
            body: cuerpo,
            icon: '/android-chrome-192x192.png',
            badge: '/favicon-32x32.png',
            tag: fac.id ? `gt-factura-${fac.id}` : 'gt-factura-nueva',
            data: { url: urlDestino },
        };
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.ready
                .then((reg) => reg.showNotification(titulo, notifOptions))
                .catch(() => {
                try {
                    const notif = new Notification(titulo, notifOptions);
                    notif.onclick = () => {
                        if (typeof window !== 'undefined') {
                            window.focus();
                            window.location.hash = urlDestino.slice(2);
                        }
                        notif.close();
                    };
                }
                catch {
                }
            });
        }
        else {
            try {
                const notif = new Notification(titulo, notifOptions);
                notif.onclick = () => {
                    if (typeof window !== 'undefined') {
                        window.focus();
                        window.location.hash = urlDestino.slice(2);
                    }
                    notif.close();
                };
            }
            catch {
            }
        }
    }
}
