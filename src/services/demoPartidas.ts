import type { FacturaVenta } from '../types';
import { partidas } from '../../server/libro.js';
export function demoPartidas(f: FacturaVenta) {
  return partidas({
    tipo: 'VENTAS',
    tasa: f.tasaBCVAplicada,
    medio: f.medio,
    credito: f.condicionPago === 'CREDITO',
    total: f.totalFacturaUSD,
    impuestos: f,
  }).map((l) => ({
    cuentaCodigo: l.codigo,
    cuentaNombre: l.nombre,
    debeUSD: l.debe_usd,
    haberUSD: l.haber_usd,
    debeVES: l.debe_ves,
    haberVES: l.haber_ves,
  }));
}
