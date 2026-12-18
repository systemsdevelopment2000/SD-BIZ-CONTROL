import { supabase } from '#fiscal-producto';
import { borrarArchivosDeMinuta, subirAdjunto } from './minutaAdjuntos.repository.js';
import { componerBusq, hoyVE, numeroMinuta } from './minutaModelo.js';
import { borradorDesdeMinuta } from './minutaBorrador.js';
const TABLE = 'minutas';
const textoONull = (s) => {
    const t = (s ?? '').trim();
    return t ? t : null;
};
const recortar = (s) => (s ?? '').trim();
const campoVacio = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
const filaVacia = (campos) => campos.every(campoVacio);
export function filasAGuardar(b) {
    return {
        estado: b.estado,
        fecha: b.fecha,
        lugar: textoONull(b.lugar),
        hora_inicio: textoONull(b.hora_inicio),
        objetivo: textoONull(b.objetivo),
        orden_dia: b.orden_dia.map((s) => s.trim()).filter(Boolean),
        participantes: b.participantes
            .filter((p) => !filaVacia([p.nombre, p.cargo]))
            .map((p) => ({ ...p, nombre: recortar(p.nombre), cargo: recortar(p.cargo) })),
        acuerdos: b.acuerdos
            .filter((a) => !filaVacia([a.responsable, a.actividad, a.fecha_compromiso]))
            .map((a) => ({ ...a, responsable: recortar(a.responsable), actividad: recortar(a.actividad) })),
        otros_asuntos: textoONull(b.otros_asuntos),
        proxima_fecha: b.proxima_fecha || null,
        proximos_puntos: b.proximos_puntos.map((s) => s.trim()).filter(Boolean),
        avances: b.avances
            .filter((a) => !filaVacia([
            a.actividad, a.responsable, a.fecha_programada, a.revision_fecha,
            a.pct_inicial, a.revision_final, a.pct_avance,
        ]))
            .map((a) => ({
            ...a,
            actividad: recortar(a.actividad),
            responsable: recortar(a.responsable),
            revision_final: recortar(a.revision_final),
        })),
        observaciones: textoONull(b.observaciones),
        anexar_adjuntos_pdf: b.anexar_adjuntos_pdf,
        busq: componerBusq(b),
    };
}
export async function listMinutas() {
    const { data, error } = await supabase
        .from(TABLE).select('*, minuta_adjuntos(count)')
        .order('fecha', { ascending: false }).order('numero', { ascending: false });
    if (error)
        throw error;
    return (data ?? []).map((fila) => {
        const { minuta_adjuntos, ...minuta } = fila;
        return { ...minuta, tiene_adjuntos: (minuta_adjuntos?.[0]?.count ?? 0) > 0 };
    });
}
export async function getMinuta(id) {
    const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
    if (error)
        throw error;
    return (data ?? null);
}
async function proximoNumero(anio) {
    const { data, error } = await supabase.rpc('next_correlativo', { p_clave: `minuta-${anio}` });
    if (error)
        throw error;
    const n = Number(data);
    if (!Number.isInteger(n) || n <= 0) {
        throw new Error('El correlativo de minutas devolvió un valor inválido.');
    }
    return numeroMinuta(anio, n);
}
export async function crearMinuta(b, actor) {
    const anio = Number((b.fecha || '').slice(0, 4)) || Number(hoyVE().slice(0, 4));
    const numero = await proximoNumero(anio);
    const { data, error } = await supabase
        .from(TABLE)
        .insert({ ...filasAGuardar(b), numero, creada_por: actor })
        .select('*').single();
    if (error)
        throw error;
    return data;
}
export async function crearMinutaCargada(d, archivos, actor) {
    if (!archivos.length)
        throw new Error('Adjunta el documento de la minuta.');
    const b = {
        ...borradorDesdeMinuta(null),
        fecha: d.fecha,
        objetivo: d.objetivo,
        lugar: d.lugar ?? '',
        observaciones: d.observaciones ?? '',
        participantes: d.participantes.map((nombre) => ({ personal_id: null, nombre, cargo: '' })),
        orden_dia: [], acuerdos: [], avances: [], proximos_puntos: [],
        estado: 'finalizada',
    };
    const anio = Number((d.fecha || '').slice(0, 4)) || Number(hoyVE().slice(0, 4));
    const numero = (d.numero ?? '').trim().toUpperCase() || await proximoNumero(anio);
    const { data, error } = await supabase
        .from(TABLE)
        .insert({ ...filasAGuardar(b), numero, origen: 'cargada', creada_por: actor })
        .select('*').single();
    if (error) {
        if (error.code === '23505')
            throw new Error(`Ya existe una minuta con el número ${numero}.`);
        throw error;
    }
    const m = data;
    try {
        for (const f of archivos)
            await subirAdjunto(m.id, f, actor);
    }
    catch (e) {
        await borrarMinuta(m.id).catch(() => { });
        throw e;
    }
    return m;
}
export async function actualizarMinuta(id, b, actor) {
    const { data, error } = await supabase
        .from(TABLE)
        .update({ ...filasAGuardar(b), modificada_por: actor, modificada_en: new Date().toISOString() })
        .eq('id', id)
        .select('*').single();
    if (error)
        throw error;
    return data;
}
export async function borrarMinuta(id) {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error)
        throw error;
    await borrarArchivosDeMinuta(id);
}
