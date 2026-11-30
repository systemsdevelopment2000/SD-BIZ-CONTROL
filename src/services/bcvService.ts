// ============================================================================
// SD-BIZ-CONTROL — SERVICIO DE TASA OFICIAL DEL BANCO CENTRAL DE VENEZUELA (BCV)
// ============================================================================

import { TasaBCV } from '../types';

export const HISTORICO_TASAS_BCV: TasaBCV[] = [
  {
    id: 'tasa-2026-11-30',
    monedaOrigen: 'USD',
    monedaDestino: 'VES',
    tasa: 54.3850,
    fechaVigencia: '2026-11-30',
    fechaPublicacion: '2026-11-27',
    fuente: 'Banco Central de Venezuela (Cierre Mesas de Cambio)',
    esOficial: true
  },
  {
    id: 'tasa-2026-11-27',
    monedaOrigen: 'USD',
    monedaDestino: 'VES',
    tasa: 54.1200,
    fechaVigencia: '2026-11-27',
    fechaPublicacion: '2026-11-26',
    fuente: 'Banco Central de Venezuela',
    esOficial: true
  },
  {
    id: 'tasa-2026-11-26',
    monedaOrigen: 'USD',
    monedaDestino: 'VES',
    tasa: 53.9400,
    fechaVigencia: '2026-11-26',
    fechaPublicacion: '2026-11-25',
    fuente: 'Banco Central de Venezuela',
    esOficial: true
  }
];

export function getTasaVigenteBCV(fecha?: string): TasaBCV {
  const targetDate = fecha || '2026-11-30';
  const found = HISTORICO_TASAS_BCV.find(t => t.fechaVigencia === targetDate);
  return found || HISTORICO_TASAS_BCV[0];
}

export function convertirUSDaVES(montoUSD: number, tasaBCV: number = 54.3850): number {
  return Math.round((montoUSD * tasaBCV + Number.EPSILON) * 100) / 100;
}

export function convertirVESaUSD(montoVES: number, tasaBCV: number = 54.3850): number {
  return Math.round((montoVES / tasaBCV + Number.EPSILON) * 10000) / 10000;
}
