import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { puedePracticar } from './../libroFiscal/retencionesCalculo.js';
import { NOMBRE_ORIGEN } from './../libroFiscal/documentosOrigen.repository.js';
import { rotuloNumeroFactura, rotuloTipoDocumento } from './facturasBuzon.repository.js';
import { ESTADOS_NUNCA_RETENCION } from './retenciones.repository.js';
import { esEmpresaGt } from './empresaActual.js';
import { resolverSoporteFisicoClave } from './soporteFisico.repository.js';
export const IMPUESTOS_PENDIENTES = [
    { key: 'iva', label: 'IVA' },
    { key: 'islr', label: 'ISLR' },
    { key: 'municipal', label: 'ISAE' },
];
export function tipoAGt(k) {
    return k;
}
export function filtrarActivos(impuestos, activos) {
    if (!activos)
        return impuestos;
    return impuestos.filter((k) => activos.has(tipoAGt(k)));
}
export function impuestosPendientesDeOrden(o, reg, practica = null, config, activos = null) {
    const ya = reg.get(o.id);
    const out = [];
    const retiene = (k) => {
        if (k === 'iva') {
            if (!config || config.esContribuyenteEspecial !== true || config.esAgenteRetencionIva !== true)
                return false;
        }
        return (practica ? practica.has(k) : (config ? puedePracticar(k, config) : false));
    };
    if (retiene('iva') && !o.retencion_iva_path && !ya?.has('iva'))
        out.push('iva');
    if (retiene('islr') && !o.retencion_islr_path && !ya?.has('islr'))
        out.push('islr');
    if (retiene('municipal') && !o.retencion_municipal_path && !ya?.has('municipal'))
        out.push('municipal');
    return filtrarActivos(out, activos);
}
export function impuestosAplicablesBuzon(practica, config, activos) {
    const out = [];
    const retiene = (k) => {
        if (k === 'iva') {
            if (!config || config.esContribuyenteEspecial !== true || config.esAgenteRetencionIva !== true)
                return false;
        }
        return (practica ? practica.has(k) : (config ? puedePracticar(k, config) : false));
    };
    if (retiene('iva'))
        out.push('iva');
    if (retiene('islr'))
        out.push('islr');
    if (retiene('municipal'))
        out.push('municipal');
    return filtrarActivos(out, activos ?? null);
}
export function construirColaPorHacer({ empresaId, esGt, facturasBuzon, facturasCompras, pendientesOrdenes, todasOrdenes, directosExtra, soportesFisicos, registradas, practica, configFiscal, impuestosActivos, }) {
    const items = [];
    const idEmpresaActual = empresaId ?? (esGt ? empresaPrincipal().id : '');
    const impsBuzon = impuestosAplicablesBuzon(practica, configFiscal, impuestosActivos);
    for (const b of facturasBuzon) {
        if (b.estatus !== 'recibida' && b.estatus !== 'en_revision')
            continue;
        const empBuzon = b.empresaId || empresaPrincipal().id;
        if (esGt) {
            if (empBuzon !== empresaPrincipal().id && !esEmpresaGt({ id: empBuzon }))
                continue;
        }
        else {
            if (empBuzon !== idEmpresaActual)
                continue;
        }
        if (!b.adjuntos || b.adjuntos.length === 0)
            continue;
        const soporte = resolverSoporteFisicoClave(`buzon-${b.id}`, null, soportesFisicos);
        const pendientesBuzon = impsBuzon.filter((k) => !registradas.get(`buzon-${b.id}`)?.has(k));
        if (!pendientesBuzon.length && registradas.get(`buzon-${b.id}`)?.size)
            continue;
        items.push({
            id: `buzon-${b.id}`,
            origen: 'buzon',
            empresaId: b.empresaId,
            empresaNombre: b.empresaNombre,
            codigo: rotuloNumeroFactura(b.facturaNumero),
            tipoDocumento: rotuloTipoDocumento(b.tipoDocumento),
            proveedorNombre: b.proveedorNombre || 'Proveedor por definir',
            proveedorRif: b.proveedorRif || null,
            fecha: b.facturaFecha || b.createdAt.slice(0, 10),
            moneda: b.moneda,
            total: b.montoTotal,
            ivaMonto: null,
            baseImponible: b.montoTotal,
            archivoNombre: b.adjuntos[0]?.nombre || b.adjuntos[0]?.nombreOriginal || 'Soporte adjunto',
            archivoPath: b.adjuntos[0]?.path,
            adjuntosCount: b.adjuntos.length,
            impuestosPendientes: pendientesBuzon,
            retencionesCargadasCount: impsBuzon.length - pendientesBuzon.length,
            totalImpuestosCount: impsBuzon.length,
            soporteFisico: soporte,
            rawBuzon: b,
        });
    }
    if (esGt) {
        const ordenesCubiertasPorArchivo = new Set();
        const ordenesMap = new Map();
        for (const item of (todasOrdenes ?? pendientesOrdenes)) {
            if (item?.orden?.id)
                ordenesMap.set(item.orden.id, item);
        }
        for (const fc of facturasCompras) {
            if (!fc.path && !fc.adjuntoId)
                continue;
            if (fc.origen.tipo === 'oc') {
                ordenesCubiertasPorArchivo.add(fc.origen.id);
                const ordenItemAsoc = ordenesMap.get(fc.origen.id);
                const orden = ordenItemAsoc?.orden;
                if (orden && ESTADOS_NUNCA_RETENCION.includes(orden.estado)) {
                    continue;
                }
                const pends = orden
                    ? impuestosPendientesDeOrden(orden, registradas, practica, configFiscal, impuestosActivos)
                    : impsBuzon;
                if (orden && orden.retencion_finalizada && pends.length === 0) {
                    continue;
                }
                if (orden && pends.length === 0 && registradas.get(orden.id)?.size) {
                    continue;
                }
                const totalImp = orden
                    ? filtrarActivos(IMPUESTOS_PENDIENTES.map((t) => t.key), impuestosActivos).length
                    : impsBuzon.length;
                const cod = orden ? (orden.oc_codigo ?? orden.codigo) : (fc.origen.id ? `OC (${fc.origen.id.slice(0, 8)})` : NOMBRE_ORIGEN[fc.origen.tipo]);
                const provNombre = (ordenItemAsoc?.proveedorNombre && ordenItemAsoc.proveedorNombre !== '—')
                    ? ordenItemAsoc.proveedorNombre
                    : 'Proveedor no identificado';
                const soporte = resolverSoporteFisicoClave(`compras-${fc.adjuntoId}`, fc.origen.id, soportesFisicos);
                items.push({
                    id: `compras-${fc.adjuntoId}`,
                    origen: 'compras_archivo',
                    empresaId: empresaPrincipal().id,
                    empresaNombre: 'SD-BIZ',
                    codigo: cod,
                    tipoDocumento: 'Factura',
                    proveedorNombre: provNombre,
                    proveedorRif: null,
                    fecha: orden?.metodo_pago_en?.slice(0, 10) ?? orden?.created_at?.slice(0, 10) ?? fc.subidoEn?.slice(0, 10),
                    moneda: (orden?.total_moneda === 'Bs' ? 'Bs' : 'USD'),
                    total: orden?.total ?? 0,
                    ivaMonto: orden?.iva_monto ?? null,
                    baseImponible: orden ? Math.max(0, orden.total - (orden.iva_monto ?? 0) - (orden.igtf_monto ?? 0)) : null,
                    archivoNombre: fc.nombre || 'Factura de compra',
                    archivoPath: fc.path,
                    archivoBucket: fc.bucket,
                    adjuntosCount: 1,
                    impuestosPendientes: pends,
                    retencionesCargadasCount: Math.max(0, totalImp - pends.length),
                    totalImpuestosCount: totalImp,
                    soporteFisico: soporte,
                    rawFacturaOrigen: fc,
                    rawOrdenItem: ordenItemAsoc,
                });
            }
            else {
                const extra = directosExtra?.get(fc.origen.id);
                const cod = extra?.codigo || `${NOMBRE_ORIGEN[fc.origen.tipo]}`;
                const provNombre = extra?.proveedorNombre || 'Proveedor compras directas';
                const total = extra?.total ?? 0;
                const moneda = extra?.moneda ?? 'USD';
                const soporte = resolverSoporteFisicoClave(`compras-${fc.adjuntoId}`, fc.origen.id, soportesFisicos);
                items.push({
                    id: `compras-${fc.adjuntoId}`,
                    origen: 'compras_archivo',
                    empresaId: empresaPrincipal().id,
                    empresaNombre: 'SD-BIZ',
                    codigo: cod,
                    tipoDocumento: 'Factura',
                    proveedorNombre: provNombre,
                    proveedorRif: extra?.proveedorRif || null,
                    fecha: fc.subidoEn?.slice(0, 10),
                    moneda,
                    total,
                    ivaMonto: null,
                    baseImponible: total,
                    archivoNombre: fc.nombre || 'Factura de compra',
                    archivoPath: fc.path,
                    archivoBucket: fc.bucket,
                    adjuntosCount: 1,
                    impuestosPendientes: impsBuzon.filter((k) => !registradas.get(fc.origen.id)?.has(k)),
                    retencionesCargadasCount: impsBuzon.filter((k) => registradas.get(fc.origen.id)?.has(k)).length,
                    totalImpuestosCount: impsBuzon.length,
                    soporteFisico: soporte,
                    rawFacturaOrigen: fc,
                    rawOrdenItem: undefined,
                });
            }
        }
        for (const item of pendientesOrdenes) {
            const o = item.orden;
            if (ordenesCubiertasPorArchivo.has(o.id))
                continue;
            if (!o.factura_recepcion_path)
                continue;
            const pends = impuestosPendientesDeOrden(o, registradas, practica, configFiscal, impuestosActivos);
            const totalImp = filtrarActivos(IMPUESTOS_PENDIENTES.map((t) => t.key), impuestosActivos).length;
            if (pends.length === 0 && !registradas.get(o.id)?.size)
                continue;
            const soporte = resolverSoporteFisicoClave(`orden-${o.id}`, o.id, soportesFisicos);
            items.push({
                id: `orden-${o.id}`,
                origen: 'compras_orden',
                empresaId: empresaPrincipal().id,
                empresaNombre: 'SD-BIZ',
                codigo: o.oc_codigo ?? o.codigo,
                tipoDocumento: 'Factura',
                proveedorNombre: item.proveedorNombre,
                proveedorRif: null,
                fecha: (o.metodo_pago_en ?? o.created_at ?? '').slice(0, 10),
                moneda: o.total_moneda === 'Bs' ? 'Bs' : 'USD',
                total: o.total,
                ivaMonto: o.iva_monto,
                baseImponible: Math.max(0, o.total - (o.iva_monto ?? 0) - (o.igtf_monto ?? 0)),
                archivoNombre: o.factura_recepcion_nombre || 'Factura recepción',
                archivoPath: o.factura_recepcion_path,
                archivoBucket: 'sd-fiscal-comprobantes',
                adjuntosCount: 1,
                impuestosPendientes: pends,
                retencionesCargadasCount: Math.max(0, totalImp - pends.length),
                totalImpuestosCount: totalImp,
                soporteFisico: soporte,
                rawOrdenItem: item,
            });
        }
    }
    items.sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
    return items;
}
export function desglosarColaParaRegistro(cola, directosExtra) {
    const comprasYServicios = [];
    const buzon = [];
    for (const item of cola) {
        if (item.origen === 'buzon') {
            if (item.rawBuzon)
                buzon.push(item.rawBuzon);
            continue;
        }
        const rawFc = item.rawFacturaOrigen;
        const rawOrd = item.rawOrdenItem;
        const docKind = rawFc
            ? rawFc.origen.tipo
            : 'oc';
        const docId = rawFc
            ? rawFc.origen.id
            : rawOrd?.orden.id ?? '';
        if (!docId)
            continue;
        const extra = docKind !== 'oc' ? directosExtra?.get(docId) : undefined;
        const etiquetaTipo = docKind === 'servicio_directo'
            ? 'Servicio'
            : docKind === 'compra_directa'
                ? 'Compra directa'
                : 'OC';
        comprasYServicios.push({
            id: item.id,
            docKind,
            docId,
            adjuntoId: rawFc?.adjuntoId ?? null,
            codigo: item.codigo,
            etiquetaTipo,
            proveedorId: rawOrd?.orden.proveedor_id ?? extra?.proveedorId ?? null,
            proveedorNombre: item.proveedorNombre,
            proveedorRif: item.proveedorRif ?? extra?.proveedorRif ?? null,
            fecha: item.fecha ?? null,
            moneda: item.moneda,
            total: item.total,
            ivaMonto: Number(item.ivaMonto ?? rawOrd?.orden.iva_monto ?? 0) || 0,
            archivoNombre: item.archivoNombre,
            archivoBucket: item.archivoBucket ?? rawFc?.bucket ?? (rawOrd?.orden.factura_recepcion_path ? 'sd-fiscal-comprobantes' : null),
            archivoPath: item.archivoPath ?? rawFc?.path ?? rawOrd?.orden.factura_recepcion_path ?? null,
            impuestosPendientes: item.impuestosPendientes,
            ordenItem: rawOrd,
            facturaOrigen: rawFc,
        });
    }
    return { comprasYServicios, buzon };
}
