import { supabase } from '#fiscal-producto';
import { comprimirImagen } from './../../shared/lib/comprimirImagen.js';
const TABLE = 'minuta_adjuntos';
const BUCKET = 'minutas-adjuntos';
export const MAX_BYTES_ADJUNTO = 10 * 1024 * 1024;
export const MAX_BYTES_ORIGINAL = 50 * 1024 * 1024;
export const ACEPTA_ADJUNTO = 'image/jpeg,image/png,image/webp,application/pdf';
const TIPOS_OK = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const aMB = (bytes) => bytes / 1024 / 1024;
const EXT_POR_TIPO = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
};
export function rutaAdjunto(minutaId, tipo, uuid) {
    return `${minutaId}/${uuid}.${EXT_POR_TIPO[tipo] ?? 'bin'}`;
}
const MENSAJE_VACIO = 'El archivo está vacío (0 bytes). Revisá que no esté dañado.';
export function errorArchivoAdjunto(file) {
    if (!TIPOS_OK.includes(file.type)) {
        return 'Solo se aceptan imágenes JPG, PNG o WEBP, y archivos PDF.';
    }
    if (file.size === 0)
        return MENSAJE_VACIO;
    if (file.size > MAX_BYTES_ORIGINAL) {
        return `El archivo pesa ${aMB(file.size).toFixed(1)} MB y el máximo antes de comprimir es ${aMB(MAX_BYTES_ORIGINAL)} MB.`;
    }
    return null;
}
export function errorArchivoSubible(file) {
    if (file.size === 0)
        return MENSAJE_VACIO;
    if (file.size > MAX_BYTES_ADJUNTO) {
        return `El archivo, tal como se va a guardar, pesa ${aMB(file.size).toFixed(1)} MB y el máximo es ${aMB(MAX_BYTES_ADJUNTO)} MB.`;
    }
    return null;
}
export async function listAdjuntos(minutaId) {
    const { data, error } = await supabase
        .from(TABLE).select('*').eq('minuta_id', minutaId).order('subido_en', { ascending: true });
    if (error)
        throw error;
    return (data ?? []);
}
export async function subirAdjunto(minutaId, file, actor) {
    const problema = errorArchivoAdjunto(file);
    if (problema)
        throw new Error(problema);
    const subir = await comprimirImagen(file);
    const problemaFinal = errorArchivoSubible(subir);
    if (problemaFinal)
        throw new Error(problemaFinal);
    const path = rutaAdjunto(minutaId, subir.type, crypto.randomUUID());
    const { error: upErr } = await supabase.storage.from(BUCKET)
        .upload(path, subir, { contentType: subir.type, upsert: false });
    if (upErr)
        throw upErr;
    const { data, error } = await supabase.from(TABLE).insert({
        minuta_id: minutaId,
        nombre: file.name,
        path,
        tipo: subir.type,
        bytes: subir.size,
        subido_por: actor,
    }).select('*').single();
    if (error) {
        const { error: errLimpieza } = await supabase.storage.from(BUCKET).remove([path]);
        if (errLimpieza)
            console.warn('No se pudo limpiar el archivo huérfano:', path, errLimpieza);
        throw error;
    }
    return data;
}
export async function borrarAdjunto(a) {
    const { error } = await supabase.from(TABLE).delete().eq('id', a.id);
    if (error)
        throw error;
    const { error: errAlmacen } = await supabase.storage.from(BUCKET).remove([a.path]);
    if (errAlmacen)
        console.warn('No se pudo borrar el archivo del almacén:', a.path, errAlmacen);
}
export async function borrarArchivosDeMinuta(minutaId) {
    const { data, error } = await supabase.storage.from(BUCKET).list(minutaId, { limit: 1000 });
    if (error) {
        console.warn('No se pudieron listar los archivos de la minuta:', minutaId, error);
        return;
    }
    const rutas = (data ?? []).map((f) => `${minutaId}/${f.name}`);
    if (rutas.length === 0)
        return;
    const { error: errBorrado } = await supabase.storage.from(BUCKET).remove(rutas);
    if (errBorrado)
        console.warn('No se pudieron borrar los archivos de la minuta:', rutas, errBorrado);
}
export async function urlAdjunto(path) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 600);
    if (error)
        throw error;
    return data.signedUrl;
}
