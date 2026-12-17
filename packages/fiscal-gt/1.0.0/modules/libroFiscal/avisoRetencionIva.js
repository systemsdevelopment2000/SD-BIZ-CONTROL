import { money } from './../../shared/lib/format.js';
import { motivoCienTexto } from './retencionesCalculo.js';
export function obtenerInfoAvisoIva(input) {
    const iva = Math.max(0, Number(input.ivaFactura) || 0);
    const moneda = input.moneda || 'Bs';
    const pctGeneral = input.pctGeneral ?? 75;
    const pctEspecial = input.pctEspecial ?? 100;
    if (input.supuestoPct != null && input.supuestoTexto) {
        const pct = input.supuestoPct;
        const montoSugerido = Math.round((iva * pct) / 100 * 100) / 100;
        return {
            porcentaje: pct,
            esCien: pct === 100,
            motivoTexto: input.supuestoTexto,
            montoSugerido,
            resumenCorto: `${pct}% según supuesto`,
            mensajeDetallado: `Aplica retención del ${pct}% del IVA según supuesto legal: «${input.supuestoTexto}». Monto sugerido: ${money(montoSugerido, moneda)}.`,
        };
    }
    const motivos = input.motivos || {};
    const tieneMotivo = Object.values(motivos).some(Boolean);
    const motivoTexto = tieneMotivo ? motivoCienTexto(motivos) : null;
    if (tieneMotivo) {
        const montoSugerido = Math.round((iva * pctEspecial) / 100 * 100) / 100;
        return {
            porcentaje: pctEspecial,
            esCien: true,
            motivoTexto,
            montoSugerido,
            resumenCorto: '100% Art. 5',
            mensajeDetallado: `Retención del 100% del IVA por Artículo 5: ${motivoTexto ?? 'Causal legal especificada'}. Monto sugerido: ${money(montoSugerido, moneda)}.`,
        };
    }
    const montoSugerido = Math.round((iva * pctGeneral) / 100 * 100) / 100;
    return {
        porcentaje: pctGeneral,
        esCien: false,
        motivoTexto: null,
        montoSugerido,
        resumenCorto: `General (${pctGeneral}%)`,
        mensajeDetallado: `Alícuota general: se retiene el ${pctGeneral}% del IVA facturado como contribuyente especial. Monto sugerido: ${money(montoSugerido, moneda)}.`,
    };
}
