import { rotuloImpuesto } from './rotulos.js';
const EMPRESA_EMAIL = '';
export { EMPRESA_EMAIL };
export const SUJETOS = [
    { key: 'pn_residente', label: 'Persona natural residente' },
    { key: 'pj_domiciliada', label: 'Persona jurídica domiciliada' },
    { key: 'pn_no_residente', label: 'Persona natural no residente' },
    { key: 'pj_no_domiciliada', label: 'Persona jurídica no domiciliada' },
    { key: 'todos', label: 'Cualquier sujeto' },
];
export function labelSujeto(s) {
    return SUJETOS.find((x) => x.key === s)?.label ?? '—';
}
export const TIPOS_IMPUESTO = [
    { key: 'iva', label: 'Retención de IVA', corto: 'IVA' },
    { key: 'islr', label: 'Retención de ISLR', corto: 'ISLR' },
    { key: 'municipal', label: 'ISAE (actividades económicas)', corto: 'ISAE' },
    { key: 'regional', label: 'Estadal (timbre fiscal)', corto: 'Estadal' },
    { key: 'igtf', label: 'IGTF', corto: 'IGTF' },
];
export function labelImpuesto(t) {
    return TIPOS_IMPUESTO.find((x) => x.key === t)?.label ?? (t == null || t === '' ? '—' : rotuloImpuesto(t));
}
export const ESTADOS_KANBAN_RETENCION_DEFECTO = [
    'oc_aprobada', 'pagada', 'por_recibir', 'recibida', 'cuenta_abierta', 'finalizada',
];
export const CONFIG_RETENCION_DEFECTO = {
    rif: null, razonSocial: null, direccionFiscal: null, municipio: null, estado: null,
    email: '',
    esAgenteRetencionIva: false,
    esContribuyenteEspecial: false,
    retieneIslr: true,
    retieneMunicipal: false,
    estadosKanbanRetencion: ESTADOS_KANBAN_RETENCION_DEFECTO,
    pctIvaGeneral: 75, pctIvaEspecial: 100,
    valorUt: 0, pctIgtf: 3,
    ivaAlicuota: 16,
    licenciaMunicipal: null,
    imprimirOriginalYCopia: false,
    incluirLogo: true,
    incluirFirma: true,
    incluirSello: true,
    incluirQr: true,
    buzonActivo: true,
    multiempresaActivo: true,
};
export function puedePracticar(tipo, config) {
    if (tipo === 'iva')
        return config.esAgenteRetencionIva === true || config.esContribuyenteEspecial === true;
    if (tipo === 'igtf')
        return config.esContribuyenteEspecial === true;
    if (tipo === 'islr')
        return config.retieneIslr !== false;
    if (tipo === 'municipal')
        return config.retieneMunicipal === true;
    if (tipo === 'regional')
        return config.retieneEstadal === true;
    return false;
}
export function motivoNoPuedePracticar(tipo, config) {
    if (puedePracticar(tipo, config))
        return null;
    if (tipo === 'iva') {
        return 'La empresa no está marcada como agente de retención de IVA ni como contribuyente especial '
            + '(la Providencia SNAT/2025/000054 designa a los agentes, personas jurídicas o naturales con firma personal). '
            + 'Si la retención fue practicada por un cliente, registrarla como «Retención recibida». '
            + 'Si la empresa fue designada, activar la casilla en Parámetros.';
    }
    if (tipo === 'islr') {
        return 'La empresa no retiene ISLR según su ficha fiscal. '
            + 'Si la retención fue practicada por un cliente, registrarla como «Retención recibida». '
            + 'Si la empresa sí retiene ISLR, actívalo en su ficha (Empresas).';
    }
    if (tipo === 'municipal') {
        return 'La empresa no retiene Impuesto Municipal (ISAE) según su ficha fiscal. '
            + 'Si la retención fue practicada por un cliente, registrarla como «Retención recibida». '
            + 'Si la empresa sí lo retiene, actívalo en su ficha (Empresas).';
    }
    if (tipo === 'regional') {
        return 'La empresa no retiene Timbre Estadal según su ficha fiscal. '
            + 'Si la retención fue practicada por un cliente, registrarla como «Retención recibida».';
    }
    return 'Solo el contribuyente especial percibe el IGTF (Ley del IGTF). '
        + 'Si la retención fue practicada por un cliente, registrarla como «Retención recibida». '
        + 'Si la empresa fue designada contribuyente especial, activar la casilla en Parámetros.';
}
export function configDesdeFicha(base, ficha) {
    return {
        ...base,
        rif: ficha.rif || base.rif,
        razonSocial: ficha.nombre || base.razonSocial,
        direccionFiscal: ficha.direccionFiscal ?? base.direccionFiscal,
        municipio: ficha.municipio ?? base.municipio,
        estado: ficha.estado ?? base.estado,
        email: ficha.email ?? base.email,
        licenciaMunicipal: ficha.licenciaMunicipal ?? base.licenciaMunicipal,
        alicuotaMunicipal: ficha.alicuotaMunicipal ?? base.alicuotaMunicipal,
        imprimirOriginalYCopia: ficha.imprimirOriginalYCopia ?? base.imprimirOriginalYCopia,
    };
}
export function conceptoConAlicuotaEmpresa(concepto, config) {
    if (!concepto || concepto.tipo !== 'municipal' || config.alicuotaMunicipal == null)
        return concepto;
    if (concepto.esActividadOrdenanza || concepto.id?.startsWith('ordenanza:'))
        return concepto;
    return {
        ...concepto, porcentaje: config.alicuotaMunicipal,
        ...(concepto.nombre && config.municipio ? { nombre: `ISAE · ${config.municipio}` } : {}),
    };
}
export function desglosarIvaDeTotal(total, exento, aliPct) {
    const ali = Number(aliPct) > 0 ? Number(aliPct) : 16;
    const gravable = Math.max(0, r2(Number(total) || 0) - Math.max(0, r2(Number(exento) || 0)));
    const base = r2(gravable / (1 + ali / 100));
    return { base, iva: r2(gravable - base), gravable };
}
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const n0 = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const CERO = (tipo, explicacion) => ({
    tipo, baseImponible: 0, alicuota: 0, impuesto: 0, impuestoCausado: 0, porcentaje: 0, sustraendo: 0, montoRetenido: 0, explicacion,
});
export function retieneCienPorCiento(m) {
    if (!m)
        return false;
    return !!(m.ivaNoDiscriminado || m.facturaNoCumple || m.proveedorNoInscrito
        || m.proveedorNoDomiciliado || m.metalesPreciosos);
}
export function motivoCienTexto(m) {
    if (!m)
        return null;
    if (m.ivaNoDiscriminado)
        return 'El IVA no está discriminado en la factura';
    if (m.facturaNoCumple)
        return 'La factura no cumple los requisitos de la normativa de facturación';
    if (m.proveedorNoInscrito)
        return 'El proveedor está sujeto a retención del 100% según el Portal Fiscal, o no está inscrito en el RIF';
    if (m.proveedorNoDomiciliado)
        return 'El proveedor no está domiciliado en el país';
    if (m.metalesPreciosos)
        return 'Compra de metales o piedras preciosas';
    return null;
}
export function calcularRetencionIva(input, config) {
    if (!puedePracticar('iva', config)) {
        return CERO('iva', 'La empresa no está marcada como agente de retención de IVA: no practica retención de IVA.');
    }
    const base = r2(n0(input.baseImponible));
    const iva = r2(n0(input.ivaFactura));
    if (iva <= 0)
        return CERO('iva', 'La factura no tiene IVA sobre el cual retener.');
    const sup = input.supuesto ?? null;
    const cien = !sup && retieneCienPorCiento(input.motivos);
    const pct = sup ? n0(sup.pct) : cien ? n0(config.pctIvaEspecial) : n0(config.pctIvaGeneral);
    const monto = r2((iva * pct) / 100);
    const alicuota = base > 0 ? r2((iva / base) * 100) : 0;
    const porQue = sup ? ` (${pct}% porque: ${sup.texto.toLowerCase()})`
        : cien ? ` (100% porque: ${motivoCienTexto(input.motivos)?.toLowerCase()})` : '';
    return {
        tipo: 'iva', baseImponible: base, alicuota, impuesto: iva, impuestoCausado: iva,
        porcentaje: pct, sustraendo: 0, montoRetenido: monto,
        explicacion: `${pct}% del IVA de la factura (${iva.toLocaleString('es-VE')})${porQue}.`,
    };
}
export function sustraendoIslr(porcentaje, valorUt) {
    const p = n0(porcentaje), ut = n0(valorUt);
    if (p <= 0 || ut <= 0)
        return 0;
    return r2((p / 100) * ut * 83.3334);
}
export function minimoIslr(concepto, valorUt) {
    return r2(n0(concepto.baseMinimaUt) * n0(valorUt));
}
export function calcularRetencionIslr(input, config) {
    const c = input.concepto;
    if (!c)
        return CERO('islr', 'Falta elegir el concepto del Decreto 1.808 que corresponde al pago.');
    if (!c.activo)
        return CERO('islr', `El concepto «${c.nombre}» está desactivado en el catálogo.`);
    const pago = r2(n0(input.montoPago));
    if (pago <= 0)
        return CERO('islr', 'El pago no tiene monto.');
    const base = r2((pago * n0(c.basePct)) / 100);
    const pct = n0(c.porcentaje);
    if (pct <= 0)
        return CERO('islr', `El concepto «${c.nombre}» está en 0%: hay que cargar su porcentaje en el catálogo.`);
    const enDivisas = input.moneda != null && input.moneda !== 'Bs' && n0(input.tasa) > 0;
    const tasaConv = enDivisas ? n0(input.tasa) : 0;
    const baseBs = tasaConv > 0 ? r2(base * tasaConv) : base;
    const minimo = minimoIslr(c, config.valorUt);
    if (minimo > 0 && baseBs < minimo) {
        const detBs = tasaConv > 0 ? ` (${baseBs.toLocaleString('es-VE')} Bs al cambio)` : '';
        return {
            tipo: 'islr', baseImponible: base, alicuota: 0, impuesto: 0, impuestoCausado: 0, porcentaje: pct, sustraendo: 0, montoRetenido: 0,
            explicacion: `No se retiene: la base${detBs} no llega al mínimo de ${minimo.toLocaleString('es-VE')} Bs (${c.baseMinimaUt} UT).`,
        };
    }
    const sustraendoBs = c.aplicaSustraendo ? sustraendoIslr(pct, config.valorUt) : 0;
    const sustraendo = tasaConv > 0 ? r2(sustraendoBs / tasaConv) : sustraendoBs;
    const bruto = r2((base * pct) / 100);
    const monto = Math.max(0, r2(bruto - sustraendo));
    const detalleBase = c.basePct !== 100 ? ` sobre el ${c.basePct}% del pago` : '';
    const detalleSus = sustraendo > 0 ? ` − sustraendo ${sustraendo.toLocaleString('es-VE')}` : '';
    const avisoUt = c.aplicaSustraendo && n0(config.valorUt) <= 0
        ? ' · falta cargar el valor de la UT para el sustraendo'
        : '';
    return {
        tipo: 'islr', baseImponible: base, alicuota: 0, impuesto: 0, impuestoCausado: bruto,
        porcentaje: pct, sustraendo, montoRetenido: monto,
        explicacion: `${pct}%${detalleBase}${detalleSus} · ${c.nombre}${avisoUt}.`,
    };
}
export function calcularRetencionLocal(input, tipo) {
    const c = input.concepto;
    const queEs = tipo === 'municipal' ? 'la ordenanza del municipio' : 'la ley de timbre fiscal del estado';
    if (!c)
        return CERO(tipo, `Falta elegir el concepto. La alícuota sale de ${queEs}.`);
    const pago = r2(n0(input.montoPago));
    if (pago <= 0)
        return CERO(tipo, 'El pago no tiene monto.');
    const pct = n0(c.porcentaje);
    if (pct <= 0) {
        return CERO(tipo, `«${c.nombre}» está en 0%: hay que cargar la alícuota de ${queEs} en ⚙ Parámetros.`);
    }
    const base = r2((pago * n0(c.basePct)) / 100);
    return {
        tipo, baseImponible: base, alicuota: 0, impuesto: 0, impuestoCausado: 0,
        porcentaje: pct, sustraendo: 0, montoRetenido: r2((base * pct) / 100),
        explicacion: `${pct}% sobre ${base.toLocaleString('es-VE')} · ${c.nombre}.`,
    };
}
export function calcularIgtf(input, config) {
    if (!input.enDivisas)
        return CERO('igtf', 'El pago no es en divisas ni en cripto: no causa IGTF.');
    const pago = r2(n0(input.montoPago));
    if (pago <= 0)
        return CERO('igtf', 'El pago no tiene monto.');
    const pct = n0(config.pctIgtf);
    if (pct <= 0)
        return CERO('igtf', 'El porcentaje de IGTF está en 0 en la configuración fiscal.');
    return {
        tipo: 'igtf', baseImponible: pago, alicuota: 0, impuesto: 0, impuestoCausado: 0,
        porcentaje: pct, sustraendo: 0, montoRetenido: r2((pago * pct) / 100),
        explicacion: `${pct}% sobre el pago en divisas (${pago.toLocaleString('es-VE')}).`,
    };
}
export function periodoDe(fechaIso) {
    const s = String(fechaIso ?? '').slice(0, 10);
    const [y, m] = s.split('-');
    return y && m ? `${y}${m}` : '';
}
export function quincenaDe(fechaIso) {
    const d = Number(String(fechaIso ?? '').slice(8, 10)) || 1;
    return d <= 15 ? 1 : 2;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function labelPeriodo(periodo) {
    const p = String(periodo ?? '');
    if (!/^\d{6}$/.test(p))
        return p || '—';
    const mes = MESES[Number(p.slice(4, 6)) - 1] ?? '';
    return `${mes} de ${p.slice(0, 4)}`;
}
export function formatoSerie(tipo) {
    if (tipo === 'iva')
        return 'AAAAMM8';
    if (tipo === 'igtf')
        return null;
    return 'N10';
}
export function formatoComprobante(periodo, consecutivo, tipo = 'iva', formato) {
    const sec = String(Math.max(1, Math.trunc(n0(consecutivo))));
    const f = formato !== undefined ? formato : formatoSerie(tipo);
    return f === 'N10' ? sec.padStart(10, '0') : `${periodo}${sec.padStart(8, '0')}`;
}
export function comprobanteValido(v, tipo) {
    const s = String(v ?? '');
    const formato = tipo ? formatoSerie(tipo) : null;
    if (formato === 'AAAAMM8')
        return numeroConFormato(s, 'AAAAMM8');
    if (formato === 'N10')
        return /^\d{10}$/.test(s);
    return numeroConFormato(s, 'AAAAMM8') || /^\d{10}$/.test(s);
}
export function numeroConFormato(v, formato) {
    return formato === 'AAAAMM8' ? /^2\d{3}(0[1-9]|1[0-2])\d{8}$/.test(v) : /^\d{10}$/.test(v);
}
export const textoDeFormato = (formato) => (formato === 'AAAAMM8' ? '14 dígitos (AAAAMM y 8 de la serie)' : '10 dígitos');
export function textoFormatoSerie(tipo) {
    return formatoSerie(tipo) === 'AAAAMM8' ? '14 dígitos (AAAAMM y 8 de la serie)' : '10 dígitos';
}
export function limiteEntregaComprobante(fechaIso) {
    const d = String(fechaIso ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d))
        return '';
    const y = Number(d.slice(0, 4));
    const m = Number(d.slice(5, 7));
    const limite = quincenaDe(d) === 1 ? new Date(Date.UTC(y, m - 1, 15)) : new Date(Date.UTC(y, m, 0));
    let habiles = 0;
    while (habiles < 2) {
        limite.setUTCDate(limite.getUTCDate() + 1);
        const dia = limite.getUTCDay();
        if (dia !== 0 && dia !== 6)
            habiles += 1;
    }
    return limite.toISOString().slice(0, 10);
}
export function fechaTasaBcv(fechaIso) {
    const d = String(fechaIso ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d))
        return '';
    const f = new Date(`${d}T00:00:00Z`);
    if (Number.isNaN(f.getTime()))
        return '';
    const dia = f.getUTCDay();
    if (dia === 6)
        f.setUTCDate(f.getUTCDate() + 2);
    else if (dia === 0)
        f.setUTCDate(f.getUTCDate() + 1);
    return f.toISOString().slice(0, 10);
}
export function enBolivares(monto, moneda, tasa) {
    const m = n0(monto);
    if (m === 0)
        return 0;
    if (String(moneda ?? '').toUpperCase() === 'BS')
        return r2(m);
    const t = n0(tasa);
    return t > 0 ? r2(m * t) : 0;
}
export function totalesPorImpuesto(filas) {
    const out = { iva: 0, islr: 0, municipal: 0, regional: 0, igtf: 0 };
    for (const f of filas) {
        if (f.anulada)
            continue;
        const factor = f.tipoDocumento === 'nota_credito' ? -1 : 1;
        out[f.tipo] = r2(out[f.tipo] + n0(f.monto) * factor);
    }
    return out;
}
export function totalRetenido(filas) {
    return r2(filas.filter((f) => !f.anulada).reduce((a, f) => {
        const factor = f.tipoDocumento === 'nota_credito' ? -1 : 1;
        return a + n0(f.monto) * factor;
    }, 0));
}
export const DIRECCIONES = [
    { key: 'recibida', label: 'Retención recibida', corto: 'Recibida' },
    { key: 'practicada', label: 'Retención practicada', corto: 'Practicada' },
];
export function labelDireccion(d) {
    return DIRECCIONES.find((x) => x.key === d)?.label ?? '—';
}
export const ESTADOS_RETENCION = [
    { key: 'registrada', label: 'Registrada' },
    { key: 'declarada', label: 'Declarada' },
];
export function labelEstadoRetencion(e) {
    return ESTADOS_RETENCION.find((x) => x.key === e)?.label ?? '—';
}
export function esRecuperable(tipo) {
    return tipo !== 'igtf';
}
export function resumenLibro(filas) {
    const out = { aFavor: 0, igtfPagado: 0, porEnterar: 0, enterado: 0, registros: 0, anulados: 0 };
    for (const f of filas) {
        if (f.anulada) {
            out.anulados += 1;
            continue;
        }
        out.registros += 1;
        const factor = f.tipoDocumento === 'nota_credito' ? -1 : 1;
        const m = n0(f.monto) * factor;
        if (f.tipo === 'igtf') {
            out.igtfPagado = r2(out.igtfPagado + m);
            continue;
        }
        if (f.direccion === 'recibida') {
            out.aFavor = r2(out.aFavor + m);
            continue;
        }
        if (f.estado === 'declarada')
            out.enterado = r2(out.enterado + m);
        else
            out.porEnterar = r2(out.porEnterar + m);
    }
    return out;
}
export function totalesPorMoneda(filas) {
    const grupos = new Map();
    for (const f of filas) {
        const g = grupos.get(f.moneda);
        if (g)
            g.push(f);
        else
            grupos.set(f.moneda, [f]);
    }
    return [...grupos.keys()].sort((a, b) => a.localeCompare(b))
        .map((moneda) => ({ moneda, resumen: resumenLibro(grupos.get(moneda) ?? []) }));
}
export function significadoRetencion(tipo, direccion) {
    if (tipo === 'igtf')
        return 'IGTF percibido: no es recuperable, se registra como costo.';
    return direccion === 'recibida'
        ? 'Retención recibida: anticipo descontable en la declaración del impuesto.'
        : 'Retención practicada: monto pendiente de enteramiento al fisco.';
}
