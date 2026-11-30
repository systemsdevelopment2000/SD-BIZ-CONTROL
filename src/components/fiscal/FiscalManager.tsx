import React, { useState } from 'react';
import { Empresa, FacturaVenta, FacturaCompra, TasaBCV, ReglaFiscal } from '../../types';
import { 
  Scale, 
  BookOpen, 
  FileSpreadsheet, 
  FileText, 
  Calendar, 
  Plus, 
  ShieldCheck, 
  Clock,
  Download,
  AlertTriangle,
  Play
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface FiscalManagerProps {
  empresa: Empresa;
  facturasVenta: FacturaVenta[];
  facturasCompra: FacturaCompra[];
  tasaBCV: TasaBCV;
}

export const FiscalManager: React.FC<FiscalManagerProps> = ({
  empresa,
  facturasVenta,
  facturasCompra,
  tasaBCV
}) => {
  const [activeTab, setActiveTab] = useState<'reglas' | 'libro_ventas' | 'libro_compras'>('libro_ventas');

  const [reglas, setReglas] = useState<ReglaFiscal[]>([
    {
      id: 'reg-001',
      codigo: 'IVA_GEN_16',
      nombre: 'Impuesto al Valor Agregado - Alícuota General (16%)',
      tipoImpuesto: 'IVA',
      alicuotaPorcentaje: 16.00,
      fechaInicioVigencia: '2020-01-01',
      normativaLegal: 'Gaceta Oficial Extraordinaria N° 6.507 / Ley de Reforma del IVA',
      activo: true
    },
    {
      id: 'reg-002',
      codigo: 'IVA_RED_8',
      nombre: 'Impuesto al Valor Agregado - Alícuota Reducida (8%)',
      tipoImpuesto: 'IVA',
      alicuotaPorcentaje: 8.00,
      fechaInicioVigencia: '2020-01-01',
      normativaLegal: 'Art. 27 Ley de IVA (Caprinos, ovinos y servicios aéreos nacionales)',
      activo: true
    },
    {
      id: 'reg-003',
      codigo: 'IGTF_DIVISAS_3',
      nombre: 'Impuesto a las Grandes Transacciones Financieras en Divisas (3%)',
      tipoImpuesto: 'IGTF',
      alicuotaPorcentaje: 3.00,
      fechaInicioVigencia: '2022-03-28',
      normativaLegal: 'Gaceta Oficial Extraordinaria N° 6.687 / Ley de Reforma del IGTF',
      activo: true
    },
    {
      id: 'reg-004',
      codigo: 'PROV_2026_00093',
      nombre: 'Nueva Providencia General de Facturación Digital y Homologada',
      tipoImpuesto: 'IVA',
      alicuotaPorcentaje: 16.00,
      fechaInicioVigencia: '2027-04-19', // Entrada en vigencia futura
      normativaLegal: 'Gaceta Oficial N° 43.484 del 21/10/2026 / Prov. SNAT/2026/00093',
      activo: false // No activa anticipadamente
    }
  ]);

  // Exportación del Libro de Ventas SENIAT a Excel
  const exportarLibroVentasExcel = () => {
    const data = facturasVenta.map((f, idx) => ({
      'N° Operación': idx + 1,
      'Fecha Emisión': f.fechaEmision,
      'RIF Cliente': f.cliente.rifCedula,
      'Nombre o Razón Social': f.cliente.razonSocial,
      'Tipo Doc': '01-FACT',
      'N° Factura': `${f.serie}-${f.numeroFactura}`,
      'N° Control': f.numeroControl,
      'Total Ventas con IVA (VES)': f.totalFacturaVES.toFixed(2),
      'Ventas Exentas (VES)': (f.montoExentoUSD * f.tasaBCVAplicada).toFixed(2),
      'Base Imponible 16% (VES)': (f.baseImponibleGeneralUSD * f.tasaBCVAplicada).toFixed(2),
      'IVA Débito Fiscal 16% (VES)': (f.montoIVAGeneralUSD * f.tasaBCVAplicada).toFixed(2),
      'IGTF Percibido 3% (VES)': (f.montoIGTFUSD * f.tasaBCVAplicada).toFixed(2),
      'Tasa BCV Aplicada': f.tasaBCVAplicada.toFixed(4)
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Libro_Ventas_SENIAT');
    XLSX.writeFile(wb, `Libro_Ventas_SENIAT_${empresa.rif}_202611.xlsx`);
  };

  // Exportación de estructura TXT para declaración de Retenciones SENIAT
  const exportarTxtSeniat = () => {
    let txtContent = '';
    facturasVenta.forEach(f => {
      // Estructura oficial SENIAT: RIF Emisor, Período, Fecha, Operación, RIF Cliente, N° Factura, N° Control, Monto, IVA, Retención
      txtContent += `${empresa.rif.replace(/-/g, '')}\t202611\t${f.fechaEmision}\tV\t${f.cliente.rifCedula.replace(/-/g, '')}\t${f.numeroFactura}\t${f.numeroControl}\t${f.totalFacturaVES.toFixed(2)}\t${(f.montoIVAGeneralUSD * f.tasaBCVAplicada).toFixed(2)}\t0.00\r\n`;
    });

    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SENIAT_VENTAS_${empresa.rif}_202611.txt`;
    link.click();
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Banner de Estado Normativo */}
      <div className="bg-sd-obsidian text-white p-5 rounded-2xl border border-sd-charcoal shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-sd-electric text-white uppercase tracking-wider">
              MOTOR FISCAL SENIAT
            </span>
            <span className="text-xs text-sd-cyan font-bold">
              Unidad Tributaria Vigente: Bs. 9.00
            </span>
          </div>
          <h1 className="text-lg md:text-xl font-black text-white mt-1">
            Gestión Tributaria y Libros Fiscales Obligatorios
          </h1>
          <p className="text-xs text-sd-silver mt-1">
            Operando bajo Providencias SNAT/2011/00071 y SNAT/2018/0141 con preparación de vigencia para SNAT/2026/00093 (Abril 2027).
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={exportarLibroVentasExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Descargar Libro (.xlsx)</span>
          </button>
          <button
            onClick={exportarTxtSeniat}
            className="px-3.5 py-2 bg-sd-midnight hover:bg-sd-royal text-sd-cyan border border-sd-electric/40 font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Exportar TXT SENIAT</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <button
          onClick={() => setActiveTab('libro_ventas')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'libro_ventas'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Libro de Ventas SENIAT</span>
        </button>

        <button
          onClick={() => setActiveTab('libro_compras')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'libro_compras'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Libro de Compras SENIAT</span>
        </button>

        <button
          onClick={() => setActiveTab('reglas')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
            activeTab === 'reglas'
              ? 'bg-sd-electric text-white shadow-md'
              : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Reglas Fiscales Paramétricas</span>
        </button>
      </div>

      {activeTab === 'libro_ventas' ? (
        /* Libro de Ventas */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/50 border-b border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900 dark:text-white">
              Libro Especial de Ventas · Mes: Noviembre 2026 · Empresa: {empresa.razonSocial}
            </span>
            <span className="text-slate-500 dark:text-sd-silver">
              Total {facturasVenta.length} Facturas Emitidas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Fecha</th>
                  <th className="py-3 px-3">RIF</th>
                  <th className="py-3 px-3 font-sans">Razón Social</th>
                  <th className="py-3 px-3">N° Factura</th>
                  <th className="py-3 px-3">N° Control</th>
                  <th className="py-3 px-3 text-right">Total Factura VES</th>
                  <th className="py-3 px-3 text-right">Base 16% (VES)</th>
                  <th className="py-3 px-3 text-right">IVA Débito 16%</th>
                  <th className="py-3 px-3 text-right">IGTF 3% (VES)</th>
                  <th className="py-3 px-3 text-right">Tasa BCV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                {facturasVenta.map((f, idx) => (
                  <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3">{f.fechaEmision}</td>
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{f.cliente.rifCedula}</td>
                    <td className="py-3 px-3 font-sans truncate max-w-[180px]">{f.cliente.razonSocial}</td>
                    <td className="py-3 px-3 font-bold text-sd-electric">{f.serie}-{f.numeroFactura}</td>
                    <td className="py-3 px-3 text-slate-500">{f.numeroControl}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      Bs. {f.totalFacturaVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right">
                      Bs. {(f.baseImponibleGeneralUSD * f.tasaBCVAplicada).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-indigo-600 dark:text-indigo-400">
                      Bs. {(f.montoIVAGeneralUSD * f.tasaBCVAplicada).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right text-amber-600 dark:text-amber-400">
                      Bs. {(f.montoIGTFUSD * f.tasaBCVAplicada).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500">
                      {f.tasaBCVAplicada.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'libro_compras' ? (
        /* Libro de Compras */
        <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-sd-charcoal/50 border-b border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-xs">
            <span className="font-extrabold text-slate-900 dark:text-white">
              Libro Especial de Compras · Mes: Noviembre 2026 · Empresa: {empresa.razonSocial}
            </span>
            <span className="text-slate-500 dark:text-sd-silver">
              Total {facturasCompra.length} Compras Registradas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                <tr>
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Fecha</th>
                  <th className="py-3 px-3">RIF Proveedor</th>
                  <th className="py-3 px-3 font-sans">Proveedor</th>
                  <th className="py-3 px-3">N° Factura</th>
                  <th className="py-3 px-3">N° Control</th>
                  <th className="py-3 px-3 text-right">Total Compra VES</th>
                  <th className="py-3 px-3 text-right">IVA Crédito 16%</th>
                  <th className="py-3 px-3 text-right">IVA Retenido VES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                {facturasCompra.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                    <td className="py-3 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3">{c.fechaEmision}</td>
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{c.proveedor.rif}</td>
                    <td className="py-3 px-3 font-sans truncate max-w-[180px]">{c.proveedor.razonSocial}</td>
                    <td className="py-3 px-3 font-bold text-sd-electric">{c.numeroFacturaProveedor}</td>
                    <td className="py-3 px-3 text-slate-500">{c.numeroControlProveedor}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      Bs. {c.totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-indigo-600 dark:text-indigo-400">
                      Bs. {(c.montoIVAUSD * c.tasaBCVAplicada).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      Bs. {(c.montoRetencionIVAVES || 0).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Reglas Fiscales Paramétricas */
        <div className="space-y-4">
          <div className="bg-sd-midnight text-white p-4 rounded-xl border border-sd-royal flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-sd-cyan" />
              <span>
                <strong>Principio de Versionado por Fechas:</strong> Ninguna regla tributaria está en código duro. Las facturas históricas permanecen inmutables al cambiar de alícuota.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reglas.map(r => (
              <div 
                key={r.id}
                className="bg-white dark:bg-sd-obsidian p-5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-black text-sd-electric">
                    {r.codigo}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    r.activo 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {r.activo ? 'Vigente y Activa' : 'Transición Programada (2027)'}
                  </span>
                </div>

                <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                  {r.nombre}
                </h4>

                <div className="p-3 bg-slate-50 dark:bg-sd-charcoal/50 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-sd-silver">Alícuota Aplicable:</span>
                    <span className="font-bold font-mono text-slate-900 dark:text-white">{r.alicuotaPorcentaje}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-sd-silver">Inicio de Vigencia:</span>
                    <span className="font-mono text-slate-900 dark:text-white">{r.fechaInicioVigencia}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-sd-steel italic">
                  Respaldo legal: {r.normativaLegal}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
