import { supabase } from '#fiscal-producto';
const TABLE = 'personal_documentos';
const BUCKET = 'personal-documentos';
const MAX_BYTES = 10 * 1024 * 1024;
export const TIPOS_DOCUMENTO = [
    { tipo: 'rif', label: 'RIF', icono: '🆔', ayuda: 'Registro de Información Fiscal' },
    { tipo: 'ci', label: 'Cédula', icono: '🪪', ayuda: 'Cédula de identidad (ambas caras si es foto)' },
    { tipo: 'cv', label: 'CV', icono: '📄', ayuda: 'Currículum / síntesis curricular' },
];
export const LABEL_DOCUMENTO = {
    rif: 'RIF', ci: 'Cédula', cv: 'CV', otro: 'Documento',
};
export const NOMBRE_DOC_MIN = 3;
export const NOMBRE_DOC_MAX = 80;
export function errorNombreDocumento(nombre) {
    const n = (nombre ?? '').trim();
    if (n.length < NOMBRE_DOC_MIN) {
        return `El nombre necesita al menos ${NOMBRE_DOC_MIN} caracteres: es lo único que distingue un documento de otro.`;
    }
    if (n.length > NOMBRE_DOC_MAX)
        return `El nombre no puede pasar de ${NOMBRE_DOC_MAX} caracteres.`;
    return null;
}
export function nombreSugerido(nombreArchivo) {
    return (nombreArchivo ?? '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, NOMBRE_DOC_MAX);
}
export const ACEPTA_DOCUMENTO = 'application/pdf,image/*';
export function errorArchivoDocumento(file) {
    const esPdf = file.type === 'application/pdf';
    const esImagen = file.type.startsWith('image/');
    if (!esPdf && !esImagen)
        return 'El documento tiene que ser un PDF o una imagen.';
    if (file.size > MAX_BYTES)
        return 'El archivo no puede superar 10 MB.';
    if (file.size === 0)
        return 'Ese archivo está vacío.';
    return null;
}
export async function listDocumentosPersonal(personalId) {
    const { data, error } = await supabase
        .from(TABLE).select('*').eq('personal_id', personalId).order('tipo');
    if (error)
        throw error;
    return (data ?? []);
}
export async function listDocumentosDeTodos() {
    const { data, error } = await supabase.from(TABLE).select('*');
    if (error)
        throw error;
    return (data ?? []);
}
export async function subirDocumentoPersonal(personalId, tipo, file, anterior, nombre) {
    const problema = errorArchivoDocumento(file);
    if (problema)
        throw new Error(problema);
    const visible = (nombre ?? file.name).trim();
    if (tipo === 'otro') {
        const malNombre = errorNombreDocumento(visible);
        if (malNombre)
            throw new Error(malNombre);
    }
    const safe = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
    const path = `${personalId}/${tipo}-${Date.now()}-${safe}`;
    const { error: upErr } = await supabase.storage.from(BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
    if (upErr)
        throw upErr;
    const fila = {
        personal_id: personalId, tipo, path, nombre: visible,
        mime: file.type, tamano: file.size,
        created_by: (await supabase.auth.getUser()).data.user?.email ?? null,
    };
    const { data, error } = anterior?.id
        ? await supabase.from(TABLE).update(fila).eq('id', anterior.id).select('*').single()
        : await supabase.from(TABLE).insert(fila).select('*').single();
    if (error) {
        await supabase.storage.from(BUCKET).remove([path]).catch(() => { });
        throw error;
    }
    if (anterior?.path && anterior.path !== path) {
        await supabase.storage.from(BUCKET).remove([anterior.path]).catch(() => { });
    }
    return data;
}
export async function renombrarDocumentoPersonal(doc, nombre) {
    const malNombre = errorNombreDocumento(nombre);
    if (malNombre)
        throw new Error(malNombre);
    const { data, error } = await supabase.from(TABLE)
        .update({ nombre: nombre.trim() }).eq('id', doc.id).select('*').single();
    if (error)
        throw error;
    return data;
}
export async function borrarDocumentoPersonal(doc) {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', doc.id).select('id');
    if (error)
        throw error;
    if (!data || data.length === 0)
        throw new Error('No se pudo quitar: sin permiso o ya no existía.');
    if (doc.path)
        await supabase.storage.from(BUCKET).remove([doc.path]).catch(() => { });
}
export async function urlDocumentoPersonal(path) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 600);
    if (error || !data)
        throw error ?? new Error('No se pudo generar el enlace del documento');
    return data.signedUrl;
}
