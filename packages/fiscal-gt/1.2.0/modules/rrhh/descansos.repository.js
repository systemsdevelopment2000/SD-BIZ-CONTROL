import { supabase } from '#fiscal-producto';
import { CONFIG_POR_DEFECTO } from './descansosPlan.js';
const TABLA = 'rrhh_descansos';
const TABLA_CFG = 'rrhh_descansos_config';
const tablaCfg = (c) => (c === 'choferes' ? 'choferes_descansos_config' : TABLA_CFG);
export async function listDescansos(personalIds) {
    if (!personalIds.length)
        return [];
    const out = [];
    for (let i = 0; i < personalIds.length; i += 150) {
        const { data, error } = await supabase.from(TABLA).select('*')
            .in('personal_id', personalIds.slice(i, i + 150)).order('desde');
        if (error)
            throw error;
        out.push(...(data ?? []));
    }
    return out;
}
export async function getConfigDescansos(empresa) {
    const { data, error } = await supabase.from(tablaCfg(empresa)).select('dias_trabajo, dias_descanso, max_simultaneos')
        .eq('empresa', empresa).maybeSingle();
    if (error)
        throw error;
    return data ?? CONFIG_POR_DEFECTO;
}
export async function guardarConfigDescansos(empresa, cfg, actor) {
    const { error } = await supabase.from(tablaCfg(empresa))
        .upsert({ empresa, ...cfg, updated_at: new Date().toISOString(), updated_by: actor }, { onConflict: 'empresa' });
    if (error)
        throw error;
}
export async function getSeleccionPlan(empresa) {
    const { data, error } = await supabase.from(tablaCfg(empresa)).select('seleccion_plan, seleccion_plan_en, seleccion_plan_por')
        .eq('empresa', empresa).maybeSingle();
    if (error)
        throw error;
    const row = data;
    const ids = Array.isArray(row?.seleccion_plan) ? row.seleccion_plan.filter((x) => typeof x === 'string') : [];
    return { ids, en: row?.seleccion_plan_en ?? null, por: row?.seleccion_plan_por ?? null };
}
export async function guardarSeleccionPlan(empresa, ids, actor) {
    const { error } = await supabase.from(tablaCfg(empresa))
        .upsert({ empresa, seleccion_plan: ids, seleccion_plan_en: new Date().toISOString(), seleccion_plan_por: actor }, { onConflict: 'empresa' });
    if (error)
        throw error;
}
function mensaje(e) {
    return new Error(e?.message || 'No se pudo guardar el descanso');
}
export async function crearDescanso(d, actor, actorName) {
    const { error } = await supabase.from(TABLA).insert({
        ...d, nota: d.nota?.trim() || null, origen: 'manual', created_by: actor, actor_name: actorName,
    });
    if (error)
        throw mensaje(error);
}
export async function editarDescanso(id, cambios) {
    const { error } = await supabase.from(TABLA)
        .update({ ...cambios, nota: cambios.nota?.trim() || null, origen: 'manual' }).eq('id', id);
    if (error)
        throw mensaje(error);
}
export async function eliminarDescanso(id) {
    const { error } = await supabase.from(TABLA).delete().eq('id', id);
    if (error)
        throw error;
}
export async function aplicarPlanDescansos(personalIds, desde, filas, actor, actorName) {
    const { data, error } = await supabase.rpc('rrhh_descansos_aplicar_plan', {
        p_personal_ids: personalIds, p_desde: desde, p_filas: filas, p_actor: actor, p_actor_name: actorName,
    });
    if (error)
        throw mensaje(error);
    return Number(data) || 0;
}
