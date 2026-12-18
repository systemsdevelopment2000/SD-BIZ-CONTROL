import { enBolivares } from './retencionesCalculo.js';
import { partirIdConcepto, tipoDeGt } from './retencionesFiscal.repository.js';
import { numeroATexto } from './validarCarga.js';
import { buscaEn } from './listas.js';
import { rotuloAutor, rotuloImpuesto } from './rotulos.js';
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export function lineaRetenerDespues(input) {
    const tasa = input.moneda === 'Bs' ? null : input.tasa ?? null;
    const base = r2(input.baseImponible);
    const monto = r2(input.montoRetenido);
    const conceptoCodigo = input.conceptoId && !input.conceptoId.endsWith(':todos') ? partirIdConcepto(input.conceptoId).codigo || null : null;
    return {
        tipo: input.tipo,
        base,
        porcentaje: n(input.porcentaje),
        monto,
        sustraendo: input.sustraendo ?? null,
        ivaAlicuota: input.tipo === 'iva' ? input.alicuota ?? null : null,
        ivaMonto: input.tipo === 'iva' ? input.impuesto ?? null : null,
        impuestoCausado: r2(input.impuestoCausado ?? input.impuesto ?? 0),
        sinDerechoCreditoIva: input.tipo === 'iva' ? r2(input.sinDerechoCreditoIva ?? 0) : null,
        fechaEntrega: input.fechaEntrega?.slice(0, 10) || null,
        moneda: input.moneda || 'Bs',
        tasa,
        baseBs: enBolivares(base, input.moneda, tasa ?? 0) || null,
        montoBs: enBolivares(monto, input.moneda, tasa ?? 0) || null,
        conceptoCodigo,
        conceptoNombre: input.conceptoNombre?.trim() || null,
        municipio: input.tipo === 'municipal' ? input.municipio?.trim() || null : null,
        descripcion: input.observacion?.trim() || null,
        comprobanteNro: input.direccion === 'recibida' ? input.numeroComprobante?.trim() || null : null,
        quincena: input.quincena ?? null,
        fecha: (input.fechaRetencion || input.facturaFecha || '').slice(0, 10) || null,
        regla: input.regla ?? null,
    };
}
export function precargaDeFactura(f) {
    const impuestos = f.pendientes.map((k) => tipoDeGt(k));
    return {
        direccion: f.direccion,
        proveedorId: f.proveedorId ?? '',
        contraparte: f.razonSocial ?? '',
        rif: f.rif ?? '',
        facturaNumero: f.facturaNro ?? '',
        facturaControl: f.facturaControl ?? '',
        facturaFecha: (f.facturaFecha ?? '').slice(0, 10),
        moneda: f.moneda === '$' ? 'USD' : f.moneda || 'Bs',
        tasaStr: f.tasa != null && f.tasa > 0 ? numeroATexto(f.tasa) : '',
        tipo: impuestos[0] ?? null,
        impuestos,
    };
}
export function filasNoAplica(xs, f = {}) {
    if (f.direccion === 'recibida' || f.estado)
        return [];
    return xs
        .filter((d) => !f.tipo || tipoDeGt(d.impuestoClave) === f.tipo)
        .filter((d) => buscaEn(f.texto ?? '', d.razonSocial, d.rif, d.facturaNro, d.motivo, d.detalle))
        .map((d) => ({
        id: d.id,
        impuesto: rotuloImpuesto(d.impuestoClave),
        facturaNro: d.facturaNro ?? 'Sin número',
        facturaFecha: d.facturaFecha ? d.facturaFecha.slice(0, 10) : null,
        proveedor: d.razonSocial ?? 'Sin proveedor',
        rif: d.rif,
        motivo: d.motivo,
        detalle: d.detalle,
        quien: rotuloAutor(d.quien),
        cuando: d.cuando,
    }));
}
