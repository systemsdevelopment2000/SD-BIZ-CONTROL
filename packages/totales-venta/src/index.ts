export type ClasificacionFiscal =
  | 'GRAVADO_GENERAL' | 'GRAVADO_REDUCIDO' | 'EXENTO' | 'EXONERADO';

export type MedioCobro =
  | 'BOLIVARES_TRANSFERENCIA' | 'DIVISA_EFECTIVO' | 'DIVISA_TRANSFERENCIA_EXTERNA' | 'PAGO_MOVIL' | 'MIXTO';

export interface LineaVenta {
  cantidad: number;
  precioUnitarioUSD: number;
  clasificacionFiscal: ClasificacionFiscal;
}

export interface DatosFiscalesEmisor {
  esSujetoPasivoEspecial: boolean;
  esAgentePercepcionIGTF: boolean;
}

export interface EntradaTotalesVenta {
  lineas: readonly LineaVenta[];
  emisor: DatosFiscalesEmisor;
  tasaBCV: number;
  medioCobro?: MedioCobro;
  porcentajePagoEnDivisasEfectivo?: number;
}

export interface TotalesVenta {
  subtotalBrutoUSD: number;
  descuentoTotalUSD: number;
  baseImponibleGeneralUSD: number; // 16%
  montoIVAGeneralUSD: number;
  baseImponibleReducidaUSD: number; // 8%
  montoIVAReducidoUSD: number;
  montoExentoUSD: number;
  montoExoneradoUSD: number;
  totalIVAUSD: number;

  // IGTF 3%
  aplicaIGTF: boolean;
  baseImponibleIGTFUSD: number;
  montoIGTFUSD: number;

  // Totales
  totalUSD: number;
  totalVES: number;

  // Retenciones si el pagador/comprador es Agente de Retención
  retencionIVA75_USD: number;
  retencionIVA100_USD: number;
  retencionIVA75_VES: number;
  retencionIVA100_VES: number;
}

/** Calcula los totales de venta en USD y VES con la política fiscal de esta versión. */
export function calcularTotalesVenta({
  lineas,
  emisor,
  tasaBCV,
  medioCobro = 'DIVISA_EFECTIVO',
  porcentajePagoEnDivisasEfectivo = 100
}: EntradaTotalesVenta): TotalesVenta {
  let subtotalBruto = 0;
  let baseGeneral = 0;
  let baseReducida = 0;
  let montoExento = 0;
  let montoExonerado = 0;

  for (const item of lineas) {
    const itemSubtotal = roundNumber(item.cantidad * item.precioUnitarioUSD, 4);
    subtotalBruto += itemSubtotal;

    if (item.clasificacionFiscal === 'GRAVADO_GENERAL') {
      baseGeneral += itemSubtotal;
    } else if (item.clasificacionFiscal === 'GRAVADO_REDUCIDO') {
      baseReducida += itemSubtotal;
    } else if (item.clasificacionFiscal === 'EXENTO') {
      montoExento += itemSubtotal;
    } else if (item.clasificacionFiscal === 'EXONERADO') {
      montoExonerado += itemSubtotal;
    }
  }

  // Alícuotas de IVA aplicadas por el motor original.
  const montoIVAGeneral = roundNumber(baseGeneral * 0.16, 4);
  const montoIVAReducido = roundNumber(baseReducida * 0.08, 4);
  const totalIVA = roundNumber(montoIVAGeneral + montoIVAReducido, 4);

  // Subtotal con IVA
  const subtotalConIVA = roundNumber(baseGeneral + baseReducida + montoExento + montoExonerado + totalIVA, 4);

  // Determinación estricta de IGTF (Ley del IGTF / Gaceta Extraordinaria 6.687):
  // 1. El emisor DEBE ser Agente de Percepción / Sujeto Pasivo Especial
  // 2. El pago debe realizarse en divisas o criptoactivos no emitidos por la República
  // 3. Sin intervención de entidades financieras bancarias nacionales (Efectivo en divisa o pasarela internacional)
  const esAgentePercepcion = emisor.esSujetoPasivoEspecial && emisor.esAgentePercepcionIGTF;
  const esPagoEnDivisasDirecto = medioCobro === 'DIVISA_EFECTIVO' || medioCobro === 'DIVISA_TRANSFERENCIA_EXTERNA' || (medioCobro === 'MIXTO' && porcentajePagoEnDivisasEfectivo > 0);

  let aplicaIGTF = false;
  let baseImponibleIGTF = 0;
  let montoIGTF = 0;

  if (esAgentePercepcion && esPagoEnDivisasDirecto) {
    aplicaIGTF = true;
    const factorDivisa = medioCobro === 'MIXTO' ? (porcentajePagoEnDivisasEfectivo / 100) : 1;
    baseImponibleIGTF = roundNumber(subtotalConIVA * factorDivisa, 4);
    montoIGTF = roundNumber(baseImponibleIGTF * 0.03, 4); // 3% Alícuota IGTF
  }

  const totalUSD = roundNumber(subtotalConIVA + montoIGTF, 4);
  const totalVES = roundNumber(totalUSD * tasaBCV, 2);

  // Retenciones referenciales de IVA (Providencia SNAT/2025/000054)
  const retencion75_USD = roundNumber(totalIVA * 0.75, 4);
  const retencion100_USD = roundNumber(totalIVA * 1.00, 4);
  const retencion75_VES = roundNumber(retencion75_USD * tasaBCV, 2);
  const retencion100_VES = roundNumber(retencion100_USD * tasaBCV, 2);

  return {
    subtotalBrutoUSD: roundNumber(subtotalBruto, 4),
    descuentoTotalUSD: 0,
    baseImponibleGeneralUSD: roundNumber(baseGeneral, 4),
    montoIVAGeneralUSD: montoIVAGeneral,
    baseImponibleReducidaUSD: roundNumber(baseReducida, 4),
    montoIVAReducidoUSD: montoIVAReducido,
    montoExentoUSD: roundNumber(montoExento, 4),
    montoExoneradoUSD: roundNumber(montoExonerado, 4),
    totalIVAUSD: totalIVA,
    aplicaIGTF,
    baseImponibleIGTFUSD: baseImponibleIGTF,
    montoIGTFUSD: montoIGTF,
    totalUSD,
    totalVES,
    retencionIVA75_USD: retencion75_USD,
    retencionIVA100_USD: retencion100_USD,
    retencionIVA75_VES: retencion75_VES,
    retencionIVA100_VES: retencion100_VES
  };
}

function roundNumber(num: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}
