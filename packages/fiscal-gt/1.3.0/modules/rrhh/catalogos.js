import { supabase } from '#fiscal-producto';
import { listTaxonomia, addTaxonomia, invalidateTaxonomia } from './../../shared/lib/taxonomias.js';
function ordenar(set) {
    return [...set].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es-VE'));
}
async function columna(tabla, col) {
    const { data } = await supabase.from(tabla).select(col);
    return (data ?? []).map((r) => r[col] ?? '').filter(Boolean);
}
async function columnaTexto(col) {
    const { data } = await supabase.from('personal').select(col);
    return (data ?? [])
        .map((r) => (r[col] ?? '').trim().toUpperCase()).filter(Boolean);
}
export async function listDepartamentos() {
    const [tax, us, pe] = await Promise.all([
        listTaxonomia('usuario.departamento').catch(() => []),
        columna('usuarios', 'departamento').catch(() => []),
        columna('personal', 'departamento').catch(() => []),
    ]);
    const set = new Set();
    [...tax, ...us, ...pe].forEach((v) => set.add(v));
    return ordenar(set);
}
export async function addDepartamento(nombre, actorEmail) {
    const v = await addTaxonomia('usuario.departamento', nombre, actorEmail);
    invalidateTaxonomia('usuario.departamento');
    return v;
}
export async function listCargos() {
    const [tax, pe] = await Promise.all([
        listTaxonomia('usuario.cargo').catch(() => []),
        columna('personal', 'cargo').catch(() => []),
    ]);
    const set = new Set();
    [...tax, ...pe].forEach((v) => set.add(v));
    return ordenar(set);
}
export async function addCargo(nombre, actorEmail) {
    const v = await addTaxonomia('usuario.cargo', nombre, actorEmail);
    invalidateTaxonomia('usuario.cargo');
    return v;
}
export async function listNacionalidades() {
    const [tax, pe] = await Promise.all([
        listTaxonomia('personal.nacionalidad').catch(() => []),
        columnaTexto('nacionalidad').catch(() => []),
    ]);
    const set = new Set();
    [...tax, ...pe].forEach((v) => set.add(v));
    return ordenar(set);
}
export async function addNacionalidad(nombre, actorEmail) {
    const v = await addTaxonomia('personal.nacionalidad', nombre, actorEmail);
    invalidateTaxonomia('personal.nacionalidad');
    return v;
}
