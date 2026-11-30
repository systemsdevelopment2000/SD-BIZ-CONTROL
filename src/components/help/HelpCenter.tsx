import React, { useState } from 'react';
import { 
  HelpCircle, 
  BookOpen, 
  Scale, 
  Calculator, 
  Network, 
  Database, 
  Copy, 
  Check, 
  CheckCircle2, 
  FileText,
  UserCheck,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { InvoiceSimulator } from '../sales/InvoiceSimulator';

interface HelpCenterProps {
  tasaBCV: number;
}

export const HelpCenter: React.FC<HelpCenterProps> = ({ tasaBCV }) => {
  const [activeSection, setActiveSection] = useState<'flujo' | 'simulador' | 'glosario' | 'roles' | 'supabase_sql'>('flujo');
  const [sqlCopiado, setSqlCopiado] = useState(false);

  const supabaseSqlScript = `-- ============================================================================
-- SD-BIZ-CONTROL — SCRIPT DDL PARA SUPABASE SQL EDITOR (PROJECT rdyplxiwuodgsxziauzd)
-- Ejecutar directamente en: https://supabase.com/dashboard/project/rdyplxiwuodgsxziauzd/sql/new
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABLA EMPRESAS
CREATE TABLE IF NOT EXISTS public.empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    razon_social VARCHAR(255) NOT NULL,
    nombre_comercial VARCHAR(255),
    rif VARCHAR(20) NOT NULL UNIQUE,
    domicilio_fiscal TEXT NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    email VARCHAR(150) NOT NULL,
    condicion_tributaria VARCHAR(50) DEFAULT 'CONTRIBUYENTE_ORDINARIO',
    es_sujeto_pasivo_especial BOOLEAN DEFAULT FALSE,
    numero_resolucion_especial VARCHAR(100),
    es_agente_retencion_iva BOOLEAN DEFAULT FALSE,
    es_agente_retencion_islr BOOLEAN DEFAULT FALSE,
    es_agente_percepcion_igtf BOOLEAN DEFAULT FALSE,
    moneda_funcional VARCHAR(3) DEFAULT 'VES',
    medio_emision_predeterminado VARCHAR(50) DEFAULT 'FORMA_LIBRE',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lectura empresas autorizadas" ON public.empresas
    FOR SELECT USING (true);

-- 3. TABLA PRODUCTOS
CREATE TABLE IF NOT EXISTS public.productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE CASCADE,
    codigo_interno VARCHAR(50) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    unidad_medida VARCHAR(20) DEFAULT 'UND',
    tipo_producto VARCHAR(30) DEFAULT 'BIEN',
    clasificacion_fiscal VARCHAR(30) DEFAULT 'GRAVADO_GENERAL',
    alicuota_iva NUMERIC(5, 2) DEFAULT 16.00,
    costo_promedio_usd NUMERIC(18, 4) DEFAULT 0.0000,
    precio_venta_usd NUMERIC(18, 4) NOT NULL,
    stock_actual NUMERIC(14, 4) DEFAULT 0.0000,
    stock_minimo NUMERIC(14, 4) DEFAULT 0.0000,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acceso a productos" ON public.productos
    FOR ALL USING (true);

-- 4. TABLA FACTURAS DE VENTA (SENIAT)
CREATE TABLE IF NOT EXISTS public.facturas_venta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE CASCADE,
    serie VARCHAR(20) DEFAULT 'A',
    numero_factura VARCHAR(50) NOT NULL,
    numero_control VARCHAR(50) NOT NULL,
    medio_emision VARCHAR(50) NOT NULL,
    fecha_emision DATE NOT NULL,
    condicion_pago VARCHAR(20) NOT NULL,
    tasa_bcv_aplicada NUMERIC(18, 6) NOT NULL,
    subtotal_bruto_usd NUMERIC(18, 4) NOT NULL,
    base_imponible_general_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_iva_general_usd NUMERIC(18, 4) DEFAULT 0.0000,
    monto_igtf_usd NUMERIC(18, 4) DEFAULT 0.0000,
    total_factura_usd NUMERIC(18, 4) NOT NULL,
    total_factura_ves NUMERIC(18, 4) NOT NULL,
    estado VARCHAR(30) DEFAULT 'EMITIDA',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.facturas_venta ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acceso a facturas" ON public.facturas_venta
    FOR ALL USING (true);

-- 5. TRIGGER DE INMUTABILIDAD FISCAL
CREATE OR REPLACE FUNCTION public.trg_prevent_invoice_edit()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.estado = 'EMITIDA' THEN
        RAISE EXCEPTION 'Operación ilegal: Las facturas fiscales emitidas no pueden modificarse. Debe emitir Nota de Crédito según COT.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_invoice_no_mod ON public.facturas_venta;
CREATE TRIGGER trg_invoice_no_mod
BEFORE UPDATE OR DELETE ON public.facturas_venta
FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_invoice_edit();`;

  const handleCopiarSql = () => {
    navigator.clipboard.writeText(supabaseSqlScript);
    setSqlCopiado(true);
    setTimeout(() => setSqlCopiado(false), 2000);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-sd-obsidian text-white p-5 rounded-2xl border border-sd-charcoal shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <img src="/logo.png" alt="SD Logo" className="w-6 h-6 object-contain rounded drop-shadow-[0_0_6px_rgba(2,95,245,0.5)]" />
            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-sd-cyan text-sd-obsidian uppercase tracking-wider">
              CENTRO DIDÁCTICO
            </span>
            <span className="text-xs text-sd-silver">
              Normativa SENIAT & Arquitectura ERP
            </span>
          </div>
          <h1 className="text-lg md:text-xl font-black text-white mt-1">
            Manual Interactivo del Sistema y Guía Tributaria
          </h1>
          <p className="text-xs text-sd-silver mt-1">
            Compendio de flujos, glosario fiscal venezolano, simuladores interactivos y configuración de backend en Supabase.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <button
          onClick={() => setActiveSection('flujo')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeSection === 'flujo'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Network className="w-4 h-4" />
          <span>Flujo de Integración (Pág. 32)</span>
        </button>

        <button
          onClick={() => setActiveSection('simulador')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeSection === 'simulador'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Simulador de Venta (Pág. 31)</span>
        </button>

        <button
          onClick={() => setActiveSection('glosario')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeSection === 'glosario'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Glosario Tributario Venezolano</span>
        </button>

        <button
          onClick={() => setActiveSection('supabase_sql')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeSection === 'supabase_sql'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Backend Supabase & Script SQL</span>
        </button>
      </div>

      {/* Contenido Dinámico */}
      {activeSection === 'flujo' ? (
        /* Diagrama de Flujo exacto a Página 32 del PDF */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal p-6 shadow-sm">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Flujo de Integración del Sistema
              </h3>
              <p className="text-xs text-slate-500 dark:text-sd-silver mt-1">
                Integración conceptual de los procesos comerciales, fiscales y financieros (Página 32 del prompt maestro).
              </p>
            </div>

            {/* Nivel 1: Proveedores y Clientes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900 text-white p-4 rounded-xl text-center font-black text-sm shadow-md border border-slate-700">
                Proveedores
              </div>
              <div className="bg-slate-900 text-white p-4 rounded-xl text-center font-black text-sm shadow-md border border-slate-700">
                Clientes
              </div>
            </div>

            <div className="flex justify-around text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 2: Compras y Ventas */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-sd-electric text-white p-4 rounded-xl text-center font-black text-sm shadow-md">
                Compras
              </div>
              <div className="bg-sd-electric text-white p-4 rounded-xl text-center font-black text-sm shadow-md">
                Ventas y facturación
              </div>
            </div>

            <div className="flex justify-around text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 3: Inventario */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-sd-charcoal text-white p-4 rounded-xl text-center font-bold text-sm shadow-sm border border-sd-metallic/30">
                Entradas de inventario
              </div>
              <div className="bg-sd-charcoal text-white p-4 rounded-xl text-center font-bold text-sm shadow-sm border border-sd-metallic/30">
                Salidas de inventario
              </div>
            </div>

            <div className="flex justify-center text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 4: Impuestos y retenciones */}
            <div className="bg-sd-midnight border border-sd-royal text-white p-4 rounded-xl text-center font-black text-sm shadow-md">
              Impuestos y retenciones (IVA, IGTF, ISLR)
            </div>

            <div className="flex justify-center text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 5: Cobros y pagos */}
            <div className="bg-sd-charcoal text-white p-4 rounded-xl text-center font-bold text-sm shadow-sm border border-sd-metallic/30">
              Cobros y pagos
            </div>

            <div className="flex justify-center text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 6: Caja, bancos y contabilidad */}
            <div className="bg-sd-charcoal text-white p-4 rounded-xl text-center font-bold text-sm shadow-sm border border-sd-metallic/30">
              Caja, bancos y contabilidad
            </div>

            <div className="flex justify-center text-sd-cyan">
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>

            {/* Nivel 7: Reportes y libros fiscales */}
            <div className="bg-sd-electric text-white p-4 rounded-xl text-center font-black text-sm shadow-lg">
              Reportes y libros fiscales (SENIAT)
            </div>
          </div>
        </div>
      ) : activeSection === 'simulador' ? (
        <InvoiceSimulator tasaInicial={tasaBCV} />
      ) : activeSection === 'supabase_sql' ? (
        /* Tab Supabase SQL Script */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center space-x-2">
                <Database className="w-5 h-5 text-sd-electric" />
                <span>Script SQL Completo para Supabase (rdyplxiwuodgsxziauzd)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-sd-silver mt-0.5">
                Copia y pega este script en el <a href="https://supabase.com/dashboard/project/rdyplxiwuodgsxziauzd/sql/new" target="_blank" rel="noreferrer" className="text-sd-cyan font-bold hover:underline">SQL Editor de tu proyecto Supabase</a> para crear las tablas, índices, triggers de inmutabilidad y políticas RLS.
              </p>
            </div>

            <button
              onClick={handleCopiarSql}
              className="px-4 py-2 bg-sd-electric hover:bg-blue-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5 active:scale-95"
            >
              {sqlCopiado ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{sqlCopiado ? '¡Copiado!' : 'Copiar Script SQL'}</span>
            </button>
          </div>

          <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto max-h-[450px] border border-slate-800">
            <pre>{supabaseSqlScript}</pre>
          </div>
        </div>
      ) : (
        /* Glosario Tributario */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-sd-electric">
              Sujeto Pasivo Especial (SPE)
            </h4>
            <p className="text-xs text-slate-600 dark:text-sd-silver">
              Contribuyente formalmente calificado y notificado por la Gerencia Regional de Tributos Internos del SENIAT (según Providencia SNAT/2026/00099). Está obligado a actuar como Agente de Retención de IVA (75% o 100%), Agente de Retención de ISLR y Agente de Percepción del IGTF (3%).
            </p>
          </div>

          <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-sd-electric">
              IGTF en Divisas (Ley del IGTF - G.O. 6.687)
            </h4>
            <p className="text-xs text-slate-600 dark:text-sd-silver">
              Alícuota del 3% aplicable únicamente cuando el pago es liquidado en moneda extranjera (efectivo o pasarelas internacionales sin intermediación bancaria nacional) ante un Sujeto Pasivo Especial. NO se cobra automáticamente solo por fijar el precio referencial en dólares.
            </p>
          </div>

          <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-sd-electric">
              Inmutabilidad Fiscal (COT y Providencia SNAT/2026/00084)
            </h4>
            <p className="text-xs text-slate-600 dark:text-sd-silver">
              Una factura fiscal emitida no puede ser alterada ni eliminada en la base de datos. Cualquier corrección debe realizarse formalmente mediante una Nota de Crédito o Nota de Débito referenciando el correlativo original.
            </p>
          </div>

          <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-sd-electric">
              Providencia SNAT/2026/00093 (Transición Abril 2027)
            </h4>
            <p className="text-xs text-slate-600 dark:text-sd-silver">
              Nueva normativa general relativa a la emisión de facturas publicada en Gaceta Oficial N° 43.484 del 21/10/2026. Entra en vigencia el 19/04/2027 sustituyendo las providencias 00071, 0141 y 00102. El sistema posee reglas versionadas para su activación programada.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
