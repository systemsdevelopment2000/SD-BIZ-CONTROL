import { supabase } from '#fiscal-producto';
const TABLE = 'rrhh_eventos';
export async function listEventos(personalId, tipo, resumenPermisos = false) {
    const campos = resumenPermisos ? 'id,personal_id,tipo,fecha_desde,fecha_hasta,dias,descripcion,estado,created_at,control_permiso' : '*';
    const filas = [];
    const pagina = 500;
    for (let desde = 0;; desde += pagina) {
        let q = supabase.from(TABLE).select(campos).order('created_at', { ascending: false }).order('id');
        if (personalId)
            q = q.eq('personal_id', personalId);
        if (tipo)
            q = q.eq('tipo', tipo);
        const { data, error } = await q.range(desde, desde + pagina - 1);
        if (error)
            throw error;
        filas.push(...(data ?? []));
        if ((data?.length ?? 0) < pagina)
            return filas;
    }
}
export async function crearEvento(input, actorEmail, actorName) {
    if (!input.personal_id)
        throw new Error('Indica a quién corresponde.');
    const { data, error } = await supabase.from(TABLE).insert({
        personal_id: input.personal_id,
        tipo: input.tipo,
        fecha_desde: input.fecha_desde || null,
        fecha_hasta: input.fecha_hasta || null,
        dias: input.dias != null ? Number(input.dias) : null,
        ...(input.control_permiso ? { control_permiso: input.control_permiso } : {}),
        monto: input.monto != null ? Math.round(Number(input.monto) * 100) / 100 : null,
        descripcion: input.descripcion?.trim() || null,
        creado_por: actorEmail ?? null,
        actor_name: actorName ?? null,
    }).select('*').single();
    if (error)
        throw error;
    return data;
}
export async function eliminarEvento(id) {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error)
        throw error;
    if (!data || data.length === 0)
        throw new Error('No se pudo eliminar: sin permiso o ya no existía.');
}
export async function marcarVacacionProcesada(id, renglonId) {
    const { error } = await supabase.from(TABLE).update({ procesada: true, estado: 'procesada', nomina_renglon_id: renglonId }).eq('id', id);
    if (error)
        throw error;
}
