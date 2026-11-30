import React, { useState } from 'react';
import { Empresa, Cliente, Proveedor, TasaBCV } from '../../types';
import { 
  Wallet, 
  Clock, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Building2, 
  Plus, 
  CheckCircle2,
  DollarSign,
  AlertCircle
} from 'lucide-react';

interface FinanceScreenProps {
  empresa: Empresa;
  clientes: Cliente[];
  proveedores: Proveedor[];
  tasaBCV: TasaBCV;
}

export const FinanceScreen: React.FC<FinanceScreenProps> = ({
  empresa,
  clientes,
  proveedores,
  tasaBCV
}) => {
  const [activeTab, setActiveTab] = useState<'cxc' | 'cxp' | 'cajas_bancos'>('cxc');

  // Saldos de cuentas por cobrar
  const totalCxC_USD = clientes.reduce((acc, c) => acc + c.saldoPendienteUSD, 0);
  const totalCxP_USD = proveedores.reduce((acc, p) => acc + p.saldoPendienteUSD, 0);

  const bancos = [
    {
      id: 'bco-001',
      nombre: 'Banesco Banco Universal',
      cuenta: '0134-0012-34-0012345678',
      tipo: 'Corriente VES',
      saldoVES: 450820.50,
      saldoUSD: 450820.50 / tasaBCV.tasa
    },
    {
      id: 'bco-002',
      nombre: 'Banco Mercantil, C.A.',
      cuenta: '0105-0045-12-0045123456',
      tipo: 'Corriente VES',
      saldoVES: 285400.00,
      saldoUSD: 285400.00 / tasaBCV.tasa
    },
    {
      id: 'bco-003',
      nombre: 'Banesco Cuenta Custodia Especial en Divisas',
      cuenta: '0134-0012-34-DIV-998877',
      tipo: 'Custodia Divisas USD',
      saldoVES: 6850.00 * tasaBCV.tasa,
      saldoUSD: 6850.00
    }
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Resumen Superior */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase flex items-center justify-between">
            <span>Cuentas por Cobrar (CxC)</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            ${totalCxC_USD.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-bold text-sd-cyan mt-0.5">
            Bs. {(totalCxC_USD * tasaBCV.tasa).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase flex items-center justify-between">
            <span>Cuentas por Pagar (CxP)</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            ${totalCxP_USD.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-bold text-rose-500 mt-0.5">
            Bs. {(totalCxP_USD * tasaBCV.tasa).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm">
          <div className="text-xs font-bold text-slate-500 dark:text-sd-silver uppercase flex items-center justify-between">
            <span>Disponibilidad en Bancos</span>
            <Building2 className="w-4 h-4 text-sd-electric" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            ${(bancos.reduce((acc, b) => acc + b.saldoUSD, 0)).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            Bs. {(bancos.reduce((acc, b) => acc + b.saldoVES, 0)).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <button
          onClick={() => setActiveTab('cxc')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'cxc'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Antigüedad de Saldos CxC</span>
        </button>

        <button
          onClick={() => setActiveTab('cxp')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'cxp'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Compromisos por Pagar CxP</span>
        </button>

        <button
          onClick={() => setActiveTab('cajas_bancos')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'cajas_bancos'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Cuentas Bancarias y Cajas</span>
        </button>
      </div>

      {activeTab === 'cxc' ? (
        /* Antigüedad de Saldos CxC */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/50 border-b border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900 dark:text-white">
              Cuentas por Cobrar a Clientes y Antigüedad de Vencimientos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-4">Cliente / RIF</th>
                  <th className="py-3 px-4">Días Crédito</th>
                  <th className="py-3 px-4 text-right">Límite Crédito</th>
                  <th className="py-3 px-4 text-right">Por Vencer</th>
                  <th className="py-3 px-4 text-right">1 a 30 Días</th>
                  <th className="py-3 px-4 text-right">+30 Días</th>
                  <th className="py-3 px-4 text-right">Saldo Total USD</th>
                  <th className="py-3 px-4 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium font-mono">
                {clientes.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3.5 px-4 font-sans font-bold text-slate-900 dark:text-white">
                      <div>{c.razonSocial}</div>
                      <div className="text-[10px] text-slate-500 dark:text-sd-steel font-mono">{c.rifCedula}</div>
                    </td>
                    <td className="py-3.5 px-4 font-sans text-slate-500">{c.diasCredito} Días</td>
                    <td className="py-3.5 px-4 text-right">${c.limiteCreditoUSD.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                      ${c.saldoPendienteUSD.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-400">$0.00</td>
                    <td className="py-3.5 px-4 text-right text-slate-400">$0.00</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 dark:text-white">
                      ${c.saldoPendienteUSD.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-center font-sans">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Al Día
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'cxp' ? (
        /* Cuentas por Pagar */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/50 border-b border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900 dark:text-white">
              Cuentas por Pagar a Proveedores y Compromisos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-4">Proveedor / RIF</th>
                  <th className="py-3 px-4">Días Crédito</th>
                  <th className="py-3 px-4 text-right">Saldo Pendiente USD</th>
                  <th className="py-3 px-4 text-right">Saldo Pendiente VES</th>
                  <th className="py-3 px-4">Datos Bancarios de Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                {proveedores.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      <div>{p.razonSocial}</div>
                      <div className="text-[10px] text-slate-500 dark:text-sd-steel font-mono">{p.rif}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{p.diasCredito} Días</td>
                    <td className="py-3.5 px-4 text-right font-extrabold font-mono text-slate-900 dark:text-white">
                      ${p.saldoPendienteUSD.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold font-mono text-sd-cyan">
                      Bs. {(p.saldoPendienteUSD * tasaBCV.tasa).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-slate-500 dark:text-sd-silver truncate max-w-[280px]">
                      {p.datosBancarios}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Cuentas Bancarias */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bancos.map(b => (
            <div key={b.id} className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sd-electric uppercase">
                  {b.tipo}
                </span>
                <Building2 className="w-4 h-4 text-slate-400" />
              </div>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                {b.nombre}
              </h4>
              <p className="font-mono text-xs text-slate-500 dark:text-sd-silver">
                {b.cuenta}
              </p>
              <div className="pt-3 border-t border-slate-100 dark:border-sd-charcoal">
                <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                  ${b.saldoUSD.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                </div>
                <div className="text-xs font-bold text-sd-cyan font-mono">
                  Bs. {b.saldoVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
