export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;
export const ENCUADRE_NEUTRO = { zoom: 1, x: 0.5, y: 0.5 };
const acotar = (v, min, max) => Math.min(max, Math.max(min, v));
export function normalizarEncuadre(e) {
    return {
        zoom: acotar(Number(e?.zoom) || 1, ZOOM_MIN, ZOOM_MAX),
        x: acotar(Number.isFinite(Number(e?.x)) ? Number(e?.x) : 0.5, 0, 1),
        y: acotar(Number.isFinite(Number(e?.y)) ? Number(e?.y) : 0.5, 0, 1),
    };
}
export function esNeutro(e) {
    return e.zoom === 1 && e.x === 0.5 && e.y === 0.5;
}
export function recorteDeEncuadre(imgW, imgH, destW, destH, encuadre) {
    const e = normalizarEncuadre(encuadre);
    if (!(imgW > 0 && imgH > 0 && destW > 0 && destH > 0))
        return { sx: 0, sy: 0, sw: 0, sh: 0 };
    const razonDest = destW / destH;
    let sw;
    let sh;
    if (imgW / imgH > razonDest) {
        sh = imgH;
        sw = imgH * razonDest;
    }
    else {
        sw = imgW;
        sh = imgW / razonDest;
    }
    sw /= e.zoom;
    sh /= e.zoom;
    const sx = acotar(e.x * imgW - sw / 2, 0, Math.max(0, imgW - sw));
    const sy = acotar(e.y * imgH - sh / 2, 0, Math.max(0, imgH - sh));
    return { sx, sy, sw, sh };
}
export function moverFoco(encuadre, dxPx, dyPx, imgW, imgH, destW, destH) {
    const { sw, sh } = recorteDeEncuadre(imgW, imgH, destW, destH, encuadre);
    if (!(sw > 0 && sh > 0 && imgW > 0 && imgH > 0))
        return encuadre;
    return normalizarEncuadre({
        zoom: encuadre.zoom,
        x: encuadre.x - (dxPx / destW) * (sw / imgW),
        y: encuadre.y - (dyPx / destH) * (sh / imgH),
    });
}
