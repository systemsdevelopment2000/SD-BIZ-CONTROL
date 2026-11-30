import React, { useState } from 'react';
import { 
  BarChart3, 
  ShoppingCart, 
  ShoppingBag, 
  TrendingUp, 
  Percent, 
  CreditCard, 
  FileText, 
  Calendar, 
  Filter, 
  Download, 
  FileSpreadsheet, 
  Printer, 
  CheckCircle2, 
  ArrowUpRight,
  Target
} from 'lucide-react';
import { Empresa, TasaBCV } from '../../types';

interface ReportsScreenProps {
  empresa: Empresa;
  tasaBCV: TasaBCV;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({ empresa, tasaBCV }) => {
  const [activeReportTab, setActiveReportTab] = useState<'resumen' | 'ventas' | 'compras' | 'inventario' | 'finanzas' | 'fiscal' | 'personalizados'>('resumen');
  const [moneda, setMoneda] = useState<'VES' | 'USD'>('VES');
  const [periodo, setPeriodo] = useState('01/11/2026 - 30/11/2026');
  const [categoria, setCategoria] = useState('Todas');
  const [sucursal, setSucursal] = useState('Todas');

  const factor = moneda === 'VES' ? 1 : (1 / tasaBCV.tasa);
  const simbolo = moneda === 'VES' ? 'Bs.' : '$';

  const formatMonto = (montoVES: number) => {
    const val = montoVES * factor;
    return `${simbolo} ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const categoriasData = [
    { nombre: 'Electrónica', ventas: 1650000.00, compras: 980000.00, utilidad: 670000.00, margen: '40,6 %', part: '34,2 %' },
    { nombre: 'Oficina', ventas: 994000.00, compras: 603000.00, utilidad: 391000.00, margen: '39,3 %', part: '20,6 %' },
    { nombre: 'Hogar', ventas: 912000.00, compras: 529000.00, utilidad: 383000.00, margen: '42,0 %', part: '18,9 %' },
    { nombre: 'Servicios', ventas: 728000.00, compras: 421000.00, utilidad: 307000.00, margen: '42,2 %', part: '15,1 %' },
    { nombre: 'Otros', ventas: 541000.00, compras: 327000.00, utilidad: 214000.00, margen: '39,6 %', part: '11,2 %' },
  ];

  return (
    <div className="p-6 space-y-6 max-w-[1700px] mx-auto text-slate-100">
      {/* Header con Sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-sd-cyan/20 border border-sd-cyan/40 flex items-center justify-center text-sd-cyan shadow-[0_0_20px_rgba(0,210,255,0.25)]">
            <BarChart3 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              Reportes y Análisis
            </h1>
            <p className="text-sm text-slate-400">
              Consulta, analiza y exporta la información clave de tu empresa.
            </p>
          </div>
        </div>

        {/* Tabs de Tipo de Reporte */}
        <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-xl bg-[#0f172a]/90 border border-slate-800">
          {[
            { id: 'resumen', label: 'Resumen' },
            { id: 'ventas', label: 'Ventas' },
            { id: 'compras', label: 'Compras' },
            { id: 'inventario', label: 'Inventario' },
            { id: 'finanzas', label: 'Finanzas' },
            { id: 'fiscal', label: 'Fiscal' },
            { id: 'personalizados', label: 'Personalizados' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeReportTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="p-4 rounded-xl bg-[#0d1627]/90 border border-slate-800/80 shadow-lg flex flex-wrap items-center gap-4">
        {/* Período */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Período:</span>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-white">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              value={periodo} 
              onChange={(e) => setPeriodo(e.target.value)}
              className="bg-transparent border-none outline-none text-xs w-48 text-white font-medium"
            />
          </div>
        </div>

        {/* Categoría */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Categoría:</span>
          <select 
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-white outline-none focus:border-sd-cyan"
          >
            <option value="Todas">Todas</option>
            <option value="Electrónica">Electrónica</option>
            <option value="Oficina">Oficina</option>
            <option value="Hogar">Hogar</option>
            <option value="Servicios">Servicios</option>
            <option value="Otros">Otros</option>
          </select>
        </div>

        {/* Sucursal */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Sucursal:</span>
          <select 
            value={sucursal}
            onChange={(e) => setSucursal(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-white outline-none focus:border-sd-cyan"
          >
            <option value="Todas">Todas</option>
            <option value="Principal">Sede Principal</option>
            <option value="Sucursal Puerto Ordaz">Sucursal Puerto Ordaz</option>
          </select>
        </div>

        {/* Moneda */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Moneda:</span>
          <select 
            value={moneda}
            onChange={(e) => setMoneda(e.target.value as any)}
            className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-white outline-none focus:border-sd-cyan font-semibold text-sd-cyan"
          >
            <option value="VES">VES (Bs.)</option>
            <option value="USD">USD ($)</option>
          </select>
        </div>

        {/* Botón Aplicar Filtros */}
        <button className="ml-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-600/30 transition-all">
          <Filter className="w-3.5 h-3.5" />
          Aplicar filtros
        </button>
      </div>

      {/* 6 Tarjetas de KPIs Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Ventas Totales (Verde) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Ventas totales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            {formatMonto(4825000)}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+12,4 % vs. período anterior</span>
          </div>
        </div>

        {/* 2. Compras Totales (Azul) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-blue-950/60 to-slate-900 border border-blue-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Compras totales</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            {formatMonto(2860000)}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+8,1 %</span>
          </div>
        </div>

        {/* 3. Utilidad Bruta (Púrpura) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-purple-950/60 to-slate-900 border border-purple-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Utilidad bruta</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            {formatMonto(1965000)}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+18,7 %</span>
          </div>
        </div>

        {/* 4. Margen de Rentabilidad (Dorado/Ámbar) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-amber-950/60 to-slate-900 border border-amber-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Margen rentabilidad</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            40,7 %
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+5,3 pp</span>
          </div>
        </div>

        {/* 5. Cuentas por Cobrar (Cyan) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-cyan-950/60 to-slate-900 border border-cyan-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Cuentas por cobrar</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            {formatMonto(1248000)}
          </div>
          <div className="text-[11px] text-slate-400">
            25,8% de las ventas
          </div>
        </div>

        {/* 6. Cuentas por Pagar (Rojo) */}
        <div className="rounded-xl p-4 bg-gradient-to-br from-rose-950/60 to-slate-900 border border-rose-500/30 shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">Cuentas por pagar</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-white mb-2">
            {formatMonto(983500)}
          </div>
          <div className="text-[11px] text-slate-400">
            34,4% de las compras
          </div>
        </div>
      </div>

      {/* Gráficos Intermedios (3 Columnas) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Evolución de Ventas y Compras */}
        <div className="rounded-xl bg-[#0f172a]/90 border border-slate-800 p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white">Evolución de Ventas y Compras</h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-cyan-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block"></span> Ventas
              </span>
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block"></span> Compras
              </span>
            </div>
          </div>

          {/* Gráfico SVG Simulado con Barras y Línea superpuesta */}
          <div className="h-56 w-full relative pt-4">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 320 160">
              {/* Eje Y líneas guía */}
              <line x1="30" y1="20" x2="310" y2="20" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="60" x2="310" y2="60" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="100" x2="310" y2="100" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="140" x2="310" y2="140" stroke="#334155" />

              {/* Labels Eje Y */}
              <text x="25" y="24" fill="#64748b" fontSize="8" textAnchor="end">5M</text>
              <text x="25" y="64" fill="#64748b" fontSize="8" textAnchor="end">3M</text>
              <text x="25" y="104" fill="#64748b" fontSize="8" textAnchor="end">1M</text>
              <text x="25" y="144" fill="#64748b" fontSize="8" textAnchor="end">0</text>

              {/* Barras Ventas (Cyan Glow) */}
              {[
                { m: 'Jun', h: 45, x: 50 },
                { m: 'Jul', h: 65, x: 95 },
                { m: 'Ago', h: 60, x: 140 },
                { m: 'Sep', h: 90, x: 185 },
                { m: 'Oct', h: 105, x: 230 },
                { m: 'Nov', h: 125, x: 275 },
              ].map((b, i) => (
                <g key={i}>
                  <rect
                    x={b.x - 12}
                    y={140 - b.h}
                    width="24"
                    height={b.h}
                    rx="3"
                    fill="url(#cyanBarGrad)"
                    className="hover:opacity-80 transition-opacity"
                  />
                  <text x={b.x} y="154" fill="#94a3b8" fontSize="9" textAnchor="middle">{b.m}</text>
                </g>
              ))}

              {/* Línea Compras */}
              <path
                d="M 50 115 L 95 105 L 140 108 L 185 88 L 230 82 L 275 68"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {[
                { x: 50, y: 115 },
                { x: 95, y: 105 },
                { x: 140, y: 108 },
                { x: 185, y: 88 },
                { x: 230, y: 82 },
                { x: 275, y: 68 }
              ].map((pt, i) => (
                <circle key={i} cx={pt.x} cy={pt.y} r="3.5" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
              ))}

              <defs>
                <linearGradient id="cyanBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00d2ff" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#0066cc" stopOpacity="0.4" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* 2. Ventas por Categoría (Donut Chart) */}
        <div className="rounded-xl bg-[#0f172a]/90 border border-slate-800 p-5 shadow-lg flex flex-col justify-between">
          <h3 className="text-sm font-bold text-white mb-3">Ventas por Categoría</h3>
          
          <div className="flex items-center justify-between gap-4">
            {/* SVG Donut */}
            <div className="relative w-40 h-40 flex-shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#1e293b" strokeWidth="16" />
                {/* Segmento 1: Electrónica (34.2%) */}
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#00d2ff" strokeWidth="16" strokeDasharray="81.6 238.7" strokeDashoffset="0" />
                {/* Segmento 2: Oficina (20.6%) */}
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#0284c7" strokeWidth="16" strokeDasharray="49.2 238.7" strokeDashoffset="-81.6" />
                {/* Segmento 3: Hogar (18.9%) */}
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#10b981" strokeWidth="16" strokeDasharray="45.1 238.7" strokeDashoffset="-130.8" />
                {/* Segmento 4: Servicios (15.1%) */}
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#a855f7" strokeWidth="16" strokeDasharray="36.0 238.7" strokeDashoffset="-175.9" />
                {/* Segmento 5: Otros (11.2%) */}
                <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f59e0b" strokeWidth="16" strokeDasharray="26.7 238.7" strokeDashoffset="-211.9" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                <span className="text-[11px] font-bold text-white leading-tight">{formatMonto(4825000)}</span>
                <span className="text-[9px] text-slate-400">Total ventas</span>
              </div>
            </div>

            {/* Leyenda con Porcentajes */}
            <div className="space-y-1.5 flex-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00d2ff]"></span> Electrónica
                </span>
                <span className="font-semibold text-white">34,2 %</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0284c7]"></span> Oficina
                </span>
                <span className="font-semibold text-white">20,6 %</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]"></span> Hogar
                </span>
                <span className="font-semibold text-white">18,9 %</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#a855f7]"></span> Servicios
                </span>
                <span className="font-semibold text-white">15,1 %</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]"></span> Otros
                </span>
                <span className="font-semibold text-white">11,2 %</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Tendencia de Utilidad (Línea Púrpura) */}
        <div className="rounded-xl bg-[#0f172a]/90 border border-slate-800 p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white">Tendencia de Utilidad</h3>
            <span className="text-xs text-purple-400 font-semibold bg-purple-500/10 px-2 py-0.5 rounded">
              +18,7 % Semestre
            </span>
          </div>

          <div className="h-56 w-full relative pt-4">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 320 160">
              <line x1="30" y1="20" x2="310" y2="20" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="60" x2="310" y2="60" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="100" x2="310" y2="100" stroke="#1e293b" strokeDasharray="3 3" />
              <line x1="30" y1="140" x2="310" y2="140" stroke="#334155" />

              <text x="25" y="24" fill="#64748b" fontSize="8" textAnchor="end">2.0M</text>
              <text x="25" y="64" fill="#64748b" fontSize="8" textAnchor="end">1.5M</text>
              <text x="25" y="104" fill="#64748b" fontSize="8" textAnchor="end">1.0M</text>
              <text x="25" y="144" fill="#64748b" fontSize="8" textAnchor="end">750K</text>

              {/* Área Gradiente Púrpura */}
              <defs>
                <linearGradient id="purpleArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <path
                d="M 50 120 L 95 105 L 140 108 L 185 85 L 230 65 L 275 35 L 275 140 L 50 140 Z"
                fill="url(#purpleArea)"
              />

              <path
                d="M 50 120 L 95 105 L 140 108 L 185 85 L 230 65 L 275 35"
                fill="none"
                stroke="#c084fc"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {[
                { x: 50, y: 120, m: 'Jun' },
                { x: 95, y: 105, m: 'Jul' },
                { x: 140, y: 108, m: 'Ago' },
                { x: 185, y: 85, m: 'Sep' },
                { x: 230, y: 65, m: 'Oct' },
                { x: 275, y: 35, m: 'Nov' }
              ].map((pt, i) => (
                <g key={i}>
                  <circle cx={pt.x} cy={pt.y} r="4" fill="#a855f7" stroke="#ffffff" strokeWidth="2" />
                  <text x={pt.x} y="154" fill="#94a3b8" fontSize="9" textAnchor="middle">{pt.m}</text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Fila Inferior: Tabla de Resultados por Categoría y Conclusiones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tabla Resultados por Categoría (8 cols) */}
        <div className="lg:col-span-8 rounded-xl bg-[#0f172a]/90 border border-slate-800 p-5 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span className="p-1 rounded bg-blue-500/20 text-blue-400">
                <FileSpreadsheet className="w-4 h-4" />
              </span>
              Resultados por Categoría
            </h3>

            {/* Botones de Exportación */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => alert('Exportando a Excel...')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar Excel
              </button>
              <button 
                onClick={() => alert('Exportando a PDF Oficial...')}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow transition-all"
              >
                <FileText className="w-3.5 h-3.5" />
                Exportar PDF
              </button>
              <button 
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 shadow transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1e293b]/70 text-slate-300 font-semibold border-b border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Categoría</th>
                  <th className="py-2.5 px-3 text-right">Ventas ({simbolo})</th>
                  <th className="py-2.5 px-3 text-right">Compras ({simbolo})</th>
                  <th className="py-2.5 px-3 text-right">Utilidad ({simbolo})</th>
                  <th className="py-2.5 px-3 text-right">Margen (%)</th>
                  <th className="py-2.5 px-3 text-right">Participación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {categoriasData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-white">{row.nombre}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {(row.ventas * factor).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                      {(row.compras * factor).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-400 font-semibold">
                      {(row.utilidad * factor).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-white">{row.margen}</td>
                    <td className="py-2.5 px-3 text-right text-slate-400">{row.part}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-700 bg-slate-900/60 font-bold text-white text-xs">
                <tr>
                  <td className="py-3 px-3">Totales</td>
                  <td className="py-3 px-3 text-right font-mono text-sd-cyan">
                    {formatMonto(4825000)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono">
                    {formatMonto(2860000)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-400">
                    {formatMonto(1965000)}
                  </td>
                  <td className="py-3 px-3 text-right">40,7 %</td>
                  <td className="py-3 px-3 text-right text-sd-cyan">100,0 %</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Principales Conclusiones (4 cols) */}
        <div className="lg:col-span-4 rounded-xl bg-[#0f172a]/90 border border-slate-800 p-5 shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
              <span className="p-1 rounded bg-cyan-500/20 text-cyan-400">
                <Target className="w-4 h-4" />
              </span>
              Principales conclusiones
            </h3>

            <div className="space-y-3.5">
              {[
                "Las ventas crecieron 12,4 % respecto al período anterior.",
                "La utilidad bruta aumentó 18,7 %.",
                "La categoría con mayor aporte es Electrónica (34,2 %).",
                "El margen de rentabilidad se ubicó en 40,7 %.",
                "Las cuentas por cobrar representan el 25,8 % de las ventas."
              ].map((conclusion, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {conclusion}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
            <span>SD BIZ CONTROL Analytics Engine</span>
            <span className="text-cyan-400 font-mono">SENIAT & NIF Compliant</span>
          </div>
        </div>
      </div>
    </div>
  );
};
