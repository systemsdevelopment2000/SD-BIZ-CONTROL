// ============================================================================
// SD-BIZ-CONTROL — DEFINICIONES DE TIPOS GLOBALES Y FISCALES VENEZOLANOS
// ============================================================================

export type RIFPrefix = 'V' | 'E' | 'J' | 'G' | 'C' | 'P';

export type CondicionTributaria = 'CONTRIBUYENTE_ORDINARIO' | 'SUJETO_PASIVO_ESPECIAL' | 'CONTRIBUYENTE_FORMAL';

export type MedioEmisionFiscal = 'FORMA_LIBRE' | 'IMPRENTA' | 'MAQUINA_FISCAL' | 'DIGITAL';

export type MonedaCodigo = 'VES' | 'USD' | 'EUR';

export interface Empresa {
  id: string;
  razonSocial: string;
  nombreComercial: string;
  rif: string; // Ej: J-40891234-5
  domicilioFiscal: string;
  telefono: string;
  email: string;
  logotipoUrl?: string;
  actividadEconomica: string;
  representanteLegal: string;
  cedulaRepresentante: string;
  condicionTributaria: CondicionTributaria;
  esSujetoPasivoEspecial: boolean;
  numeroResolucionEspecial?: string;
  fechaResolucionEspecial?: string;
  esAgenteRetencionIVA: boolean;
  esAgenteRetencionISLR: boolean;
  esAgentePercepcionIGTF: boolean;
  monedaFuncional: MonedaCodigo;
  medioEmisionPredeterminado: MedioEmisionFiscal;
  activo: boolean;
}

export interface Sucursal {
  id: string;
  empresaId: string;
  codigo: string;
  nombre: string;
  direccion: string;
  telefono: string;
  esPrincipal: boolean;
}

export interface Almacen {
  id: string;
  empresaId: string;
  sucursalId: string;
  codigo: string;
  nombre: string;
  ubicacion: string;
  esPredeterminado: boolean;
}

export interface Usuario {
  id: string;
  email: string;
  nombreCompleto: string;
  rol: string;
  empresaId: string;
  sucursalId: string;
}

export interface TasaBCV {
  id: string;
  monedaOrigen: MonedaCodigo;
  monedaDestino: MonedaCodigo;
  tasa: number;
  fechaVigencia: string;
  fechaPublicacion: string;
  fuente: string;
  esOficial: boolean;
}

export interface ReglaFiscal {
  id: string;
  codigo: string;
  nombre: string;
  tipoImpuesto: 'IVA' | 'IGTF' | 'ISLR' | 'MUNICIPAL';
  alicuotaPorcentaje: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string;
  normativaLegal: string;
  activo: boolean;
}

export interface ConceptoRetencionISLR {
  id: string;
  codigo: string;
  descripcion: string;
  baseImponiblePorcentaje: number;
  alicuotaPersonaNatural: number;
  sustraendoFactorUT: number;
  alicuotaPersonaJuridica: number;
  baseLegal: string;
}

export interface Cliente {
  id: string;
  empresaId: string;
  codigo: string;
  tipoPersona: 'NATURAL' | 'JURIDICA';
  rifCedula: string;
  razonSocial: string;
  nombreComercial?: string;
  direccionFiscal: string;
  direccionDespacho?: string;
  telefono: string;
  email: string;
  contacto?: string;
  condicionTributaria: CondicionTributaria;
  esSujetoPasivoEspecial: boolean;
  esAgenteRetencionIVA: boolean;
  porcentajeRetencionIVA: number;
  limiteCreditoUSD: number;
  diasCredito: number;
  bloqueadoPorMorosidad: boolean;
  monedaPreferida: MonedaCodigo;
  saldoPendienteUSD: number;
}

export interface Proveedor {
  id: string;
  empresaId: string;
  codigo: string;
  rif: string;
  razonSocial: string;
  direccionFiscal: string;
  telefono: string;
  email: string;
  condicionTributaria: CondicionTributaria;
  esSujetoPasivoEspecial: boolean;
  conceptoISLRDefectoId?: string;
  diasCredito: number;
  datosBancarios: string;
  saldoPendienteUSD: number;
}

export interface Producto {
  manejaLotes?:boolean;
  id: string;
  empresaId: string;
  codigoInterno: string;
  codigoBarras?: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  unidadMedida: string;
  tipoProducto: 'BIEN' | 'SERVICIO' | 'KIT';
  clasificacionFiscal: 'GRAVADO_GENERAL' | 'GRAVADO_REDUCIDO' | 'EXENTO' | 'EXONERADO';
  alicuotaIVAPorcentaje: number;
  costoCompraUSD: number;
  costoPromedioUSD: number;
  precioVentaUSD: number;
  porcentajeMargen: number;
  stockMinimo: number;
  stockActual: number;
  ubicacionAlmacen?: string;
  imagenUrl?: string;
  activo: boolean;
}

export interface MovimientoKardex {
  id: string;
  fechaHora: string;
  productoId: string;
  almacenId: string;
  tipoMovimiento: 'ENTRADA_COMPRA' | 'SALIDA_VENTA' | 'DEVOLUCION_VENTA' | 'TRASLADO' | 'AJUSTE';
  cantidad: number;
  costoUnitarioUSD: number;
  costoTotalUSD: number;
  existenciaAnterior: number;
  existenciaPosterior: number;
  documentoTipo: string;
  documentoNumero: string;
  usuario: string;
}

export interface DetalleVenta {
  id?:string;devuelto?:number;lotes?:string;
  productoId: string;
  codigo: string;
  descripcion: string;
  cantidad: number;
  precioUnitarioUSD: number;
  clasificacionFiscal: 'GRAVADO_GENERAL' | 'GRAVADO_REDUCIDO' | 'EXENTO' | 'EXONERADO';
  alicuotaIVA: number;
  subtotalBrutoUSD: number;
  montoIVAUSD: number;
  subtotalNetoUSD: number;
}

export interface FacturaVenta {
  montoExoneradoUSD?: number;
  medio?: string;
  pagoUSD?: number;
  pagoVES?: number;
  id: string;
  empresaId: string;
  sucursalId: string;
  almacenId: string;
  clienteId: string;
  cliente: Cliente;
  serie: string;
  numeroFactura: string;
  numeroControl: string;
  medioEmision: MedioEmisionFiscal;
  fechaEmision: string;
  horaEmision: string;
  condicionPago: 'CONTADO' | 'CREDITO';
  fechaVencimiento: string;
  tasaBCVAplicada: number;
  
  subtotalBrutoUSD: number;
  baseImponibleGeneralUSD: number;
  montoIVAGeneralUSD: number;
  baseImponibleReducidaUSD: number;
  montoIVAReducidoUSD: number;
  montoExentoUSD: number;
  
  aplicaIGTF: boolean;
  baseImponibleIGTFUSD: number;
  montoIGTFUSD: number;
  
  totalFacturaUSD: number;
  totalFacturaVES: number;
  
  estado: 'EMITIDA' | 'ANULADA_POR_NC' | 'PAGADA' | 'PENDIENTE';
  detalles: DetalleVenta[];
  observaciones?: string;
}

export interface FacturaCompra {
  id: string;
  empresaId: string;
  proveedorId: string;
  proveedor: Proveedor;
  numeroFacturaProveedor: string;
  numeroControlProveedor: string;
  fechaEmision: string;
  fechaRecepcion: string;
  condicionPago: 'CONTADO' | 'CREDITO';
  fechaVencimiento: string;
  tasaBCVAplicada: number;
  subtotalUSD: number;
  montoIVAUSD: number;
  totalUSD: number;
  totalVES: number;
  estado: 'RECIBIDA' | 'PAGADA' | 'PENDIENTE';
  montoRetencionIVAVES?: number;
  montoRetencionISLRVES?: number;
}

export interface ComprobanteRetencionIVA {
  id: string;
  numeroComprobante: string;
  fechaEmision: string;
  periodoFiscal: string;
  proveedor: Proveedor;
  facturaNumero: string;
  facturaControl: string;
  baseImponibleVES: number;
  totalIVAVES: number;
  porcentajeRetencion: number;
  montoRetenidoVES: number;
}

export interface CuentaContable {
  codigo: string;
  nombre: string;
  nivel: number;
  tipo: 'ACTIVO' | 'PASIVO' | 'PATRIMONIO' | 'INGRESO' | 'COSTO' | 'GASTO';
  naturaleza: 'DEUDORA' | 'ACREEDORA';
  saldoUSD: number;
  saldoVES: number;
}

export interface AsientoContable {
  id: string;
  numeroAsiento: string;
  fecha: string;
  descripcion: string;
  origen: string;
  lineas: {
    cuentaCodigo: string;
    cuentaNombre: string;
    debeVES: number;
    haberVES: number;
    debeUSD: number;
    haberUSD: number;
  }[];
  totalDebeVES: number;
  totalHaberVES: number;
  totalDebeUSD: number;
  totalHaberUSD: number;
}
