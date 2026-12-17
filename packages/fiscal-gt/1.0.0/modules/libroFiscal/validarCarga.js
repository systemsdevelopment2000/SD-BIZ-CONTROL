const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export function leerMonto(v) {
    const s = String(v ?? '').replace(/\s/g, '');
    if (s === '')
        return 0;
    let normal = null;
    if (s.includes(',')) {
        if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+(,\d+)?$/.test(s))
            normal = s.replace(/\./g, '').replace(',', '.');
    }
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
        normal = s.replace(/\./g, '');
    }
    else if (/^-?\d+(\.\d+)?$/.test(s)) {
        normal = s;
    }
    else if (/^-?\.\d+$/.test(s)) {
        normal = s.replace('.', '0.');
    }
    if (normal == null)
        return null;
    const n = Number(normal);
    return Number.isFinite(n) ? n : null;
}
export function limpiarEntradaMonto(v) {
    const limpio = String(v ?? '').replace(/[^\d.,]/g, '');
    const idxComa = limpio.indexOf(',');
    if (idxComa === -1)
        return limpio;
    return limpio.slice(0, idxComa + 1) + limpio.slice(idxComa + 1).replace(/,/g, '');
}
export function numeroATexto(n) {
    if (n == null || !Number.isFinite(Number(n)))
        return '';
    return String(Number(n)).replace('.', ',');
}
export function textoLeido(v, decimales = 2) {
    if (!String(v ?? '').trim())
        return null;
    const n = leerMonto(v);
    if (n == null)
        return null;
    const max = Math.max(decimales, (String(n).split('.')[1] ?? '').length);
    return n.toLocaleString('es-VE', { minimumFractionDigits: decimales, maximumFractionDigits: Math.min(max, 8) });
}
export function faltaEnLaCarga(c) {
    if (c.tipo !== 'igtf' && !c.facturaNumero.trim()) {
        return 'N° de factura requerido (el número fiscal, no el código de la OC): figura en el comprobante y en el libro.';
    }
    if (!FECHA.test(c.facturaFecha.trim()))
        return 'Fecha de la factura requerida: determina el período y la quincena.';
    return null;
}
export function validarArchivoFacturaObligatorio(tieneSoporte, archivo) {
    if (!tieneSoporte && !archivo) {
        return 'Es obligatorio adjuntar la factura en PDF o imagen para respaldar la retención.';
    }
    if (archivo) {
        const esValido = archivo.type === 'application/pdf'
            || archivo.type.startsWith('image/')
            || /\.(pdf|png|jpe?g|webp)$/i.test(archivo.name);
        if (!esValido) {
            return 'El archivo de la factura debe ser un PDF o una imagen (JPG, PNG, WebP).';
        }
    }
    return null;
}
export function validarDocumentoRespaldo(tipoArchivo, detalle, tieneArchivo) {
    if (tieneArchivo && !tipoArchivo.trim()) {
        return 'Indica qué documento adjuntas (factura, comprobante firmado, nota de entrega u otro).';
    }
    if (tipoArchivo === 'Otro documento' && !detalle.trim()) {
        return 'Describe qué documento de respaldo es (en una auditoría «Otro documento» no especifica el respaldo).';
    }
    return null;
}
export function etiquetaDocumentoRespaldo(tipoArchivo, detalle) {
    if (tipoArchivo === 'Otro documento') {
        const d = detalle.trim();
        return d ? `Otro: ${d}` : 'Otro documento';
    }
    return tipoArchivo.trim();
}
