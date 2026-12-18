import { supabase } from '#fiscal-producto';
export async function listTabulador(empresa) {
    const { data, error } = await supabase
        .from('rrhh_tabulador')
        .select('*')
        .eq('empresa', empresa)
        .order('cargo', { ascending: true });
    if (error)
        throw error;
    return (data ?? []).map((t) => ({ ...t, monto: Number(t.monto) || 0 }));
}
export async function listHistorialTabulador(empresa) {
    const { data, error } = await supabase
        .from('rrhh_tabulador_historial')
        .select('*')
        .eq('empresa', empresa)
        .order('created_at', { ascending: false })
        .limit(500);
    if (error)
        throw error;
    return (data ?? []);
}
export async function guardarTabulador(input) {
    const { data, error } = await supabase.rpc('tabulador_guardar', {
        p_id: input.id ?? null,
        p_empresa: input.empresa,
        p_cargo: input.cargo.trim(),
        p_monto: Math.round((Number(input.monto) || 0) * 100) / 100,
        p_motivo: input.motivo?.trim() || null,
        p_nota: input.nota?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error, 'No se pudo guardar el cargo.'));
    return data;
}
export async function guardarTabuladorLote(empresa, filas, motivo) {
    const { data, error } = await supabase.rpc('tabulador_guardar_lote', {
        p_empresa: empresa,
        p_filas: filas.map((f) => ({ id: f.id, cargo: f.cargo, monto: f.monto, nota: f.nota })),
        p_motivo: motivo?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error, 'No se pudo guardar el tabulador.'));
    return (data ?? []);
}
export async function borrarTabulador(id, motivo) {
    const { error } = await supabase.rpc('tabulador_borrar', { p_id: id, p_motivo: motivo?.trim() || null });
    if (error)
        throw new Error(mensaje(error, 'No se pudo borrar el cargo.'));
}
export async function aplicarTabulador(empresa, personalIds, fecha, motivo) {
    const { data, error } = await supabase.rpc('aplicar_tabulador', {
        p_empresa: empresa,
        p_personal_ids: personalIds,
        p_fecha: fecha || null,
        p_motivo: motivo?.trim() || null,
    });
    if (error)
        throw new Error(mensaje(error, 'No se pudo aplicar el tabulador.'));
    return (data ?? []);
}
export async function listHistorialSalarial(filtro) {
    let q = supabase
        .from('personal_sueldos')
        .select('*, persona:personal!inner(id, nombre, apellido, cedula, cargo, empresa, ficha_nro, activo)')
        .order('fecha', { ascending: true })
        .order('created_at', { ascending: true });
    if (filtro.empresa && filtro.empresa !== 'todas')
        q = q.eq('persona.empresa', filtro.empresa);
    if (filtro.personalId)
        q = q.eq('personal_id', filtro.personalId);
    if (filtro.desde)
        q = q.gte('fecha', filtro.desde);
    if (filtro.hasta)
        q = q.lte('fecha', filtro.hasta);
    const { data, error } = await q.limit(5000);
    if (error)
        throw error;
    return (data ?? []);
}
function mensaje(error, porDefecto) {
    const m = String(error?.message ?? '').trim();
    if (!m)
        return porDefecto;
    if (/permission denied|row-level security/i.test(m))
        return 'No tienes permiso para modificar el tabulador de RRHH.';
    return m;
}
