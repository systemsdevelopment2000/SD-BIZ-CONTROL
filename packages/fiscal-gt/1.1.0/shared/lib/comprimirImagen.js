export const LADO_MAXIMO = 1600;
export const CALIDAD_JPEG = 0.82;
export const UMBRAL_BYTES = 400 * 1024;
export function debeConvertirSiempre(tipo) {
    return tipo === 'image/webp';
}
export function convieneAchicar(tipo, bytes) {
    if (!tipo.startsWith('image/'))
        return false;
    if (tipo === 'image/gif' || tipo === 'image/svg+xml')
        return false;
    if (debeConvertirSiempre(tipo))
        return true;
    return bytes > UMBRAL_BYTES;
}
export function medidasAchicadas(ancho, alto, maximo = LADO_MAXIMO) {
    const escala = Math.min(1, maximo / Math.max(ancho, alto, 1));
    return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}
export function nombreJpg(nombre) {
    const base = nombre.replace(/\.[^.]+$/, '') || 'foto';
    return `${base}.jpg`;
}
export async function cargarImagenDesdeBlob(file) {
    if (typeof createImageBitmap === 'function') {
        try {
            return await createImageBitmap(file, { imageOrientation: 'from-image' });
        }
        catch { }
    }
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
        img.src = url;
    });
}
export async function comprimirImagen(file, opciones) {
    const maximo = opciones?.maximo ?? LADO_MAXIMO;
    const calidad = opciones?.calidad ?? CALIDAD_JPEG;
    if (!convieneAchicar(file.type, file.size) && !opciones)
        return file;
    if (typeof document === 'undefined')
        return file;
    try {
        const img = await cargarImagenDesdeBlob(file);
        const { ancho, alto } = medidasAchicadas(img.width, img.height, maximo);
        const canvas = document.createElement('canvas');
        canvas.width = ancho;
        canvas.height = alto;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return file;
        ctx.drawImage(img, 0, 0, ancho, alto);
        if ('close' in img && typeof img.close === 'function')
            img.close();
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', calidad));
        if (!blob)
            return file;
        if (blob.size >= file.size && !debeConvertirSiempre(file.type) && !opciones)
            return file;
        return new File([blob], nombreJpg(file.name), { type: 'image/jpeg', lastModified: Date.now() });
    }
    catch {
        return file;
    }
}
