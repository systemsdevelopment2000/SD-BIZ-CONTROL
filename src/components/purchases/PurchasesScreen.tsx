import React, { useState } from 'react';
import { Empresa, Proveedor, FacturaCompra, TasaBCV } from '../../types';
import { 
  Truck, 
  Plus, 
  Search, 
  FileCheck, 
  ShieldCheck, 
  AlertCircle, 
  FileDown, 
  X,
  Receipt
} from 'lucide-react';
import { calculateRetentionISLR } from '../../services/fiscalEngine';
import jsPDF from 'jspdf';

interface PurchasesScreenProps {
  empresa: Empresa;
  proveedores: Proveedor[];
  tasaBCV: TasaBCV;
}

export const PurchasesScreen: React.FC<PurchasesScreenProps> = ({
  empresa,
  proveedores,
  tasaBCV
}) => {
  const [compras, setCompras] = useState<FacturaCompra[]>([
    {
      id: 'fc-001',
      empresaId: empresa.id,
      proveedorId: proveedores[0]?.id || '',
      proveedor: proveedores[0],
      numeroFacturaProveedor: '00034912',
      numeroControlProveedor: '00-00129845',
      fechaEmision: '2026-11-20',
      fechaRecepcion: '2026-11-20',
      condicionPago: 'CREDITO',
      fechaVencimiento: '2026-12-20',
      tasaBCVAplicada: 54.1200,
      subtotalUSD: 1250.00,
      montoIVAUSD: 200.00,
      totalUSD: 1450.00,
      totalVES: 78474.00,
      estado: 'RECIBIDA',
      montoRetencionIVAVES: 8118.00, // 75% Retención IVA en Bolívares
      montoRetencionISLRVES: 1353.00
    }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [proveedorId, setProveedorId] = useState(proveedores[0]?.id || '');
  const [numFactura, setNumFactura] = useState('');
  const [numControl, setNumControl] = useState('');
  const [subtotalUSD, setSubtotalUSD] = useState<number>(0);
  const [porcentajeRetIVA, setPorcentajeRetIVA] = useState<number>(75);
  const [errorDuplicado, setErrorDuplicado] = useState('');

  const proveedorActual = proveedores.find(p => p.id === proveedorId) || proveedores[0];

  const ivaUSD = subtotalUSD * 0.16;
  const totalUSD = subtotalUSD + ivaUSD;
  const totalVES = totalUSD * tasaBCV.tasa;
  const retencionIVAVES = (ivaUSD * (porcentajeRetIVA / 100)) * tasaBCV.tasa;

  const handleRegistrarCompra = () => {
    // Validación de no duplicidad de factura del proveedor (Requisito legal)
    const yaExiste = compras.some(
      c => c.proveedor.rif === proveedorActual.rif && c.numeroFacturaProveedor.trim() === numFactura.trim()
    );

    if (yaExiste) {
      setErrorDuplicado(`Error de control fiscal: La factura N° ${numFactura} de este proveedor ya se encuentra registrada en el sistema.`);
      return;
    }

    if (!numFactura || !numControl || subtotalUSD <= 0) {
      alert('Por favor complete los campos obligatorios de la factura de compra.');
      return;
    }

    const nuevaCompra: FacturaCompra = {
      id: `fc-${Date.now()}`,
      empresaId: empresa.id,
      proveedorId: proveedorActual.id,
      proveedor: proveedorActual,
      numeroFacturaProveedor: numFactura,
      numeroControlProveedor: numControl,
      fechaEmision: new Date().toISOString().split('T')[0],
      fechaRecepcion: new Date().toISOString().split('T')[0],
      condicionPago: 'CREDITO',
      fechaVencimiento: '2026-12-30',
      tasaBCVAplicada: tasaBCV.tasa,
      subtotalUSD,
      montoIVAUSD: ivaUSD,
      totalUSD,
      totalVES,
      estado: 'RECIBIDA',
      montoRetencionIVAVES: retencionIVAVES,
      montoRetencionISLRVES: (subtotalUSD * 0.02) * tasaBCV.tasa
    };

    setCompras([nuevaCompra, ...compras]);
    setIsModalOpen(false);
    setNumFactura('');
    setNumControl('');
    setSubtotalUSD(0);
    setErrorDuplicado('');
  };

  // Descarga de Comprobante Oficial de Retención de IVA según Prov. SNAT/2025/000054
  const descargarComprobanteRetencion = (compra: FacturaCompra) => {
    const doc = new jsPDF();
    const numComp = `2026-11-${compra.id.slice(-8)}`;

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('COMPROBANTE DE RETENCIÓN DEL IMPUESTO AL VALOR AGREGADO (IVA)', 14, 20);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('(Ley del IVA - Art. 11 y Providencia Administrativa SNAT/2025/000054)', 14, 25);

    // Cuadro Agente de Retención
    doc.setDrawColor(2, 95, 245);
    doc.rect(14, 30, 180, 22);
    doc.setFont('helvetica', 'bold');
    doc.text('DATOS DEL AGENTE DE RETENCIÓN:', 16, 36);
    doc.setFont('helvetica', 'normal');
    doc.text(`Razón Social: ${empresa.razonSocial}`, 16, 42);
    doc.text(`RIF: ${empresa.rif} | Período Fiscal: 2026-11 | N° Comprobante: ${numComp}`, 16, 48);

    // Cuadro Sujeto Retenido
    doc.rect(14, 56, 180, 22);
    doc.setFont('helvetica', 'bold');
    doc.text('DATOS DEL SUJETO RETENIDO (PROVEEDOR):', 16, 62);
    doc.setFont('helvetica', 'normal');
    doc.text(`Razón Social: ${compra.proveedor.razonSocial}`, 16, 68);
    doc.text(`RIF: ${compra.proveedor.rif} | Domicilio: ${compra.proveedor.direccionFiscal}`, 16, 74);

    // Tabla de Retención
    doc.rect(14, 85, 180, 40);
    doc.setFont('helvetica', 'bold');
    doc.text('Factura N°', 16, 92);
    doc.text('N° Control', 50, 92);
    doc.text('Total Compra VES', 85, 92);
    doc.text('IVA Total VES', 125, 92);
    doc.text('% Ret.', 155, 92);
    doc.text('Retenido VES', 170, 92);

    doc.setFont('helvetica', 'normal');
    doc.text(compra.numeroFacturaProveedor, 16, 102);
    doc.text(compra.numeroControlProveedor, 50, 102);
    doc.text(`Bs. ${compra.totalVES.toFixed(2)}`, 85, 102);
    doc.text(`Bs. ${(compra.montoIVAUSD * compra.tasaBCVAplicada).toFixed(2)}`, 125, 102);
    doc.text(`75%`, 155, 102);
    doc.text(`Bs. ${(compra.montoRetencionIVAVES || 0).toFixed(2)}`, 170, 102);

    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL RETENIDO: Bs. ${(compra.montoRetencionIVAVES || 0).toFixed(2)}`, 14, 135);

    doc.save(`Comprobante_Ret_IVA_${compra.numeroFacturaProveedor}.pdf`);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Encabezado */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-sd-charcoal pb-4">
        <div>
          <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
            Compras, Proveedores y Retenciones
          </h2>
          <p className="text-xs text-slate-500 dark:text-sd-silver">
            Control de facturas recibidas de proveedores, no duplicidad y retención del 75% o 100% de IVA (SNAT/2025/000054).
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-sd-electric hover:bg-blue-600 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Factura de Compra</span>
        </button>
      </div>

      {/* Lista de Compras */}
      <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
              <tr>
                <th className="py-3 px-4">Proveedor / RIF</th>
                <th className="py-3 px-4">Factura Prov.</th>
                <th className="py-3 px-4">N° Control</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4 text-right">Subtotal USD</th>
                <th className="py-3 px-4 text-right">IVA USD</th>
                <th className="py-3 px-4 text-right">Total Factura</th>
                <th className="py-3 px-4 text-right">Retención IVA</th>
                <th className="py-3 px-4 text-center">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium font-mono">
              {compras.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                  <td className="py-3.5 px-4 font-sans font-bold text-slate-900 dark:text-white">
                    <div>{c.proveedor.razonSocial}</div>
                    <div className="text-[10px] text-slate-500 dark:text-sd-steel font-mono">{c.proveedor.rif}</div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-sd-electric">{c.numeroFacturaProveedor}</td>
                  <td className="py-3.5 px-4 text-slate-500">{c.numeroControlProveedor}</td>
                  <td className="py-3.5 px-4 font-sans">{c.fechaEmision}</td>
                  <td className="py-3.5 px-4 text-right">${c.subtotalUSD.toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-right">${c.montoIVAUSD.toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 dark:text-white">
                    ${c.totalUSD.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                    Bs. {(c.montoRetencionIVAVES || 0).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-center font-sans">
                    <button
                      onClick={() => descargarComprobanteRetencion(c)}
                      className="px-2.5 py-1 bg-sd-electric/10 hover:bg-sd-electric text-sd-electric hover:text-white rounded-lg font-bold text-[11px] transition-all flex items-center space-x-1 mx-auto"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Ret. IVA</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Registrar Compra */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-sd-charcoal pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
                <Truck className="w-4 h-4 text-sd-electric" />
                <span>Registro de Factura de Compra (Proveedor)</span>
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorDuplicado && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-xl flex items-center space-x-2 text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorDuplicado}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                  Proveedor
                </label>
                <select
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                  aria-label="Seleccionar Proveedor"
                  className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                >
                  {proveedores.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.razonSocial} ({p.rif})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    N° Factura del Proveedor
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 00054812"
                    value={numFactura}
                    onChange={(e) => setNumFactura(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    N° de Control del Proveedor
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 00-00145892"
                    value={numControl}
                    onChange={(e) => setNumControl(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    Monto Subtotal Gravado (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={subtotalUSD}
                    onChange={(e) => setSubtotalUSD(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    % Retención de IVA (SPE)
                  </label>
                  <select
                    value={porcentajeRetIVA}
                    onChange={(e) => setPorcentajeRetIVA(parseFloat(e.target.value))}
                    aria-label="Seleccionar Porcentaje de Retención de IVA"
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="75">75% (General Sujetos Especiales)</option>
                    <option value="100">100% (Proveedor no localizado / RIF vencido)</option>
                  </select>
                </div>
              </div>

              {/* Cálculo en vivo de la Retención */}
              <div className="p-3 bg-slate-100 dark:bg-sd-charcoal/70 rounded-xl space-y-1 font-mono text-[11px]">
                <div className="flex justify-between text-slate-600 dark:text-sd-silver">
                  <span>IVA Facturado (16%):</span>
                  <span>${ivaUSD.toFixed(2)} USD (Bs. {(ivaUSD * tasaBCV.tasa).toFixed(2)})</span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Retención IVA a practicar ({porcentajeRetIVA}%):</span>
                  <span>Bs. {retencionIVAVES.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-900 dark:text-white font-extrabold pt-1 border-t border-slate-200 dark:border-sd-charcoal">
                  <span>Neto a Pagar al Proveedor:</span>
                  <span>Bs. {(totalVES - retencionIVAVES).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-sd-charcoal">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-sd-silver"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarCompra}
                className="px-5 py-2 bg-sd-electric hover:bg-blue-600 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Registrar y Generar Retención
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
