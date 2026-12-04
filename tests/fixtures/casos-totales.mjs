const emisor = { esSujetoPasivoEspecial: true, esAgentePercepcionIGTF: true };
const detalle = (clasificacionFiscal, cantidad, precioUnitarioUSD) => ({
  clasificacionFiscal, cantidad, precioUnitarioUSD
});
const lineas = [
  detalle('GRAVADO_GENERAL', 3, 7.33759),
  detalle('GRAVADO_REDUCIDO', 1.5, 12.14569),
  detalle('EXENTO', 2, 2.07),
  detalle('EXONERADO', 1, 4.99997)
];

export const casos = [
  { nombre: 'valores por defecto', lineas, emisor, tasaBCV: 93.1587 },
  { nombre: 'efectivo en divisas', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'DIVISA_EFECTIVO', porcentajePagoEnDivisasEfectivo: 25 },
  { nombre: 'transferencia externa', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'DIVISA_TRANSFERENCIA_EXTERNA' },
  { nombre: 'transferencia local', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'BOLIVARES_TRANSFERENCIA' },
  { nombre: 'pago móvil', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'PAGO_MOVIL' },
  { nombre: 'mixto parcial', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'MIXTO', porcentajePagoEnDivisasEfectivo: 37.5 },
  { nombre: 'mixto sin divisas', lineas, emisor, tasaBCV: 93.1587, medioCobro: 'MIXTO', porcentajePagoEnDivisasEfectivo: 0 },
  { nombre: 'emisor especial sin percepción', lineas, emisor: { ...emisor, esAgentePercepcionIGTF: false }, tasaBCV: 93.1587 },
  { nombre: 'emisor no especial con percepción', lineas, emisor: { ...emisor, esSujetoPasivoEspecial: false }, tasaBCV: 93.1587 },
  { nombre: 'sin líneas', lineas: [], emisor, tasaBCV: 93.1587, medioCobro: 'PAGO_MOVIL' },
  { nombre: 'factura de un ítem', lineas: [detalle('GRAVADO_GENERAL', 1, 7.33759)], emisor, tasaBCV: 93.1587 },
  { nombre: 'efectivo POS de dos ítems', lineas: [detalle('GRAVADO_GENERAL', 2, 7.33759)], emisor, tasaBCV: 93.1587 }
];
