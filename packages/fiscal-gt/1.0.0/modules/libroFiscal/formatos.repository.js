import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { faltaEnFormato } from './formatoComprobante.js';
const T_FORMATOS = 'retencion_formatos';
export const r8Disponible = () => tablaDisponible(T_FORMATOS);
export const DOCUMENTO_COMPROBANTE = 'comprobante';
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export function aFormato(r) {
    return {
        id: String(r.id), impuestoClave: texto(r.impuesto_clave), documento: String(r.documento ?? DOCUMENTO_COMPROBANTE),
        desde: String(r.desde ?? ''), hasta: texto(r.hasta), orientacion: r.orientacion === 'vertical' ? 'vertical' : 'horizontal',
        textos: r.textos ?? null, rotulos: r.rotulos ?? null,
        columnas: Array.isArray(r.columnas) ? r.columnas : null,
        deFabrica: r.de_fabrica === true, motivo: String(r.motivo ?? ''), fuente: texto(r.fuente),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export async function listFormatos(documento = DOCUMENTO_COMPROBANTE) {
    const { data, error } = await supabase.from(T_FORMATOS).select('*').eq('documento', documento).order('desde', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los formatos de impresión.');
    return (data ?? []).map((r) => aFormato(r));
}
export async function formatoVigente(impuestoClave, documento, fecha) {
    const { data, error } = await supabase.rpc('retencion_formato_vigente', { p_impuesto: impuestoClave ?? '', p_documento: documento, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo leer el formato vigente.');
    const fila = Array.isArray(data) ? data[0] : data;
    return fila ? aFormato(fila) : null;
}
export async function formatoParaImprimir(impuestoClave, fechaComprobante, hoy) {
    try {
        if (!(await r8Disponible()))
            return null;
        const fecha = fechaComprobante && FECHA.test(fechaComprobante.slice(0, 10)) ? fechaComprobante.slice(0, 10) : hoy;
        return (await formatoVigente(impuestoClave, DOCUMENTO_COMPROBANTE, fecha)) ?? (fecha !== hoy ? await formatoVigente(impuestoClave, DOCUMENTO_COMPROBANTE, hoy) : null);
    }
    catch {
        return null;
    }
}
export function filaContenido(c) {
    const sinVacios = (o) => {
        const x = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
        return Object.keys(x).length ? x : null;
    };
    return {
        orientacion: c.orientacion,
        textos: sinVacios(c.textos),
        rotulos: sinVacios(c.rotulos),
        columnas: c.columnas.length ? c.columnas.map((x) => ({ campo: x.campo, rotulo: x.rotulo.trim(), visible: x.visible, orden: x.orden, ancho: x.ancho ?? null })) : null,
        fuente: c.fuente?.trim() || null,
    };
}
const exigir = (data, que) => {
    const id = data?.[0]?.id;
    if (!id)
        throw new Error(`No se guardó ${que}: sin permiso de escritura en Retenciones.`);
    return id;
};
export async function nuevaVersionFormato(impuestoClave, documento, desde, motivo, c) {
    const falta = faltaEnFormato({ desde, motivo, columnas: c.columnas });
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_FORMATOS).insert({
        impuesto_clave: impuestoClave, documento, desde, motivo: motivo.trim(), ...filaContenido(c),
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la versión nueva del formato.');
    return exigir(data, 'el formato');
}
export async function corregirFormato(id, desde, motivo, c) {
    const falta = faltaEnFormato({ desde, motivo, columnas: c.columnas });
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_FORMATOS).update({ motivo: motivo.trim(), de_fabrica: false, ...filaContenido(c) }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo corregir el formato.');
    exigir(data, 'el formato');
}
export async function volverAFabrica(impuestoClave, documento, desde, motivo) {
    const falta = faltaEnFormato({ desde, motivo, columnas: [] });
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_FORMATOS).insert({
        impuesto_clave: impuestoClave, documento, desde, motivo: motivo.trim(), de_fabrica: true,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo volver al formato de fábrica.');
    return exigir(data, 'el formato');
}
