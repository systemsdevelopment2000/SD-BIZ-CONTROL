export function semillaFacturaDesdeBuzon(fac, contraparteId = null) {
    return {
        direccion: 'practicada',
        buzonId: fac.id,
        adjunto: fac.adjuntos?.[0] ? {
            nombre: fac.adjuntos[0].nombre || fac.adjuntos[0].nombreOriginal || 'Factura del buzón',
            bucket: 'sd-fiscal-externas', path: fac.adjuntos[0].path,
        } : undefined,
        contraparteId,
        tipoDocumento: fac.tipoDocumento,
        contraparteNombre: fac.proveedorNombre,
        contraparteRif: fac.proveedorRif,
        moneda: fac.moneda,
        facturaNro: fac.facturaNumero || null,
        facturaControl: fac.facturaControl,
        facturaFecha: fac.facturaFecha,
        facturaTotal: fac.montoTotal,
        baseImponible: fac.montoTotal,
    };
}
export function semillaFacturaDesdeOrdenArchivo(f, item) {
    const o = item.orden;
    return {
        direccion: 'practicada',
        docKind: f.origen.tipo,
        docId: f.origen.id,
        adjuntoId: f.adjuntoId,
        adjunto: { nombre: f.nombre, bucket: f.bucket, path: f.path },
        contraparteId: o?.proveedor_id ?? null,
        contraparteNombre: item.proveedorNombre,
        moneda: o?.total_moneda === 'Bs' ? 'Bs' : 'USD',
        facturaTotal: o?.total ?? null,
        baseImponible: o ? Math.max(0, o.total - (o.iva_monto ?? 0) - (o.igtf_monto ?? 0)) : null,
        iva: o?.iva_monto ?? 0,
    };
}
export function semillaFacturaDesdeOrden(item) {
    const o = item.orden;
    return {
        direccion: 'practicada',
        docKind: 'oc',
        docId: o?.id ?? null,
        contraparteId: o?.proveedor_id ?? null,
        contraparteNombre: item.proveedorNombre,
        moneda: o?.total_moneda === 'Bs' ? 'Bs' : 'USD',
        facturaTotal: o?.total ?? null,
        baseImponible: o ? Math.max(0, o.total - (o.iva_monto ?? 0) - (o.igtf_monto ?? 0)) : null,
        iva: o?.iva_monto ?? 0,
        adjunto: o?.factura_recepcion_path ? {
            nombre: o.factura_recepcion_nombre || 'factura_recepcion',
            bucket: 'sd-fiscal-comprobantes',
            path: o.factura_recepcion_path,
        } : undefined,
    };
}
export function semillaRetencionDesdeOrden(item, pends) {
    const o = item.orden;
    if (!o)
        return { direccion: 'practicada', tipoInicial: pends[0] ?? 'iva' };
    return {
        direccion: 'practicada',
        tipoInicial: pends[0] ?? 'iva',
        docKind: 'oc',
        docId: o.id,
        codigo: o.oc_codigo ?? o.codigo,
        contraparteId: o.proveedor_id,
        contraparteNombre: item.proveedorNombre,
        moneda: o.total_moneda === 'Bs' ? 'Bs' : 'USD',
        total: o.total,
        baseImponible: Math.max(0, o.total - (o.iva_monto ?? 0) - (o.igtf_monto ?? 0)),
        iva: o.iva_monto ?? 0,
    };
}
