import { supabase } from '#fiscal-producto';
const TABLE = 'personal_sueldos';
export async function listHistorialSueldo(personalId) {
    const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .eq('personal_id', personalId)
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function listTodosCambiosSueldo() {
    const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(5000);
    if (error)
        throw new Error(mensaje(error));
    return (data ?? []);
}
export async function cambiarSueldo(input) {
    const { data, error } = await supabase.rpc('cambiar_sueldo', {
        p_personal_id: input.personalId,
        p_sueldo_nuevo: Math.round((Number(input.sueldoNuevo) || 0) * 100) / 100,
        p_motivo: String(input.motivo ?? '').trim(),
        p_fecha: input.fecha || null,
        p_nota: input.nota?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error));
    return data;
}
export async function registrarSueldoHistorico(input) {
    const { data, error } = await supabase.rpc('registrar_sueldo_historico', {
        p_personal_id: input.personalId,
        p_fecha: input.fecha,
        p_sueldo: Math.round((Number(input.sueldo) || 0) * 100) / 100,
        p_motivo: String(input.motivo ?? '').trim(),
        p_nota: input.nota?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error));
    return data;
}
export async function cargarSueldosHistoricos(filas) {
    const { data, error } = await supabase.rpc('cargar_sueldos_historicos', {
        p_filas: filas.map((f) => ({
            fila: f.fila, personal_id: f.personalId, fecha: f.fecha,
            sueldo: Math.round(f.sueldo * 100) / 100, motivo: f.motivo, nota: f.nota?.trim() || null,
        })),
    });
    if (error)
        throw new Error(mensaje(error));
    return Number(data) || 0;
}
export async function borrarRenglonSueldo(id) {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error)
        throw error;
    if (!data || data.length === 0) {
        throw new Error('No se pudo borrar ese renglón: hace falta ser administrador.');
    }
}
function mensaje(error) {
    const m = String(error?.message ?? '').trim();
    if (!m)
        return 'No se pudo registrar el cambio de sueldo.';
    if (/motivo|negativo|mismo que ya tenía|no se encontró|fecha|Fila d+|permiso|No hay filas/i.test(m))
        return m;
    if (/permission denied|row-level security/i.test(m)) {
        return 'No tienes permiso para cambiar sueldos en RRHH.';
    }
    return m;
}
