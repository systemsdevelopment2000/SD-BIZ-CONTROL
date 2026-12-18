export const MAX_ADJUNTOS_SALIDA = 4;
export const TOPE_ADJUNTO_BYTES = 10 * 1024 * 1024;
const RX_IMAGEN_POR_NOMBRE = /\.(png|jpe?g|webp|gif|heic|heif)$/i;
export function esImagenAdjunto(contentType, nombre) {
    if ((contentType ?? '').startsWith('image/'))
        return true;
    return RX_IMAGEN_POR_NOMBRE.test(nombre ?? '');
}
export function esPdfAdjunto(contentType, nombre) {
    if (contentType === 'application/pdf')
        return true;
    return /\.pdf$/i.test(nombre ?? '');
}
export function errorArchivoAdjunto(f) {
    if (!esImagenAdjunto(f.type, f.name) && !esPdfAdjunto(f.type, f.name)) {
        return `«${f.name}» no es una imagen ni un PDF.`;
    }
    if (f.size > TOPE_ADJUNTO_BYTES) {
        return `«${f.name}» pesa ${enMegas(f.size)}; el máximo por archivo es ${enMegas(TOPE_ADJUNTO_BYTES)}.`;
    }
    if (f.size === 0)
        return `«${f.name}» está vacío.`;
    return null;
}
export function cuposLibres(actuales) {
    return Math.max(0, MAX_ADJUNTOS_SALIDA - Math.max(0, actuales));
}
export function errorCupo(actuales, nuevos) {
    const libres = cuposLibres(actuales);
    if (nuevos <= libres)
        return null;
    if (libres === 0)
        return `Esta solicitud ya tiene ${MAX_ADJUNTOS_SALIDA} adjuntos, que es el máximo. Borra uno para subir otro.`;
    return `Solo ${libres === 1 ? 'entra 1 archivo más' : `entran ${libres} archivos más`} (máximo ${MAX_ADJUNTOS_SALIDA} por solicitud).`;
}
export function nombreSeguroAdjunto(nombre) {
    const limpio = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '');
    return limpio || 'archivo';
}
export function enMegas(bytes) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
