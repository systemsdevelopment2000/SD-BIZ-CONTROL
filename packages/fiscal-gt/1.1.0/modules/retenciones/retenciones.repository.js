import {empresaActual} from '#fiscal-producto';
import { supabase } from '#fiscal-producto';
import { fechaDesdeAgenteRetencion } from './../libroFiscal/agenteCondiciones.repository.js';
const TABLE = 'sd_gt_ordenes';
const BUCKET = 'sd-fiscal-comprobantes';
export const TIPOS_RETENCION = [
    { key: 'iva', label: 'Retención por IVA' },
    { key: 'islr', label: 'Retención por ISLR' },
    { key: 'municipal', label: 'Retención Municipal' },
];
export function labelRetencionModo(v) {
    return v === 'se_paga_despues' ? 'Se paga después'
        : v === 'completo_reembolso' ? 'Se paga completo y luego se reembolsa'
            : '—';
}
export async function mapProveedores(ids) {
    const unicos = ids ? Array.from(new Set(ids.filter(Boolean))) : [];
    if (ids && unicos.length === 0)
        return new Map();
    const q = supabase.from('sd_gt_proveedores').select('id, razon_social');
    const { data } = unicos.length > 0 ? await q.in('id', unicos) : await q;
    return new Map((data ?? []).map((p) => [p.id, p.razon_social]));
}
export async function listOrdenesPorIds(ids) {
    const unicos = Array.from(new Set(ids.filter(Boolean)));
    if (unicos.length === 0)
        return [];
    const { data, error } = await supabase.from(TABLE).select('*').eq('empresa_id',empresaActual().id).in('id', unicos);
    if (error)
        throw error;
    const pm = await mapProveedores((data ?? []).map((o) => o.proveedor_id));
    return (data ?? []).map((o) => ({
        orden: o,
        proveedorNombre: (o.proveedor_id && pm.get(o.proveedor_id)) || '—',
    }));
}
export const FECHA_PERMISO_RETENCION = '2026-10-01';
export const ESTADOS_NUNCA_RETENCION = ['cancelada', 'desistida_proveedor', 'rechazada'];
export function ordenAplicaRetencion(o, fechaCorte = FECHA_PERMISO_RETENCION, estadosPermitidos) {
    if (ESTADOS_NUNCA_RETENCION.includes(o.estado))
        return false;
    if (estadosPermitidos && estadosPermitidos.length > 0 && !estadosPermitidos.includes(o.estado)) {
        return false;
    }
    const f = (o.oc_emitida_en || o.oc_creada_en || o.created_at || '').slice(0, 10);
    return f >= fechaCorte;
}
export function esperaPagoParaRetener(o) {
    return o.retencion_momento === 'despues_de_pagar' && (o.estado === 'confirmada_metodo' || o.estado === 'oc_aprobada');
}
export function labelRetencionMomento(v) {
    return v === 'antes_de_pagar' ? '🔻 Antes de pagar (Tesorería paga el neto)'
        : v === 'despues_de_pagar' ? '🔺 Después de pagar (Tesorería paga completo)'
            : '';
}
export async function listRetencionesPendientes(estadosPermitidos) {
    const [desdeAgente, { data, error }] = await Promise.all([
        fechaDesdeAgenteRetencion(),
        supabase.from(TABLE).select('*').eq('empresa_id',empresaActual().id)
            .or('comprobante_tipo.eq.factura,factura_recepcion_path.not.is.null')
            .or('retencion_finalizada.is.null,retencion_finalizada.eq.false')
            .not('estado', 'in', `(${ESTADOS_NUNCA_RETENCION.join(',')})`)
            .gte('created_at', '2026-09-25T00:00:00Z')
            .order('created_at', { ascending: true }),
    ]);
    if (error)
        throw error;
    const filtradas = (data ?? []).filter((o) => ordenAplicaRetencion(o, desdeAgente, estadosPermitidos) && !esperaPagoParaRetener(o));
    const pm = await mapProveedores(filtradas.map((o) => o.proveedor_id));
    return filtradas
        .map((o) => ({ orden: o, proveedorNombre: (o.proveedor_id && pm.get(o.proveedor_id)) || '—' }));
}
export async function listRetencionesHechas() {
    const [desdeAgente, { data, error }] = await Promise.all([
        fechaDesdeAgenteRetencion(),
        supabase.from(TABLE).select('*').eq('empresa_id',empresaActual().id)
            .eq('retencion_finalizada', true)
            .gte('created_at', '2026-09-25T00:00:00Z')
            .order('retencion_finalizada_en', { ascending: false }),
    ]);
    if (error)
        throw error;
    const filtradas = (data ?? []).filter((o) => ordenAplicaRetencion(o, desdeAgente));
    const pm = await mapProveedores(filtradas.map((o) => o.proveedor_id));
    return filtradas
        .map((o) => ({ orden: o, proveedorNombre: (o.proveedor_id && pm.get(o.proveedor_id)) || '—' }));
}
export async function contarRetencionesPendientes(estadosPermitidos) {
    const [desdeAgente, { data, error }] = await Promise.all([
        fechaDesdeAgenteRetencion(),
        supabase.from(TABLE)
            .select('id, created_at, oc_creada_en, oc_emitida_en, estado, retencion_momento').eq('empresa_id',empresaActual().id)
            .or('comprobante_tipo.eq.factura,factura_recepcion_path.not.is.null')
            .or('retencion_finalizada.is.null,retencion_finalizada.eq.false')
            .not('estado', 'in', `(${ESTADOS_NUNCA_RETENCION.join(',')})`)
            .gte('created_at', '2026-09-25T00:00:00Z'),
    ]);
    if (error)
        throw error;
    return (data ?? []).filter((o) => ordenAplicaRetencion(o, desdeAgente, estadosPermitidos) && !esperaPagoParaRetener(o)).length;
}
async function subirComprobante(ordenId, tipo, file) {
    const safe = file.name.replace(/[^\w.-]+/g, '_');
    const path = `${ordenId}/retencion_${tipo}_${safe}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
        upsert: true, contentType: file.type || 'application/pdf',
    });
    if (error)
        throw error;
    return { path, nombre: file.name };
}
export async function urlRetencion(path) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
    if (error)
        throw error;
    return data.signedUrl;
}
export async function finalizarRetencion(input) {
    const entries = Object.entries(input.archivos).filter(([, f]) => !!f);
    if (!entries.length && !input.permitirSinArchivo)
        throw new Error('Carga al menos un comprobante de retención (IVA, ISLR o Municipal).');
    for (const [, f] of entries) {
        const file = f;
        if (file.type && file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
            throw new Error('Los comprobantes deben ser PDF o imagen.');
        }
    }
    const patch = {
        retencion_finalizada: true,
        retencion_finalizada_por: input.actor,
        retencion_finalizada_en: new Date().toISOString(),
    };
    for (const [tipo, file] of entries) {
        const { path, nombre } = await subirComprobante(input.orden.id, tipo, file);
        patch[`retencion_${tipo}_path`] = path;
        patch[`retencion_${tipo}_nombre`] = nombre;
    }
    const { data, error } = await supabase.from(TABLE).update(patch).eq('id', input.orden.id).select('id');
    if (error)
        throw error;
    if (!data?.length) {
        throw new Error('No se pudo finalizar la retención: no tienes permiso sobre esta OC o la OC ya no existe. Los comprobantes quedaron subidos; se pueden volver a cargar.');
    }
}
export function comprobantesDeOrden(o) {
    const out = [];
    for (const { key, label } of TIPOS_RETENCION) {
        const path = o[`retencion_${key}_path`];
        const nombre = o[`retencion_${key}_nombre`];
        if (path)
            out.push({ tipo: key, label, path, nombre: nombre || label });
    }
    return out;
}
