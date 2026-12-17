import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { validarCondicion, validarPaso } from './motorReglas.js';
const T_REGLAS = 'retencion_reglas';
const T_CONDICIONES = 'retencion_regla_condiciones';
const T_PASOS = 'retencion_regla_pasos';
export const r7Disponible = () => tablaDisponible(T_REGLAS);
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export function aRegla(r) {
    const cs = (r.retencion_regla_condiciones ?? [])
        .slice().sort((a, b) => String(a.pieza).localeCompare(String(b.pieza)));
    const ps = (r.retencion_regla_pasos ?? [])
        .slice().sort((a, b) => Number(a.paso) - Number(b.paso));
    return {
        id: String(r.id), impuestoClave: String(r.impuesto_clave ?? ''), nombre: String(r.nombre ?? ''),
        version: Number(r.version ?? 1) || 1, estado: r.estado ?? 'en_prueba',
        desde: String(r.desde ?? ''), hasta: texto(r.hasta), prioridad: Number(r.prioridad ?? 100) || 0,
        motivo: String(r.motivo ?? ''), fuente: texto(r.fuente), actualizadoPor: texto(r.actualizado_por),
        condiciones: cs.map((c) => ({ pieza: c.pieza, operador: c.operador ?? 'es', valor: c.valor })),
        idsCondiciones: cs.map((c) => String(c.id)),
        pasos: ps.map((p) => ({ paso: Number(p.paso), operacion: String(p.operacion), valores: p.valores ?? {} })),
    };
}
export async function listReglas(impuestoClave) {
    const { data, error } = await supabase.from(T_REGLAS).select(`*, ${T_CONDICIONES}(*), ${T_PASOS}(*)`)
        .eq('impuesto_clave', impuestoClave).order('nombre').order('version', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las reglas.');
    return (data ?? []).map((r) => aRegla(r));
}
export async function reglasVigentes(impuestoClave, fecha, incluirPrueba = false) {
    const { data, error } = await supabase.rpc('retencion_reglas_vigentes', { p_impuesto: impuestoClave, p_fecha: fecha, p_incluir_prueba: incluirPrueba });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las reglas vigentes.');
    return (data ?? [])
        .map((x) => aRegla({ ...x.regla, retencion_regla_condiciones: x.condiciones, retencion_regla_pasos: x.pasos }));
}
const exigir = (data, que) => {
    const id = data?.[0]?.id;
    if (!id)
        throw new Error(`No se guardó ${que}: sin permiso de escritura en Retenciones, o ya no existe.`);
    return id;
};
export function faltaEnReglaNueva(r) {
    if (r.nombre.trim().length < 2)
        return 'El nombre de la regla necesita al menos 2 letras.';
    if (!FECHA.test(r.desde))
        return 'Indica desde qué fecha vale la regla.';
    if (r.prioridad != null && (!Number.isInteger(r.prioridad) || r.prioridad < 0))
        return 'La prioridad es un entero desde 0.';
    if (!r.motivo.trim())
        return 'Indica el motivo: queda en el historial.';
    return null;
}
export function faltaEnEstadoRegla(accion, fecha, motivo) {
    if (accion !== 'activar' && !FECHA.test(fecha))
        return accion === 'retirar' ? 'Indica hasta qué fecha vale.' : 'Indica desde qué fecha vale la versión nueva.';
    if (!motivo.trim())
        return accion === 'activar' ? 'Indica el motivo de la activación.' : accion === 'retirar' ? 'Indica el motivo del retiro.' : 'Indica el motivo.';
    return null;
}
export async function crearRegla(r) {
    const falta = faltaEnReglaNueva(r);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_REGLAS).insert({
        impuesto_clave: r.impuestoClave, nombre: r.nombre.trim(), desde: r.desde, prioridad: r.prioridad ?? 100,
        motivo: r.motivo.trim(), fuente: r.fuente?.trim() || null,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear la regla.', { unico: 'Ya hay una regla con ese nombre y versión en el impuesto.' });
    return exigir(data, 'la regla');
}
export async function editarRegla(id, cambios) {
    const patch = {};
    if (cambios.desde !== undefined) {
        if (!FECHA.test(cambios.desde))
            throw new Error('La fecha no es válida.');
        patch.desde = cambios.desde;
    }
    if (cambios.prioridad !== undefined) {
        if (!Number.isInteger(cambios.prioridad) || cambios.prioridad < 0)
            throw new Error('La prioridad es un entero desde 0.');
        patch.prioridad = cambios.prioridad;
    }
    if (cambios.motivo !== undefined) {
        if (!cambios.motivo.trim())
            throw new Error('Indica el motivo.');
        patch.motivo = cambios.motivo.trim();
    }
    if (cambios.fuente !== undefined)
        patch.fuente = cambios.fuente?.trim() || null;
    const { data, error } = await supabase.from(T_REGLAS).update(patch).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la regla.');
    exigir(data, 'la regla');
}
export async function guardarCondicion(reglaId, c, id) {
    const falta = validarCondicion(c);
    if (falta)
        throw new Error(`Condición: ${falta}.`);
    const fila = { pieza: c.pieza, operador: c.operador, valor: c.valor };
    const q = id ? supabase.from(T_CONDICIONES).update(fila).eq('id', id) : supabase.from(T_CONDICIONES).insert({ regla_id: reglaId, ...fila });
    const { data, error } = await q.select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la condición.');
    return exigir(data, 'la condición');
}
export async function guardarPaso(reglaId, p) {
    const falta = validarPaso(p);
    if (falta)
        throw new Error(`Paso ${p.paso}: ${falta}.`);
    const { data, error } = await supabase.from(T_PASOS)
        .upsert({ regla_id: reglaId, paso: p.paso, operacion: p.operacion, valores: p.valores }, { onConflict: 'regla_id,paso' }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el paso.');
    return exigir(data, 'el paso');
}
export async function quitarCondicion(id) {
    const { data, error } = await supabase.from(T_CONDICIONES).delete().eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo quitar la condición.');
    exigir(data, 'el cambio (la regla tiene que estar en prueba)');
}
export async function quitarPaso(reglaId, paso) {
    const { data, error } = await supabase.from(T_PASOS).delete().eq('regla_id', reglaId).eq('paso', paso).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo quitar el paso.');
    exigir(data, 'el cambio (la regla tiene que estar en prueba)');
}
export async function nuevaVersionRegla(id, desde, motivo) {
    if (!FECHA.test(desde))
        throw new Error('Indica desde qué fecha vale la versión nueva.');
    if (!motivo.trim())
        throw new Error('Indica el motivo.');
    const { data, error } = await supabase.rpc('retencion_regla_nueva_version', { p_regla: id, p_desde: desde, p_motivo: motivo.trim() });
    if (error)
        throw errorRetencion(error, 'No se pudo crear la versión nueva.');
    if (!data)
        throw new Error('La base no devolvió la versión nueva.');
    return String(data);
}
export async function activarRegla(id, motivo) {
    if (!motivo.trim())
        throw new Error('Indica el motivo de la activación.');
    const { error } = await supabase.rpc('retencion_regla_activar', { p_regla: id, p_motivo: motivo.trim() });
    if (error)
        throw errorRetencion(error, 'No se pudo activar la regla.');
}
export async function retirarRegla(id, hasta, motivo) {
    if (!FECHA.test(hasta))
        throw new Error('Indica hasta qué fecha vale.');
    if (!motivo.trim())
        throw new Error('Indica el motivo del retiro.');
    const { error } = await supabase.rpc('retencion_regla_retirar', { p_regla: id, p_hasta: hasta, p_motivo: motivo.trim() });
    if (error)
        throw errorRetencion(error, 'No se pudo retirar la regla.');
}
