import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
const T_PUENTE = 'retencion_documento_origenes';
const V_ESTADO = 'origen_facturas_adjuntos_estado';
const V_POR_ORIGEN = 'retencion_documentos_por_origen';
const V_SIN_FACTURA = 'origenes_sin_factura';
export const COLUMNA_ORIGEN = {
    oc: 'orden_id', compra_directa: 'compra_directa_id', servicio_directo: 'servicio_directo_id',
};
export const NOMBRE_ORIGEN = { oc: 'Orden de compra', compra_directa: 'Compra directa', servicio_directo: 'Servicio directo' };
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
export function aFacturaDeOrigen(r) {
    return {
        adjuntoId: String(r.adjunto_id), modulo: r.modulo ?? 'orden_factura',
        origen: { tipo: r.origen_tipo ?? 'oc', id: String(r.origen_id ?? '') },
        bucket: String(r.bucket ?? ''), path: String(r.path ?? ''), nombre: String(r.nombre ?? '') || 'factura',
        contentType: texto(r.content_type), subidoPor: texto(r.subido_por), subidoEn: String(r.subido_en ?? ''),
        registrado: r.registrado === true, documentos: Array.isArray(r.documentos) ? r.documentos : [],
        esFactura: r.modulo === 'orden_factura' ? true : (typeof r.es_factura === 'boolean' ? r.es_factura : null),
    };
}
export function semillaDeFacturaOrigen(f, datosOrigen) {
    return {
        direccion: 'practicada',
        docKind: f.origen.tipo,
        docId: f.origen.id,
        adjuntoId: f.adjuntoId,
        adjunto: { nombre: f.nombre, bucket: f.bucket, path: f.path },
        ...(datosOrigen ?? {}),
    };
}
export async function cargarSemillaDeFacturaOrigen(f) {
    const base = semillaDeFacturaOrigen(f);
    if (!f.origen.id)
        return base;
    try {
        if (f.origen.tipo === 'oc') {
            const { data: o } = await supabase
                .from('ordenes')
                .select('proveedor_id, total_moneda, total, iva_monto, igtf_monto')
                .eq('id', f.origen.id)
                .maybeSingle();
            if (!o)
                return base;
            const provId = texto(o.proveedor_id);
            let nombre = null;
            let rif = null;
            if (provId) {
                const { data: p } = await supabase.from('sd_gt_proveedores').select('razon_social, rif').eq('id', provId).maybeSingle();
                nombre = texto(p?.razon_social);
                rif = texto(p?.rif);
            }
            const total = Number(o.total) || 0;
            const iva = Number(o.iva_monto) || 0;
            const igtf = Number(o.igtf_monto) || 0;
            return semillaDeFacturaOrigen(f, {
                contraparteId: provId,
                contraparteNombre: nombre,
                contraparteRif: rif,
                moneda: o.total_moneda === 'Bs' ? 'Bs' : 'USD',
                facturaTotal: total,
                baseImponible: Math.max(0, total - iva - igtf),
                iva,
            });
        }
        const tabla = f.origen.tipo === 'compra_directa' ? 'compras_directas' : 'servicios_directos';
        const { data: d } = await supabase
            .from(tabla)
            .select('proveedor_id, proveedor_nombre, moneda, gasto')
            .eq('id', f.origen.id)
            .maybeSingle();
        if (!d)
            return base;
        const provId = texto(d.proveedor_id);
        let nombre = texto(d.proveedor_nombre);
        let rif = null;
        if (provId) {
            const { data: p } = await supabase.from('sd_gt_proveedores').select('razon_social, rif').eq('id', provId).maybeSingle();
            nombre = nombre ?? texto(p?.razon_social);
            rif = texto(p?.rif);
        }
        const total = Number(d.gasto) || 0;
        return semillaDeFacturaOrigen(f, {
            contraparteId: provId,
            contraparteNombre: nombre,
            contraparteRif: rif,
            moneda: d.moneda === 'Bs' ? 'Bs' : 'USD',
            facturaTotal: total > 0 ? total : null,
            baseImponible: total > 0 ? total : null,
        });
    }
    catch {
        return base;
    }
}
export async function facturasPorRegistrar(origenIds) {
    if (origenIds && !origenIds.length)
        return [];
    let q = supabase.from(V_ESTADO).select('*').eq('registrado', false);
    if (origenIds)
        q = q.in('origen_id', origenIds);
    const { data, error } = await q.order('subido_en');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las facturas por registrar.');
    return (data ?? []).map((r) => aFacturaDeOrigen(r));
}
export function porOrigen(fs) {
    const m = new Map();
    for (const f of fs)
        m.set(f.origen.id, [...(m.get(f.origen.id) ?? []), f]);
    return m;
}
export async function urlFacturaDeOrigen(f) {
    const { data, error } = await supabase.storage.from(f.bucket).createSignedUrl(f.path, 60 * 10);
    if (error)
        throw new Error(`No se pudo abrir el archivo: ${error.message}`);
    return data.signedUrl;
}
import { fechaDesdeAgenteRetencion } from './agenteCondiciones.repository.js';
export const FECHA_PERMISO_RETENCION = '2026-10-01';
export async function origenesSinFactura() {
    const [desdeAgente, { data, error }] = await Promise.all([
        fechaDesdeAgenteRetencion(),
        supabase.from(V_SIN_FACTURA).select('*').order('desde', { ascending: true, nullsFirst: false }),
    ]);
    if (error)
        throw errorRetencion(error, 'No se pudo leer qué recepciones están sin factura.');
    return (data ?? [])
        .map((r) => {
        const x = r;
        return { origen: { tipo: x.origen_tipo, id: String(x.origen_id) }, codigo: texto(x.codigo), desde: texto(x.desde) };
    })
        .filter((o) => {
        const d = (o.desde ?? '').slice(0, 10);
        return !d || d >= desdeAgente;
    });
}
export function aDocumentoDeOrigen(r) {
    return {
        enlaceId: String(r.enlace_id), origen: { tipo: r.origen_tipo ?? 'oc', id: String(r.origen_id ?? '') },
        adjuntoId: texto(r.adjunto_id), documentoId: String(r.documento_id),
        facturaNro: texto(r.factura_nro), facturaControl: texto(r.factura_control), facturaFecha: texto(r.factura_fecha),
        proveedorId: texto(r.proveedor_id), razonSocial: texto(r.razon_social), libre: r.libre === true,
    };
}
export async function origenesDeDocumento(documentoId) {
    const { data, error } = await supabase.from(V_POR_ORIGEN).select('*').eq('documento_id', documentoId);
    if (error)
        throw errorRetencion(error, 'No se pudo leer qué órdenes cubre la factura.');
    return (data ?? []).map((r) => aDocumentoDeOrigen(r));
}
export async function origenesDelProveedor(proveedorId, limite = 60) {
    const [desdeAgente, oc, cd, sd] = await Promise.all([
        fechaDesdeAgenteRetencion(),
        supabase.from('ordenes').select('id, oc_codigo, codigo, created_at')
            .eq('proveedor_id', proveedorId)
            .gte('created_at', '2026-09-25T00:00:00Z')
            .order('created_at', { ascending: false }).limit(limite),
        supabase.from('compras_directas').select('id, codigo, created_at').eq('proveedor_id', proveedorId).order('created_at', { ascending: false }).limit(limite),
        supabase.from('servicios_directos').select('id, codigo, created_at').eq('proveedor_id', proveedorId).order('created_at', { ascending: false }).limit(limite),
    ]);
    const error = oc.error ?? cd.error ?? sd.error;
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las órdenes del proveedor.');
    const fila = (tipo) => (r) => ({
        origen: { tipo, id: String(r.id) }, codigo: texto(r.oc_codigo ?? r.codigo), fecha: texto(r.created_at),
    });
    return [
        ...(oc.data ?? []).filter((r) => String(r.created_at ?? '').slice(0, 10) >= desdeAgente).map(fila('oc')),
        ...(cd.data ?? []).map(fila('compra_directa')),
        ...(sd.data ?? []).map(fila('servicio_directo')),
    ].sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
}
export async function cubrirOrigen(documentoId, origen) {
    const { data, error } = await supabase.from(T_PUENTE).insert({ documento_id: documentoId, [COLUMNA_ORIGEN[origen.tipo]]: origen.id }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo enlazar la factura con la orden.');
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se enlazó: sin permiso de Retenciones o Tesorería.');
    return id;
}
export async function dejarDeCubrir(enlace, principal, origen) {
    if (enlace.adjuntoId)
        throw new Error('Ese enlace salió del archivo de factura: no se quita.');
    if (principal && principal.tipo === origen.tipo && principal.id === origen.id)
        throw new Error('Es la orden principal de la factura: no se quita.');
    const { data, error } = await supabase.from(T_PUENTE).delete().eq('id', enlace.enlaceId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo quitar el enlace.');
    if (!data?.length)
        throw new Error('No se quitó el enlace: sin permiso de Retenciones o Tesorería, o ya no existe.');
}
export async function cargarDatosDirectosPorIds(facturas) {
    const map = new Map();
    const cdIds = Array.from(new Set(facturas.filter((f) => f.origen.tipo === 'compra_directa').map((f) => f.origen.id)));
    const sdIds = Array.from(new Set(facturas.filter((f) => f.origen.tipo === 'servicio_directo').map((f) => f.origen.id)));
    const [cdRes, sdRes] = await Promise.all([
        cdIds.length > 0
            ? supabase.from('compras_directas').select('id, codigo, proveedor_id, proveedor_nombre, moneda, gasto').in('id', cdIds)
            : Promise.resolve({ data: [] }),
        sdIds.length > 0
            ? supabase.from('servicios_directos').select('id, codigo, proveedor_id, proveedor_nombre, moneda, gasto').in('id', sdIds)
            : Promise.resolve({ data: [] }),
    ]);
    for (const r of (cdRes.data ?? [])) {
        map.set(String(r.id), {
            id: String(r.id),
            codigo: String(r.codigo || 'CD'),
            proveedorId: texto(r.proveedor_id),
            proveedorNombre: texto(r.proveedor_nombre) || 'Proveedor compra directa',
            moneda: r.moneda === 'Bs' ? 'Bs' : 'USD',
            total: Number(r.gasto) || 0,
        });
    }
    for (const r of (sdRes.data ?? [])) {
        map.set(String(r.id), {
            id: String(r.id),
            codigo: String(r.codigo || 'SD'),
            proveedorId: texto(r.proveedor_id),
            proveedorNombre: texto(r.proveedor_nombre) || 'Proveedor servicio directo',
            moneda: r.moneda === 'Bs' ? 'Bs' : 'USD',
            total: Number(r.gasto) || 0,
        });
    }
    return map;
}
