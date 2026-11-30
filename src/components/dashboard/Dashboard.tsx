import React, { useState } from 'react';
import { Empresa, FacturaVenta, TasaBCV } from '../../types';
import { 
  DollarSign, 
  Receipt, 
  ShoppingCart, 
  Package, 
  AlertTriangle, 
  Scale, 
  CheckCircle2, 
  Clock,
  ArrowUpRight,
  Truck,
  FileText,
  Building2,
  Calendar
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';

interface DashboardProps {
  empresa: Empresa;
  facturas: FacturaVenta[];
  tasaBCV: TasaBCV;
  onNavigateTab: (tab: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  empresa,
  facturas,
  tasaBCV,
  onNavigateTab
}) => {
  const [periodo, setPeriodo] = useState<'hoy' | 'semana' | 'mes' | 'ano'>('mes');

  // Datos para el gráfico mensual Ene-Jun según diseño PDF página 3
  const chartDataMonthly = [
    { mes: 'Ene', ventas: 28000, compras: 16000 },
    { mes: 'Feb', ventas: 34000, compras: 20000 },
    { mes: 'Mar', ventas: 31000, compras: 18500 },
    { mes: 'Abr', ventas: 42000, compras: 24000 },
    { mes: 'May', ventas: 39000, compras: 22000 },
    { mes: 'Jun', ventas: 48250, compras: 28600 },
  ];

  // Métricas principales (alineadas a la propuesta visual del PDF)
  const ventasTotalesUSD = 48250.00;
  const comprasTotalesUSD = 28600.00;
  const utilidadBrutaUSD = 19650.00;
  const cuentasPorCobrarUSD = 12480.00;

  const ventasTotalesVES = ventasTotalesUSD * tasaBCV.tasa;
  const comprasTotalesVES = comprasTotalesUSD * tasaBCV.tasa;
  const utilidadBrutaVES = utilidadBrutaUSD * tasaBCV.tasa;
  const cuentasPorCobrarVES = cuentasPorCobrarUSD * tasaBCV.tasa;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Encabezado del Dashboard exacto al diseño del PDF */}
      <div className="bg-sd-obsidian text-white rounded-2xl p-5 border border-sd-charcoal shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <img 
              src="/logo.png" 
              alt="SD BIZ CONTROL" 
              className="w-8 h-8 object-contain rounded-md shadow-md drop-shadow-[0_0_8px_rgba(2,95,245,0.4)]" 
            />
            <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
              ERP FACTURACIÓN
            </h1>
          </div>
          <p className="text-xs text-sd-silver mt-1">
            Panel administrativo y comercial · <span className="text-sd-cyan font-bold">{empresa.razonSocial}</span> (RIF: {empresa.rif})
          </p>
        </div>

        {/* Selector de Período: Hoy, Semana, Mes, Año */}
        <div className="flex items-center bg-sd-charcoal/80 p-1 rounded-xl border border-sd-metallic/40 text-xs font-semibold">
          {(['hoy', 'semana', 'mes', 'ano'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriodo(p)}
              className={`px-3 py-1.5 rounded-lg transition-all capitalize ${
                periodo === p
                  ? 'bg-sd-electric text-white shadow-md'
                  : 'text-sd-silver hover:text-white'
              }`}
            >
              {p === 'ano' ? 'Año' : p}
            </button>
          ))}
        </div>
      </div>

      {/* Tarjetas Principales de Indicadores (Fieles a Página 2 del PDF) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas Totales */}
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-sd-silver">
            <span className="flex items-center space-x-1.5">
              <ShoppingCart className="w-4 h-4 text-sd-electric" />
              <span>Ventas totales</span>
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ${ventasTotalesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-sd-steel mt-0.5">
              Bs. {ventasTotalesVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Compras Totales */}
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-sd-silver">
            <span className="flex items-center space-x-1.5">
              <Truck className="w-4 h-4 text-sd-steel" />
              <span>Compras totales</span>
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ${comprasTotalesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-sd-steel mt-0.5">
              Bs. {comprasTotalesVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Utilidad Bruta */}
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-sd-silver">
            <span className="flex items-center space-x-1.5">
              <ArrowUpRight className="w-4 h-4 text-emerald-500" />
              <span>Utilidad bruta</span>
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              ${utilidadBrutaUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-sd-steel mt-0.5">
              Bs. {utilidadBrutaVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Cuentas por Cobrar */}
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-sd-silver">
            <span className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-sd-cyan" />
              <span>Cuentas por cobrar</span>
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ${cuentasPorCobrarUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-sd-steel mt-0.5">
              Bs. {cuentasPorCobrarVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico de Comportamiento Comercial y Control Administrativo (Página 3 del PDF) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Barras: Ventas (#025FF5) vs Compras (#89898A) */}
        <div className="lg:col-span-2 bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Comportamiento comercial
              </h2>
              <p className="text-xs text-slate-500 dark:text-sd-silver">
                Comparativa de Ventas vs Compras (Primer Semestre)
              </p>
            </div>
            <div className="flex items-center space-x-3 text-xs font-bold">
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded-sm bg-sd-electric inline-block" />
                <span className="text-slate-600 dark:text-sd-silver">Ventas</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded-sm bg-sd-steel inline-block" />
                <span className="text-slate-600 dark:text-sd-silver">Compras</span>
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDataMonthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="mes" stroke="#89898A" tick={{ fontSize: 12, fill: '#89898A' }} />
                <YAxis stroke="#89898A" tick={{ fontSize: 11, fill: '#89898A' }} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip 
                  formatter={(val: any) => [`$${Number(val).toLocaleString()}`, '']}
                  contentStyle={{ backgroundColor: '#05050B', borderColor: '#313131', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="ventas" name="Ventas" fill="#025FF5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="compras" name="Compras" fill="#89898A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Control Administrativo (Página 3 del PDF) */}
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">
              Control administrativo
            </h2>
            <div className="space-y-3.5">
              {/* Facturas pendientes de cobro */}
              <div 
                onClick={() => onNavigateTab('finance')}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-sd-charcoal/50 hover:bg-slate-100 dark:hover:bg-sd-charcoal cursor-pointer transition-colors border border-slate-100 dark:border-sd-charcoal"
              >
                <div className="flex items-center space-x-2.5 text-xs text-slate-700 dark:text-sd-pearl">
                  <Receipt className="w-4 h-4 text-sd-sky" />
                  <span>Facturas pendientes de cobro</span>
                </div>
                <span className="font-extrabold text-sm text-slate-900 dark:text-white px-2 py-0.5 rounded bg-sd-electric/10 text-sd-electric">
                  18
                </span>
              </div>

              {/* Productos con stock mínimo */}
              <div 
                onClick={() => onNavigateTab('inventory')}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-sd-charcoal/50 hover:bg-slate-100 dark:hover:bg-sd-charcoal cursor-pointer transition-colors border border-slate-100 dark:border-sd-charcoal"
              >
                <div className="flex items-center space-x-2.5 text-xs text-slate-700 dark:text-sd-pearl">
                  <Package className="w-4 h-4 text-amber-500" />
                  <span>Productos con stock mínimo</span>
                </div>
                <span className="font-extrabold text-sm text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded bg-amber-500/10">
                  7
                </span>
              </div>

              {/* Pagos a proveedores próximos */}
              <div 
                onClick={() => onNavigateTab('purchases')}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-sd-charcoal/50 hover:bg-slate-100 dark:hover:bg-sd-charcoal cursor-pointer transition-colors border border-slate-100 dark:border-sd-charcoal"
              >
                <div className="flex items-center space-x-2.5 text-xs text-slate-700 dark:text-sd-pearl">
                  <Truck className="w-4 h-4 text-sd-cyan" />
                  <span>Pagos a proveedores próximos</span>
                </div>
                <span className="font-extrabold text-sm text-slate-900 dark:text-white px-2 py-0.5 rounded bg-sd-cyan/10 text-sd-cyan">
                  5
                </span>
              </div>

              {/* Documentos fiscales por conciliar */}
              <div 
                onClick={() => onNavigateTab('fiscal')}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-sd-charcoal/50 hover:bg-slate-100 dark:hover:bg-sd-charcoal cursor-pointer transition-colors border border-slate-100 dark:border-sd-charcoal"
              >
                <div className="flex items-center space-x-2.5 text-xs text-slate-700 dark:text-sd-pearl">
                  <Scale className="w-4 h-4 text-rose-500" />
                  <span>Documentos fiscales por conciliar</span>
                </div>
                <span className="font-extrabold text-sm text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded bg-rose-500/10">
                  3
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-sd-charcoal flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-sd-silver">Estado SENIAT:</span>
            <span className="text-emerald-500 font-bold flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Al día
            </span>
          </div>
        </div>
      </div>

      {/* Accesos Rápidos Operativos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => onNavigateTab('sales')}
          className="p-3.5 bg-sd-midnight hover:bg-sd-royal text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md"
        >
          <Receipt className="w-4 h-4 text-sd-cyan" />
          <span>Emitir Factura Legal</span>
        </button>

        <button
          onClick={() => onNavigateTab('pos')}
          className="p-3.5 bg-sd-electric hover:bg-blue-600 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md"
        >
          <ShoppingCart className="w-4 h-4 text-white" />
          <span>Abrir POS Rápido</span>
        </button>

        <button
          onClick={() => onNavigateTab('inventory')}
          className="p-3.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md"
        >
          <Package className="w-4 h-4 text-sd-cyanPastel" />
          <span>Consultar Kardex</span>
        </button>

        <button
          onClick={() => onNavigateTab('fiscal')}
          className="p-3.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md"
        >
          <Scale className="w-4 h-4 text-amber-400" />
          <span>Libros Fiscales</span>
        </button>
      </div>
    </div>
  );
};
