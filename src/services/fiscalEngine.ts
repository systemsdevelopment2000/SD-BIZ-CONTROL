// ============================================================================
// SD-BIZ-CONTROL — MOTOR FISCAL CENTRALIZADO Y VERSIONADO (SENIAT / VENEZUELA)
// ============================================================================

import { DetalleVenta, Empresa, Cliente, ReglaFiscal } from '../types';

/**
 * Validador del Registro Único de Información Fiscal (RIF) de Venezuela.
 * Aplica el algoritmo matemático del dígito verificador módulo 11.
 * 
 * NOTA LEGAL OBLIGATORIA:
 * La validación matemática de formato y dígito verificador NO sustituye
 * la consulta o comprobación oficial del registro ante el portal fiscal del SENIAT.
 */
export function validateVenezuelanRIF(rif: string): {
  isValid: boolean;
  message: string;
  formattedRif?: string;
} {
  if (!rif || typeof rif !== 'string') {
    return { isValid: false, message: 'El RIF o Cédula no puede estar vacío.' };
  }

  const clean = rif.trim().toUpperCase().replace(/[^VEJGC0-9]/g, '');

  // Formato esperado: Letra seguida de 8 o 9 dígitos
  const regex = /^([VEJGC])(\d{8,9})$/;
  const match = clean.match(regex);

  if (!match) {
    return {
      isValid: false,
      message: 'Formato inválido. Debe iniciar con V, E, J, G o C seguido de 8 o 9 dígitos (Ej: J-12345678-9).'
    };
  }

  const prefix = match[1];
  const digits = match[2];

  // Si tiene 8 dígitos, el último suele ser el dígito verificador
  let body = '';
  let checkDigit = 0;

  if (digits.length === 9) {
    body = digits.substring(0, 8);
    checkDigit = parseInt(digits.charAt(8), 10);
  } else {
    body = digits.substring(0, 7).padStart(8, '0');
    checkDigit = parseInt(digits.charAt(7), 10);
  }

  // Factores multiplicadores oficiales SENIAT
  const factors = [4, 3, 2, 7, 6, 5, 4, 3, 2];
  
  let prefixVal = 0;
  switch (prefix) {
    case 'V': prefixVal = 1; break;
    case 'E': prefixVal = 2; break;
    case 'J': prefixVal = 3; break;
    case 'P': prefixVal = 4; break;
    case 'G': prefixVal = 5; break;
    case 'C': prefixVal = 3; break; // Se evalúa con factor legal
    default: prefixVal = 0;
  }

  let sum = prefixVal * factors[0];
  for (let i = 0; i < 8; i++) {
    sum += parseInt(body.charAt(i), 10) * factors[i + 1];
  }

  const remainder = sum % 11;
  let calculatedDigit = 11 - remainder;
  if (calculatedDigit >= 10) {
    calculatedDigit = 0;
  }

  const isMathValid = calculatedDigit === checkDigit;
  const formatted = `${prefix}-${body}-${checkDigit}`;

  return {
    isValid: isMathValid,
    formattedRif: formatted,
    message: isMathValid
      ? `Formato y dígito verificador matemáticamente válidos (${formatted}). No sustituye comprobación oficial SENIAT.`
      : `Dígito verificador incorrecto. El dígito calculado es ${calculatedDigit}, pero se ingresó ${checkDigit}.`
  };
}

/**
 * Interfaz de resultados del cálculo fiscal discriminado
 */
export interface FiscalCalculationResult {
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

/**
 * Calcula de forma centralizada y atómica los impuestos de una operación
 * respetando la alícuota por ítem, condición del sujeto pasivo y tasa BCV.
 */
export function calculateFiscalOperation(
  items: DetalleVenta[],
  empresa: Empresa,
  tasaBCV: number,
  medioCobro: 'BOLIVARES_TRANSFERENCIA' | 'DIVISA_EFECTIVO' | 'DIVISA_TRANSFERENCIA_EXTERNA' | 'PAGO_MOVIL' | 'MIXTO' = 'DIVISA_EFECTIVO',
  porcentajePagoEnDivisasEfectivo: number = 100
): FiscalCalculationResult {
  let subtotalBruto = 0;
  let baseGeneral = 0;
  let baseReducida = 0;
  let montoExento = 0;
  let montoExonerado = 0;

  for (const item of items) {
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

  // Cálculo de IVA (Alícuotas legales vigentes: 16% General, 8% Reducida)
  const montoIVAGeneral = roundNumber(baseGeneral * 0.16, 4);
  const montoIVAReducido = roundNumber(baseReducida * 0.08, 4);
  const totalIVA = roundNumber(montoIVAGeneral + montoIVAReducido, 4);

  // Subtotal con IVA
  const subtotalConIVA = roundNumber(baseGeneral + baseReducida + montoExento + montoExonerado + totalIVA, 4);

  // Determinación estricta de IGTF (Ley del IGTF / Gaceta Extraordinaria 6.687):
  // 1. El emisor DEBE ser Agente de Percepción / Sujeto Pasivo Especial
  // 2. El pago debe realizarse en divisas o criptoactivos no emitidos por la República
  // 3. Sin intervención de entidades financieras bancarias nacionales (Efectivo en divisa o pasarela internacional)
  const esAgentePercepcion = empresa.esSujetoPasivoEspecial && empresa.esAgentePercepcionIGTF;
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

/**
 * Cálculo de Retención de ISLR por concepto y tipo de persona (Decreto 1.808)
 */
export function calculateRetentionISLR(
  montoBaseUSD: number,
  tasaBCV: number,
  tipoPersona: 'NATURAL' | 'JURIDICA',
  alicuotaPorcentaje: number,
  porcentajeBase: number = 100,
  sustraendoFactorUT: number = 0,
  valorUnidadTributariaVES: number = 9.00 // Valor oficial actualizado
): {
  baseVES: number;
  montoRetenidoVES: number;
  montoRetenidoUSD: number;
  sustraendoAplicadoVES: number;
} {
  const baseVES = roundNumber((montoBaseUSD * (porcentajeBase / 100)) * tasaBCV, 2);
  const retencionBruta = baseVES * (alicuotaPorcentaje / 100);

  let sustraendoVES = 0;
  if (tipoPersona === 'NATURAL' && sustraendoFactorUT > 0) {
    sustraendoVES = roundNumber(valorUnidadTributariaVES * sustraendoFactorUT, 2);
  }

  const retencionNeta = Math.max(0, roundNumber(retencionBruta - sustraendoVES, 2));
  const retencionUSD = roundNumber(retencionNeta / tasaBCV, 4);

  return {
    baseVES,
    montoRetenidoVES: retencionNeta,
    montoRetenidoUSD: retencionUSD,
    sustraendoAplicadoVES: sustraendoVES
  };
}

/**
 * Redondeo decimal seguro para cálculos monetarios
 */
export function roundNumber(num: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}
