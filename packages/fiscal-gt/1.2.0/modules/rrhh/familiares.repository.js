import { supabase } from '#fiscal-producto';
const TABLE = 'personal_familiares';
function payload(personalId, f, actor) {
    return {
        personal_id: personalId,
        nombre: f.nombre.trim(),
        parentesco: f.parentesco,
        fecha_nacimiento: f.fecha_nacimiento || null,
        cedula: f.cedula?.trim() || null,
        genero: f.genero || null,
        estudia: !!f.estudia,
        discapacidad: !!f.discapacidad,
        observacion: f.observacion?.trim() || null,
        created_by: actor ?? null,
    };
}
export async function listFamiliares(personalId) {
    const { data, error } = await supabase
        .from(TABLE).select('*').eq('personal_id', personalId)
        .order('parentesco').order('fecha_nacimiento', { ascending: true, nullsFirst: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function listFamiliaresDeTodos() {
    const { data, error } = await supabase.from(TABLE).select('*');
    if (error)
        throw error;
    const m = new Map();
    for (const f of (data ?? [])) {
        const g = m.get(f.personal_id);
        if (g)
            g.push(f);
        else
            m.set(f.personal_id, [f]);
    }
    return m;
}
export async function agregarFamiliar(personalId, input, actor) {
    if (!input.nombre.trim())
        throw new Error('Indica el nombre del familiar.');
    const { data, error } = await supabase.from(TABLE)
        .insert(payload(personalId, input, actor)).select('*').single();
    if (error)
        throw error;
    return data;
}
export async function actualizarFamiliar(id, personalId, input) {
    if (!input.nombre.trim())
        throw new Error('Indica el nombre del familiar.');
    const { created_by: _omitir, ...campos } = payload(personalId, input);
    const { data, error } = await supabase.from(TABLE)
        .update(campos).eq('id', id).select('*').single();
    if (error)
        throw error;
    return data;
}
export async function borrarFamiliar(id) {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
    if (error)
        throw error;
    if (!data || data.length === 0)
        throw new Error('No se pudo quitar: sin permiso o ya no existía.');
}
