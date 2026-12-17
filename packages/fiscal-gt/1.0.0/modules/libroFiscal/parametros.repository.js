import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { leerMonto } from './validarCarga.js';
import { faltaEnClaveMinusculas, faltaEnFechaRango, faltaNoNegativo, faltaPct, faltaPositivo, noSeEntiende } from './parametrosNumeros.js';
import { rotuloParametro } from './rotulos.js';
const T_CLAVES = 'retencion_parametro_claves';
const T_VALORES = 'retencion_parametros';
const T_HISTORIAL = 'retencion_historial';
export const AMBITOS = ['general', 'impuesto'];
export const TIPOS_VALOR = ['numero', 'texto', 'si_no'];
export const UNIDADES = ['%', 'Bs', 'UT', 'dias'];
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
export const r3Disponible = () => tablaDisponible(T_VALORES);
export function aClave(r) {
    return {
        clave: String(r.clave), nombre: String(r.nombre ?? r.clave), ambito: r.ambito === 'impuesto' ? 'impuesto' : 'general',
        tipoValor: r.tipo_valor ?? 'numero', unidad: texto(r.unidad),
        descripcion: texto(r.descripcion), orden: Number(r.orden ?? 0) || 0, activo: r.activo !== false,
    };
}
export function aValor(r) {
    return {
        id: String(r.id), impuestoClave: texto(r.impuesto_clave), clave: String(r.clave), valor: r.valor,
        desde: String(r.desde ?? ''), hasta: texto(r.hasta), fuente: texto(r.fuente), motivo: String(r.motivo ?? ''),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export const claveRenglon = (impuesto, clave) => `${impuesto ?? '*'}:${clave}`;
export function valorEnFecha(xs, impuesto, clave, fecha = hoyIso()) {
    return xs.filter((v) => v.impuestoClave === impuesto && v.clave === clave && v.desde <= fecha && (!v.hasta || v.hasta >= fecha))
        .sort((a, b) => b.desde.localeCompare(a.desde))[0] ?? null;
}
export function leerValor(tipo, crudo) {
    if (tipo === 'si_no')
        return { valor: crudo === true || crudo === 'si' || crudo === 'true' };
    const s = String(crudo).trim();
    if (tipo === 'texto')
        return s ? { valor: s } : { error: 'Escribe el valor.' };
    if (!s)
        return { error: 'Escribe el valor.' };
    const n = leerMonto(s);
    return n == null ? { error: noSeEntiende('el valor') } : { valor: n };
}
export function mostrarValor(v, unidad) {
    if (v == null)
        return '—';
    if (typeof v === 'boolean')
        return v ? 'Sí' : 'No';
    if (typeof v === 'number') {
        const s = v.toLocaleString('es-VE', { maximumFractionDigits: 4 });
        return unidad === '%' ? `${s} %` : unidad === 'dias' ? `${s} días` : unidad ? `${s} ${unidad}` : s;
    }
    return v;
}
export function faltaEnValor(k, impuesto, desde, motivo) {
    if (k.ambito === 'general' && impuesto)
        return `«${rotuloParametro(k.clave, k.nombre)}» es general: va sin impuesto.`;
    if (k.ambito === 'impuesto' && !impuesto)
        return `«${rotuloParametro(k.clave, k.nombre)}» es de un impuesto: indica cuál.`;
    if (!FECHA.test(desde))
        return 'Indica desde qué fecha vale.';
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «desde»');
    if (faltaDesde)
        return faltaDesde;
    if (!motivo.trim())
        return 'Indica el motivo: queda en el historial.';
    return null;
}
export function faltaEnClave(k) {
    const faltaClave = faltaEnClaveMinusculas(k.clave);
    if (faltaClave)
        return faltaClave;
    if (k.nombre.trim().length < 2)
        return 'El nombre necesita al menos 2 letras.';
    if (k.ambito !== undefined && !AMBITOS.includes(k.ambito))
        return 'El ámbito es «general» o «de un impuesto».';
    if (k.tipoValor !== undefined && !TIPOS_VALOR.includes(k.tipoValor))
        return 'El tipo es número, texto o sí/no.';
    if (k.unidad != null && !UNIDADES.includes(k.unidad))
        return 'La unidad es %, Bs, UT o días.';
    if (k.unidad != null && k.tipoValor && k.tipoValor !== 'numero') {
        return `Una clave de tipo ${k.tipoValor === 'texto' ? 'texto' : 'sí/no'} no lleva unidad (${k.unidad === 'dias' ? 'días' : k.unidad}): la unidad es para los números. Deja la unidad en «—».`;
    }
    return null;
}
export function faltaEnRangoValor(k, valor) {
    if (typeof valor !== 'number')
        return null;
    const campo = `el valor de «${k.nombre}»`;
    if (k.unidad === '%')
        return faltaPct(valor, campo);
    if (k.clave === 'ut' || k.unidad === 'UT')
        return faltaPositivo(valor, campo);
    if (k.unidad === 'Bs' || k.unidad === 'dias')
        return faltaNoNegativo(valor, campo);
    return null;
}
export function renglones(claves, valores) {
    const porClave = new Map(claves.map((k) => [k.clave, k]));
    const grupos = new Map();
    for (const v of valores) {
        const k = porClave.get(v.clave);
        if (!k)
            continue;
        const id = claveRenglon(v.impuestoClave, v.clave);
        const g = grupos.get(id) ?? { impuesto: v.impuestoClave, clave: k, versiones: [] };
        g.versiones.push(v);
        grupos.set(id, g);
    }
    return [...grupos.values()]
        .map((g) => ({ ...g, versiones: g.versiones.sort((a, b) => b.desde.localeCompare(a.desde)) }))
        .sort((a, b) => Number(a.impuesto != null) - Number(b.impuesto != null)
        || (a.impuesto ?? '').localeCompare(b.impuesto ?? '') || a.clave.orden - b.clave.orden || a.clave.clave.localeCompare(b.clave.clave));
}
const ddmmaaaa = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
export async function listClavesParametro() {
    const { data, error } = await supabase.from(T_CLAVES).select('*').order('orden').order('clave');
    if (error)
        throw errorRetencion(error, 'No se pudo leer el catálogo de valores.');
    return (data ?? []).map((r) => aClave(r));
}
export async function listValores() {
    const { data, error } = await supabase.from(T_VALORES).select('*').order('desde', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los valores.');
    return (data ?? []).map((r) => aValor(r));
}
export async function parametroEnFecha(impuesto, clave, fecha) {
    const { data, error } = await supabase.rpc('retencion_parametro', { p_impuesto: impuesto, p_clave: clave, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo leer el valor.');
    return (data ?? null);
}
export async function historialValor(impuesto, clave, limite = 40) {
    const { data, error } = await supabase.from(T_HISTORIAL).select('*')
        .eq('tabla', T_VALORES).eq('clave', claveRenglon(impuesto, clave)).order('at', { ascending: false }).limit(limite);
    if (error)
        throw errorRetencion(error, 'No se pudo leer el historial.');
    return (data ?? []);
}
export async function configDeFecha(base, fecha, tipos = []) {
    const f = String(fecha ?? '').trim().slice(0, 10);
    if (!FECHA.test(f) || !(await r3Disponible()))
        return base;
    const [ut, pctIva, pctArt5, igtf, aliIva] = await Promise.all([
        parametroEnFecha(null, 'ut', f),
        parametroEnFecha('IVA', 'pct_retencion', f),
        parametroEnFecha('IVA', 'pct_retencion_art5', f),
        parametroEnFecha('IGTF', 'alicuota', f),
        parametroEnFecha('IVA', 'alicuota', f),
    ]);
    const dia = ddmmaaaa(f);
    if (typeof ut !== 'number' || !(ut > 0)) {
        throw new Error(`No hay UT cargada para el ${dia}. Cárguela en Parámetros → Valores (con su fecha y fuente) antes de registrar.`);
    }
    if (tipos.includes('iva') && (typeof pctIva !== 'number' || typeof pctArt5 !== 'number')) {
        throw new Error(`No hay % de retención de IVA cargado para el ${dia}. Cárguelo en Parámetros → Valores (con su fecha y fuente) antes de registrar.`);
    }
    if (tipos.includes('igtf') && typeof igtf !== 'number') {
        throw new Error(`No hay alícuota de IGTF cargada para el ${dia}. Cárguela en Parámetros → Valores (con su fecha y fuente) antes de registrar.`);
    }
    return {
        ...base,
        valorUt: ut,
        pctIvaGeneral: typeof pctIva === 'number' ? pctIva : base.pctIvaGeneral,
        pctIvaEspecial: typeof pctArt5 === 'number' ? pctArt5 : base.pctIvaEspecial,
        pctIgtf: typeof igtf === 'number' ? igtf : base.pctIgtf,
        ivaAlicuota: typeof aliIva === 'number' && aliIva > 0 ? aliIva : base.ivaAlicuota,
    };
}
const TEXTOS = {
    unico: 'Ya hay un valor que empieza en esa fecha: elige otra fecha o corrige ese.',
    regla: 'Revisa el valor: la fecha «hasta» no puede ser anterior a «desde».',
};
export async function nuevoValor(k, v) {
    const falta = faltaEnValor(k, v.impuestoClave, v.desde, v.motivo)
        ?? faltaEnRangoValor({ clave: k.clave, nombre: k.nombre ?? k.clave, unidad: k.unidad ?? null }, v.valor);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_VALORES).insert({
        impuesto_clave: v.impuestoClave, clave: v.clave, valor: v.valor, desde: v.desde,
        fuente: v.fuente?.trim() || null, motivo: v.motivo.trim(),
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el valor.', TEXTOS);
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se guardó el valor: sin permiso de escritura en Retenciones.');
    return id;
}
export async function corregirValor(id, valor, fuente, motivo, k) {
    if (!motivo.trim())
        throw new Error('Indica el motivo de la corrección: queda en el historial.');
    const fueraDeRango = k ? faltaEnRangoValor(k, valor) : null;
    if (fueraDeRango)
        throw new Error(fueraDeRango);
    const { data, error } = await supabase.from(T_VALORES)
        .update({ valor, fuente: fuente?.trim() || null, motivo: motivo.trim() }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo corregir el valor.', TEXTOS);
    if (!data?.length)
        throw new Error('No se corrigió el valor: sin permiso de escritura en Retenciones, o el valor ya no existe.');
}
export async function crearClaveParametro(k) {
    const falta = faltaEnClave(k);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_CLAVES).insert({
        clave: k.clave, nombre: k.nombre.trim(), ambito: k.ambito, tipo_valor: k.tipoValor, unidad: k.unidad,
        descripcion: k.descripcion?.trim() || null, orden: k.orden,
    }).select('clave');
    if (error)
        throw errorRetencion(error, 'No se pudo crear la clave.', { unico: 'Ya hay una clave con ese nombre.' });
    if (!data?.length)
        throw new Error('No se creó la clave: sin permiso de escritura en Retenciones.');
}
