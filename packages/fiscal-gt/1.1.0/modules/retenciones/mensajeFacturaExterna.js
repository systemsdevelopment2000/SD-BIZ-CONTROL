import { rotuloNumeroFactura } from './facturasBuzon.repository.js';
export const EMOJI_ESTATUS = {
    recibida: '🟡',
    en_revision: '🔍',
    retenida: '🟢',
    descartada: '⚪',
};
export const ROTULO_ESTATUS = {
    recibida: 'Recibida',
    en_revision: 'En revisión',
    retenida: 'Retención hecha',
    descartada: 'Descartada',
};
const montoVe = (n) => Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function fechaCorta(f) {
    const d = String(f ?? '').slice(0, 10);
    if (d.length !== 10)
        return '—';
    const [y, m, dia] = d.split('-');
    return `${dia}/${m}/${y}`;
}
export function mensajeFacturaExterna(fac) {
    const lineas = [];
    lineas.push(`🧾 *FACTURA EXTERNA REGISTRADA*`);
    lineas.push(`🏢 *Empresa:* ${fac.empresaNombre || 'Empresa'}`);
    lineas.push(`👤 *Proveedor:* ${fac.proveedorNombre}`);
    if (fac.proveedorRif) {
        lineas.push(`🆔 *RIF:* ${fac.proveedorRif}`);
    }
    lineas.push(`📄 *Factura:* ${rotuloNumeroFactura(fac.facturaNumero)}`);
    if (fac.facturaControl) {
        lineas.push(`🔢 *N° Control:* ${fac.facturaControl}`);
    }
    lineas.push(`📅 *Fecha de emisión:* ${fechaCorta(fac.facturaFecha)}`);
    if (fac.moneda === 'USD') {
        if (fac.tasa && fac.tasa > 0) {
            lineas.push(`🇻🇪 *Monto:* Bs ${montoVe(fac.montoBs)}`);
            lineas.push(`💵 *En dólares:* $ ${montoVe(fac.montoTotal)} (tasa ${montoVe(fac.tasa)} Bs por $)`);
        }
        else {
            lineas.push(`💵 *Monto:* $ ${montoVe(fac.montoTotal)} (sin tasa para pasarlo a bolívares)`);
        }
    }
    else {
        lineas.push(`🇻🇪 *Monto:* Bs ${montoVe(fac.montoTotal)}`);
    }
    const emoji = EMOJI_ESTATUS[fac.estatus] || '📌';
    const labelEstatus = ROTULO_ESTATUS[fac.estatus] || '—';
    lineas.push(`${emoji} *Estado:* ${labelEstatus}`);
    if (fac.descripcion) {
        lineas.push(`📝 *Descripción:* ${fac.descripcion}`);
    }
    if (fac.observaciones) {
        lineas.push(`💬 *Notas:* ${fac.observaciones}`);
    }
    const fotos = fac.adjuntos?.filter((a) => a.tipo === 'imagen').length || 0;
    const pdfs = fac.adjuntos?.filter((a) => a.tipo === 'pdf').length || 0;
    if (fotos > 0 || pdfs > 0) {
        const partes = [];
        if (fotos > 0)
            partes.push(`${fotos} foto${fotos > 1 ? 's' : ''}`);
        if (pdfs > 0)
            partes.push(`${pdfs} PDF`);
        lineas.push(`📎 *Soportes:* ${partes.join(' y ')}`);
    }
    else {
        lineas.push(`📎 *Soportes:* Sin soportes adjuntos`);
    }
    const autor = fac.createdByName || fac.createdBy;
    if (autor) {
        lineas.push(`\n_Cargado por: ${autor}_`);
    }
    return lineas.join('\n');
}
