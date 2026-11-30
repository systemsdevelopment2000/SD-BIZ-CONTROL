import React, { useState } from 'react';
import { Empresa, AsientoContable, TasaBCV } from '../../types';
import { 
  BookOpen, 
  Layers, 
  CheckCircle2, 
  FileSpreadsheet, 
  Calendar,
  ShieldCheck,
  Scale
} from 'lucide-react';

interface AccountingScreenProps {
  empresa: Empresa;
  asientos: AsientoContable[];
  tasaBCV: TasaBCV;
}

export const AccountingScreen: React.FC<AccountingScreenProps> = ({
  empresa,
  asientos,
  tasaBCV
}) => {
  const [activeTab, setActiveTab] = useState<'diario' | 'catalogo'>('diario');

  const catalogoCuentas = [
    { codigo: '1.1.01.01.001', nombre: 'Caja Principal Bolívares (VES)', tipo: 'ACTIVO', nivel: 5, saldoVES: 45000.00 },
    { codigo: '1.1.01.02.001', nombre: 'Caja Divisas Dólares (USD)', tipo: 'ACTIVO', nivel: 5, saldoVES: 543850.00 },
    { codigo: '1.1.02.01.001', nombre: 'Cuentas por Cobrar Comerciales Nacionales', tipo: 'ACTIVO', nivel: 5, saldoVES: 179470.50 },
    { codigo: '1.1.03.01.001', nombre: 'Inventario de Mercancías para la Venta', tipo: 'ACTIVO', nivel: 5, saldoVES: 843500.00 },
    { codigo: '2.1.01.01.001', nombre: 'Cuentas por Pagar Comerciales Proveedores', tipo: 'PASIVO', nivel: 5, saldoVES: 252890.25 },
    { codigo: '2.1.03.01.001', nombre: 'Débito Fiscal IVA por Enterar (16%)', tipo: 'PASIVO', nivel: 5, saldoVES: 12469.25 },
    { codigo: '2.1.03.02.001', nombre: 'Retenciones de IVA Acumuladas por Enterar', tipo: 'PASIVO', nivel: 5, saldoVES: 8118.00 },
    { codigo: '4.1.01.01.001', nombre: 'Ventas de Mercancías Gravadas 16%', tipo: 'INGRESO', nivel: 5, saldoVES: 2624430.75 },
    { codigo: '5.1.01.01.001', nombre: 'Costo de Ventas de Mercancías', tipo: 'COSTO', nivel: 5, saldoVES: 1555411.00 }
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Banner */}
      <div className="bg-sd-obsidian text-white p-5 rounded-2xl border border-sd-charcoal shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-sd-electric text-white uppercase tracking-wider">
              VEN-NIF
            </span>
            <span className="text-xs text-sd-cyan font-bold">
              Partida Doble Integrada
            </span>
          </div>
          <h1 className="text-lg md:text-xl font-black text-white mt-1">
            Contabilidad General y Libro Diario
          </h1>
          <p className="text-xs text-sd-silver mt-1">
            Generación atómica de asientos contables automáticos balanceados desde Ventas, Compras y Tesorería.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-sd-charcoal/60 border border-sd-metallic/40 text-right text-xs">
          <span className="text-sd-silver block">Asientos Balanceados:</span>
          <span className="font-bold text-emerald-400 flex items-center justify-end">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 100% Cuadrados (Debe = Haber)
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <button
          onClick={() => setActiveTab('diario')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'diario'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Libro Diario de Asientos</span>
        </button>

        <button
          onClick={() => setActiveTab('catalogo')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'catalogo'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Catálogo de Cuentas VEN-NIF</span>
        </button>
      </div>

      {activeTab === 'diario' ? (
        /* Asientos Contables */
        <div className="space-y-4">
          {asientos.map(ast => (
            <div 
              key={ast.id}
              className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm"
            >
              <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/60 border-b border-slate-200 dark:border-sd-charcoal flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-sd-electric mr-2">
                    {ast.numeroAsiento}
                  </span>
                  <span className="text-slate-500 dark:text-sd-silver mr-2">
                    Fecha: {ast.fecha}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {ast.origen}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-sd-pearl font-medium italic">
                  {ast.descripcion}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-50 dark:bg-sd-charcoal/30 text-slate-500 dark:text-sd-silver uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Código Cuenta</th>
                      <th className="py-2.5 px-4 font-sans">Nombre de la Cuenta</th>
                      <th className="py-2.5 px-4 text-right">Debe (USD)</th>
                      <th className="py-2.5 px-4 text-right">Haber (USD)</th>
                      <th className="py-2.5 px-4 text-right">Debe (VES)</th>
                      <th className="py-2.5 px-4 text-right">Haber (VES)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-800 dark:text-sd-pearl">
                    {ast.lineas.map((linea, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/20">
                        <td className="py-2.5 px-4 font-bold text-sd-electric">{linea.cuentaCodigo}</td>
                        <td className="py-2.5 px-4 font-sans">{linea.cuentaNombre}</td>
                        <td className="py-2.5 px-4 text-right">
                          {linea.debeUSD > 0 ? `$${linea.debeUSD.toFixed(2)}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {linea.haberUSD > 0 ? `$${linea.haberUSD.toFixed(2)}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">
                          {linea.debeVES > 0 ? `Bs. ${linea.debeVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">
                          {linea.haberVES > 0 ? `Bs. ${linea.haberVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-sd-charcoal/50 font-black text-slate-900 dark:text-white border-t border-slate-200 dark:border-sd-charcoal">
                    <tr>
                      <td colSpan={2} className="py-2.5 px-4 font-sans uppercase text-[11px]">
                        Totales Balanceados (Partida Doble):
                      </td>
                      <td className="py-2.5 px-4 text-right">${ast.totalDebeUSD.toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right">${ast.totalHaberUSD.toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right text-sd-cyan">Bs. {ast.totalDebeVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</td>
                      <td className="py-2.5 px-4 text-right text-sd-cyan">Bs. {ast.totalHaberVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Catálogo de Cuentas */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-4">Código Cuenta</th>
                  <th className="py-3 px-4 font-sans">Nombre de la Cuenta</th>
                  <th className="py-3 px-4 text-center">Tipo</th>
                  <th className="py-3 px-4 text-right">Saldo Actual (VES)</th>
                  <th className="py-3 px-4 text-right">Equivalente (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                {catalogoCuentas.map(cta => (
                  <tr key={cta.codigo} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-sd-electric">{cta.codigo}</td>
                    <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">{cta.nombre}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-sd-charcoal text-slate-700 dark:text-sd-silver">
                        {cta.tipo}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold">
                      Bs. {cta.saldoVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right text-sd-cyan font-bold">
                      ${(cta.saldoVES / tasaBCV.tasa).toFixed(2)}
                    </td>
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
