import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
const T_MOTIVOS = 'retencion_motivos_no_aplica';
const T_SUPUESTOS = 'retencion_supuestos';
export const r6Disponible = () => tablaDisponible(T_SUPUESTOS);
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
const vigencia = (r) => ({
    desde: String(r.desde ?? ''), hasta: texto(r.hasta), activo: r.activo !== false,
    orden: Number(r.orden ?? 0) || 0, fuente: texto(r.fuente), nota: texto(r.nota),
});
export function aMotivo(r) {
    return { ...vigencia(r), id: String(r.id), impuestoClave: texto(r.impuesto_clave), texto: String(r.texto ?? ''),
        requiereTexto: r.requiere_texto === true, actualizadoPor: texto(r.actualizado_por) };
}
export function aSupuesto(r) {
    return { ...vigencia(r), id: String(r.id), impuestoClave: String(r.impuesto_clave ?? ''), codigo: String(r.codigo ?? ''),
        texto: String(r.texto ?? ''), pct: Number(r.pct ?? 0), actualizadoPor: texto(r.actualizado_por) };
}
export const vigenteEn = (x, fecha = hoyIso()) => x.activo && x.desde <= fecha && (!x.hasta || x.hasta >= fecha);
export function supuestoAplicado(marcados, supuestos) {
    const xs = supuestos.filter((s) => marcados[s.codigo]);
    if (!xs.length)
        return null;
    const mayor = [...xs].sort((a, b) => b.pct - a.pct)[0];
    return { pct: mayor.pct, texto: xs.map((s) => s.texto).join('; ') };
}
function faltaEnVigencia(v, nota) {
    if (!FECHA.test(v.desde))
        return 'Indica desde qué fecha vale.';
    if (v.hasta && (!FECHA.test(v.hasta) || v.hasta < v.desde))
        return 'La fecha «hasta» no puede ser anterior a «desde».';
    if (!nota.trim())
        return 'Indica el motivo del cambio: queda en el historial.';
    return null;
}
export function faltaEnMotivo(m, nota) {
    if (m.texto.trim().length < 3)
        return 'El motivo necesita al menos 3 letras.';
    return faltaEnVigencia(m, nota);
}
export function faltaEnSupuesto(s, nota) {
    if (!s.impuestoClave)
        return 'Indica el impuesto del supuesto.';
    if (!/^[A-Za-z][A-Za-z0-9_]{1,40}$/.test(s.codigo))
        return 'El código va sin espacios ni acentos (letras, números y _), empieza con una letra y lleva de 2 a 41 caracteres.';
    if (s.texto.trim().length < 3)
        return 'El texto del supuesto necesita al menos 3 letras.';
    if (!Number.isFinite(s.pct) || s.pct < 0 || s.pct > 100)
        return 'El porcentaje va de 0 a 100.';
    if (s.orden != null && s.orden < 0)
        return 'El orden no puede ser negativo.';
    return faltaEnVigencia(s, nota);
}
export function supuestoRepetido(s, lista, idPropio) {
    const c = s.codigo.trim().toLowerCase();
    if (!c)
        return null;
    const otro = lista.find((x) => x.id !== idPropio && x.impuestoClave === s.impuestoClave && x.codigo.toLowerCase() === c);
    return otro ? `Ese impuesto ya tiene el supuesto «${otro.codigo}»: el código no puede repetirse cambiando solo mayúsculas.` : null;
}
export async function listMotivos() {
    const { data, error } = await supabase.from(T_MOTIVOS).select('*').order('impuesto_clave', { nullsFirst: true }).order('orden').order('texto');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los motivos.');
    return (data ?? []).map((r) => aMotivo(r));
}
export async function listSupuestos() {
    const { data, error } = await supabase.from(T_SUPUESTOS).select('*').order('impuesto_clave').order('orden').order('codigo');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los supuestos.');
    return (data ?? []).map((r) => aSupuesto(r));
}
export async function motivosVigentes(impuesto, fecha) {
    const { data, error } = await supabase.rpc('retencion_motivos_vigentes', { p_impuesto: impuesto, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los motivos.');
    return (data ?? []).map(aMotivo);
}
export async function supuestosVigentes(impuesto, fecha) {
    if (!(await r6Disponible()))
        return null;
    const { data, error } = await supabase.rpc('retencion_supuestos_vigentes', { p_impuesto: impuesto, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los supuestos.');
    return (data ?? []).map(aSupuesto);
}
const filaMotivo = (m, nota) => ({
    impuesto_clave: m.impuestoClave || null, texto: m.texto.trim(), requiere_texto: m.requiereTexto, orden: m.orden,
    desde: m.desde, hasta: m.hasta || null, fuente: m.fuente?.trim() || null, activo: m.activo ?? true, nota: nota.trim(),
});
const filaSupuesto = (s, nota) => ({
    impuesto_clave: s.impuestoClave, codigo: s.codigo.trim(), texto: s.texto.trim(), pct: s.pct, orden: s.orden,
    desde: s.desde, hasta: s.hasta || null, fuente: s.fuente?.trim() || null, activo: s.activo ?? true, nota: nota.trim(),
});
const exigirFila = (data, que) => {
    const id = data?.[0]?.id;
    if (!id)
        throw new Error(`No se guardó ${que}: sin permiso de escritura en Retenciones, o ya no existe.`);
    return id;
};
export async function guardarMotivo(m, nota, id) {
    const falta = faltaEnMotivo(m, nota);
    if (falta)
        throw new Error(falta);
    const fila = filaMotivo(m, nota);
    const q = id ? supabase.from(T_MOTIVOS).update(fila).eq('id', id) : supabase.from(T_MOTIVOS).insert(fila);
    const { data, error } = await q.select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el motivo.', { unico: 'Ya hay un motivo con ese texto para ese impuesto.', regla: 'Revisa el motivo: texto de 3 letras o más y «hasta» después de «desde».' });
    return exigirFila(data, 'el motivo');
}
export async function guardarSupuesto(s, nota, id) {
    const falta = faltaEnSupuesto(s, nota);
    if (falta)
        throw new Error(falta);
    const fila = filaSupuesto(s, nota);
    const q = id ? supabase.from(T_SUPUESTOS).update(fila).eq('id', id) : supabase.from(T_SUPUESTOS).insert(fila);
    const { data, error } = await q.select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el supuesto.', { unico: 'Ese impuesto ya tiene un supuesto con ese código.', regla: 'Revisa el supuesto: % de 0 a 100 y «hasta» después de «desde».' });
    return exigirFila(data, 'el supuesto');
}
export async function activarMotivo(id, activo, nota) {
    if (!nota.trim())
        throw new Error('Indica el motivo del cambio.');
    const { data, error } = await supabase.from(T_MOTIVOS).update({ activo, nota: nota.trim() }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el motivo.');
    exigirFila(data, 'el cambio');
}
export async function activarSupuesto(id, activo, nota) {
    if (!nota.trim())
        throw new Error('Indica el motivo del cambio.');
    const { data, error } = await supabase.from(T_SUPUESTOS).update({ activo, nota: nota.trim() }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el supuesto.');
    exigirFila(data, 'el cambio');
}
