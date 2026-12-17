import { supabase } from './../../../../../src/services/gtAdapter.js';
import { normalizarRif } from './../../shared/lib/rif.js';
import { faltaEnTipoDocumentoRetencion } from './facturaDocumento.js';
import { aRetencion, rolAGt, sujetoAGt, tipoAGt, } from './retencionesFiscal.repository.js';
import { errorRetencion } from './erroresRetencion.js';
import { configDeFecha } from './parametros.repository.js';
import { CONFIG_RETENCION_DEFECTO } from './retencionesCalculo.js';
const T_DOCUMENTOS = 'retencion_documentos';
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const texto = (v) => (v == null || v === '' ? null : String(v));
const utValida = (v) => (Number(v) > 0 ? Number(v) : null);
export function pFacturaDe(f) {
    const tipoDocumento = f.tipoDocumento ?? 'factura';
    const esNota = tipoDocumento !== 'factura';
    return {
        rol: rolAGt(f.direccion),
        tipo_documento: tipoDocumento,
        documento_afectado_id: esNota ? f.documentoAfectadoId ?? null : null,
        factura_afectada_nro: esNota ? f.facturaAfectadaNro?.trim() || null : null,
        proveedor_id: f.direccion === 'practicada' ? f.contraparteId ?? null : null,
        rif: f.contraparteRif ? normalizarRif(f.contraparteRif) : null,
        razon_social: f.contraparteNombre?.trim() || null,
        sujeto: sujetoAGt(f.contraparteSujeto),
        factura_nro: f.facturaNro?.trim() || null,
        factura_control: f.facturaControl?.trim() || null,
        factura_fecha: f.facturaFecha || null,
        factura_total: f.facturaTotal ?? null,
        exento: f.exento ?? null,
        iva_alicuota: f.ivaAlicuota ?? null,
        iva_monto: f.ivaMonto ?? null,
        moneda: f.moneda || 'Bs',
        tasa: f.tasa ?? null,
        doc_kind: f.docKind,
        doc_id: f.docKind === 'manual' ? null : f.docId ?? null,
        operacion: f.operacion ?? null,
        concepto: f.concepto?.trim() || null,
        nota: f.nota?.trim() || null,
        periodo: f.periodo || null,
        actor: f.actor,
        actor_name: f.actorName ?? null,
        ...(f.adjuntoId && f.docKind !== 'manual' ? { adjunto_id: f.adjuntoId } : {}),
        ...(f.empresaId ? { empresa_id: f.empresaId } : {}),
    };
}
export function pLineaDe(l) {
    return {
        tipo: tipoAGt(l.tipo),
        base: r2(n(l.base)),
        porcentaje: n(l.porcentaje),
        monto: r2(n(l.monto)),
        sustraendo: l.sustraendo ?? null,
        base_bs: l.baseBs ?? null,
        monto_bs: l.montoBs ?? null,
        iva_alicuota: l.ivaAlicuota ?? null,
        iva_monto: l.ivaMonto ?? null,
        impuesto_causado: l.impuestoCausado ?? l.ivaMonto ?? null,
        monto_sin_derecho_credito_iva: l.sinDerechoCreditoIva ?? null,
        fecha_entrega: l.fechaEntrega ?? null,
        moneda: l.moneda ?? null,
        tasa: l.tasa ?? null,
        motivo: l.motivo?.trim() || null,
        concepto_codigo: l.conceptoCodigo ?? null,
        concepto: l.conceptoNombre?.trim() || null,
        municipio: l.municipio?.trim() || null,
        descripcion: l.descripcion?.trim() || null,
        comprobante_nro: l.comprobanteNro?.trim() || null,
        comprobante_periodo: l.comprobantePeriodo ?? null,
        quincena: l.quincena ?? null,
        fecha: l.fecha ?? null,
        ...(utValida(l.valorUt) != null ? { valor_ut: utValida(l.valorUt) } : {}),
        ...(l.regla ? { regla_id: l.regla.regla_id, foto: l.regla.foto } : {}),
    };
}
export function aFacturaCabecera(r) {
    return {
        id: String(r.id),
        direccion: r.rol === 'practicada' ? 'practicada' : 'recibida',
        tipoDocumento: r.tipo_documento === 'nota_debito' || r.tipo_documento === 'nota_credito' ? r.tipo_documento : 'factura',
        documentoAfectadoId: texto(r.documento_afectado_id),
        facturaAfectadaNro: texto(r.factura_afectada_nro),
        docKind: r.orden_id ? 'oc' : r.compra_directa_id ? 'compra_directa' : r.servicio_directo_id ? 'servicio_directo' : 'manual',
        docId: texto(r.orden_id ?? r.compra_directa_id ?? r.servicio_directo_id),
        contraparteRif: texto(r.rif),
        contraparteNombre: texto(r.razon_social),
        facturaNro: texto(r.factura_nro),
        facturaFecha: texto(r.factura_fecha),
        facturaTotal: r.factura_total == null ? null : n(r.factura_total),
        moneda: String(r.moneda ?? 'Bs'),
        periodo: periodoDeLineas(r.retenciones) ?? texto(r.periodo ?? r.comprobante_periodo),
        nota: texto(r.nota),
        empresaId: texto(r.empresa_id),
        createdAt: String(r.created_at ?? ''),
    };
}
function periodoDeLineas(lineas) {
    if (!Array.isArray(lineas))
        return null;
    const l = lineas.find((x) => x && x.comprobante_periodo);
    return l ? texto(l.comprobante_periodo) : null;
}
function errorLegibleFactura(e) {
    return errorRetencion(e, 'No se pudo registrar la factura.');
}
export async function registrarFactura(factura, lineas) {
    if (!lineas.length)
        throw new Error('La factura necesita al menos una línea de impuesto.');
    const faltaTipo = faltaEnTipoDocumentoRetencion(factura.tipoDocumento);
    if (faltaTipo)
        throw new Error(faltaTipo);
    const vigente = await configDeFecha({ ...CONFIG_RETENCION_DEFECTO, valorUt: factura.valorUt ?? 0 }, (factura.facturaFecha ?? '').slice(0, 10), lineas.map((l) => l.tipo));
    const { data, error } = await supabase.rpc('retencion_factura_registrar', {
        p_factura: pFacturaDe(factura),
        p_lineas: lineas.map((l) => ({ ...pLineaDe(l), valor_ut: utValida(vigente.valorUt) })),
    });
    if (error)
        throw errorLegibleFactura(error);
    const res = (data ?? {});
    if (!res.factura)
        throw new Error('La base no devolvió la factura registrada.');
    return {
        factura: aFacturaCabecera({ ...res.factura, retenciones: res.lineas ?? [] }),
        lineas: (res.lineas ?? []).map((l) => aRetencion(l)),
    };
}
export async function listFacturas(f = {}) {
    let q = supabase.from(T_DOCUMENTOS).select(f.periodo ? '*, retenciones!inner(*)' : '*, retenciones(*)')
        .order('factura_fecha', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });
    if (f.direccion)
        q = q.eq('rol', rolAGt(f.direccion));
    if (f.periodo)
        q = q.eq('retenciones.comprobante_periodo', f.periodo);
    if (f.desde)
        q = q.gte('factura_fecha', f.desde);
    if (f.hasta)
        q = q.lte('factura_fecha', f.hasta);
    if (f.docId)
        q = q.or(`orden_id.eq.${f.docId},compra_directa_id.eq.${f.docId},servicio_directo_id.eq.${f.docId}`);
    if (f.empresaId)
        q = q.eq('empresa_id', f.empresaId);
    const { data, error } = await q;
    if (error)
        throw error;
    return (data ?? []).map((row) => {
        const r = row;
        const lineas = r.retenciones ?? [];
        return { factura: aFacturaCabecera(r), lineas: lineas.map((l) => aRetencion(l)) };
    });
}
export async function actualizarFactura(id, cambios) {
    const patch = {};
    if ('contraparteRif' in cambios)
        patch.rif = cambios.contraparteRif ? normalizarRif(cambios.contraparteRif) : null;
    if ('contraparteNombre' in cambios)
        patch.razon_social = cambios.contraparteNombre?.trim() || null;
    if ('facturaNro' in cambios)
        patch.factura_nro = cambios.facturaNro?.trim() || null;
    if ('facturaControl' in cambios)
        patch.factura_control = cambios.facturaControl?.trim() || null;
    if ('facturaFecha' in cambios)
        patch.factura_fecha = cambios.facturaFecha || null;
    if ('facturaTotal' in cambios)
        patch.factura_total = cambios.facturaTotal ?? null;
    if ('nota' in cambios)
        patch.nota = cambios.nota?.trim() || null;
    const { data, error } = await supabase.from(T_DOCUMENTOS).update(patch).eq('id', id).select('id');
    if (error)
        throw errorLegibleFactura(error);
    if (!data?.length)
        throw new Error('No se guardó el cambio de la factura: sin permiso, o la factura ya no existe.');
}
export async function borrarFacturaLibre(id) {
    const { data, error } = await supabase.from(T_DOCUMENTOS).delete().eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo borrar la factura.');
    if (!data?.length)
        throw new Error('No se borró la factura: sin permiso de Retenciones, o ya no existe.');
}
