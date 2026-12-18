import { supabase } from '#fiscal-producto';
const TABLE = 'personal_cargos';
function mensaje(error) {
    const m = String(error?.message ?? '').trim();
    if (/permission denied|row-level security/i.test(m))
        return 'No tienes permiso para cambiar cargos en RRHH.';
    return m || 'No se pudo registrar el cambio de cargo.';
}
export async function listHistorialCargo(personalId) {
    const { data, error } = await supabase.from(TABLE).select('*').eq('personal_id', personalId)
        .order('fecha', { ascending: false }).order('created_at', { ascending: false });
    if (error)
        throw new Error(mensaje(error));
    return (data ?? []);
}
export async function listTodosCambiosCargo() {
    const { data, error } = await supabase.from(TABLE).select('*')
        .order('fecha', { ascending: false }).order('created_at', { ascending: false }).limit(5000);
    if (error)
        throw new Error(mensaje(error));
    return (data ?? []);
}
export async function cambiarCargo(input) {
    const { data, error } = await supabase.rpc('cambiar_cargo', {
        p_personal_id: input.personalId,
        p_cargo_nuevo: input.cargoNuevo.trim().toUpperCase(),
        p_motivo: input.motivo.trim(),
        p_fecha: input.fecha || null,
        p_departamento_nuevo: input.departamentoNuevo?.trim() || null,
        p_nota: input.nota?.trim() || null,
        p_actor_name: input.actorName?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error));
    return data;
}
export async function borrarRenglonCargo(id) {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error)
        throw new Error(mensaje(error));
}
