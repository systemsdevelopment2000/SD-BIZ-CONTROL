import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { faltaEnClaveMinusculas, faltaEnFechaRango, faltaNoNegativo, faltaPct } from './parametrosNumeros.js';
const T_TARIFAS = 'retencion_tarifas';
const T_VERSIONES = 'retencion_tarifa_versiones';
const T_TRAMOS = 'retencion_tarifa_tramos';
export const r5Disponible = () => tablaDisponible(T_TARIFAS);
export const UNIDADES_TARIFA = ['UT', 'Bs'];
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const num = (v) => (v == null || v === '' ? null : Number(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
const r2 = (v) => Math.round(v * 100) / 100;
export function aTramo(r) {
    return { id: String(r.id), desdeMonto: num(r.desde_monto) ?? 0, hastaMonto: num(r.hasta_monto), pct: num(r.pct) ?? 0, sustraendo: num(r.sustraendo) ?? 0, nota: texto(r.nota) };
}
export function aVersionTarifa(r) {
    const ts = r.retencion_tarifa_tramos ?? [];
    return {
        id: String(r.id), tarifaId: String(r.tarifa_id ?? ''), desde: String(r.desde ?? ''), hasta: texto(r.hasta),
        cerrada: r.cerrada === true, motivo: String(r.motivo ?? ''), fuente: texto(r.fuente),
        tramos: ts.map(aTramo).sort((a, b) => a.desdeMonto - b.desdeMonto),
    };
}
export function aTarifa(r) {
    const vs = r.retencion_tarifa_versiones ?? [];
    return {
        id: String(r.id), clave: String(r.clave ?? ''), nombre: String(r.nombre ?? ''), impuestoClave: texto(r.impuesto_clave),
        unidad: r.unidad === 'Bs' ? 'Bs' : 'UT', activo: r.activo !== false, fuente: texto(r.fuente), nota: texto(r.nota),
        versiones: vs.map(aVersionTarifa).sort((a, b) => b.desde.localeCompare(a.desde)),
    };
}
export function versionAplicable(t, fecha = hoyIso()) {
    return t.versiones.filter((v) => v.cerrada && v.desde <= fecha && (!v.hasta || v.hasta >= fecha))
        .sort((a, b) => b.desde.localeCompare(a.desde))[0] ?? null;
}
export function revisarTramos(tramos) {
    const xs = [...tramos].sort((a, b) => a.desdeMonto - b.desdeMonto);
    const r = [];
    if (!xs.length)
        return ['la versión no tiene tramos'];
    if (xs[0].desdeMonto !== 0)
        r.push(`el primer tramo empieza en ${xs[0].desdeMonto}, no en 0`);
    xs.forEach((t, i) => {
        const sig = xs[i + 1];
        if (t.hastaMonto != null && t.hastaMonto <= t.desdeMonto)
            r.push(`el tramo que empieza en ${t.desdeMonto} termina antes de empezar`);
        if (t.pct < 0 || t.pct > 100)
            r.push(`el tramo que empieza en ${t.desdeMonto} tiene un % fuera de 0 a 100`);
        if (sig && t.hastaMonto == null)
            r.push(`el tramo que empieza en ${t.desdeMonto} no tiene tope y no es el último`);
        else if (sig && t.hastaMonto !== sig.desdeMonto)
            r.push(`entre ${t.hastaMonto} y ${sig.desdeMonto} hay un hueco o un solape`);
        if (sig && sig.desdeMonto === t.desdeMonto)
            r.push(`hay dos tramos que empiezan en ${t.desdeMonto}`);
    });
    if (xs[xs.length - 1].hastaMonto != null)
        r.push('el último tramo tiene tope: un monto mayor no tendría tasa');
    return r;
}
export function faltaEnTramos(tramos) {
    for (const [i, t] of tramos.entries()) {
        const n = i + 1;
        const falta = faltaNoNegativo(t.desdeMonto, `«Más de» del tramo ${n}`)
            ?? faltaNoNegativo(t.hastaMonto, `«Hasta» del tramo ${n}`)
            ?? (t.hastaMonto != null && t.hastaMonto <= t.desdeMonto ? `«Hasta» del tramo ${n} tiene que ser mayor que «Más de» (${t.desdeMonto}).` : null)
            ?? faltaPct(t.pct, `el % del tramo ${n}`)
            ?? faltaNoNegativo(t.sustraendo, `el sustraendo del tramo ${n}`);
        if (falta)
            return falta;
    }
    return null;
}
export function faltaEnTarifa(t) {
    return faltaEnClaveMinusculas(t.clave)
        ?? (t.nombre.trim().length < 3 ? 'El nombre de la tarifa necesita al menos 3 letras.' : null)
        ?? (UNIDADES_TARIFA.includes(t.unidad) ? null : 'La unidad de la tarifa es UT o Bs.');
}
export function aplicarTramos(tramos, unidad, base, ut) {
    const factor = unidad === 'UT' ? (ut && ut > 0 ? ut : null) : 1;
    if (factor == null || !Number.isFinite(base) || base < 0)
        return null;
    const b = base / factor;
    const topesPrevios = new Set(tramos.map((x) => x.hastaMonto).filter((h) => h != null));
    const tramo = [...tramos]
        .sort((a, b2) => b2.desdeMonto - a.desdeMonto)
        .find((t) => (topesPrevios.has(t.desdeMonto) ? b > t.desdeMonto : b >= t.desdeMonto) && (t.hastaMonto == null || b <= t.hastaMonto));
    if (!tramo)
        return null;
    const sustraendo = r2(tramo.sustraendo * factor);
    const impuestoBruto = r2((base * tramo.pct) / 100);
    return { tramo, pct: tramo.pct, sustraendo, monto: Math.max(0, r2(impuestoBruto - sustraendo)) };
}
export async function listTarifas() {
    const { data, error } = await supabase.from(T_TARIFAS).select(`*, ${T_VERSIONES}(*, ${T_TRAMOS}(*))`).order('nombre');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las tarifas.');
    return (data ?? []).map((r) => aTarifa(r));
}
export async function revisarVersion(versionId) {
    const { data, error } = await supabase.rpc('retencion_tarifa_revisar', { p_version: versionId });
    if (error)
        throw errorRetencion(error, 'No se pudo revisar la versión.');
    return (data ?? []);
}
export async function probarTarifa(tarifaId, base, ut, fecha) {
    const { data, error } = await supabase.rpc('retencion_tarifa_aplicar', { p_tarifa: tarifaId, p_base: base, p_ut: ut, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo aplicar la tarifa.');
    if (!data)
        return null;
    const d = data;
    return { versionId: String(d.version_id), desdeMonto: num(d.desde_monto) ?? 0, hastaMonto: num(d.hasta_monto), pct: num(d.pct) ?? 0, sustraendo: num(d.sustraendo) ?? 0, monto: num(d.monto) ?? 0 };
}
const exigir = (data, que) => {
    const id = data?.[0]?.id;
    if (!id)
        throw new Error(`No se guardó ${que}: sin permiso de escritura en Retenciones, o ya no existe.`);
    return id;
};
export async function crearTarifa(t) {
    const falta = faltaEnTarifa(t);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_TARIFAS).insert({
        clave: t.clave, nombre: t.nombre.trim(), impuesto_clave: t.impuestoClave, unidad: t.unidad, fuente: t.fuente?.trim() || null, nota: t.nota?.trim() || null,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear la tarifa.', { unico: 'Ya hay una tarifa con esa clave.' });
    return exigir(data, 'la tarifa');
}
export async function nuevaVersionTarifa(tarifaId, desde, motivo, opciones = {}) {
    if (!FECHA.test(desde))
        throw new Error('Indica desde qué fecha vale la versión.');
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «desde» de la versión');
    if (faltaDesde)
        throw new Error(faltaDesde);
    if (!motivo.trim())
        throw new Error('Indica el motivo: queda en el historial.');
    const { data, error } = await supabase.from(T_VERSIONES)
        .insert({ tarifa_id: tarifaId, desde, motivo: motivo.trim(), fuente: opciones.fuente?.trim() || null }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear la versión.', { unico: 'Esa tarifa ya tiene una versión que empieza en esa fecha.' });
    const id = exigir(data, 'la versión');
    if (opciones.copiarTramos?.length)
        await guardarTramos(id, opciones.copiarTramos.map(({ id: _id, ...t }) => { void _id; return t; }));
    return id;
}
export async function guardarTramos(versionId, tramos) {
    const falta = faltaEnTramos(tramos);
    if (falta)
        throw new Error(falta);
    const fila = (t) => ({ desde_monto: t.desdeMonto, hasta_monto: t.hastaMonto, pct: t.pct, sustraendo: t.sustraendo, nota: t.nota?.trim() || null });
    const textos = { unico: 'Hay dos tramos que empiezan en el mismo monto.', regla: 'Revisa los tramos: «hasta» mayor que «desde», % de 0 a 100 y sustraendo no negativo.' };
    for (const t of tramos.filter((x) => x.id)) {
        const { data, error } = await supabase.from(T_TRAMOS).update(fila(t)).eq('id', t.id).select('id');
        if (error)
            throw errorRetencion(error, 'No se pudo guardar un tramo.', textos);
        exigir(data, 'un tramo');
    }
    const nuevos = tramos.filter((x) => !x.id);
    if (nuevos.length) {
        const { data, error } = await supabase.from(T_TRAMOS).insert(nuevos.map((t) => ({ version_id: versionId, ...fila(t) }))).select('id');
        if (error)
            throw errorRetencion(error, 'No se pudieron guardar los tramos nuevos.', textos);
        if ((data?.length ?? 0) < nuevos.length)
            throw new Error('No se guardaron los tramos nuevos: sin permiso de escritura en Retenciones.');
    }
}
export async function quitarTramo(tramoId) {
    const { data, error } = await supabase.from(T_TRAMOS).delete().eq('id', tramoId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo quitar el tramo.');
    exigir(data, 'el cambio (la versión tiene que estar sin publicar)');
}
export async function publicarVersion(versionId) {
    const { data, error } = await supabase.from(T_VERSIONES).update({ cerrada: true }).eq('id', versionId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo publicar la versión.');
    exigir(data, 'la publicación');
}
