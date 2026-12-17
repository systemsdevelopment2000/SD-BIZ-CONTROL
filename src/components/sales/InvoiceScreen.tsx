import React, { useState } from 'react';
import { Empresa, Cliente, Producto, FacturaVenta, TasaBCV, DetalleVenta } from '../../types';
import { 
  Receipt, 
  Plus, 
  Search, 
  Printer, 
  FileDown, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Trash2,
  Calculator,
  ShieldCheck,
  Eye
} from 'lucide-react';
import { calculateFiscalOperation, validateVenezuelanRIF } from '../../services/fiscalEngine';
import { InvoiceSimulator } from './InvoiceSimulator';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface InvoiceScreenProps {
  advanced?: boolean;
  empresa: Empresa;
  clientes: Cliente[];
  productos: Producto[];
  facturas: FacturaVenta[];
  onEmitirFactura: (factura: FacturaVenta) => void | Promise<FacturaVenta>;
  sede?: {id:string;sucursalId:string;nombre:string};
  puedeEmitir?: boolean;
  tasaBCV: TasaBCV;
}

export const InvoiceScreen: React.FC<InvoiceScreenProps> = ({
  advanced = true,
  empresa, sede, puedeEmitir=true,
  clientes,
  productos,
  facturas,
  onEmitirFactura,
  tasaBCV
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'simulator'>('list');
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFacturaPreview, setSelectedFacturaPreview] = useState<FacturaVenta | null>(null);

  // Estado del formulario de nueva factura fiscal
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<string>(clientes[0]?.id || '');
  const [condicionPago, setCondicionPago] = useState<'CONTADO' | 'CREDITO'>('CONTADO');
  const [medioCobro, setMedioCobro] = useState<'DIVISA_EFECTIVO' | 'BOLIVARES_TRANSFERENCIA' | 'PAGO_MOVIL'>('DIVISA_EFECTIVO');
  const [items, setItems] = useState<DetalleVenta[]>([
    {
      productoId: productos[0]?.id || '',
      codigo: productos[0]?.codigoInterno || '',
      descripcion: productos[0]?.nombre || '',
      cantidad: 1,
      precioUnitarioUSD: productos[0]?.precioVentaUSD || 0,
      clasificacionFiscal: productos[0]?.clasificacionFiscal || 'GRAVADO_GENERAL',
      alicuotaIVA: productos[0]?.alicuotaIVAPorcentaje ?? 16,
      subtotalBrutoUSD: productos[0]?.precioVentaUSD || 0,
      montoIVAUSD: (productos[0]?.precioVentaUSD || 0) * ((productos[0]?.alicuotaIVAPorcentaje??16)/100),
      subtotalNetoUSD: (productos[0]?.precioVentaUSD || 0) * (1+(productos[0]?.alicuotaIVAPorcentaje??16)/100)
    }
  ]);

  const clienteSeleccionado = clientes.find(c => c.id === clienteSeleccionadoId) || clientes[0];

  // Cálculo en tiempo real usando el motor fiscal central
  const fiscalCalc = calculateFiscalOperation(
    items,
    empresa,
    tasaBCV.tasa,
    condicionPago==='CREDITO'?'PAGO_MOVIL':medioCobro,
    medioCobro === 'DIVISA_EFECTIVO' ? 100 : 0
  );

  const handleAddItem = () => {
    const prod = productos[0];
    if (!prod) return;
    setItems([
      ...items,
      {
        productoId: prod.id,
        codigo: prod.codigoInterno,
        descripcion: prod.nombre,
        cantidad: 1,
        precioUnitarioUSD: prod.precioVentaUSD,
        clasificacionFiscal: prod.clasificacionFiscal,
        alicuotaIVA: prod.alicuotaIVAPorcentaje,
        subtotalBrutoUSD: prod.precioVentaUSD,
        montoIVAUSD: prod.precioVentaUSD * (prod.alicuotaIVAPorcentaje / 100),
        subtotalNetoUSD: prod.precioVentaUSD * (1 + prod.alicuotaIVAPorcentaje / 100)
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...items];
    const item = { ...updated[index] };

    if (field === 'productoId') {
      const prod = productos.find(p => p.id === value);
      if (prod) {
        item.productoId = prod.id;
        item.codigo = prod.codigoInterno;
        item.descripcion = prod.nombre;
        item.precioUnitarioUSD = prod.precioVentaUSD;
        item.clasificacionFiscal = prod.clasificacionFiscal;
        item.alicuotaIVA = prod.alicuotaIVAPorcentaje;
      }
    } else if (field === 'cantidad') {
      item.cantidad = Math.max(1, parseFloat(value) || 1);
    } else if (field === 'precioUnitarioUSD') {
      item.precioUnitarioUSD = Math.max(0, parseFloat(value) || 0);
    }

    item.subtotalBrutoUSD = item.cantidad * item.precioUnitarioUSD;
    item.montoIVAUSD = item.subtotalBrutoUSD * (item.alicuotaIVA / 100);
    item.subtotalNetoUSD = item.subtotalBrutoUSD + item.montoIVAUSD;

    updated[index] = item;
    setItems(updated);
  };

  const handleEmitir = async () => {
    if(saving||!puedeEmitir||!clienteSeleccionado)return;
    const nextNum = sede?"":(facturas.length + 1045).toString().padStart(8, '0');
    const nextControl = sede?"":`00-${(facturas.length + 45231).toString().padStart(8, '0')}`;

    const nuevaFactura: FacturaVenta = {
      id: `fac-${Date.now()}`,
      empresaId: empresa.id,
      montoExoneradoUSD: fiscalCalc.montoExoneradoUSD,
      medio: medioCobro,
      sucursalId: sede?.sucursalId || '',
      almacenId: sede?.id || '',
      clienteId: clienteSeleccionado.id,
      cliente: clienteSeleccionado,
      serie: 'A',
      numeroFactura: nextNum,
      numeroControl: nextControl,
      medioEmision: (sede?'DIGITAL':empresa.medioEmisionPredeterminado),
      fechaEmision: new Date().toISOString().split('T')[0],
      horaEmision: new Date().toLocaleTimeString(),
      condicionPago,
      fechaVencimiento: condicionPago === 'CREDITO' ? new Date(Date.now()+(clienteSeleccionado.diasCredito||0)*86400000).toISOString().slice(0,10) : new Date().toISOString().split('T')[0],
      tasaBCVAplicada: tasaBCV.tasa,
      subtotalBrutoUSD: fiscalCalc.subtotalBrutoUSD,
      baseImponibleGeneralUSD: fiscalCalc.baseImponibleGeneralUSD,
      montoIVAGeneralUSD: fiscalCalc.montoIVAGeneralUSD,
      baseImponibleReducidaUSD: fiscalCalc.baseImponibleReducidaUSD,
      montoIVAReducidoUSD: fiscalCalc.montoIVAReducidoUSD,
      montoExentoUSD: fiscalCalc.montoExentoUSD,
      aplicaIGTF: fiscalCalc.aplicaIGTF,
      baseImponibleIGTFUSD: fiscalCalc.baseImponibleIGTFUSD,
      montoIGTFUSD: fiscalCalc.montoIGTFUSD,
      totalFacturaUSD: fiscalCalc.totalUSD,
      totalFacturaVES: fiscalCalc.totalVES,
      estado: condicionPago === 'CONTADO' ? 'PAGADA' : 'EMITIDA',
      detalles: items
    };

    setSaving(true);setError('');
    let saved:FacturaVenta;
    try { saved=(await onEmitirFactura(nuevaFactura))||nuevaFactura; }
    catch(e){setError((e as Error).message);return;}
    finally{setSaving(false);}
    setIsModalOpen(false);
    setSelectedFacturaPreview(saved);
  };

  // Comprobante interno de la operación
  const exportPDF = (factura: FacturaVenta) => {
    const doc = new jsPDF();
    
    // Encabezado Emisor
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(empresa.razonSocial, 14, 20);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`RIF: ${empresa.rif} | ${empresa.condicionTributaria}`, 14, 26);
    doc.text(`Domicilio Fiscal: ${empresa.domicilioFiscal}`, 14, 31, { maxWidth: 120 });
    doc.text(`Tel: ${empresa.telefono} | Correo: ${empresa.email}`, 14, 40);

    // Caja de Número de Factura y Control (Requisito SENIAT)
    doc.setDrawColor(2, 95, 245);
    doc.setFillColor(240, 247, 255);
    doc.roundedRect(140, 15, 60, 30, 3, 3, 'FD');
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(2, 95, 245);
    doc.text('FACTURA', 170, 23, { align: 'center' });
    
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text(`N°: ${factura.serie}-${factura.numeroFactura}`, 144, 30);
    doc.text(`N° Control: ${factura.numeroControl}`, 144, 36);
    doc.text(`Fecha: ${factura.fechaEmision} ${factura.horaEmision}`, 144, 42);

    // Datos del Cliente
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 47, 200, 47);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('DATOS DEL COMPRADOR:', 14, 53);
    doc.setFont('helvetica', 'normal');
    doc.text(`Razón Social / Nombre: ${factura.cliente.razonSocial}`, 14, 59);
    doc.text(`RIF / C.I.: ${factura.cliente.rifCedula} | Teléfono: ${factura.cliente.telefono}`, 14, 65);
    doc.text(`Dirección Fiscal: ${factura.cliente.direccionFiscal}`, 14, 71, { maxWidth: 180 });
    doc.text(`Condición: ${factura.condicionPago} | Tasa Oficial BCV: Bs. ${factura.tasaBCVAplicada.toFixed(4)}`, 14, 77);

    // Tabla de Ítems
    const tableRows = factura.detalles.map((d, index) => [
      (index + 1).toString(),
      d.codigo,
      d.descripcion,
      d.cantidad.toString(),
      `$${d.precioUnitarioUSD.toFixed(2)}`,
      `${d.alicuotaIVA}%`,
      `$${d.subtotalBrutoUSD.toFixed(2)}`
    ]);

    autoTable(doc, {
      startY: 82,
      head: [['#', 'Código', 'Descripción del Bien o Servicio', 'Cant.', 'P. Unit (USD)', 'IVA', 'Total (USD)']],
      body: tableRows,
      theme: 'grid',
      headStyles: { fillColor: [2, 95, 245], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8 }
    });

    // Totales discriminados exigidos por SENIAT
    let finalY = (doc as any).lastAutoTable.finalY + 8;
    if(finalY>230){doc.addPage();finalY=20;}
    doc.setFontSize(9);
    const totales:[string,number][]=[
      ['Base general',factura.baseImponibleGeneralUSD],['Base reducida',factura.baseImponibleReducidaUSD],
      ['Exento',factura.montoExentoUSD],['Exonerado',factura.montoExoneradoUSD??0],
      ['IVA general',factura.montoIVAGeneralUSD],['IVA reducido',factura.montoIVAReducidoUSD],
      ['IGTF',factura.montoIGTFUSD],['Total USD',factura.totalFacturaUSD],['Total VES',factura.totalFacturaVES]
    ];
    totales.forEach(([label,importe],i)=>{
      doc.text(label,125,finalY+i*5);
      doc.text(importe.toFixed(i===8?2:4),195,finalY+i*5,{align:'right'});
    });
    doc.text('Comprobante interno de venta',14,finalY);
    doc.save(`Factura_${factura.serie}_${factura.numeroFactura}.pdf`);
  };

  const filteredFacturas = facturas.filter(f => 
    f.numeroFactura.includes(searchTerm) ||
    f.numeroControl.includes(searchTerm) ||
    f.cliente.razonSocial.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.cliente.rifCedula.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Selector de Pestañas: Facturación Legal vs Simulador Didáctico */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-sd-charcoal pb-4 flex-wrap gap-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              viewMode === 'list'
                ? 'bg-sd-electric text-white shadow-md'
                : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Facturación</span>
          </button>

          {advanced && (<button
            onClick={() => setViewMode('simulator')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 ${
              viewMode === 'simulator'
                ? 'bg-sd-electric text-white shadow-md'
                : 'bg-white dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver hover:text-white'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Simulador Didáctico (Pág. 31)</span>
          </button>)}
        </div>

        {viewMode === 'list' && (
          <button
            disabled={!puedeEmitir||!clientes.length||!productos.length} onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-sd-electric hover:bg-blue-600 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Emitir Nueva Factura</span>
          </button>
        )}
      </div>

      {viewMode === 'simulator' ? (
        <InvoiceSimulator tasaInicial={tasaBCV.tasa} />
      ) : (
        <>
          {/* Barra de Búsqueda y Filtros */}
          <div className="flex items-center justify-between bg-white dark:bg-sd-obsidian p-4 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por N° factura, N° control, RIF o razón social..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-sd-charcoal/60 rounded-xl text-xs border border-slate-200 dark:border-sd-metallic/40 text-slate-900 dark:text-white focus:outline-none focus:border-sd-cyan"
              />
            </div>
            <div className="text-xs text-slate-500 dark:text-sd-silver font-semibold">
              Mostrando {filteredFacturas.length} documentos emitidos
            </div>
          </div>

          {/* Tabla de Facturas Emitidas */}
          <div className="bg-white dark:bg-sd-obsidian rounded-2xl border border-slate-200 dark:border-sd-charcoal overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-sd-charcoal/80 text-slate-500 dark:text-sd-silver uppercase font-extrabold tracking-wider border-b border-slate-200 dark:border-sd-charcoal">
                  <tr>
                    <th className="py-3 px-4">Factura N°</th>
                    <th className="py-3 px-4">N° Control</th>
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Cliente / RIF</th>
                    <th className="py-3 px-4 text-right">Total USD</th>
                    <th className="py-3 px-4 text-right">Total VES (BCV)</th>
                    <th className="py-3 px-4 text-center">IGTF</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-sd-charcoal text-slate-700 dark:text-sd-pearl font-medium">
                  {filteredFacturas.map((fac) => (
                    <tr key={fac.id} className="hover:bg-slate-50 dark:hover:bg-sd-charcoal/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-sd-electric">
                        {fac.serie}-{fac.numeroFactura}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-sd-silver">
                        {fac.numeroControl}
                      </td>
                      <td className="py-3.5 px-4">
                        {fac.fechaEmision}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
                          {fac.cliente.razonSocial}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-sd-steel">
                          {fac.cliente.rifCedula}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold font-mono text-slate-900 dark:text-white">
                        ${fac.totalFacturaUSD.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-sd-cyan">
                        Bs. {fac.totalFacturaVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {fac.aplicaIGTF ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            +3% (${fac.montoIGTFUSD.toFixed(2)})
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px]">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          fac.estado === 'PAGADA'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        }`}>
                          {fac.estado}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => setSelectedFacturaPreview(fac)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-sd-charcoal text-slate-500 dark:text-sd-silver hover:text-white transition-colors"
                            title="Ver Factura"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => exportPDF(fac)}
                            className="p-1.5 rounded-lg hover:bg-sd-electric/20 text-sd-electric transition-colors"
                            title="Descargar PDF Oficial"
                          >
                            <FileDown className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal de Emisión de Nueva Factura Legal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-sd-charcoal flex items-center justify-between bg-slate-50 dark:bg-sd-charcoal/50">
              <div className="flex items-center space-x-2.5">
                <img src="/logo.png" alt="SD" className="w-6 h-6 object-contain rounded" />
                <h3 className="font-bold text-sm md:text-base text-slate-900 dark:text-white">
                  Registro de venta
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Fila: Cliente y Condiciones */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    Cliente Receptor
                  </label>
                  <select
                    value={clienteSeleccionadoId}
                    onChange={(e) => setClienteSeleccionadoId(e.target.value)}
                    aria-label="Seleccionar Cliente Receptor"
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none"
                  >
                    {clientes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.razonSocial} ({c.rifCedula})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    Condición de Pago
                  </label>
                  <select
                    value={condicionPago}
                    onChange={(e) => setCondicionPago(e.target.value as any)}
                    aria-label="Seleccionar Condición de Pago"
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="CONTADO">De Contado</option>
                    <option value="CREDITO">A Crédito (30 Días)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                    Medio de Cobro / IGTF
                  </label>
                  <select
                    value={medioCobro}
                    onChange={(e) => setMedioCobro(e.target.value as any)}
                    aria-label="Seleccionar Medio de Cobro e IGTF"
                    className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="DIVISA_EFECTIVO">Efectivo Divisas (Genera 3% IGTF si es SPE)</option>
                    <option value="BOLIVARES_TRANSFERENCIA">Transferencia Bolívares (Sin IGTF)</option>
                    <option value="PAGO_MOVIL">Pago Móvil VES (Sin IGTF)</option>
                  </select>
                </div>
              </div>

              {/* Fila de Datos Fiscales Asignados */}
              <div className="bg-sd-electric/10 border border-sd-electric/30 rounded-xl p-3 flex flex-wrap items-center justify-between text-[11px] text-sd-royal dark:text-sd-cyan">
                <span><strong>Medio Fiscal:</strong> {(sede?'DIGITAL':empresa.medioEmisionPredeterminado)}</span>
                <span>El servidor asigna el número al guardar.</span>
                <span><strong>Tasa Oficial BCV:</strong> Bs. {tasaBCV.tasa.toFixed(4)}</span>
              </div>

              {/* Lista de Ítems */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-extrabold text-slate-800 dark:text-white uppercase tracking-wider">
                    Líneas de la Factura
                  </h4>
                  <button
                    onClick={handleAddItem}
                    className="px-2.5 py-1 bg-sd-electric text-white rounded-lg font-bold hover:bg-blue-600 transition-colors flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Ítem</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-sd-charcoal/50 p-2.5 rounded-xl border border-slate-200 dark:border-sd-charcoal">
                      <div className="col-span-5">
                        <select
                          value={item.productoId}
                          onChange={(e) => handleItemChange(idx, 'productoId', e.target.value)}
                          aria-label={`Seleccionar producto para la línea ${idx + 1}`}
                          className="w-full bg-white dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-lg px-2 py-1.5 text-xs text-slate-900 dark:text-white"
                        >
                          {productos.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.codigoInterno} - {p.nombre} (${p.precioVentaUSD.toFixed(2)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => handleItemChange(idx, 'cantidad', e.target.value)}
                          placeholder="Cant."
                          className="w-full bg-white dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-lg px-2 py-1.5 text-xs text-slate-900 dark:text-white text-center"
                        />
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          step="0.01"
                          readOnly={!!sede} value={item.precioUnitarioUSD}
                          onChange={(e) => handleItemChange(idx, 'precioUnitarioUSD', e.target.value)}
                          placeholder="P. Unit"
                          className="w-full bg-white dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-lg px-2 py-1.5 text-xs text-slate-900 dark:text-white text-right"
                        />
                      </div>

                      <div className="col-span-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ${item.subtotalBrutoUSD.toFixed(2)}
                      </div>

                      <div className="col-span-1 text-center">
                        <button
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                          title="Eliminar línea"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Desglose Fiscal Final */}
              <div className="bg-slate-100 dark:bg-sd-charcoal/80 p-4 rounded-xl border border-slate-200 dark:border-sd-charcoal space-y-1.5">
                <div className="flex justify-between text-slate-600 dark:text-sd-silver">
                  <span>Base Imponible General (16%):</span>
                  <span className="font-mono text-slate-900 dark:text-white">${fiscalCalc.baseImponibleGeneralUSD.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-sd-silver">
                  <span>IVA total:</span>
                  <span className="font-mono text-slate-900 dark:text-white">${fiscalCalc.totalIVAUSD.toFixed(2)}</span>
                </div>
                <p>Base reducida · USD {fiscalCalc.baseImponibleReducidaUSD.toFixed(4)} · Exento · USD {fiscalCalc.montoExentoUSD.toFixed(4)} · Exonerado · USD {fiscalCalc.montoExoneradoUSD.toFixed(4)}</p>
                {fiscalCalc.aplicaIGTF && (
                  <div className="flex justify-between text-amber-600 dark:text-amber-400 font-bold">
                    <span>IGTF 3% (Sujeto Pasivo Especial en Divisas):</span>
                    <span className="font-mono">+${fiscalCalc.montoIGTFUSD.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 dark:border-sd-charcoal flex justify-between items-center text-sm font-extrabold">
                  <span className="text-slate-900 dark:text-white">TOTAL FACTURA:</span>
                  <div className="text-right">
                    <div className="text-sd-electric font-mono">${fiscalCalc.totalUSD.toFixed(2)} USD</div>
                    <div className="text-xs text-slate-500 dark:text-sd-cyan">Bs. {fiscalCalc.totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-200 dark:border-sd-charcoal flex items-center justify-end space-x-3 bg-slate-50 dark:bg-sd-charcoal/50">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-sd-silver hover:bg-slate-200 dark:hover:bg-sd-charcoal rounded-xl transition-colors"
              >
                Cancelar
              </button>
              {error&&<p role="alert" className="text-rose-500">{error}</p>}
              <button
                disabled={saving||!puedeEmitir}
                onClick={handleEmitir}
                className="px-5 py-2 text-xs font-bold text-white bg-sd-electric hover:bg-blue-600 rounded-xl shadow-lg transition-all flex items-center space-x-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{sede?'Confirmar venta':'Confirmar y Timbrar Factura Legal'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Vista Previa de Factura Emitida */}
      {selectedFacturaPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-sd-charcoal pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Documento Fiscal Emitido N° {selectedFacturaPreview.serie}-{selectedFacturaPreview.numeroFactura}
              </h3>
              <button onClick={() => setSelectedFacturaPreview(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-sd-pearl">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center space-x-2 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Venta guardada con control interno {selectedFacturaPreview.numeroControl}. Asiento contable y Kardex actualizados.</span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 dark:bg-sd-charcoal/60 rounded-xl border border-slate-200 dark:border-sd-charcoal">
                <div><strong>Cliente:</strong> {selectedFacturaPreview.cliente.razonSocial}</div>
                <div><strong>RIF:</strong> {selectedFacturaPreview.cliente.rifCedula}</div>
                <div><strong>Total USD:</strong> ${selectedFacturaPreview.totalFacturaUSD.toFixed(2)}</div>
                <div><strong>Total VES:</strong> Bs. {selectedFacturaPreview.totalFacturaVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => exportPDF(selectedFacturaPreview)}
                className="px-4 py-2 bg-sd-electric hover:bg-blue-600 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5"
              >
                <FileDown className="w-4 h-4" />
                <span>Descargar PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
