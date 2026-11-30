import React, { useState } from 'react';
import { Empresa, FacturaVenta, TasaBCV } from '../../types';
import { 
  Home, 
  Calendar, 
  ShoppingCart, 
  ShoppingBag, 
  BarChart2, 
  Users, 
  Package, 
  FileText, 
  Building2, 
  TrendingUp, 
  AlertTriangle, 
  Clock, 
  Percent, 
  ChevronRight,
  ArrowUpRight,
  Laptop,
  Printer,
  Monitor,
  Keyboard,
  Armchair
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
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
  const [periodo, setPeriodo] = useState('Mes actual');

  // Datos para gráfico Ventas vs Compras (Ene a Nov)
  const salesVsPurchasesData = [
    { mes: 'Ene', ventas: 500000, compras: 350000 },
    { mes: 'Feb', ventas: 680000, compras: 420000 },
    { mes: 'Mar', ventas: 890000, compras: 560000 },
    { mes: 'Abr', ventas: 810000, compras: 500000 },
    { mes: 'May', ventas: 950000, compras: 680000 },
    { mes: 'Jun', ventas: 1100000, compras: 750000 },
    { mes: 'Jul', ventas: 1020000, compras: 690000 },
    { mes: 'Ago', ventas: 1250000, compras: 820000 },
    { mes: 'Sep', ventas: 1180000, compras: 790000 },
    { mes: 'Oct', ventas: 1350000, compras: 890000 },
    { mes: 'Nov', ventas: 1482560, compras: 987350 },
  ];

  // Datos para Donut Chart Composición de Inventario
  const inventoryCategoryData = [
    { name: 'Electrónica', value: 35.4, color: '#025FF5' },
    { name: 'Computación', value: 24.1, color: '#8b5cf6' },
    { name: 'Oficina y Papelería', value: 18.6, color: '#10b981' },
    { name: 'Servicios', value: 12.3, color: '#06b6d4' },
    { name: 'Otros', value: 9.6, color: '#f59e0b' },
  ];

  const topProducts = [
    { id: 1, nombre: 'Laptop HP 15"', unidades: 48, ventas: 192000.00, icon: Laptop },
    { id: 2, nombre: 'Impresora Multifuncional', unidades: 37, ventas: 129500.00, icon: Printer },
    { id: 3, nombre: 'Monitor LED 24"', unidades: 32, ventas: 112000.00, icon: Monitor },
    { id: 4, nombre: 'Teclado Inalámbrico', unidades: 110, ventas: 55000.00, icon: Keyboard },
    { id: 5, nombre: 'Silla Ejecutiva', unidades: 28, ventas: 49000.00, icon: Armchair },
  ];

  const ultimasVentas = [
    { num: 'FV-0001456', cliente: 'Inversiones Global, C.A.', total: 86700.00, estado: 'Pagada' },
    { num: 'FV-0001455', cliente: 'Comercial Andina, C.A.', total: 42350.00, estado: 'Pagada' },
    { num: 'FV-0001454', cliente: 'Tecnología del Centro, C.A.', total: 123980.00, estado: 'Pendiente' },
    { num: 'FV-0001453', cliente: 'Servicios Integrales, C.A.', total: 37200.00, estado: 'Pagada' },
    { num: 'FV-0001452', cliente: 'Distribuidora Los Andes, C.A.', total: 68500.00, estado: 'Pendiente' },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Título de la Sección con Selectores (Fiel a Imagen 4) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
              Dashboard Gerencial
            </h1>
            <p className="text-xs text-slate-400">
              Resumen general de la operación empresarial
            </p>
          </div>
        </div>

        {/* Filtros de Fecha Fieles a Imagen 4 */}
        <div className="flex items-center space-x-2 self-start sm:self-auto text-xs">
          <div className="flex items-center space-x-1.5 bg-[#071329] border border-cyan-500/30 px-3 py-2 rounded-xl text-slate-300">
            <span>Período:</span>
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              aria-label="Seleccionar período del dashboard"
              className="bg-transparent font-bold text-cyan-300 focus:outline-none cursor-pointer"
            >
              <option value="Mes actual" className="bg-[#050e21]">Mes actual</option>
              <option value="Semana actual" className="bg-[#050e21]">Semana actual</option>
              <option value="Año 2026" className="bg-[#050e21]">Año 2026</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 bg-[#071329] border border-cyan-500/30 px-3 py-2 rounded-xl text-slate-300 font-mono">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>01/11/2026 - 30/11/2026</span>
          </div>
        </div>
      </div>

      {/* 5 Tarjetas Superiores KPI Fieles a Imagen 4 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Ventas (Azul Eléctrico) */}
        <div className="bg-gradient-to-br from-[#0c408f] via-[#093275] to-[#062052] p-4 rounded-2xl border border-blue-400/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-200">Ventas</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/30 flex items-center justify-center text-cyan-300">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-white font-mono block">
              Bs. 1.482.560,00
            </span>
            <span className="text-[11px] font-bold text-emerald-400 flex items-center mt-1">
              ▲ +12,6% <span className="text-blue-200 font-normal ml-1">vs. mes anterior</span>
            </span>
          </div>
        </div>

        {/* Card 2: Compras (Verde Azulado) */}
        <div className="bg-gradient-to-br from-[#075e54] via-[#054b43] to-[#03332d] p-4 rounded-2xl border border-emerald-400/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-200">Compras</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/30 flex items-center justify-center text-emerald-300">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-white font-mono block">
              Bs. 987.350,00
            </span>
            <span className="text-[11px] font-bold text-emerald-400 flex items-center mt-1">
              ▲ +8,4% <span className="text-emerald-200 font-normal ml-1">vs. mes anterior</span>
            </span>
          </div>
        </div>

        {/* Card 3: Utilidad Bruta (Púrpura) */}
        <div className="bg-gradient-to-br from-[#5b21b6] via-[#4c1d95] to-[#341169] p-4 rounded-2xl border border-purple-400/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-200">Utilidad Bruta</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/30 flex items-center justify-center text-purple-300">
              <BarChart2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-white font-mono block">
              Bs. 495.210,00
            </span>
            <span className="text-[11px] font-bold text-emerald-400 flex items-center mt-1">
              ▲ +18,9% <span className="text-purple-200 font-normal ml-1">vs. mes anterior</span>
            </span>
          </div>
        </div>

        {/* Card 4: Clientes (Naranja Ámbar) */}
        <div className="bg-gradient-to-br from-[#92400e] via-[#78350f] to-[#512308] p-4 rounded-2xl border border-amber-400/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-200">Clientes</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/30 flex items-center justify-center text-amber-300">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-white font-mono block">
              256
            </span>
            <span className="text-[11px] font-bold text-emerald-400 flex items-center mt-1">
              ▲ +6,2% <span className="text-amber-200 font-normal ml-1">nuevos</span>
            </span>
          </div>
        </div>

        {/* Card 5: Inventario Valor (Cian / Azul) */}
        <div className="bg-gradient-to-br from-[#0e7490] via-[#155e75] to-[#083344] p-4 rounded-2xl border border-cyan-400/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-200">Inventario (Valor)</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/30 flex items-center justify-center text-cyan-300">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-white font-mono block">
              Bs. 3.721.980,00
            </span>
            <span className="text-[11px] font-bold text-cyan-300 flex items-center mt-1">
              8.462 <span className="text-cyan-200 font-normal ml-1">productos</span>
            </span>
          </div>
        </div>
      </div>

      {/* Fila Central: Gráficos de Ventas vs Compras + Composición Inventario + Indicadores Financieros */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Gráfico 1: Ventas vs. Compras (5 Columnas) */}
        <div className="lg:col-span-5 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-white">
              Ventas vs. Compras
            </h3>
            <div className="flex items-center space-x-3 text-[11px] font-semibold text-slate-300">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span>Ventas</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                <span>Compras</span>
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesVsPurchasesData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#05e4fd" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#05e4fd" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                <XAxis dataKey="mes" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} tickFormatter={(v) => `${v/1000}k`} />
                <Tooltip 
                  formatter={(val: any) => [`Bs. ${Number(val).toLocaleString()}`, '']}
                  contentStyle={{ backgroundColor: '#030917', borderColor: '#06b6d4', borderRadius: '10px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="ventas" stroke="#05e4fd" strokeWidth={2.5} fill="url(#areaVentas)" />
                <Area type="monotone" dataKey="compras" stroke="#94a3b8" strokeWidth={1.8} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Composición de Inventario Donut (4 Columnas) */}
        <div className="lg:col-span-4 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md">
          <h3 className="font-extrabold text-sm text-white mb-2">
            Composición de Inventario
          </h3>
          <div className="flex flex-col sm:flex-row items-center justify-between">
            {/* Donut con Total en el Centro */}
            <div className="relative w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={inventoryCategoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {inventoryCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-base font-black text-white font-mono leading-none">8.462</span>
                <span className="text-[9px] text-slate-400 uppercase mt-0.5 font-bold">Productos</span>
              </div>
            </div>

            {/* Leyenda */}
            <div className="space-y-1.5 text-[11px] w-full sm:w-auto mt-2 sm:mt-0 font-medium text-slate-300">
              {inventoryCategoryData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between space-x-3">
                  <span className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span>{item.name}</span>
                  </span>
                  <span className="font-bold text-white font-mono">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Lista 3: Indicadores Financieros (3 Columnas) */}
        <div className="lg:col-span-3 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md flex flex-col justify-between">
          <h3 className="font-extrabold text-sm text-white mb-3">
            Indicadores Financieros
          </h3>

          <div className="space-y-3 text-xs">
            {/* CxC */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-[#0b1a38] border border-cyan-500/20">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <span className="text-slate-300 font-semibold">Cuentas por Cobrar</span>
              </div>
              <span className="font-bold text-emerald-400 font-mono">Bs. 642.300,00</span>
            </div>

            {/* CxP */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-[#0b1a38] border border-cyan-500/20">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
                  <ShoppingBag className="w-3.5 h-3.5" />
                </div>
                <span className="text-slate-300 font-semibold">Cuentas por Pagar</span>
              </div>
              <span className="font-bold text-rose-400 font-mono">Bs. 428.790,00</span>
            </div>

            {/* Caja y Bancos */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-[#0b1a38] border border-cyan-500/20">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-blue-500/20 text-cyan-400">
                  <Building2 className="w-3.5 h-3.5" />
                </div>
                <span className="text-slate-300 font-semibold">Caja y Bancos</span>
              </div>
              <span className="font-bold text-cyan-300 font-mono">Bs. 1.186.450,00</span>
            </div>

            {/* Flujo del Mes */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-[#0b1a38] border border-cyan-500/20">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <span className="text-slate-300 font-semibold">Flujo del Mes</span>
              </div>
              <span className="font-bold text-emerald-400 font-mono">Bs. 257.660,00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fila Inferior: Productos Más Vendidos + Últimas Ventas + Alertas y Tareas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Productos Más Vendidos (4 Columnas) */}
        <div className="lg:col-span-4 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md">
          <h3 className="font-extrabold text-sm text-white mb-3">
            Productos Más Vendidos
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-slate-400 border-b border-cyan-500/20">
                <tr>
                  <th className="py-2">#</th>
                  <th className="py-2">Producto</th>
                  <th className="py-2 text-center">Unidades</th>
                  <th className="py-2 text-right">Ventas (Bs.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10 text-slate-300 font-medium">
                {topProducts.map((p) => {
                  const Icon = p.icon;
                  return (
                    <tr key={p.id} className="hover:bg-[#0c1c3f]/40">
                      <td className="py-2 text-slate-500 font-bold">{p.id}</td>
                      <td className="py-2 flex items-center space-x-2 text-white">
                        <Icon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate max-w-[120px]">{p.nombre}</span>
                      </td>
                      <td className="py-2 text-center font-mono font-bold">{p.unidades}</td>
                      <td className="py-2 text-right font-mono font-bold text-cyan-400">
                        {p.ventas.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Últimas Ventas (5 Columnas) */}
        <div className="lg:col-span-5 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-extrabold text-sm text-white">
              Últimas Ventas
            </h3>
            <button 
              onClick={() => onNavigateTab('sales')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center space-x-1"
            >
              <span>Ver todas</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-slate-400 border-b border-cyan-500/20">
                <tr>
                  <th className="py-2">N.° Factura</th>
                  <th className="py-2">Cliente</th>
                  <th className="py-2 text-right">Total (Bs.)</th>
                  <th className="py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10 text-slate-300 font-medium">
                {ultimasVentas.map((v, idx) => (
                  <tr key={idx} className="hover:bg-[#0c1c3f]/40">
                    <td className="py-2 font-mono font-bold text-cyan-300">{v.num}</td>
                    <td className="py-2 text-white truncate max-w-[140px]">{v.cliente}</td>
                    <td className="py-2 text-right font-mono font-bold text-white">
                      {v.total.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        v.estado === 'Pagada'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      }`}>
                        {v.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Alertas y Tareas con badge 3 (3 Columnas) */}
        <div className="lg:col-span-3 bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-extrabold text-sm text-white">
              Alertas y Tareas
            </h3>
            <span className="w-5 h-5 rounded-full bg-rose-500 text-white font-extrabold text-[10px] flex items-center justify-center">
              3
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-[#0b1a38] border border-rose-500/30 hover:border-rose-500/60 cursor-pointer flex items-center justify-between text-slate-200">
              <div className="flex items-center space-x-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>5 facturas vencidas por cobrar</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>

            <div className="p-2.5 rounded-xl bg-[#0b1a38] border border-amber-500/30 hover:border-amber-500/60 cursor-pointer flex items-center justify-between text-slate-200">
              <div className="flex items-center space-x-2.5">
                <Package className="w-4 h-4 text-amber-400 shrink-0" />
                <span>7 productos con stock mínimo</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>

            <div className="p-2.5 rounded-xl bg-[#0b1a38] border border-cyan-500/30 hover:border-cyan-500/60 cursor-pointer flex items-center justify-between text-slate-200">
              <div className="flex items-center space-x-2.5">
                <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>3 pagos a proveedores próximos</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>

            <div className="p-2.5 rounded-xl bg-[#0b1a38] border border-purple-500/30 hover:border-purple-500/60 cursor-pointer flex items-center justify-between text-slate-200">
              <div className="flex items-center space-x-2.5">
                <Percent className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Declaración de IVA (vence en 5 días)</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
