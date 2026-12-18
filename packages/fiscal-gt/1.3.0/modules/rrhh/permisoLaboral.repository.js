import { supabase } from '#fiscal-producto';
import { crearEvento } from './eventos.repository.js';
const BUCKET_ADJUNTOS = 'personal-documentos';
export async function guardarSolicitudPermiso(params) {
    const { eventoId, personalId, solicitud, actor, actorName } = params;
    const control = params.control;
    const dias = control?.unidad === 'dias' ? control.cantidad : null;
    const descripcion = solicitud.motivo?.trim() || 'Permiso laboral';
    if (eventoId) {
        const { data, error } = await supabase
            .from('rrhh_eventos')
            .update({
            fecha_desde: solicitud.fecha_inicio || null,
            fecha_hasta: solicitud.fecha_fin || null,
            ...(control ? { dias, control_permiso: control } : {}),
            descripcion,
        })
            .eq('id', eventoId)
            .select('*')
            .single();
        if (error)
            throw error;
        return data;
    }
    return crearEvento({
        personal_id: personalId,
        tipo: 'permiso',
        fecha_desde: solicitud.fecha_inicio || null,
        fecha_hasta: solicitud.fecha_fin || null,
        dias,
        control_permiso: control,
        descripcion,
    }, actor, actorName);
}
export async function agregarAdjuntosPermiso(eventoId, files, existentes) {
    const subidos = [];
    for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
        const path = `permisos/${eventoId}/${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage
            .from(BUCKET_ADJUNTOS)
            .upload(path, file, { contentType: file.type || undefined, upsert: false });
        if (!upErr) {
            subidos.push({
                path,
                filename: file.name,
                size: file.size,
                type: file.type || null,
            });
        }
    }
    const todos = [...existentes, ...subidos];
    if (subidos.length > 0) {
        await supabase.from('rrhh_eventos').update({ adjuntos: todos }).eq('id', eventoId).then(() => { }, () => { });
    }
    return todos;
}
export async function urlArchivoPermiso(path) {
    if (!path)
        return undefined;
    const { data } = await supabase.storage.from(BUCKET_ADJUNTOS).createSignedUrl(path, 3600);
    return data?.signedUrl ?? undefined;
}
