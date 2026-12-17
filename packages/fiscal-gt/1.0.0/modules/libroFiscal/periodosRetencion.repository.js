import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const plural = (k) => (k === 1 ? '1 retención' : `${k} retenciones`);
export async function generarPeriodos(anio) {
    const { data, error } = await supabase.rpc('retencion_periodos_generar', { p_anio: anio });
    if (error)
        throw errorRetencion(error, 'No se pudieron generar los períodos.');
    return n(data);
}
export async function declararPeriodo(id) {
    const { data, error } = await supabase.rpc('retencion_periodo_declarar', { p_id: id });
    if (error)
        throw errorRetencion(error, 'No se pudo declarar el período.');
    const filas = n(data);
    return filas === 0
        ? { filas, enCero: true, mensaje: 'El período quedó declarado sin retenciones (declaración en cero). Si esperabas retenciones en él, revisa sus fechas y su período.' }
        : { filas, enCero: false, mensaje: `Período declarado: ${plural(filas)} pasaron a «declarada».` };
}
export async function reabrirPeriodo(id, motivo) {
    const m = motivo.trim();
    if (!m)
        throw new Error('Indica el motivo para reabrir el período: queda en el historial.');
    const { data, error } = await supabase.rpc('retencion_periodo_reabrir', { p_id: id, p_motivo: m });
    if (error)
        throw errorRetencion(error, 'No se pudo reabrir el período.');
    const filas = n(data);
    return filas === 0
        ? { filas, enCero: true, mensaje: 'El período quedó reabierto, pero no tenía retenciones declaradas.' }
        : { filas, enCero: false, mensaje: `Período reabierto: ${plural(filas)} volvieron a «registrada».` };
}
const T_PERIODOS = 'retencion_periodos';
export const v3Disponible = () => tablaDisponible(T_PERIODOS);
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
export function aPeriodo(r) {
    const tramo = Number(r.tramo ?? 0);
    return {
        id: String(r.id), tipo: String(r.tipo), periodo: String(r.periodo),
        tramo: tramo === 1 || tramo === 2 ? tramo : 0,
        periodicidad: r.periodicidad ?? 'mensual',
        desde: String(r.desde ?? ''), hasta: String(r.hasta ?? ''), vence: texto(r.vence),
        declara: r.declara === 'otro_sistema' ? 'otro_sistema' : 'gt',
        declaradoEn: texto(r.declarado_en), declaradoPor: texto(r.declarado_por),
        reabiertoEn: texto(r.reabierto_en), reabiertoPor: texto(r.reabierto_por), reabiertoMotivo: texto(r.reabierto_motivo),
    };
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function nombrePeriodo(p) {
    const y = p.periodo.slice(0, 4);
    const m = Number(p.periodo.slice(4, 6));
    if (p.periodicidad === 'anual')
        return `Año ${y}`;
    const mes = `${(MESES[m - 1] ?? '').replace(/^./, (c) => c.toUpperCase())} ${y}`;
    return p.tramo ? `${mes} · ${p.tramo === 1 ? '1.ª' : '2.ª'} quincena` : mes;
}
export function estadoPeriodo(p, hoy = hoyVenezuela()) {
    if (p.declaradoEn)
        return 'declarado';
    if (p.declara === 'otro_sistema')
        return 'otro_sistema';
    if (p.vence && p.vence < hoy)
        return 'vencido';
    return 'abierto';
}
export function conteoDelPeriodo(p, retenciones) {
    const xs = retenciones.filter((r) => r.tipoGt === p.tipo && r.periodo === p.periodo && (p.tramo === 0 || r.quincena === p.tramo));
    return { total: xs.length, declaradas: xs.filter((r) => r.declarada).length };
}
export async function listPeriodos(anio, tipo) {
    let q = supabase.from(T_PERIODOS).select('*').gte('periodo', `${anio}01`).lte('periodo', `${anio}12`);
    if (tipo)
        q = q.eq('tipo', tipo);
    const { data, error } = await q.order('tipo').order('desde');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los períodos.');
    return (data ?? []).map((r) => aPeriodo(r));
}
export async function cambiarVence(id, vence) {
    if (vence && !/^\d{4}-\d{2}-\d{2}$/.test(vence))
        throw new Error('La fecha de vencimiento no es válida.');
    const { data, error } = await supabase.from(T_PERIODOS).update({ vence: vence || null }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el vencimiento.');
    if (!data?.length)
        throw new Error('No se cambió el vencimiento: sin permiso de escritura en Retenciones, o el período ya no existe.');
}
export async function cambiarDeclara(id, declara, motivo) {
    const m = motivo.trim();
    if (!m)
        throw new Error('Indica por qué cambia quién declara el período.');
    const { data, error } = await supabase.from(T_PERIODOS).update({ declara, motivo_cambio: m }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar quién declara.');
    if (!data?.length)
        throw new Error('No se cambió: sin permiso de escritura en Retenciones, o el período ya no existe.');
}
export async function periodoEstaCerrado(tipoImpuesto, fechaIso) {
    const d = fechaIso.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d))
        return null;
    const disponible = await v3Disponible().catch(() => false);
    if (!disponible)
        return null;
    try {
        const { data, error } = await supabase
            .from(T_PERIODOS)
            .select('*')
            .eq('tipo', tipoImpuesto)
            .lte('desde', d)
            .gte('hasta', d)
            .not('declarado_en', 'is', null)
            .limit(1);
        if (!error && data && data.length > 0) {
            return aPeriodo(data[0]);
        }
    }
    catch { }
    return null;
}
