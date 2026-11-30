import React, { useState } from 'react';
import { Producto, MovimientoKardex, Almacen, TasaBCV } from '../../types';
import { 
  Package, 
  Search, 
  Plus, 
  History, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Layers,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface InventoryScreenProps {
  productos: Producto[];
  almacenes: Almacen[];
  kardex: MovimientoKardex[];
  tasaBCV: TasaBCV;
  onCrearProducto: (producto: Producto) => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({
  productos,
  almacenes,
  kardex,
  tasaBCV,
  onCrearProducto
}) => {
  const [activeTab, setActiveTab] = useState<'catalogo' | 'kardex'>('catalogo');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAlmacen, setSelectedAlmacen] = useState<string>('todos');

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.codigoInterno.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.categoria.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalValorizadoUSD = productos.reduce((acc, p) => acc + (p.stockActual * p.costoPromedioUSD), 0);
  const totalValorizadoVES = totalValorizadoUSD * tasaBCV.tasa;
  const productosBajoStock = productos.filter(p => p.stockActual <= p.stockMinimo);

  // Exportar inventario real a Excel
  const exportarExcel = () => {
    const data = productos.map(p => ({
      'Código Interno': p.codigoInterno,
      'Nombre del Producto': p.nombre,
      'Categoría': p.categoria,
      'Unidad': p.unidadMedida,
      'Tipo': p.tipoProducto,
      'Clasificación Fiscal': p.clasificacionFiscal,
      'IVA %': p.alicuotaIVAPorcentaje,
      'Costo USD': p.costoPromedioUSD,
      'Precio Venta USD': p.precioVentaUSD,
      'Precio Venta VES': (p.precioVentaUSD * tasaBCV.tasa).toFixed(2),
      'Stock Actual': p.stockActual,
      'Stock Mínimo': p.stockMinimo,
      'Valor Total USD': (p.stockActual * p.costoPromedioUSD).toFixed(2)
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventario_Valorizado');
    XLSX.writeFile(wb, 'Inventario_SD_BIZ_CONTROL.xlsx');
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Encabezado y Métricas de Inventario */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-sd-obsidian p-4 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase">
            Inventario Valorizado
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            ${totalValorizadoUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-bold text-sd-cyan mt-0.5">
            Bs. {totalValorizadoVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-white dark:bg-sd-obsidian p-4 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase">
            Total de Productos Registrados
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {productos.length} SKUs
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-sd-steel mt-0.5">
            Distribuidos en {almacenes.length} Almacenes
          </div>
        </div>

        <div className="bg-white dark:bg-sd-obsidian p-4 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase flex items-center space-x-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>Alerta de Stock Mínimo</span>
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {productosBajoStock.length} Productos
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-sd-steel mt-0.5">
            Requieren reposición de compra
          </div>
        </div>
      </div>

      {/* Tabs y Acciones */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('catalogo')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'catalogo'
                ? 'bg-sd-electric text-white shadow-md'
                : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Catálogo y Existencias</span>
          </button>

          <button
            onClick={() => setActiveTab('kardex')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              activeTab === 'kardex'
                ? 'bg-sd-electric text-white shadow-md'
                : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Kardex Perpetuo FIFO</span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={exportarExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {activeTab === 'catalogo' ? (
        <>
          {/* Filtros */}
          <div className="flex items-center justify-between bg-white dark:bg-sd-obsidian p-4 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por código, nombre o categoría..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-sd-charcoal/60 rounded-xl text-xs border border-slate-200 dark:border-sd-metallic/40 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div className="text-xs text-slate-500 dark:text-sd-silver font-semibold">
              {filteredProducts.length} Ítems disponibles
            </div>
          </div>

          {/* Tabla de Productos */}
          <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                  <tr>
                    <th className="py-3 px-4">Código</th>
                    <th className="py-3 px-4">Descripción del Producto</th>
                    <th className="py-3 px-4">Categoría</th>
                    <th className="py-3 px-4 text-center">Régimen IVA</th>
                    <th className="py-3 px-4 text-right">Costo Promedio</th>
                    <th className="py-3 px-4 text-right">Precio Venta USD</th>
                    <th className="py-3 px-4 text-right">Precio Venta VES</th>
                    <th className="py-3 px-4 text-center">Stock Actual</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                  {filteredProducts.map((p) => {
                    const isBajoStock = p.stockActual <= p.stockMinimo;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-sd-electric">
                          {p.codigoInterno}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {p.nombre}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-sd-silver">
                          {p.categoria}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.clasificacionFiscal === 'GRAVADO_GENERAL'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}>
                            {p.alicuotaIVAPorcentaje}% ({p.clasificacionFiscal.replace('_', ' ')})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          ${p.costoPromedioUSD.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-extrabold text-slate-900 dark:text-white">
                          ${p.precioVentaUSD.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-sd-cyan">
                          Bs. {(p.precioVentaUSD * tasaBCV.tasa).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center font-bold font-mono">
                          <span className={isBajoStock ? 'text-amber-500' : 'text-slate-900 dark:text-white'}>
                            {p.stockActual} {p.unidadMedida}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isBajoStock ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center justify-center space-x-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Bajo Stock</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              Normal
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Vista de Kardex Perpetuo */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/50 border-b border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-xs">
            <h4 className="font-extrabold text-slate-900 dark:text-white">
              Libro de Movimientos de Kardex Perpetuo
            </h4>
            <span className="text-slate-500 dark:text-sd-silver">
              Valoración conforme a la Ley de Costos y Precios Justos y VEN-NIF
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-4">Fecha / Hora</th>
                  <th className="py-3 px-4">Tipo Movimiento</th>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4 text-center">Cant.</th>
                  <th className="py-3 px-4 text-right">Costo Unit. (USD)</th>
                  <th className="py-3 px-4 text-right">Costo Total (USD)</th>
                  <th className="py-3 px-4 text-center">Exist. Anterior</th>
                  <th className="py-3 px-4 text-center">Exist. Posterior</th>
                  <th className="py-3 px-4">Usuario</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium font-mono">
                {kardex.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3 px-4">{k.fechaHora}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-sans ${
                        k.tipoMovimiento.startsWith('ENTRADA')
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {k.tipoMovimiento}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {k.documentoTipo} #{k.documentoNumero}
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold">
                      {k.cantidad}
                    </td>
                    <td className="py-3 px-4 text-right">${k.costoUnitarioUSD.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-extrabold">${k.costoTotalUSD.toFixed(2)}</td>
                    <td className="py-3 px-4 text-center text-slate-500">{k.existenciaAnterior}</td>
                    <td className="py-3 px-4 text-center font-black text-sd-electric">{k.existenciaPosterior}</td>
                    <td className="py-3 px-4 font-sans text-slate-500">{k.usuario}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
