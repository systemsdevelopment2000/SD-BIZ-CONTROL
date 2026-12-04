// ============================================================================
// SD-BIZ-CONTROL — MOTOR FISCAL CENTRALIZADO Y VERSIONADO (SENIAT / VENEZUELA)
// ============================================================================

import { calcularTotalesVenta } from '@sd/totales-venta';
import type { MedioCobro, TotalesVenta } from '@sd/totales-venta';
import type { DetalleVenta, Empresa } from '../types';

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

export type FiscalCalculationResult = TotalesVenta;

export function calculateFiscalOperation(
  items: DetalleVenta[],
  empresa: Empresa,
  tasaBCV: number,
  medioCobro?: MedioCobro,
  porcentajePagoEnDivisasEfectivo?: number
): FiscalCalculationResult {
  return calcularTotalesVenta({
    lineas: items,
    emisor: empresa,
    tasaBCV,
    medioCobro,
    porcentajePagoEnDivisasEfectivo
  });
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
