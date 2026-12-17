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
  const [activeSection, setActiveSection] = useState<'flujo' | 'simulador' | 'glosario' | 'roles'>('flujo');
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
