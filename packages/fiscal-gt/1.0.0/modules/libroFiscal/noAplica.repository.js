import { supabase } from './../../../../../src/services/gtAdapter.js';
import { tablaDisponible, regimenPorEmpresaDisponible } from './disponibilidad.js';
import { errorRetencion } from './erroresRetencion.js';
import { pFacturaDe } from './retencionFacturas.repository.js';
import { tipoDeGt } from './retencionesFiscal.repository.js';
import { documentosDeBuzon, referenciaBuzon } from './documentosBuzon.repository.js';
const V_POR_ORIGEN = 'retencion_documentos_por_origen';
export const noAplicaDisponible = () => tablaDisponible('retencion_facturas_resumen');
export async function noAplicaPorOrden(ordenIds, origenTipo) {
    const out = new Map();
    if (!ordenIds.length || !(await noAplicaDisponible()))
        return out;
    let q = supabase.from(V_POR_ORIGEN).select('origen_id, decisiones').in('origen_id', ordenIds);
    if (origenTipo)
        q = q.eq('origen_tipo', origenTipo);
    const { data, error } = await q;
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las decisiones de «no aplica».');
    for (const r of (data ?? [])) {
        for (const [clave, decision] of Object.entries(r.decisiones ?? {})) {
            if (decision !== 'no_aplica')
                continue;
            const s = out.get(r.origen_id) ?? new Set();
            s.add(tipoDeGt(clave));
            out.set(r.origen_id, s);
        }
    }
    return out;
}
export async function impuestosQuePractica(claves, fecha, empresaId) {
    if (!(await noAplicaDisponible()))
        return null;
    const porEmpresa = !!empresaId && (await regimenPorEmpresaDisponible());
    const res = await Promise.all(claves.map(async (c) => {
        const args = porEmpresa ? { p_empresa: empresaId, p_impuesto: c, p_fecha: fecha } : { p_impuesto: c, p_fecha: fecha };
        const { data, error } = await supabase.rpc('retencion_empresa_practica', args);
        if (error)
            throw errorRetencion(error, 'No se pudo leer el régimen de la empresa.');
        return data === true ? c : null;
    }));
    return new Set(res.filter((c) => !!c));
}
async function documentoDeOrden(ordenId, origenTipo = 'oc') {
    const { data, error } = await supabase.from(V_POR_ORIGEN).select('documento_id')
        .eq('origen_tipo', origenTipo).eq('origen_id', ordenId).eq('rol', 'practicada').limit(1);
    if (error)
        throw errorRetencion(error, 'No se pudo leer el documento de la compra.');
    return data?.[0]?.documento_id ?? null;
}
export async function marcarNoAplica(n) {
    if (!n.motivoId && !n.motivoTexto?.trim())
        throw new Error('Indica el motivo: por qué no corresponde retener.');
    const claves = [...new Set(n.impuestoClaves ?? [n.impuestoClave])];
    if (!claves.length)
        throw new Error('Elige al menos un impuesto pendiente.');
    const origenTipo = n.origenTipo ?? 'oc';
    let documentoId = n.buzon
        ? (await documentosDeBuzon([n.buzon.id])).get(n.buzon.id)?.documentoId ?? null
        : await documentoDeOrden(n.ordenId, origenTipo);
    if (!documentoId) {
        const { data, error } = await supabase.rpc('retencion_factura_registrar', {
            p_factura: {
                ...pFacturaDe({
                    direccion: 'practicada', docKind: n.buzon ? 'manual' : origenTipo, docId: n.ordenId,
                    contraparteId: n.proveedorId, contraparteNombre: n.proveedorNombre,
                    moneda: n.moneda, facturaTotal: n.total, actor: n.actor, actorName: n.actorName,
                    empresaId: n.buzon?.empresaId ?? n.empresaId,
                    facturaFecha: n.fechaDocumento?.slice(0, 10) || undefined,
                    ...(n.buzon ? {
                        contraparteRif: n.buzon.proveedorRif, facturaNro: n.buzon.facturaNumero,
                        facturaControl: n.buzon.facturaControl, facturaFecha: n.buzon.facturaFecha,
                        tasa: n.buzon.tasa, nota: referenciaBuzon(n.buzon.id),
                    } : {}),
                }),
                solo_documento: true,
            },
            p_lineas: [],
        });
        if (error)
            throw errorRetencion(error, 'No se pudo registrar el documento de la compra.');
        documentoId = String(data?.factura?.id ?? '') || null;
        if (!documentoId)
            throw new Error('La base no devolvió el documento registrado.');
    }
    const decisiones = claves.map((clave) => ({
        documento_id: documentoId, impuesto_clave: clave, decision: 'no_aplica',
        motivo_id: n.motivoId, motivo_texto: n.motivoId ? null : n.motivoTexto?.trim() || null,
        detalle: n.detalle?.trim() || null, actualizado_por: n.actor,
    }));
    const { data: guardadas, error } = await supabase.from('retencion_decisiones')
        .insert(decisiones.length === 1 ? decisiones[0] : decisiones).select('id');
    if (error) {
        if (error.code === '23505')
            throw new Error('Ese impuesto ya tiene una decisión en esta compra.');
        throw errorRetencion(error, 'No se pudo guardar el «no aplica».');
    }
    if (guardadas?.length !== claves.length)
        throw new Error('No se confirmó el guardado de «no aplica». Revisa tus permisos y vuelve a consultar la factura.');
    return documentoId;
}
