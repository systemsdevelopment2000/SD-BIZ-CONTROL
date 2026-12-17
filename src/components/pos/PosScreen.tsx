import React, { useState } from 'react';
import { Empresa, Producto, Cliente, TasaBCV, FacturaVenta } from '../../types';
import { 
  ShoppingCart, 
  Search, 
  Barcode, 
  User, 
  Trash2, 
  Plus, 
  Minus, 
  DollarSign, 
  CreditCard, 
  Smartphone, 
  CheckCircle2, 
  Printer, 
  Lock, 
  Unlock,
  AlertCircle
} from 'lucide-react';
import { calculateFiscalOperation } from '../../services/fiscalEngine';

interface PosScreenProps {
  empresa: Empresa;
  productos: Producto[];
  clientes: Cliente[];
  tasaBCV: TasaBCV;
  onCompletarVentaPOS: (factura: FacturaVenta) => void | Promise<FacturaVenta>;
  sede?: {id:string;sucursalId:string;nombre:string};
  puedeEmitir?: boolean;
}

interface CartItem {
  producto: Producto;
  cantidad: number;
}

export const PosScreen: React.FC<PosScreenProps> = ({
  empresa, sede, puedeEmitir=true,
  productos,
  clientes,
  tasaBCV,
  onCompletarVentaPOS
}) => {
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [clienteId, setClienteId] = useState<string>(clientes[0]?.id || '');
  const [cajaAbierta, setCajaAbierta] = useState<boolean>(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [pagoUSD, setPagoUSD] = useState<number>(0);
  const [pagoVES, setPagoVES] = useState<number>(0);
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO_DIVISA' | 'PAGO_MOVIL' | 'PUNTO_DEBITO' | 'MIXTO'>('EFECTIVO_DIVISA');
  const [ticketEmitido, setTicketEmitido] = useState<FacturaVenta | null>(null);

  const clienteSeleccionado = clientes.find(c => c.id === clienteId) || clientes[0];

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.codigoInterno.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.codigoBarras && p.codigoBarras.includes(searchTerm))
  );

  const addToCart = (producto: Producto) => {
    const existing = cart.find(item => item.producto.id === producto.id);
    if (existing) {
      setCart(cart.map(item => 
        item.producto.id === producto.id 
          ? { ...item, cantidad: item.cantidad + 1 } 
          : item
      ));
    } else {
      setCart([...cart, { producto, cantidad: 1 }]);
    }
  };

  const updateQuantity = (productoId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.producto.id === productoId) {
        const newQty = item.cantidad + delta;
        return newQty > 0 ? { ...item, cantidad: newQty } : null;
      }
      return item;
    }).filter(Boolean) as CartItem[]);
  };

  const removeFromCart = (productoId: string) => {
    setCart(cart.filter(item => item.producto.id !== productoId));
  };

  const clearCart = () => setCart([]);

  // Convert cart items to fiscal items
  const fiscalItems = cart.map(item => ({
    productoId: item.producto.id,
    codigo: item.producto.codigoInterno,
    descripcion: item.producto.nombre,
    cantidad: item.cantidad,
    precioUnitarioUSD: item.producto.precioVentaUSD,
    clasificacionFiscal: item.producto.clasificacionFiscal,
    alicuotaIVA: item.producto.alicuotaIVAPorcentaje,
    subtotalBrutoUSD: item.cantidad * item.producto.precioVentaUSD,
    montoIVAUSD: (item.cantidad * item.producto.precioVentaUSD) * (item.producto.alicuotaIVAPorcentaje / 100),
    subtotalNetoUSD: (item.cantidad * item.producto.precioVentaUSD) * (1 + item.producto.alicuotaIVAPorcentaje / 100)
  }));

  const fiscalResult = calculateFiscalOperation(
    fiscalItems,
    empresa,
    tasaBCV.tasa,
    metodoPago === 'EFECTIVO_DIVISA' ? 'DIVISA_EFECTIVO' : 'PAGO_MOVIL',
    metodoPago === 'EFECTIVO_DIVISA' ? 100 : 0
  );

  // Vuelto / Cambio en USD y VES
  const totalPagadoUSD = pagoUSD + (tasaBCV.tasa ? pagoVES / tasaBCV.tasa : 0);
  const vueltoUSD = Math.max(0, totalPagadoUSD - fiscalResult.totalUSD);
  const vueltoVES = vueltoUSD * tasaBCV.tasa;

  const handleProcesarCobro = async () => {
    if(saving||!puedeEmitir||!clienteSeleccionado)return;
    const nextTicket = `TICK-${Date.now().toString().slice(-6)}`;
    const factura: FacturaVenta = {
      id: `fac-pos-${Date.now()}`,
      empresaId: empresa.id,
      montoExoneradoUSD: fiscalResult.montoExoneradoUSD,
      medio: metodoPago==='EFECTIVO_DIVISA'?'DIVISA_EFECTIVO':'PAGO_MOVIL',pagoUSD,pagoVES,
      sucursalId: sede?.sucursalId || '',
      almacenId: sede?.id || '',
      clienteId: clienteSeleccionado.id,
      cliente: clienteSeleccionado,
      serie: 'POS',
      numeroFactura: nextTicket,
      numeroControl: `00-POS-${Date.now().toString().slice(-6)}`,
      medioEmision: 'DIGITAL',
      fechaEmision: new Date().toISOString().split('T')[0],
      horaEmision: new Date().toLocaleTimeString(),
      condicionPago: 'CONTADO',
      fechaVencimiento: new Date().toISOString().split('T')[0],
      tasaBCVAplicada: tasaBCV.tasa,
      subtotalBrutoUSD: fiscalResult.subtotalBrutoUSD,
      baseImponibleGeneralUSD: fiscalResult.baseImponibleGeneralUSD,
      montoIVAGeneralUSD: fiscalResult.montoIVAGeneralUSD,
      baseImponibleReducidaUSD: fiscalResult.baseImponibleReducidaUSD,
      montoIVAReducidoUSD: fiscalResult.montoIVAReducidoUSD,
      montoExentoUSD: fiscalResult.montoExentoUSD,
      aplicaIGTF: fiscalResult.aplicaIGTF,
      baseImponibleIGTFUSD: fiscalResult.baseImponibleIGTFUSD,
      montoIGTFUSD: fiscalResult.montoIGTFUSD,
      totalFacturaUSD: fiscalResult.totalUSD,
      totalFacturaVES: fiscalResult.totalVES,
      estado: 'PAGADA',
      detalles: fiscalItems
    };

    setSaving(true);setError('');
    let saved:FacturaVenta;
    try { saved=(await onCompletarVentaPOS(factura))||factura; }
    catch(e){setError((e as Error).message);return;}
    finally{setSaving(false);}
    setTicketEmitido(saved);
    setIsPaymentModalOpen(false);
    clearCart();
    setPagoUSD(0);
    setPagoVES(0);
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4">
      {/* Barra de Control de Caja */}
      <div className="bg-sd-obsidian text-white p-4 rounded-2xl border border-sd-charcoal flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center space-x-3">
          <img 
            src="/logo.png" 
            alt="POS SD" 
            className="w-10 h-10 object-contain rounded-xl shadow-md drop-shadow-[0_0_8px_rgba(2,95,245,0.4)]" 
          />
          <div>
            <h1 className="font-extrabold text-sm md:text-base text-white">
              Punto de Venta Rápido (POS)
            </h1>
            <p className="text-[11px] text-sd-silver">
              {sede?.nombre || "Demostración"} · Tasa BCV: <span className="text-sd-cyan font-bold">Bs. {tasaBCV.tasa.toFixed(4)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            disabled={!!sede} onClick={() => setCajaAbierta(!cajaAbierta)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
              cajaAbierta
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}
          >
            {cajaAbierta ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{cajaAbierta ? 'Caja Abierta' : 'Caja Cerrada'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Catálogo Visual y Búsqueda (7 Columnas) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-sd-obsidian p-3.5 rounded-2xl border border-slate-200 dark:border-sd-charcoal shadow-sm flex items-center space-x-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Escanear código de barras o escribir nombre del producto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none placeholder-slate-400"
            />
            <Barcode className="w-5 h-5 text-sd-cyan" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[620px] overflow-y-auto pr-1">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() => addToCart(prod)}
                className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl p-3.5 flex flex-col justify-between hover:border-sd-electric dark:hover:border-sd-cyan cursor-pointer transition-all shadow-sm active:scale-95 group"
              >
                <div>
                  <span className="text-[10px] font-bold text-sd-electric dark:text-sd-cyan uppercase">
                    {prod.codigoInterno}
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-1 line-clamp-2 group-hover:text-sd-electric transition-colors">
                    {prod.nombre}
                  </h4>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-sd-charcoal flex items-baseline justify-between">
                  <div>
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      ${prod.precioVentaUSD.toFixed(2)}
                    </span>
                    <span className="text-[10px] block text-slate-500 dark:text-sd-silver">
                      Bs. {(prod.precioVentaUSD * tasaBCV.tasa).toFixed(2)}
                    </span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-sd-charcoal text-slate-600 dark:text-sd-silver font-semibold">
                    Stock: {prod.stockActual}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Carrito de Compra y Cobro (5 Columnas) */}
        <div className="lg:col-span-5 bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl p-5 shadow-lg flex flex-col justify-between h-[690px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-sd-charcoal">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="w-5 h-5 text-sd-electric" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Ticket de Venta
                </h3>
              </div>
              <button
                onClick={clearCart}
                disabled={cart.length === 0}
                className="text-xs text-rose-500 hover:text-rose-600 font-bold disabled:opacity-40"
              >
                Limpiar
              </button>
            </div>

            {/* Selector de Cliente */}
            <div className="mt-3 flex items-center space-x-2 bg-slate-50 dark:bg-sd-charcoal/60 p-2 rounded-xl border border-slate-200 dark:border-sd-charcoal">
              <User className="w-4 h-4 text-sd-silver shrink-0" />
              <select
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                aria-label="Seleccionar Cliente para POS"
                className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
              >
                {clientes.map(c => (
                  <option key={c.id} value={c.id} className="dark:bg-sd-obsidian text-slate-900 dark:text-white">
                    {c.razonSocial} ({c.rifCedula})
                  </option>
                ))}
              </select>
            </div>

            {/* Lista de Ítems en Carrito */}
            <div className="mt-4 space-y-2 overflow-y-auto max-h-[300px] pr-1">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-slate-400 dark:text-sd-steel text-xs">
                  Escanea o selecciona productos del catálogo
                </div>
              ) : (
                cart.map(item => (
                  <div
                    key={item.producto.id}
                    className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-sd-charcoal/40 rounded-xl border border-slate-100 dark:border-sd-charcoal"
                  >
                    <div className="flex-1 truncate pr-2">
                      <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {item.producto.nombre}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-sd-silver font-mono">
                        ${item.producto.precioVentaUSD.toFixed(2)} c/u
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="flex items-center border border-slate-200 dark:border-sd-metallic/50 rounded-lg bg-white dark:bg-sd-charcoal">
                        <button
                          onClick={() => updateQuantity(item.producto.id, -1)}
                          className="p-1 hover:text-sd-electric"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold font-mono text-slate-900 dark:text-white">
                          {item.cantidad}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.producto.id, 1)}
                          className="p-1 hover:text-sd-electric"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-extrabold text-xs font-mono text-slate-900 dark:text-white w-14 text-right">
                        ${(item.cantidad * item.producto.precioVentaUSD).toFixed(2)}
                      </span>

                      <button
                        onClick={() => removeFromCart(item.producto.id)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Resumen y Botón de Cobro Rápido */}
          <div className="pt-4 border-t border-slate-200 dark:border-sd-charcoal space-y-2.5">
            <div className="flex justify-between text-xs text-slate-500 dark:text-sd-silver">
              <span>Subtotal:</span>
              <span className="font-mono text-slate-900 dark:text-white">${fiscalResult.subtotalBrutoUSD.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 dark:text-sd-silver">
              <span>IVA:</span>
              <span className="font-mono text-slate-900 dark:text-white">${fiscalResult.totalIVAUSD.toFixed(2)}</span>
            </div>
            {fiscalResult.aplicaIGTF && (
              <div className="flex justify-between text-xs text-amber-600 dark:text-amber-400 font-bold">
                <span>IGTF (3% Efectivo Divisas):</span>
                <span className="font-mono">+${fiscalResult.montoIGTFUSD.toFixed(2)}</span>
              </div>
            )}

            <div className="bg-slate-100 dark:bg-sd-charcoal p-3.5 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-500 dark:text-sd-silver uppercase block">
                  Total a Pagar
                </span>
                <span className="text-2xl font-black text-sd-electric font-mono">
                  ${fiscalResult.totalUSD.toFixed(2)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-500 dark:text-sd-silver uppercase block">
                  Total en Bolívares
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-sd-cyan font-mono">
                  Bs. {fiscalResult.totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsPaymentModalOpen(true)}
              disabled={!puedeEmitir||!cajaAbierta||!clientes.length||cart.length===0}
              className="w-full py-3.5 bg-gradient-to-r from-sd-electric to-sd-sky hover:opacity-95 text-white font-extrabold text-sm rounded-xl shadow-lg transition-all disabled:opacity-40 flex items-center justify-center space-x-2"
            >
              <DollarSign className="w-5 h-5" />
              <span>COBRAR (F12)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Pago Mixto / Cobro Rápido */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <h3 className="font-black text-base text-slate-900 dark:text-white border-b border-slate-200 dark:border-sd-charcoal pb-3">
              Cobro · {metodoPago==="PAGO_MOVIL"?"Bs. "+fiscalResult.totalVES.toFixed(2):"USD "+fiscalResult.totalUSD.toFixed(4)}
            </h3>

            {/* Selección de Método de Pago */}
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => {setMetodoPago('EFECTIVO_DIVISA');setPagoVES(0);}}
                className={`p-3 rounded-xl border flex items-center space-x-2 ${
                  metodoPago === 'EFECTIVO_DIVISA'
                    ? 'border-sd-electric bg-sd-electric/10 text-sd-electric'
                    : 'border-slate-200 dark:border-sd-charcoal text-slate-600 dark:text-sd-silver'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Efectivo en divisas</span>
              </button>

              <button
                onClick={() => {setMetodoPago('PAGO_MOVIL');setPagoUSD(0);}}
                className={`p-3 rounded-xl border flex items-center space-x-2 ${
                  metodoPago === 'PAGO_MOVIL'
                    ? 'border-sd-electric bg-sd-electric/10 text-sd-electric'
                    : 'border-slate-200 dark:border-sd-charcoal text-slate-600 dark:text-sd-silver'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Pago Móvil VES</span>
              </button>
            </div>

            {/* Inputs de Monto Entregado */}
            <div className="space-y-3 pt-2 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                  Monto Recibido en Dólares (USD):
                </label>
                <input
                  type="number"
                  disabled={metodoPago!=="EFECTIVO_DIVISA"} step="0.01" min="0"
                  value={pagoUSD}
                  onChange={(e) => setPagoUSD(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-base font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-sd-silver mb-1">
                  Monto Recibido en Bolívares (VES):
                </label>
                <input
                  type="number"
                  disabled={metodoPago!=="PAGO_MOVIL"} step="0.01" min="0"
                  value={pagoVES}
                  onChange={(e) => setPagoVES(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full bg-slate-50 dark:bg-sd-charcoal border border-slate-200 dark:border-sd-metallic/50 rounded-xl px-3 py-2 text-base font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              {/* Vuelto / Cambio */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs flex justify-between items-center text-emerald-800 dark:text-emerald-300">
                <span className="font-bold">Cambio / Vuelto Estimado:</span>
                <div className="text-right font-mono font-black text-sm">
                  ${vueltoUSD.toFixed(2)} USD (Bs. {vueltoVES.toFixed(2)})
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-sd-charcoal">
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-sd-silver"
              >
                Cancelar
              </button>
              {error&&<p role="alert" className="text-rose-500">{error}</p>}
              <button
                disabled={saving||!puedeEmitir}
                onClick={handleProcesarCobro}
                className="px-5 py-2.5 bg-sd-electric hover:bg-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center space-x-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>{sede?'Confirmar cobro':'Imprimir Ticket & Finalizar Venta'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ticket Emitido con éxito */}
      {ticketEmitido && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div id="ticket-pos" className="bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl w-full max-w-sm p-5 text-center shadow-2xl space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="font-black text-slate-900 dark:text-white text-base">
              ¡Venta Finalizada con Éxito!
            </h4>
            <p className="text-xs text-slate-500 dark:text-sd-silver">
              {empresa.razonSocial} · {empresa.rif} · {ticketEmitido.fechaEmision} · Factura digital N° {ticketEmitido.numeroFactura}.
            </p>
            <div className="bg-slate-50 dark:bg-sd-charcoal/50 p-3 rounded-xl text-xs font-mono text-left space-y-1">
              {ticketEmitido.detalles.map((d,i)=><div key={i}>{d.cantidad} × {d.descripcion} · USD {d.subtotalBrutoUSD.toFixed(2)}</div>)}
              <div>Total: ${ticketEmitido.totalFacturaUSD.toFixed(2)} USD</div>
              <div>Bs: {ticketEmitido.totalFacturaVES.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</div>
              <div>Cliente: {ticketEmitido.cliente.razonSocial}</div>
            </div>
            <button
              onClick={async()=>{const {documentoDigital}=await import('../../services/documentoDigital');documentoDigital(empresa,ticketEmitido).save(ticketEmitido.numeroControl+'.pdf')}} className="print:hidden font-bold">Descargar factura PDF</button>
            <button
              onClick={() => window.print()} className="print:hidden font-bold">Imprimir comprobante</button>
            <button
              onClick={() => setTicketEmitido(null)}
              className="w-full py-2.5 bg-sd-electric text-white font-bold text-xs rounded-xl"
            >
              Cerrar y Nueva Venta
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
