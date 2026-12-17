import { supabase } from './../../../../../src/services/gtAdapter.js';
const cache = new Map();
export function esTablaInexistente(e) {
    if (!e)
        return false;
    if (e.code === '42P01' || e.code === 'PGRST205')
        return true;
    return /relation .* does not exist|could not find the table/i.test(e.message ?? '');
}
const esRespuestaDeLaBase = (e) => !!e.code && e.code !== 'PGRST301';
export function tablaDisponible(nombre) {
    const previa = cache.get(nombre);
    if (previa)
        return previa;
    const consulta = (async () => {
        try {
            const { error } = await supabase.from(nombre).select('*').limit(0);
            if (!error)
                return true;
            if (esTablaInexistente(error))
                return false;
            if (esRespuestaDeLaBase(error))
                return true;
            cache.delete(nombre);
            return false;
        }
        catch {
            cache.delete(nombre);
            return false;
        }
    })();
    cache.set(nombre, consulta);
    return consulta;
}
export async function r1Disponible() {
    const [entes, perfiles] = await Promise.all([tablaDisponible('retencion_entes'), tablaDisponible('retencion_contraparte_perfiles')]);
    return entes && perfiles;
}
export function r2Disponible() {
    return tablaDisponible('retencion_impuestos');
}
export function v2rDisponible() {
    return tablaDisponible('retencion_numeros');
}
export function p03Disponible() {
    return tablaDisponible('retencion_documento_origenes');
}
function esColumnaInexistente(e) {
    if (!e)
        return false;
    if (e.code === '42703' || e.code === 'PGRST204')
        return true;
    return /column .* does not exist|could not find the .* column/i.test(e.message ?? '');
}
export function columnaDisponible(tabla, columna) {
    const clave = `${tabla}.${columna}`;
    const previa = cache.get(clave);
    if (previa)
        return previa;
    const consulta = (async () => {
        try {
            const { error } = await supabase.from(tabla).select(columna).limit(0);
            if (!error)
                return true;
            if (esColumnaInexistente(error) || esTablaInexistente(error))
                return false;
            if (esRespuestaDeLaBase(error))
                return true;
            cache.delete(clave);
            return false;
        }
        catch {
            cache.delete(clave);
            return false;
        }
    })();
    cache.set(clave, consulta);
    return consulta;
}
export async function buzonDisponible() {
    const [facturas, empresas] = await Promise.all([
        columnaDisponible('retencion_facturas_externas', 'tipo_documento'),
        tablaDisponible('retencion_empresas_receptoras'),
    ]);
    return facturas && empresas;
}
export function multiEmpresaDisponible() {
    return columnaDisponible('retencion_documentos', 'empresa_id');
}
export function regimenPorEmpresaDisponible() {
    return columnaDisponible('retencion_agente_condiciones', 'empresa_id');
}
export function olvidarDisponibilidad() {
    cache.clear();
}
