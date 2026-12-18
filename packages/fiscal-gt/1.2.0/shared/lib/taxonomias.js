import { supabase } from '#fiscal-producto';
const TTL_MS = 30000;
const cache = new Map();
const leidoEn = new Map();
async function fetchScope(scope) {
    const { data, error } = await supabase
        .from('taxonomias')
        .select('valor')
        .eq('scope', scope)
        .order('valor', { ascending: true });
    if (error)
        throw error;
    return (data ?? []).map((r) => r.valor).filter((v) => !!v);
}
export async function listTaxonomia(scope) {
    if (!cache.has(scope) || Date.now() - (leidoEn.get(scope) ?? 0) > TTL_MS) {
        cache.set(scope, fetchScope(scope));
        leidoEn.set(scope, Date.now());
    }
    try {
        return await cache.get(scope);
    }
    catch (e) {
        cache.delete(scope);
        throw e;
    }
}
export async function addTaxonomia(scope, valor, actorEmail) {
    const clean = valor.trim();
    if (!clean)
        return null;
    try {
        const existentes = await fetchScope(scope);
        const igual = existentes.find((v) => v.toLowerCase() === clean.toLowerCase());
        if (igual) {
            cache.delete(scope);
            return igual;
        }
    }
    catch { }
    const { error } = await supabase.from('taxonomias').insert({
        scope,
        valor: clean,
        created_by: actorEmail ?? null,
    });
    if (error && !String(error.message ?? '').includes('duplicate key') && !String(error.code ?? '').includes('23505')) {
        throw error;
    }
    cache.delete(scope);
    return clean;
}
export function invalidateTaxonomia(scope) {
    cache.delete(scope);
}
export async function renameTaxonomia(scope, oldValor, newValor, actorEmail) {
    const oldClean = oldValor.trim();
    const newClean = newValor.trim();
    if (!oldClean || !newClean)
        throw new Error('Valores vacíos');
    if (oldClean === newClean)
        return;
    const { error: insErr } = await supabase.from('taxonomias').insert({
        scope,
        valor: newClean,
        created_by: actorEmail ?? null,
    });
    if (insErr && !String(insErr.message ?? '').includes('duplicate key') && !String(insErr.code ?? '').includes('23505')) {
        throw insErr;
    }
    const { error: delErr } = await supabase
        .from('taxonomias')
        .delete()
        .eq('scope', scope)
        .eq('valor', oldClean);
    if (delErr)
        throw delErr;
    cache.delete(scope);
}
export async function deleteTaxonomia(scope, valor) {
    const { data, error } = await supabase
        .from('taxonomias')
        .delete()
        .eq('scope', scope)
        .eq('valor', valor.trim())
        .select('id');
    if (error)
        throw error;
    cache.delete(scope);
    if (!data || data.length === 0) {
        throw new Error('No se pudo eliminar: sin permiso o el valor ya no existía.');
    }
}
