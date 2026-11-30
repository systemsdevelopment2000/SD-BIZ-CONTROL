-- ============================================================================
-- SD-BIZ-CONTROL — ESQUEMA COMPLETO DE BASE DE DATOS POSTGRESQL / SUPABASE
-- ERP Integral de Facturación, Inventario, Tesorería y Contabilidad Venezolana
-- Fecha: 30 de Noviembre de 2026
-- ============================================================================

-- Habilitar extensiones requeridas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ESQUEMA CORE (Administración Multiempresa, Sucursales y Seguridad)
-- ============================================================================

CREATE TABLE IF NOT EXISTS empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    rif VARCHAR(20) NOT NULL UNIQUE, -- Formato: J-12345678-9, G-..., V-..., E-...
    domicilio_fiscal TEXT NOT NULL,
    direccion_comercial TEXT,
    telefono VARCHAR(50) NOT NULL,
    email VARCHAR(150) NOT NULL,
    logotipo_url TEXT,
    actividad_economica TEXT,
    representante_legal VARCHAR(200),
    cedula_representante VARCHAR(20),
    condicion_tributaria VARCHAR(50) DEFAULT 'CONTRIBUYENTE_ORDINARIO', -- ORDINARIO, ESPECIAL, FORMAL
    es_sujeto_pasivo_especial BOOLEAN DEFAULT FALSE,
    numero_resolucion_especial VARCHAR(100),
    fecha_resolucion_especial DATE,
    es_agente_retencion_iva BOOLEAN DEFAULT FALSE,
    es_agente_retencion_islr BOOLEAN DEFAULT FALSE,
    es_agente_percepcion_igtf BOOLEAN DEFAULT FALSE,
    moneda_funcional VARCHAR(3) DEFAULT 'VES', -- VES (Bolívar), USD (Dólar)
    medio_emision_predeterminado VARCHAR(50) DEFAULT 'FORMA_LIBRE', -- FORMA_LIBRE, IMPRENTA, MAQUINA_FISCAL, DIGITAL
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sucursales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    direccion TEXT NOT NULL,
    telefono VARCHAR(50),
    email VARCHAR(150),
    responsable VARCHAR(150),
    es_principal BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_sucursal_empresa_codigo UNIQUE(empresa_id, codigo)
);

CREATE TABLE IF NOT EXISTS almacenes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    ubicacion TEXT,
    es_predeterminado BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_almacen_sucursal_codigo UNIQUE(sucursal_id, codigo)
);

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion TEXT,
    nivel_jerarquico INT DEFAULT 1,
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID, -- Vinculado a auth.users de Supabase
    email VARCHAR(150) NOT NULL UNIQUE,
    nombre_completo VARCHAR(200) NOT NULL,
    cedula VARCHAR(20),
    telefono VARCHAR(50),
    rol_id UUID REFERENCES roles(id),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios_empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_predeterminada_id UUID REFERENCES sucursales(id),
    rol_especifico_id UUID REFERENCES roles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuario_empresa UNIQUE(usuario_id, empresa_id)
);

-- ============================================================================
-- 2. ESQUEMA FISCAL PARAMÉTRICO Y MULTIMONEDA BCV
-- ============================================================================

CREATE TABLE IF NOT EXISTS tasas_cambio_bcv (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moneda_origen VARCHAR(3) DEFAULT 'USD',
    moneda_destino VARCHAR(3) DEFAULT 'VES',
    tasa NUMERIC(18, 6) NOT NULL, -- Tasa oficial con precisión
    fecha_publicacion DATE NOT NULL,
    fecha_vigencia DATE NOT NULL,
    fuente VARCHAR(100) DEFAULT 'BANCO CENTRAL DE VENEZUELA',
    es_oficial BOOLEAN DEFAULT TRUE,
    usuario_registro_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tasa_bcv_fecha UNIQUE(moneda_origen, moneda_destino, fecha_vigencia)
);

CREATE TABLE IF NOT EXISTS unidad_tributaria_historico (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    valor_ves NUMERIC(18, 4) NOT NULL,
    gaceta_oficial VARCHAR(100) NOT NULL,
    fecha_gaceta DATE NOT NULL,
    fecha_inicio_vigencia DATE NOT NULL,
    fecha_fin_vigencia DATE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reglas_fiscales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(50) NOT NULL, -- IVA_GEN_16, IVA_RED_8, IVA_EXT_31, IVA_EXENTO, IGTF_DIVISAS_3
    nombre VARCHAR(150) NOT NULL,
    tipo_impuesto VARCHAR(50) NOT NULL, -- IVA, IGTF, ISLR, MUNICIPAL
    alicuota_porcentaje NUMERIC(8, 4) NOT NULL, -- Ej: 16.0000, 8.0000, 3.0000
    base_calculo VARCHAR(50) DEFAULT 'PRECIO_NETO',
    fecha_inicio_vigencia DATE NOT NULL,
    fecha_fin_vigencia DATE,
    normativa_legal TEXT NOT NULL, -- Gaceta / Providencia que la respalda
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conceptos_retencion_islr (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_concepto VARCHAR(20) NOT NULL UNIQUE,
    descripcion TEXT NOT NULL,
    base_imponible_porcentaje NUMERIC(6, 2) DEFAULT 100.00,
    alicuota_persona_natural NUMERIC(6, 2) NOT NULL,
    sustraendo_factor_ut NUMERIC(8, 4) DEFAULT 0.00, -- Para Personas Naturales residentes
    alicuota_persona_juridica_domiciliada NUMERIC(6, 2) NOT NULL,
    alicuota_persona_juridica_no_domiciliada NUMERIC(6, 2) NOT NULL,
    monto_minimo_exento_ut NUMERIC(10, 2) DEFAULT 0.00,
    base_legal TEXT DEFAULT 'Decreto N° 1.808 (G.O. 36.203)',
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS series_fiscales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    tipo_documento VARCHAR(50) NOT NULL, -- FACTURA, NOTA_CREDITO, NOTA_DEBITO, GUIA_DESPACHO, RETENCION_IVA, RETENCION_ISLR
    medio_emision VARCHAR(50) NOT NULL, -- FORMA_LIBRE, IMPRENTA, MAQUINA_FISCAL, DIGITAL
    serie VARCHAR(20) DEFAULT 'A',
    numero_control_inicial VARCHAR(50),
    numero_control_final VARCHAR(50),
    numero_control_actual VARCHAR(50),
    correlativo_actual INT NOT NULL DEFAULT 1,
    resolucion_seniat VARCHAR(100),
    datos_imprenta_autorizada TEXT, -- RIF y Razón social de la imprenta para Formas Libres
    fecha_asignacion_imprenta DATE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_serie_sucursal_doc UNIQUE(sucursal_id, tipo_documento, serie, medio_emision)
);

-- ============================================================================
-- 3. ESQUEMA CATÁLOGO (Clientes, Proveedores, Productos y Servicios)
-- ============================================================================

CREATE TABLE IF NOT EXISTS clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(30) NOT NULL,
    tipo_persona VARCHAR(20) NOT NULL, -- NATURAL, JURIDICA
    rif_cedula VARCHAR(20) NOT NULL, -- Formato estricto venezolano
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    direccion_fiscal TEXT NOT NULL,
    direccion_despacho TEXT,
    telefono VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    persona_contacto VARCHAR(150),
    condicion_tributaria VARCHAR(50) DEFAULT 'CONTRIBUYENTE_ORDINARIO',
    es_sujeto_pasivo_especial BOOLEAN DEFAULT FALSE,
    es_agente_retencion_iva BOOLEAN DEFAULT FALSE,
    porcentaje_retencion_iva NUMERIC(5, 2) DEFAULT 75.00,
    limite_credito_usd NUMERIC(18, 2) DEFAULT 0.00,
    dias_credito INT DEFAULT 0,
    bloqueado_por_morosidad BOOLEAN DEFAULT FALSE,
    moneda_preferida VARCHAR(3) DEFAULT 'USD',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cliente_empresa_rif UNIQUE(empresa_id, rif_cedula)
);

CREATE TABLE IF NOT EXISTS proveedores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(30) NOT NULL,
    rif VARCHAR(20) NOT NULL,
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    direccion_fiscal TEXT NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    contacto VARCHAR(150),
    condicion_tributaria VARCHAR(50) DEFAULT 'CONTRIBUYENTE_ORDINARIO',
    es_sujeto_pasivo_especial BOOLEAN DEFAULT FALSE,
    concepto_islr_defecto_id UUID REFERENCES conceptos_retencion_islr(id),
    dias_credito INT DEFAULT 0,
    datos_bancarios TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_proveedor_empresa_rif UNIQUE(empresa_id, rif)
);

CREATE TABLE IF NOT EXISTS categorias_productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    CONSTRAINT uq_cat_empresa_codigo UNIQUE(empresa_id, codigo)
);

CREATE TABLE IF NOT EXISTS unidades_medida (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(10) NOT NULL UNIQUE, -- UND, KG, LTS, MTR, CAJA
    nombre VARCHAR(50) NOT NULL,
    abreviatura VARCHAR(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo_interno VARCHAR(50) NOT NULL,
    sku VARCHAR(50),
    codigo_barras VARCHAR(50),
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    categoria_id UUID REFERENCES categorias_productos(id),
    unidad_medida_id UUID REFERENCES unidades_medida(id),
    tipo_producto VARCHAR(30) DEFAULT 'BIEN', -- BIEN (Inventariable), SERVICIO (No inventariable), KIT
    maneja_lotes BOOLEAN DEFAULT FALSE,
    maneja_seriales BOOLEAN DEFAULT FALSE,
    clasificacion_fiscal VARCHAR(30) DEFAULT 'GRAVADO_GENERAL', -- GRAVADO_GENERAL (16%), GRAVADO_REDUCIDO (8%), EXENTO, EXONERADO
    regla_fiscal_id UUID REFERENCES reglas_fiscales(id),
    costo_compra_usd NUMERIC(18, 4) DEFAULT 0.0000,
    costo_promedio_usd NUMERIC(18, 4) DEFAULT 0.0000,
    precio_venta_usd NUMERIC(18, 4) NOT NULL,
    precio_mayorista_usd NUMERIC(18, 4),
    precio_minimo_usd NUMERIC(18, 4),
    porcentaje_margen NUMERIC(6, 2) DEFAULT 30.00,
    stock_minimo NUMERIC(12, 2) DEFAULT 0.00,
    stock_maximo NUMERIC(12, 2) DEFAULT 0.00,
    proveedor_principal_id UUID REFERENCES proveedores(id),
    imagen_url TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_producto_empresa_codigo UNIQUE(empresa_id, codigo_interno)
);

-- ============================================================================
-- 4. ESQUEMA INVENTARIO Y KARDEX PERPETUO
-- ============================================================================

CREATE TABLE IF NOT EXISTS existencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    almacen_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    cantidad_disponible NUMERIC(14, 4) NOT NULL DEFAULT 0.0000,
    cantidad_reservada NUMERIC(14, 4) NOT NULL DEFAULT 0.0000,
    cantidad_en_transito NUMERIC(14, 4) NOT NULL DEFAULT 0.0000,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_existencia_almacen_prod UNIQUE(almacen_id, producto_id),
    CONSTRAINT chk_no_stock_negativo CHECK (cantidad_disponible >= 0)
);

CREATE TABLE IF NOT EXISTS lotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    almacen_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE CASCADE,
    numero_lote VARCHAR(50) NOT NULL,
    fecha_fabricacion DATE,
    fecha_vencimiento DATE NOT NULL,
    cantidad_disponible NUMERIC(14, 4) NOT NULL DEFAULT 0.0000,
    activo BOOLEAN DEFAULT TRUE,
    CONSTRAINT uq_lote_prod_almacen UNIQUE(producto_id, almacen_id, numero_lote)
);

CREATE TABLE IF NOT EXISTS movimientos_kardex (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    almacen_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    tipo_movimiento VARCHAR(50) NOT NULL, -- ENTRADA_COMPRA, SALIDA_VENTA, DEVOLUCION_VENTA, TRASLADO_SALIDA, TRASLADO_ENTRADA, AJUSTE_POSITIVO, AJUSTE_NEGATIVO
    fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    cantidad NUMERIC(14, 4) NOT NULL,
    costo_unitario_usd NUMERIC(18, 4) NOT NULL,
    costo_total_usd NUMERIC(18, 4) NOT NULL,
    existencia_anterior NUMERIC(14, 4) NOT NULL,
    existencia_posterior NUMERIC(14, 4) NOT NULL,
    documento_tipo VARCHAR(50) NOT NULL, -- FACTURA_VENTA, FACTURA_COMPRA, NOTA_ENTREGA, AJUSTE
    documento_id UUID,
    documento_numero VARCHAR(50),
    usuario_id UUID REFERENCES usuarios(id),
    motivo TEXT
);

-- ============================================================================
-- 5. ESQUEMA VENTAS Y FACTURACIÓN FISCAL VENEZOLANA
-- ============================================================================

CREATE TABLE IF NOT EXISTS facturas_venta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    almacen_id UUID NOT NULL REFERENCES almacenes(id),
    cliente_id UUID NOT NULL REFERENCES clientes(id),
    serie VARCHAR(20) DEFAULT 'A',
    numero_factura VARCHAR(50) NOT NULL,
    numero_control VARCHAR(50) NOT NULL, -- Obligatorio por normativa SENIAT (Formas libres / Imprenta)
    medio_emision VARCHAR(50) NOT NULL, -- FORMA_LIBRE, IMPRENTA, MAQUINA_FISCAL, DIGITAL
    serial_maquina_fiscal VARCHAR(50), -- Si es máquina fiscal
    reporte_z_numero VARCHAR(50),
    fecha_emision DATE NOT NULL,
    hora_emision TIME NOT NULL,
    condicion_pago VARCHAR(20) NOT NULL, -- CONTADO, CREDITO
    fecha_vencimiento DATE,
    moneda_documento VARCHAR(3) DEFAULT 'USD',
    tasa_bcv_aplicada NUMERIC(18, 6) NOT NULL, -- Tasa oficial inmutable al momento de emisión
    
    -- Bases imponibles discriminadas en Moneda Base (USD) y Moneda Funcional (VES)
    subtotal_bruto_usd NUMERIC(18, 4) NOT NULL,
    descuento_total_usd NUMERIC(18, 4) DEFAULT 0.0000,
    base_imponible_general_usd NUMERIC(18, 4) DEFAULT 0.0000, -- Alícuota 16%
    monto_iva_general_usd NUMERIC(18, 4) DEFAULT 0.0000,
    base_imponible_reducida_usd NUMERIC(18, 4) DEFAULT 0.0000, -- Alícuota 8%
    monto_iva_reducido_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_exento_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_exonerado_usd NUMERIC(18, 4) DEFAULT 0.0000,
    
    -- IGTF 3% (Si el emisor es Agente de Percepción y el medio de pago es Divisa en Efectivo)
    aplica_igtf BOOLEAN DEFAULT FALSE,
    base_imponible_igtf_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_igtf_usd NUMERIC(18, 4) DEFAULT 0.0000,
    
    -- Totales consolidados
    total_factura_usd NUMERIC(18, 4) NOT NULL,
    total_factura_ves NUMERIC(18, 4) NOT NULL, -- Equivalencia formal exigida por la ley
    
    estado VARCHAR(30) DEFAULT 'EMITIDA', -- EMITIDA, ANULADA_POR_NC, PAGADA, PENDIENTE
    usuario_emisor_id UUID REFERENCES usuarios(id),
    hash_digital_verificacion TEXT, -- Para facturación digital Providencia 00102 / 2026/00093
    observaciones TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_factura_empresa_num UNIQUE(empresa_id, sucursal_id, serie, numero_factura)
);

CREATE TABLE IF NOT EXISTS facturas_venta_detalles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    factura_id UUID NOT NULL REFERENCES facturas_venta(id) ON DELETE CASCADE,
    producto_id UUID NOT NULL REFERENCES productos(id),
    codigo_producto VARCHAR(50) NOT NULL,
    descripcion_producto VARCHAR(255) NOT NULL,
    cantidad NUMERIC(14, 4) NOT NULL,
    precio_unitario_usd NUMERIC(18, 4) NOT NULL,
    porcentaje_descuento NUMERIC(6, 2) DEFAULT 0.00,
    monto_descuento_usd NUMERIC(18, 4) DEFAULT 0.0000,
    clasificacion_fiscal VARCHAR(30) NOT NULL, -- GENERAL_16, REDUCIDO_8, EXENTO, EXONERADO
    alicuota_iva_porcentaje NUMERIC(6, 2) NOT NULL,
    monto_iva_usd NUMERIC(18, 4) NOT NULL,
    subtotal_neto_usd NUMERIC(18, 4) NOT NULL
);

CREATE TABLE IF NOT EXISTS notas_credito_venta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    factura_origen_id UUID NOT NULL REFERENCES facturas_venta(id),
    numero_nota VARCHAR(50) NOT NULL,
    numero_control VARCHAR(50) NOT NULL,
    fecha_emision DATE NOT NULL,
    motivo VARCHAR(100) NOT NULL, -- DEVOLUCION_TOTAL, DEVOLUCION_PARCIAL, DESCUENTO_POSTERIOR, CORRECCION
    tasa_bcv_aplicada NUMERIC(18, 6) NOT NULL,
    subtotal_usd NUMERIC(18, 4) NOT NULL,
    monto_iva_usd NUMERIC(18, 4) NOT NULL,
    total_nota_usd NUMERIC(18, 4) NOT NULL,
    total_nota_ves NUMERIC(18, 4) NOT NULL,
    usuario_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_nc_empresa_num UNIQUE(empresa_id, sucursal_id, numero_nota)
);

-- ============================================================================
-- 6. ESQUEMA COMPRAS Y RETENCIONES FISCALES (IVA e ISLR)
-- ============================================================================

CREATE TABLE IF NOT EXISTS facturas_compra (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    almacen_id UUID NOT NULL REFERENCES almacenes(id),
    proveedor_id UUID NOT NULL REFERENCES proveedores(id),
    numero_factura_proveedor VARCHAR(50) NOT NULL,
    numero_control_proveedor VARCHAR(50) NOT NULL,
    fecha_emision DATE NOT NULL,
    fecha_recepcion DATE NOT NULL,
    condicion_pago VARCHAR(20) NOT NULL,
    fecha_vencimiento DATE,
    moneda_documento VARCHAR(3) DEFAULT 'USD',
    tasa_bcv_aplicada NUMERIC(18, 6) NOT NULL,
    
    -- Bases imponibles y montos
    subtotal_bruto_usd NUMERIC(18, 4) NOT NULL,
    base_imponible_general_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_iva_general_usd NUMERIC(18, 4) DEFAULT 0.0000,
    base_imponible_reducida_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_iva_reducido_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_exento_usd NUMERIC(18, 4) DEFAULT 0.0000,
    total_factura_usd NUMERIC(18, 4) NOT NULL,
    total_factura_ves NUMERIC(18, 4) NOT NULL,
    
    estado VARCHAR(30) DEFAULT 'RECIBIDA',
    usuario_registro_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Evitar duplicados del mismo proveedor con mismo número de factura
    CONSTRAINT uq_factura_compra_proveedor UNIQUE(empresa_id, proveedor_id, numero_factura_proveedor)
);

CREATE TABLE IF NOT EXISTS comprobantes_retencion_iva (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    factura_compra_id UUID NOT NULL REFERENCES facturas_compra(id),
    numero_comprobante VARCHAR(50) NOT NULL, -- Formato oficial: AAAA-MM-Secuencia14digitos
    periodo_fiscal VARCHAR(7) NOT NULL, -- AAAA-MM (Ej: 2026-11)
    quincena INT NOT NULL, -- 1 o 2 (según calendario SENIAT SPE)
    fecha_comprobante DATE NOT NULL,
    porcentaje_retencion NUMERIC(5, 2) NOT NULL, -- 75.00 o 100.00 (Prov. 000054/2025)
    total_iva_factura_ves NUMERIC(18, 4) NOT NULL,
    monto_iva_retenido_ves NUMERIC(18, 4) NOT NULL,
    tasa_bcv_aplicada NUMERIC(18, 6) NOT NULL,
    archivo_xml_seniat TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_comprobante_ret_iva UNIQUE(empresa_id, numero_comprobante)
);

CREATE TABLE IF NOT EXISTS comprobantes_retencion_islr (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    factura_compra_id UUID NOT NULL REFERENCES facturas_compra(id),
    concepto_islr_id UUID NOT NULL REFERENCES conceptos_retencion_islr(id),
    numero_comprobante VARCHAR(50) NOT NULL,
    periodo_fiscal VARCHAR(7) NOT NULL,
    fecha_comprobante DATE NOT NULL,
    base_imponible_ves NUMERIC(18, 4) NOT NULL,
    porcentaje_retencion NUMERIC(5, 2) NOT NULL,
    monto_sustraendo_ves NUMERIC(18, 4) DEFAULT 0.0000,
    monto_islr_retenido_ves NUMERIC(18, 4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_comprobante_ret_islr UNIQUE(empresa_id, numero_comprobante)
);

-- ============================================================================
-- 7. ESQUEMA FINANZAS, TESORERÍA, CXC Y CXP
-- ============================================================================

CREATE TABLE IF NOT EXISTS cajas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    moneda_principal VARCHAR(3) DEFAULT 'USD',
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS sesiones_caja (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caja_id UUID NOT NULL REFERENCES cajas(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    fecha_apertura TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    monto_apertura_usd NUMERIC(18, 2) DEFAULT 0.00,
    monto_apertura_ves NUMERIC(18, 2) DEFAULT 0.00,
    fecha_cierre TIMESTAMP WITH TIME ZONE,
    monto_cierre_usd NUMERIC(18, 2),
    monto_cierre_ves NUMERIC(18, 2),
    diferencia_usd NUMERIC(18, 2) DEFAULT 0.00,
    diferencia_ves NUMERIC(18, 2) DEFAULT 0.00,
    estado VARCHAR(20) DEFAULT 'ABIERTA', -- ABIERTA, CERRADA, AUDITADA
    observaciones_cierre TEXT
);

CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    factura_id UUID NOT NULL REFERENCES facturas_venta(id),
    cliente_id UUID NOT NULL REFERENCES clientes(id),
    fecha_emision DATE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    monto_original_usd NUMERIC(18, 4) NOT NULL,
    saldo_pendiente_usd NUMERIC(18, 4) NOT NULL,
    tasa_bcv_origen NUMERIC(18, 6) NOT NULL,
    estado VARCHAR(20) DEFAULT 'PENDIENTE' -- PENDIENTE, PARCIAL, PAGADO, VENCIDO
);

CREATE TABLE IF NOT EXISTS cuentas_por_pagar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    factura_compra_id UUID NOT NULL REFERENCES facturas_compra(id),
    proveedor_id UUID NOT NULL REFERENCES proveedores(id),
    fecha_emision DATE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    monto_original_usd NUMERIC(18, 4) NOT NULL,
    saldo_pendiente_usd NUMERIC(18, 4) NOT NULL,
    tasa_bcv_origen NUMERIC(18, 6) NOT NULL,
    estado VARCHAR(20) DEFAULT 'PENDIENTE'
);

CREATE TABLE IF NOT EXISTS cobros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID NOT NULL REFERENCES sucursales(id) ON DELETE CASCADE,
    cliente_id UUID NOT NULL REFERENCES clientes(id),
    caja_id UUID REFERENCES cajas(id),
    fecha_cobro DATE NOT NULL,
    tasa_bcv_cobro NUMERIC(18, 6) NOT NULL,
    monto_total_usd NUMERIC(18, 4) NOT NULL,
    monto_total_ves NUMERIC(18, 4) NOT NULL,
    metodo_pago VARCHAR(50) NOT NULL, -- EFECTIVO_VES, EFECTIVO_USD, PAGO_MOVIL, TRANSFERENCIA_VES, ZELLE
    referencia_bancaria VARCHAR(100),
    monto_igtf_percibido_usd NUMERIC(18, 4) DEFAULT 0.0000,
    usuario_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cobros_aplicaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cobro_id UUID NOT NULL REFERENCES cobros(id) ON DELETE CASCADE,
    cuenta_por_cobrar_id UUID NOT NULL REFERENCES cuentas_por_cobrar(id),
    monto_aplicado_usd NUMERIC(18, 4) NOT NULL,
    diferencia_cambiaria_ves NUMERIC(18, 4) DEFAULT 0.0000
);

-- ============================================================================
-- 8. ESQUEMA CONTABILIDAD GENERAL (VEN-NIF / PARTIDA DOBLE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS cuentas_contables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    codigo VARCHAR(50) NOT NULL, -- Formato estructurado: 1.1.01.01.001
    nombre VARCHAR(150) NOT NULL,
    nivel INT NOT NULL, -- 1=Activo, 2=Activo Corriente, 3=Disponible, 4=Bancos, 5=Subcuenta
    tipo_cuenta VARCHAR(20) NOT NULL, -- ACTIVO, PASIVO, PATRIMONIO, INGRESO, COSTO, GASTO
    naturaleza VARCHAR(10) NOT NULL, -- DEUDORA, ACREEDORA
    permite_movimientos BOOLEAN DEFAULT TRUE,
    activo BOOLEAN DEFAULT TRUE,
    CONSTRAINT uq_cuenta_empresa_codigo UNIQUE(empresa_id, codigo)
);

CREATE TABLE IF NOT EXISTS asientos_contables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    sucursal_id UUID REFERENCES sucursales(id),
    numero_asiento VARCHAR(50) NOT NULL,
    fecha_asiento DATE NOT NULL,
    periodo_fiscal VARCHAR(7) NOT NULL, -- AAAA-MM
    tipo_asiento VARCHAR(30) NOT NULL, -- APERTURA, VENTAS, COMPRAS, TESORERIA, CIERRE
    descripcion TEXT NOT NULL,
    documento_origen_tipo VARCHAR(50), -- FACTURA_VENTA, FACTURA_COMPRA, COBRO, PAGO
    documento_origen_id UUID,
    total_debe_ves NUMERIC(18, 4) NOT NULL,
    total_haber_ves NUMERIC(18, 4) NOT NULL,
    total_debe_usd NUMERIC(18, 4) NOT NULL,
    total_haber_usd NUMERIC(18, 4) NOT NULL,
    estado VARCHAR(20) DEFAULT 'CONTABILIZADO',
    usuario_id UUID REFERENCES usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_asiento_cuadrado_ves CHECK (total_debe_ves = total_haber_ves),
    CONSTRAINT chk_asiento_cuadrado_usd CHECK (total_debe_usd = total_haber_usd)
);

CREATE TABLE IF NOT EXISTS asientos_detalles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asiento_id UUID NOT NULL REFERENCES asientos_contables(id) ON DELETE CASCADE,
    cuenta_contable_id UUID NOT NULL REFERENCES cuentas_contables(id),
    descripcion_linea VARCHAR(255),
    debe_ves NUMERIC(18, 4) DEFAULT 0.0000,
    haber_ves NUMERIC(18, 4) DEFAULT 0.0000,
    debe_usd NUMERIC(18, 4) DEFAULT 0.0000,
    haber_usd NUMERIC(18, 4) DEFAULT 0.0000
);

-- ============================================================================
-- 9. ESQUEMA AUDITORÍA CRIPTOGRÁFICA INMUTABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS bitacora_auditoria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES empresas(id),
    usuario_id UUID REFERENCES usuarios(id),
    fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    modulo VARCHAR(50) NOT NULL,
    accion VARCHAR(50) NOT NULL, -- INSERT, UPDATE, DELETE, EMISION_FISCAL, ANULACION
    tabla_afectada VARCHAR(50) NOT NULL,
    registro_id UUID,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    hash_verificacion TEXT NOT NULL -- Criptografía SHA-256 para prevenir alteración
);

-- Proteger auditoría contra borrado o edición
CREATE OR REPLACE FUNCTION trg_prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Operación denegada: La bitácora de auditoría es inmutable y legalmente protegida.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_no_mod ON bitacora_auditoria;
CREATE TRIGGER trg_audit_no_mod
BEFORE UPDATE OR DELETE ON bitacora_auditoria
FOR EACH ROW EXECUTE FUNCTION trg_prevent_audit_tampering();

-- ============================================================================
-- 10. DATOS SEMILLA FISCALES OBLIGATORIOS VENEZUELA (AL 30/11/2026)
-- ============================================================================

-- Roles estándar
INSERT INTO roles (nombre, descripcion, nivel_jerarquico) VALUES
('SUPER_ADMINISTRADOR', 'Acceso total y administración de la plataforma', 10),
('ADMINISTRADOR_EMPRESA', 'Administrador principal de la empresa y configuraciones', 9),
('GERENTE', 'Aprobaciones comerciales, compras y supervisión general', 8),
('CONTADOR', 'Gestión contable, cierres, balances y conciliaciones', 7),
('ANALISTA_FISCAL', 'Emisión legal, retenciones IVA/ISLR, libros fiscales y auditoría SENIAT', 7),
('SUPERVISOR_VENTAS', 'Autorización de créditos, descuentos y devoluciones', 6),
('VENDEDOR', 'Cotizaciones, pedidos y facturación autorizada', 5),
('CAJERO', 'Punto de venta POS, aperturas, cierres y cobros', 4),
('ALMACENISTA', 'Control de stock, recepciones de compras y despachos', 4),
('AUDITOR', 'Acceso de solo lectura para fiscalización y control interno', 3)
ON CONFLICT (nombre) DO NOTHING;

-- Unidades de medida estándar venezolanas
INSERT INTO unidades_medida (codigo, nombre, abreviatura) VALUES
('UND', 'Unidad', 'und'),
('KG', 'Kilogramo', 'kg'),
('LTS', 'Litro', 'lts'),
('MTR', 'Metro', 'm'),
('CAJA', 'Caja', 'cja'),
('PAQ', 'Paquete', 'paq'),
('SERV', 'Servicio', 'serv')
ON CONFLICT (codigo) DO NOTHING;

-- Conceptos de retención ISLR estándar según Decreto 1.808
INSERT INTO conceptos_retencion_islr (
    codigo_concepto, descripcion, base_imponible_porcentaje, 
    alicuota_persona_natural, sustraendo_factor_ut, 
    alicuota_persona_juridica_domiciliada, alicuota_persona_juridica_no_domiciliada, base_legal
) VALUES
('HON_PROF', 'Honorarios Profesionales pagados a personas naturales o jurídicas', 100.00, 3.00, 83.3334, 5.00, 34.00, 'Art. 9 Numeral 1 Decreto 1.808'),
('SERV_GEN', 'Servicios generales prestados por contratistas o empresas de servicios', 100.00, 3.00, 83.3334, 2.00, 34.00, 'Art. 9 Numeral 11 Decreto 1.808'),
('ARREND_INM', 'Arrendamiento de bienes inmuebles situados en el país', 100.00, 3.00, 83.3334, 5.00, 34.00, 'Art. 9 Numeral 12 Decreto 1.808'),
('FLETES_TRANS', 'Transporte y fletes de carga nacional', 100.00, 1.00, 0.0000, 3.00, 34.00, 'Art. 9 Numeral 15 Decreto 1.808'),
('PUBLICIDAD', 'Publicidad y propaganda comercial', 100.00, 3.00, 83.3334, 5.00, 34.00, 'Art. 9 Numeral 8 Decreto 1.808')
ON CONFLICT (codigo_concepto) DO NOTHING;
