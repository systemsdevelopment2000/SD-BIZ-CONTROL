import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { columnaDisponible, multiEmpresaDisponible, tablaDisponible } from './disponibilidad.js';
import { configDeFecha } from './parametros.repository.js';
import { aRetencion, tipoDeGt } from './retencionesFiscal.repository.js';
import { aFacturaCabecera, pLineaDe, } from './retencionFacturas.repository.js';
import { CONFIG_RETENCION_DEFECTO } from './retencionesCalculo.js';
const V_RESUMEN = 'retencion_facturas_resumen';
export const r10Disponible = () => tablaDisponible(V_RESUMEN);
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export function aFacturaResumen(r) {
    const retenido = {};
    for (const [k, v] of Object.entries(r.retenido ?? {})) {
        retenido[k] = { lineas: Number(v.lineas ?? 0), monto: Number(v.monto ?? 0), montoBs: num(v.monto_bs), estados: Array.isArray(v.estados) ? v.estados : [] };
    }
    return {
        documentoId: String(r.documento_id), direccion: r.rol === 'practicada' ? 'practicada' : 'recibida',
        tipoDocumento: String(r.tipo_documento ?? 'factura'),
        facturaAfectadaNro: texto(r.factura_afectada_nro),
        facturaNro: texto(r.factura_nro), facturaControl: texto(r.factura_control), facturaFecha: texto(r.factura_fecha),
        facturaTotal: num(r.factura_total), exento: num(r.exento), ivaMonto: num(r.iva_monto), moneda: String(r.moneda ?? 'Bs'), tasa: num(r.tasa),
        proveedorId: texto(r.proveedor_id), rif: texto(r.rif), razonSocial: texto(r.razon_social),
        docKind: r.orden_id ? 'oc' : r.compra_directa_id ? 'compra_directa' : r.servicio_directo_id ? 'servicio_directo' : 'manual',
        docId: texto(r.orden_id ?? r.compra_directa_id ?? r.servicio_directo_id), empresaId: texto(r.empresa_id), createdAt: String(r.created_at ?? ''),
        retenido, decisiones: r.decisiones ?? {},
        pendientes: Array.isArray(r.pendientes) ? r.pendientes : [], retenible: r.retenible === true,
    };
}
export const pendientesComoTipos = (f) => f.pendientes.map((k) => tipoDeGt(k));
export const textoBusqueda = (t) => t.trim().toLowerCase().replace(/[%_]/g, '');
export async function listFacturasResumen(f = {}) {
    let q = supabase.from(V_RESUMEN).select('*');
    if (f.soloRetenibles)
        q = q.eq('retenible', true);
    if (f.proveedorId)
        q = q.eq('proveedor_id', f.proveedorId);
    if (f.empresaId && (await columnaDisponible(V_RESUMEN, 'empresa_id').catch(() => false))) {
        q = q.eq('empresa_id', f.empresaId);
    }
    const t = textoBusqueda(f.texto ?? '');
    if (t)
        q = q.ilike('buscar', `%${t}%`);
    if (f.desde)
        q = q.gte('factura_fecha', f.desde);
    if (f.hasta)
        q = q.lte('factura_fecha', f.hasta);
    const { data, error } = await q.order('factura_fecha', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(f.limite ?? 50);
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las facturas registradas.');
    return (data ?? []).map((r) => aFacturaResumen(r));
}
export const buscarFacturasRetenibles = (texto, proveedorId, empresaId) => listFacturasResumen({ texto, proveedorId, empresaId, soloRetenibles: true, limite: 15 });
export async function retenerDespues(doc, lineas, opciones = {}) {
    if (!lineas.length)
        throw new Error('Agrega al menos una línea de impuesto para retener.');
    const fecha = (doc.facturaFecha ?? '').slice(0, 10);
    const vigente = await configDeFecha({ ...CONFIG_RETENCION_DEFECTO, valorUt: opciones.valorUt ?? 0 }, fecha, lineas.map((l) => l.tipo));
    const { data, error } = await supabase.rpc('retencion_lineas_registrar', {
        p_documento_id: doc.documentoId,
        p_lineas: lineas.map((l) => ({ ...pLineaDe(l), valor_ut: Number(vigente.valorUt) > 0 ? Number(vigente.valorUt) : null })),
        p_periodo: opciones.periodo ?? null,
        p_actor_name: opciones.actorName ?? null,
    });
    if (error)
        throw errorRetencion(error, 'No se pudo registrar la retención.');
    const res = (data ?? {});
    if (!res.factura)
        throw new Error('La base no devolvió la factura.');
    return { factura: aFacturaCabecera({ ...res.factura, retenciones: res.lineas ?? [] }), lineas: (res.lineas ?? []).map((l) => aRetencion(l)) };
}
export function aNoAplica(r) {
    const d = r.retencion_documentos ?? {};
    const m = r.retencion_motivos_no_aplica ?? {};
    return {
        id: String(r.id), documentoId: String(r.documento_id), impuestoClave: String(r.impuesto_clave ?? ''),
        motivo: texto(r.motivo_texto) ?? texto(m.texto) ?? 'Sin motivo', detalle: texto(r.detalle),
        quien: texto(r.actualizado_por), cuando: String(r.actualizado_en ?? r.created_at ?? ''),
        facturaNro: texto(d.factura_nro), facturaFecha: texto(d.factura_fecha), razonSocial: texto(d.razon_social), rif: texto(d.rif),
        docKind: d.orden_id ? 'oc' : d.compra_directa_id ? 'compra_directa' : d.servicio_directo_id ? 'servicio_directo' : 'manual',
        docId: texto(d.orden_id ?? d.compra_directa_id ?? d.servicio_directo_id),
    };
}
export async function listNoAplica(f = {}) {
    const conEmpresa = Boolean(f.empresaId) && (await multiEmpresaDisponible().catch(() => false));
    let q = supabase.from('retencion_decisiones')
        .select(`*, ${conEmpresa ? 'retencion_documentos!inner' : 'retencion_documentos'}(factura_nro, factura_fecha, razon_social, rif, orden_id, compra_directa_id, servicio_directo_id${conEmpresa ? ', empresa_id' : ''}), retencion_motivos_no_aplica(texto)`)
        .eq('decision', 'no_aplica');
    if (conEmpresa && f.empresaId)
        q = q.eq('retencion_documentos.empresa_id', f.empresaId);
    if (f.desde)
        q = q.gte('created_at', `${f.desde}T00:00:00`);
    if (f.hasta)
        q = q.lte('created_at', `${f.hasta}T23:59:59`);
    const { data, error } = await q.order('created_at', { ascending: false }).limit(500);
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las decisiones de «no aplica».');
    return (data ?? []).map((r) => aNoAplica(r));
}
