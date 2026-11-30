// ============================================================================
// SD-BIZ-CONTROL — DATOS SEMILLA REALISTAS DE EMPRESAS Y NEGOCIOS VENEZOLANOS
// ============================================================================

import { Empresa, Sucursal, Almacen, Cliente, Proveedor, Producto, FacturaVenta, FacturaCompra, MovimientoKardex, AsientoContable } from '../types';

export const EMPRESAS_DEMO: Empresa[] = [
  {
    id: 'emp-001',
    razonSocial: 'DISTRIBUIDORA INDUSTRIAL GUAYANA, C.A.',
    nombreComercial: 'DIGUAYANA ERP',
    rif: 'J-40891234-5',
    domicilioFiscal: 'Av. Las Américas, Edif. Empresarial Guayana, Piso 4, Ofic. 4-B, Puerto Ordaz, Edo. Bolívar',
    telefono: '+58 286 9234567',
    email: 'administracion@diguayana.com.ve',
    actividadEconomica: 'Comercio al mayor de suministros industriales, maquinarias y servicios de ingeniería',
    representanteLegal: 'Carlos Eduardo Mendoza Silva',
    cedulaRepresentante: 'V-14238912',
    condicionTributaria: 'SUJETO_PASIVO_ESPECIAL',
    esSujetoPasivoEspecial: true,
    numeroResolucionEspecial: 'SNAT/GTI/SPE-2023-00491',
    fechaResolucionEspecial: '2023-04-15',
    esAgenteRetencionIVA: true,
    esAgenteRetencionISLR: true,
    esAgentePercepcionIGTF: true,
    monedaFuncional: 'VES',
    medioEmisionPredeterminado: 'FORMA_LIBRE',
    activo: true
  },
  {
    id: 'emp-002',
    razonSocial: 'COMERCIALIZADORA ÁVILA SERVICES, S.A.',
    nombreComercial: 'ÁVILA SUPPLY',
    rif: 'J-31298456-0',
    domicilioFiscal: 'Av. Francisco de Miranda, Centro Lido, Torre B, Piso 8, Chacao, Caracas, Miranda',
    telefono: '+58 212 9538800',
    email: 'contacto@avilasupply.com.ve',
    actividadEconomica: 'Distribución de repuestos automotrices, lubricantes y consumibles',
    representanteLegal: 'Mariana Coromoto Delgado',
    cedulaRepresentante: 'V-16789456',
    condicionTributaria: 'CONTRIBUYENTE_ORDINARIO',
    esSujetoPasivoEspecial: false,
    esAgenteRetencionIVA: false,
    esAgenteRetencionISLR: false,
    esAgentePercepcionIGTF: false,
    monedaFuncional: 'VES',
    medioEmisionPredeterminado: 'FORMA_LIBRE',
    activo: true
  }
];

export const SUCURSALES_DEMO: Sucursal[] = [
  {
    id: 'suc-001',
    empresaId: 'emp-001',
    codigo: 'SUC-PTO-01',
    nombre: 'Sede Principal Puerto Ordaz',
    direccion: 'Zona Industrial Unare II, Galpón 44, Puerto Ordaz',
    telefono: '+58 286 9234567',
    esPrincipal: true
  },
  {
    id: 'suc-002',
    empresaId: 'emp-001',
    codigo: 'SUC-CCS-02',
    nombre: 'Sucursal Caracas',
    direccion: 'Av. Libertador, Centro Comercial Los Cedros, Nivel 1',
    telefono: '+58 212 7934411',
    esPrincipal: false
  }
];

export const ALMACENES_DEMO: Almacen[] = [
  {
    id: 'alm-001',
    empresaId: 'emp-001',
    sucursalId: 'suc-001',
    codigo: 'ALM-UNARE-01',
    nombre: 'Almacén Principal de Repuestos',
    ubicacion: 'Nave A - Pasillos 1 al 10',
    esPredeterminado: true
  },
  {
    id: 'alm-002',
    empresaId: 'emp-001',
    sucursalId: 'suc-001',
    codigo: 'ALM-LUBRICANTES-02',
    nombre: 'Almacén de Líquidos y Lubricantes',
    ubicacion: 'Nave B - Área Contenida',
    esPredeterminado: false
  }
];

export const CLIENTES_DEMO: Cliente[] = [
  {
    id: 'cli-001',
    empresaId: 'emp-001',
    codigo: 'CLI-00101',
    tipoPersona: 'JURIDICA',
    rifCedula: 'J-29834712-1',
    razonSocial: 'CONSORCIO METALÚRGICO DEL SUR, C.A.',
    nombreComercial: 'COMETSUR',
    direccionFiscal: 'Zona Industrial Matanzas, Parcela 12, Ciudad Guayana',
    telefono: '+58 286 9941122',
    email: 'compras@cometsur.com.ve',
    contacto: 'Ing. Roberto Gómez',
    condicionTributaria: 'SUJETO_PASIVO_ESPECIAL',
    esSujetoPasivoEspecial: true,
    esAgenteRetencionIVA: true,
    porcentajeRetencionIVA: 75.00,
    limiteCreditoUSD: 15000.00,
    diasCredito: 30,
    bloqueadoPorMorosidad: false,
    monedaPreferida: 'USD',
    saldoPendienteUSD: 2450.00
  },
  {
    id: 'cli-002',
    empresaId: 'emp-001',
    codigo: 'CLI-00102',
    tipoPersona: 'JURIDICA',
    rifCedula: 'J-30491823-4',
    razonSocial: 'INVERSIONES Y SUMINISTROS SANTA FE, S.A.',
    nombreComercial: 'SANTA FE INSUMOS',
    direccionFiscal: 'Calle Cuchivero, Edif. Torre Loreto, PB, Alta Vista, Puerto Ordaz',
    telefono: '+58 286 9623344',
    email: 'administracion@insumosantafe.com',
    contacto: 'Lic. Laura Medina',
    condicionTributaria: 'CONTRIBUYENTE_ORDINARIO',
    esSujetoPasivoEspecial: false,
    esAgenteRetencionIVA: false,
    porcentajeRetencionIVA: 0,
    limiteCreditoUSD: 5000.00,
    diasCredito: 15,
    bloqueadoPorMorosidad: false,
    monedaPreferida: 'USD',
    saldoPendienteUSD: 850.00
  },
  {
    id: 'cli-003',
    empresaId: 'emp-001',
    codigo: 'CLI-00103',
    tipoPersona: 'NATURAL',
    rifCedula: 'V-18456123-4',
    razonSocial: 'ALEJANDRO JOSÉ MORALES SÁNCHEZ',
    direccionFiscal: 'Av. Guayana, Urb. Villa Alianza, Qta. Los Robles, Ciudad Guayana',
    telefono: '+58 414 8567789',
    email: 'alejandro.morales@gmail.com',
    condicionTributaria: 'CONTRIBUYENTE_ORDINARIO',
    esSujetoPasivoEspecial: false,
    esAgenteRetencionIVA: false,
    porcentajeRetencionIVA: 0,
    limiteCreditoUSD: 500.00,
    diasCredito: 0,
    bloqueadoPorMorosidad: false,
    monedaPreferida: 'USD',
    saldoPendienteUSD: 0.00
  }
];

export const PROVEEDORES_DEMO: Proveedor[] = [
  {
    id: 'prov-001',
    empresaId: 'emp-001',
    codigo: 'PRV-001',
    rif: 'J-00045678-2',
    razonSocial: 'MANUFACTURAS Y RODAMIENTOS DE VENEZUELA, S.A.',
    direccionFiscal: 'Zona Industrial Castillito, Galpón 5, San Diego, Edo. Carabobo',
    telefono: '+58 241 8712200',
    email: 'ventas@rodamientosvenezuela.com',
    condicionTributaria: 'SUJETO_PASIVO_ESPECIAL',
    esSujetoPasivoEspecial: true,
    diasCredito: 30,
    datosBancarios: 'Banesco Cta Corriente 0134-0012-34-0012345678 a nombre de Manufacturas y Rodamientos C.A.',
    saldoPendienteUSD: 3200.00
  },
  {
    id: 'prov-002',
    empresaId: 'emp-001',
    codigo: 'PRV-002',
    rif: 'J-30129845-6',
    razonSocial: 'LUBRICANTES Y QUÍMICOS NACIONALES, C.A.',
    direccionFiscal: 'Av. Principal Los Guayos, Complejo Industrial, Valencia, Edo. Carabobo',
    telefono: '+58 241 8345599',
    email: 'cobranzas@lubriquimicos.com.ve',
    condicionTributaria: 'SUJETO_PASIVO_ESPECIAL',
    esSujetoPasivoEspecial: true,
    diasCredito: 15,
    datosBancarios: 'Banco Mercantil Cta 0105-0045-12-0045123456 a nombre de Lubricantes y Químicos C.A.',
    saldoPendienteUSD: 1450.00
  }
];

export const PRODUCTOS_DEMO: Producto[] = [
  {
    id: 'prod-001',
    empresaId: 'emp-001',
    codigoInterno: 'ROD-SKF-6205',
    codigoBarras: '7316570512845',
    nombre: 'Rodamiento Rígido de Bolas SKF 6205-2RS',
    descripcion: 'Rodamiento de precisión blindado con sellos de caucho para maquinaria pesada',
    categoria: 'Rodamientos',
    unidadMedida: 'UND',
    tipoProducto: 'BIEN',
    clasificacionFiscal: 'GRAVADO_GENERAL',
    alicuotaIVAPorcentaje: 16.00,
    costoCompraUSD: 12.50,
    costoPromedioUSD: 12.50,
    precioVentaUSD: 24.00,
    porcentajeMargen: 92.00,
    stockMinimo: 10,
    stockActual: 85,
    ubicacionAlmacen: 'Estante A-4',
    activo: true
  },
  {
    id: 'prod-002',
    empresaId: 'emp-001',
    codigoInterno: 'LUB-15W40-SHELL',
    codigoBarras: '5011987145236',
    nombre: 'Aceite de Motor Rimula 15W-40 Balde 19L',
    descripcion: 'Lubricante sintético de alto rendimiento para motores diésel de carga pesada',
    categoria: 'Lubricantes',
    unidadMedida: 'UND',
    tipoProducto: 'BIEN',
    clasificacionFiscal: 'GRAVADO_GENERAL',
    alicuotaIVAPorcentaje: 16.00,
    costoCompraUSD: 68.00,
    costoPromedioUSD: 68.00,
    precioVentaUSD: 110.00,
    porcentajeMargen: 61.76,
    stockMinimo: 5,
    stockActual: 24,
    ubicacionAlmacen: 'Área B-Pailas',
    activo: true
  },
  {
    id: 'prod-003',
    empresaId: 'emp-001',
    codigoInterno: 'DISC-CORTE-4.5',
    codigoBarras: '4007220123985',
    nombre: 'Disco de Corte Abrasivo Pferd 4-1/2" x 1mm',
    descripcion: 'Disco ultrafino para corte rápido de acero al carbono e inoxidable',
    categoria: 'Abrasivos',
    unidadMedida: 'UND',
    tipoProducto: 'BIEN',
    clasificacionFiscal: 'GRAVADO_GENERAL',
    alicuotaIVAPorcentaje: 16.00,
    costoCompraUSD: 1.10,
    costoPromedioUSD: 1.10,
    precioVentaUSD: 2.20,
    porcentajeMargen: 100.00,
    stockMinimo: 50,
    stockActual: 320,
    ubicacionAlmacen: 'Estante C-2',
    activo: true
  },
  {
    id: 'prod-004',
    empresaId: 'emp-001',
    codigoInterno: 'SERV-MANT-PREV',
    nombre: 'Servicio de Inspección y Mantenimiento de Rodamientos',
    descripcion: 'Servicio técnico especializado en planta con alineación láser y vibraciones',
    categoria: 'Servicios Técnicos',
    unidadMedida: 'SERV',
    tipoProducto: 'SERVICIO',
    clasificacionFiscal: 'GRAVADO_GENERAL',
    alicuotaIVAPorcentaje: 16.00,
    costoCompraUSD: 0.00,
    costoPromedioUSD: 0.00,
    precioVentaUSD: 250.00,
    porcentajeMargen: 100.00,
    stockMinimo: 0,
    stockActual: 0,
    activo: true
  },
  {
    id: 'prod-005',
    empresaId: 'emp-001',
    codigoInterno: 'GUIA-AGRO-CARNE',
    nombre: 'Carne de Res en Canal (Rubro Primario Agropecuario)',
    descripcion: 'Rubro primario de producción nacional exento de IVA según Art. 18 Ley de IVA',
    categoria: 'Alimentos',
    unidadMedida: 'KG',
    tipoProducto: 'BIEN',
    clasificacionFiscal: 'EXENTO',
    alicuotaIVAPorcentaje: 0.00,
    costoCompraUSD: 3.20,
    costoPromedioUSD: 3.20,
    precioVentaUSD: 4.80,
    porcentajeMargen: 50.00,
    stockMinimo: 20,
    stockActual: 150,
    activo: true
  }
];

export const FACTURAS_VENTA_DEMO: FacturaVenta[] = [
  {
    id: 'fac-001',
    empresaId: 'emp-001',
    sucursalId: 'suc-001',
    almacenId: 'alm-001',
    clienteId: 'cli-001',
    cliente: CLIENTES_DEMO[0],
    serie: 'A',
    numeroFactura: '00001045',
    numeroControl: '00-00045231',
    medioEmision: 'FORMA_LIBRE',
    fechaEmision: '2026-11-28',
    horaEmision: '10:30:00',
    condicionPago: 'CREDITO',
    fechaVencimiento: '2026-12-28',
    tasaBCVAplicada: 54.1200,
    subtotalBrutoUSD: 1440.00,
    baseImponibleGeneralUSD: 1440.00,
    montoIVAGeneralUSD: 230.40,
    baseImponibleReducidaUSD: 0,
    montoIVAReducidoUSD: 0,
    montoExentoUSD: 0,
    aplicaIGTF: false,
    baseImponibleIGTFUSD: 0,
    montoIGTFUSD: 0,
    totalFacturaUSD: 1670.40,
    totalFacturaVES: 90402.05,
    estado: 'EMITIDA',
    detalles: [
      {
        productoId: 'prod-001',
        codigo: 'ROD-SKF-6205',
        descripcion: 'Rodamiento Rígido de Bolas SKF 6205-2RS',
        cantidad: 60,
        precioUnitarioUSD: 24.00,
        clasificacionFiscal: 'GRAVADO_GENERAL',
        alicuotaIVA: 16.00,
        subtotalBrutoUSD: 1440.00,
        montoIVAUSD: 230.40,
        subtotalNetoUSD: 1670.40
      }
    ]
  },
  {
    id: 'fac-002',
    empresaId: 'emp-001',
    sucursalId: 'suc-001',
    almacenId: 'alm-001',
    clienteId: 'cli-003',
    cliente: CLIENTES_DEMO[2],
    serie: 'A',
    numeroFactura: '00001046',
    numeroControl: '00-00045232',
    medioEmision: 'FORMA_LIBRE',
    fechaEmision: '2026-11-30',
    horaEmision: '09:15:00',
    condicionPago: 'CONTADO',
    fechaVencimiento: '2026-11-30',
    tasaBCVAplicada: 54.3850,
    subtotalBrutoUSD: 220.00,
    baseImponibleGeneralUSD: 220.00,
    montoIVAGeneralUSD: 35.20,
    baseImponibleReducidaUSD: 0,
    montoIVAReducidoUSD: 0,
    montoExentoUSD: 0,
    aplicaIGTF: true, // Pagó en USD Efectivo y empresa es Sujeto Pasivo Especial
    baseImponibleIGTFUSD: 255.20,
    montoIGTFUSD: 7.66,
    totalFacturaUSD: 262.86,
    totalFacturaVES: 14295.64,
    estado: 'PAGADA',
    detalles: [
      {
        productoId: 'prod-002',
        codigo: 'LUB-15W40-SHELL',
        descripcion: 'Aceite de Motor Rimula 15W-40 Balde 19L',
        cantidad: 2,
        precioUnitarioUSD: 110.00,
        clasificacionFiscal: 'GRAVADO_GENERAL',
        alicuotaIVA: 16.00,
        subtotalBrutoUSD: 220.00,
        montoIVAUSD: 35.20,
        subtotalNetoUSD: 255.20
      }
    ]
  }
];

export const KARDEX_DEMO: MovimientoKardex[] = [
  {
    id: 'kdx-001',
    fechaHora: '2026-11-20 08:30:00',
    productoId: 'prod-001',
    almacenId: 'alm-001',
    tipoMovimiento: 'ENTRADA_COMPRA',
    cantidad: 100,
    costoUnitarioUSD: 12.50,
    costoTotalUSD: 1250.00,
    existenciaAnterior: 45,
    existenciaPosterior: 145,
    documentoTipo: 'FACTURA_COMPRA',
    documentoNumero: 'FC-9844',
    usuario: 'Almacenista Central'
  },
  {
    id: 'kdx-002',
    fechaHora: '2026-11-28 10:30:00',
    productoId: 'prod-001',
    almacenId: 'alm-001',
    tipoMovimiento: 'SALIDA_VENTA',
    cantidad: 60,
    costoUnitarioUSD: 12.50,
    costoTotalUSD: 750.00,
    existenciaAnterior: 145,
    existenciaPosterior: 85,
    documentoTipo: 'FACTURA_VENTA',
    documentoNumero: '00001045',
    usuario: 'Carlos Mendoza'
  }
];

export const ASIENTOS_DEMO: AsientoContable[] = [
  {
    id: 'ast-001',
    numeroAsiento: 'AST-2026-11-00142',
    fecha: '2026-11-28',
    descripcion: 'Contabilización automática de Factura de Venta N° 00001045 (Cliente COMETSUR C.A.)',
    origen: 'FACTURA_VENTA',
    lineas: [
      {
        cuentaCodigo: '1.1.02.01.001',
        cuentaNombre: 'Cuentas por Cobrar Comerciales Nacionales',
        debeVES: 90402.05,
        haberVES: 0,
        debeUSD: 1670.40,
        haberUSD: 0
      },
      {
        cuentaCodigo: '4.1.01.01.001',
        cuentaNombre: 'Ventas de Mercancías Gravadas 16%',
        debeVES: 0,
        haberVES: 77932.80,
        debeUSD: 0,
        haberUSD: 1440.00
      },
      {
        cuentaCodigo: '2.1.03.01.001',
        cuentaNombre: 'Débito Fiscal IVA por Enterar (16%)',
        debeVES: 0,
        haberVES: 12469.25,
        debeUSD: 0,
        haberUSD: 230.40
      }
    ],
    totalDebeVES: 90402.05,
    totalHaberVES: 90402.05,
    totalDebeUSD: 1670.40,
    totalHaberUSD: 1670.40
  }
];
