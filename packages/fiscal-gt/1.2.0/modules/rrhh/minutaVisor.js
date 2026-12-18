export const ESCALA_MIN = 0.5;
export const ESCALA_MAX = 4;
export const PASO_ESCALA = 0.25;
export function escalaSiguiente(actual, dir) {
    const n = +(actual + dir * PASO_ESCALA).toFixed(2);
    return Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, n));
}
export function giroSiguiente(actual) {
    return (actual + 90) % 360;
}
export function dimensionesVisor(giro, escala, anchoBase, nw, nh) {
    const w = anchoBase * escala;
    const h = nw > 0 ? (w * nh) / nw : w;
    const deLado = ((giro % 180) + 180) % 180 === 90;
    return { img: { w, h }, caja: deLado ? { w: h, h: w } : { w, h } };
}
export function esImagenAdjunto(tipo) {
    return (tipo ?? '').startsWith('image/');
}
export function repartirTanda(archivos, validar) {
    const validos = [];
    const rechazados = [];
    for (const f of archivos) {
        const motivo = validar(f);
        if (motivo)
            rechazados.push({ nombre: f.name, motivo });
        else
            validos.push(f);
    }
    return { validos, rechazados };
}
