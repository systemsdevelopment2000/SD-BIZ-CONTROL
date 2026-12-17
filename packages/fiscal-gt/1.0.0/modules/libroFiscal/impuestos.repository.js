import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { faltaEnFechaRango } from './parametrosNumeros.js';
const T_IMPUESTOS = 'retencion_impuestos';
const T_VERSIONES = 'retencion_impuesto_versiones';
const T_HISTORIAL = 'retencion_historial';
export const EXPORTA = [
    { key: 'txt', label: 'TXT' }, { key: 'xml', label: 'XML' }, { key: 'planilla', label: 'Planilla' }, { key: 'ninguno', label: 'Nada' },
];
export const PERIODICIDADES = [
    { key: 'quincenal', label: 'Quincenal' }, { key: 'mensual', label: 'Mensual' }, { key: 'anual', label: 'Anual' },
];
export const VENCE_SI_INHABIL = [
    { key: 'siguiente_habil', label: 'Pasa al siguiente día hábil' },
    { key: 'anterior_habil', label: 'Se adelanta al día hábil anterior' },
    { key: 'igual', label: 'Vence igual' },
];
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const num = (v) => (v == null || v === '' ? null : Number(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
export function aVersionImpuesto(r) {
    return {
        id: String(r.id), impuestoClave: String(r.impuesto_clave ?? ''),
        desde: String(r.desde ?? ''), hasta: texto(r.hasta),
        periodicidad: r.periodicidad ?? 'mensual',
        venceDia: num(r.vence_dia), venceSiInhabil: r.vence_si_inhabil ?? 'siguiente_habil',
        plazoEntregaDias: num(r.plazo_entrega_dias) ?? 2, plazoDiasHabiles: r.plazo_dias_habiles !== false,
        convive: r.convive === true, otroSistemaNombre: texto(r.otro_sistema_nombre), otroSistemaEnTotales: r.otro_sistema_en_totales === true,
        baseLegal: texto(r.base_legal), fuente: texto(r.fuente), motivo: String(r.motivo ?? ''),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function aImpuesto(r) {
    const vs = r.retencion_impuesto_versiones ?? [];
    return {
        clave: String(r.clave), nombre: String(r.nombre ?? r.clave), enteId: texto(r.ente_id),
        admitePracticada: r.admite_practicada !== false, admiteSufrida: r.admite_sufrida !== false,
        numera: r.numera !== false, serieFormato: texto(r.serie_formato),
        serieModo: r.serie_modo === 'manual' ? 'manual' : 'automatica',
        serieInicial: num(r.serie_inicial) ?? 1, serieUltimoOtroSistema: num(r.serie_ultimo_otro_sistema),
        numeraOperacion: r.numera_operacion === true, agrupa: r.agrupa === true,
        exporta: r.exporta ?? 'ninguno', orden: num(r.orden) ?? 0, activo: r.activo !== false,
        versiones: vs.map(aVersionImpuesto).sort((a, b) => b.desde.localeCompare(a.desde)),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function versionDeFecha(versiones, fecha = hoyIso()) {
    const f = String(fecha ?? '').slice(0, 10);
    const orden = [...versiones].sort((a, b) => b.desde.localeCompare(a.desde));
    return orden.find((v) => v.desde <= f && (!v.hasta || v.hasta >= f))
        ?? orden.find((v) => v.desde <= f)
        ?? orden[orden.length - 1]
        ?? null;
}
export function sumarDiasHabiles(fecha, dias) {
    const d = new Date(`${fecha}T00:00:00Z`);
    let n = 0;
    while (n < dias) {
        d.setUTCDate(d.getUTCDate() + 1);
        const dow = d.getUTCDay();
        if (dow !== 0 && dow !== 6)
            n += 1;
    }
    return d.toISOString().slice(0, 10);
}
export function plazoEntrega(v, fecha) {
    if (v.plazoDiasHabiles)
        return sumarDiasHabiles(fecha, v.plazoEntregaDias);
    const d = new Date(`${fecha}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + v.plazoEntregaDias);
    return d.toISOString().slice(0, 10);
}
export function faltaEnImpuesto(f) {
    if (!/^[A-Z][A-Z0-9_]{1,29}$/.test(f.clave))
        return 'La clave va en mayúsculas, sin espacios (letras, números y _), de 2 a 30.';
    if (f.nombre.trim().length < 2)
        return 'El nombre necesita al menos 2 letras.';
    if (f.admitePracticada === false && f.admiteSufrida === false)
        return 'El impuesto tiene que admitir practicadas, recibidas o ambas.';
    if (f.numera && !f.serieFormato)
        return 'Un impuesto que numera lleva el formato de su serie.';
    if (f.orden != null && Number.isFinite(f.orden) && f.orden < 0)
        return 'El orden no puede ser negativo.';
    if (f.serieInicial != null && (!Number.isInteger(f.serieInicial) || f.serieInicial < 1))
        return 'El primer número de la serie es un entero desde 1.';
    if (f.serieUltimoOtroSistema != null && f.serieUltimoOtroSistema < 0)
        return 'El último número del otro sistema no puede ser negativo.';
    if (f.serieUltimoOtroSistema != null && f.serieInicial != null && f.serieInicial <= f.serieUltimoOtroSistema) {
        return `El primer número tiene que ser mayor que el último del otro sistema (${f.serieUltimoOtroSistema}).`;
    }
    return null;
}
export function faltaEnVersion(v, desde, motivo) {
    if (!FECHA.test(desde))
        return 'Indica desde qué fecha vale la versión.';
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «desde» de la versión');
    if (faltaDesde)
        return faltaDesde;
    if (!motivo.trim())
        return 'Indica el motivo: queda en el historial.';
    if (v.venceDia != null && (!Number.isInteger(v.venceDia) || v.venceDia < 1 || v.venceDia > 31))
        return 'El día de vencimiento va del 1 al 31.';
    if (!Number.isInteger(v.plazoEntregaDias) || v.plazoEntregaDias < 0 || v.plazoEntregaDias > 60)
        return 'El plazo de entrega va de 0 a 60 días.';
    if (v.convive && !v.otroSistemaNombre?.trim())
        return 'Si convive con otro sistema, indica cuál.';
    return null;
}
const filaFicha = (f) => {
    const p = {};
    if (f.nombre !== undefined)
        p.nombre = f.nombre.trim();
    if (f.enteId !== undefined)
        p.ente_id = f.enteId || null;
    if (f.admitePracticada !== undefined)
        p.admite_practicada = f.admitePracticada;
    if (f.admiteSufrida !== undefined)
        p.admite_sufrida = f.admiteSufrida;
    if (f.numera !== undefined)
        p.numera = f.numera;
    if (f.serieFormato !== undefined)
        p.serie_formato = f.serieFormato;
    if (f.serieModo !== undefined)
        p.serie_modo = f.serieModo;
    if (f.serieInicial !== undefined)
        p.serie_inicial = f.serieInicial;
    if (f.serieUltimoOtroSistema !== undefined)
        p.serie_ultimo_otro_sistema = f.serieUltimoOtroSistema;
    if (f.numeraOperacion !== undefined)
        p.numera_operacion = f.numeraOperacion;
    if (f.agrupa !== undefined)
        p.agrupa = f.agrupa;
    if (f.exporta !== undefined)
        p.exporta = f.exporta;
    if (f.orden !== undefined)
        p.orden = f.orden;
    if (f.activo !== undefined)
        p.activo = f.activo;
    return p;
};
const filaVersion = (v) => ({
    periodicidad: v.periodicidad, vence_dia: v.venceDia, vence_si_inhabil: v.venceSiInhabil,
    plazo_entrega_dias: v.plazoEntregaDias, plazo_dias_habiles: v.plazoDiasHabiles,
    convive: v.convive, otro_sistema_nombre: v.convive ? v.otroSistemaNombre?.trim() || null : null,
    otro_sistema_en_totales: v.convive ? v.otroSistemaEnTotales : false,
    base_legal: v.baseLegal?.trim() || null, fuente: v.fuente?.trim() || null,
});
const TEXTOS_FICHA = {
    unico: 'Ya hay un impuesto con esa clave.',
    regla: 'Revisa la ficha: admite practicadas o recibidas, y si numera lleva el formato de su serie.',
};
const TEXTOS_VERSION = {
    unico: 'Ya hay una versión de ese impuesto que empieza en esa fecha: elige otra fecha.',
    regla: 'Revisa la versión: el día de vencimiento va del 1 al 31, el plazo de 0 a 60 días y, si convive, el nombre del otro sistema.',
};
export async function listImpuestos() {
    const { data, error } = await supabase.from(T_IMPUESTOS).select(`*, ${T_VERSIONES}(*)`).order('orden').order('clave');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los impuestos.');
    return (data ?? []).map((r) => aImpuesto(r));
}
export async function historialImpuesto(clave, limite = 50) {
    const { data, error } = await supabase.from(T_HISTORIAL).select('*')
        .in('tabla', [T_IMPUESTOS, T_VERSIONES]).eq('clave', clave).order('at', { ascending: false }).limit(limite);
    if (error)
        throw errorRetencion(error, 'No se pudo leer el historial.');
    return (data ?? []).map((r) => {
        const x = r;
        return {
            id: Number(x.id), tabla: String(x.tabla), clave: String(x.clave),
            antes: x.antes ?? null, despues: x.despues ?? null,
            motivo: texto(x.motivo), actor: texto(x.actor), at: String(x.at ?? ''),
        };
    });
}
export async function serieDeImpuesto(clave) {
    if (!(await tablaDisponible(T_IMPUESTOS)))
        return null;
    const { data, error } = await supabase.from(T_IMPUESTOS).select('numera, serie_formato').eq('clave', clave).maybeSingle();
    if (error)
        throw errorRetencion(error, 'No se pudo leer la serie del impuesto.');
    if (!data)
        return null;
    const r = data;
    return { numera: r.numera !== false, formato: r.serie_formato ?? null };
}
export async function consultarPlazoEntrega(clave, fecha) {
    const { data, error } = await supabase.rpc('retencion_plazo_entrega', { p_clave: clave, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo calcular el plazo de entrega.');
    return texto(data);
}
export async function guardarImpuesto(clave, cambios, motivo) {
    if (!motivo.trim())
        throw new Error('Indica el motivo del cambio: queda en el historial.');
    const falta = faltaEnImpuesto({ clave, nombre: cambios.nombre ?? 'Impuesto', ...cambios });
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_IMPUESTOS)
        .update({ ...filaFicha(cambios), motivo_cambio: motivo.trim() }).eq('clave', clave).select('clave');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el impuesto.', TEXTOS_FICHA);
    if (!data?.length)
        throw new Error('No se guardó el impuesto: sin permiso de escritura en Retenciones, o el impuesto ya no existe.');
}
export async function crearImpuesto(f, version, desde, motivo) {
    const falta = faltaEnImpuesto(f) ?? faltaEnVersion(version, desde, motivo);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_IMPUESTOS)
        .insert({ clave: f.clave, ...filaFicha(f), motivo_cambio: motivo.trim() }).select('clave');
    if (error)
        throw errorRetencion(error, 'No se pudo crear el impuesto.', TEXTOS_FICHA);
    if (!data?.length)
        throw new Error('No se creó el impuesto: sin permiso de escritura en Retenciones.');
    try {
        await nuevaVersion(f.clave, version, desde, motivo);
    }
    catch (e) {
        throw new Error(`El impuesto quedó creado, pero sin su versión: ${e instanceof Error ? e.message : 'error'}. Agrégala con «Nueva versión desde…».`);
    }
}
export async function nuevaVersion(clave, v, desde, motivo) {
    const falta = faltaEnVersion(v, desde, motivo);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_VERSIONES)
        .insert({ impuesto_clave: clave, desde, ...filaVersion(v), motivo: motivo.trim() }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la versión.', TEXTOS_VERSION);
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se guardó la versión: sin permiso de escritura en Retenciones.');
    return id;
}
export async function corregirVersion(id, v, motivo) {
    const falta = faltaEnVersion(v, '2000-01-01', motivo);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_VERSIONES)
        .update({ ...filaVersion(v), motivo: motivo.trim() }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo corregir la versión.', TEXTOS_VERSION);
    if (!data?.length)
        throw new Error('No se corrigió la versión: sin permiso de escritura en Retenciones, o la versión ya no existe.');
}
