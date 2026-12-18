const PREF_SONIDO_RETENCIONES = 'gt.retenciones.sonido_notif';
let audioCtx = null;
let _sonidoHabilitadoMemoria = true;
function getAudioContext() {
    if (typeof window === 'undefined')
        return null;
    const W = window;
    const Ctor = window.AudioContext || W.webkitAudioContext;
    if (!Ctor)
        return null;
    if (!audioCtx)
        audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => undefined);
    }
    return audioCtx;
}
function campanilla(frecuencia, duracionMs, ganancia, retrasoMs = 0) {
    const c = getAudioContext();
    if (!c)
        return;
    try {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.value = frecuencia;
        const t0 = c.currentTime + retrasoMs / 1000;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(ganancia, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duracionMs / 1000);
        osc.connect(gain).connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + duracionMs / 1000 + 0.05);
    }
    catch {
    }
}
export function estaSonidoFacturasHabilitado() {
    if (typeof window === 'undefined')
        return _sonidoHabilitadoMemoria;
    const v = localStorage.getItem(PREF_SONIDO_RETENCIONES);
    return v === null ? true : v === '1';
}
export function alternarSonidoFacturas(habilitado) {
    _sonidoHabilitadoMemoria = habilitado;
    if (typeof window === 'undefined')
        return;
    localStorage.setItem(PREF_SONIDO_RETENCIONES, habilitado ? '1' : '0');
}
export const isSonidoRetencionesHabilitado = estaSonidoFacturasHabilitado;
export function toggleSonidoRetenciones() {
    const actual = estaSonidoFacturasHabilitado();
    alternarSonidoFacturas(!actual);
    return !actual;
}
export function reproducirSonidoFacturaNueva() {
    if (!estaSonidoFacturasHabilitado())
        return;
    campanilla(523.25, 260, 0.14, 0);
    campanilla(659.25, 280, 0.14, 120);
    campanilla(783.99, 360, 0.16, 240);
}
export function reproducirSonidoEstatusFactura() {
    if (!estaSonidoFacturasHabilitado())
        return;
    campanilla(698.46, 220, 0.12, 0);
    campanilla(880.00, 300, 0.14, 100);
}
