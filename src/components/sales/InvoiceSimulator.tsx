import React, { useState } from 'react';
import { Copy, Check, Calculator, ShieldAlert } from 'lucide-react';

interface InvoiceSimulatorProps {
  tasaInicial?: number;
}

export const InvoiceSimulator: React.FC<InvoiceSimulatorProps> = ({ tasaInicial = 100 }) => {
  const [cliente, setCliente] = useState('Cliente de demostración');
  const [producto, setProducto] = useState('Producto de ejemplo');
  const [cantidad, setCantidad] = useState<number>(2);
  const [precioUnitarioUSD, setPrecioUnitarioUSD] = useState<number>(100);
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState<number>(0);
  const [alicuotaIVA, setAlicuotaIVA] = useState<number>(16);
  const [tasaCambio, setTasaCambio] = useState<number>(tasaInicial);
  const [simularIGTF, setSimularIGTF] = useState<boolean>(false);
  const [copiado, setCopiado] = useState<boolean>(false);

  // Cálculos matemáticos de la simulación
  const subtotalUSD = cantidad * precioUnitarioUSD;
  const descuentoUSD = (subtotalUSD * descuentoPorcentaje) / 100;
  const baseImponibleUSD = subtotalUSD - descuentoUSD;
  const montoIVAUSD = (baseImponibleUSD * alicuotaIVA) / 100;
  const subtotalConIVA = baseImponibleUSD + montoIVAUSD;
  const montoIGTFUSD = simularIGTF ? (subtotalConIVA * 0.03) : 0;
  const totalUSD = subtotalConIVA + montoIGTFUSD;
  const totalVES = totalUSD * tasaCambio;

  const handleCopiar = () => {
    const texto = `SIMULACIÓN DE VENTA (SD BIZ CONTROL)
Cliente: ${cliente}
Producto: ${producto}
Cantidad: ${cantidad} x $${precioUnitarioUSD.toFixed(2)}
Subtotal: $${subtotalUSD.toFixed(2)}
Descuento (${descuentoPorcentaje}%): $${descuentoUSD.toFixed(2)}
Base Imponible: $${baseImponibleUSD.toFixed(2)}
IVA (${alicuotaIVA}%): $${montoIVAUSD.toFixed(2)}
IGTF (3%): $${montoIGTFUSD.toFixed(2)}
Total USD: $${totalUSD.toFixed(2)}
Equivalente en Bolívares (Tasa ${tasaCambio}): Bs. ${totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="bg-sd-obsidian text-white rounded-2xl border border-sd-charcoal p-6 shadow-2xl max-w-3xl mx-auto">
      {/* Encabezado Fiel a la Página 31 del PDF */}
      <div className="flex items-center space-x-2.5 mb-6 pb-4 border-b border-sd-charcoal">
        <div className="p-2 rounded-lg bg-sd-electric/20 text-sd-cyan">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <span>Nueva venta</span>
          </h2>
          <span className="text-xs text-sd-silver">
            Simulador · Documento no fiscal
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {/* Cliente */}
        <div>
          <label className="block text-xs font-medium text-sd-silver mb-1">
            Cliente
          </label>
          <input
            type="text"
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
          />
        </div>

        {/* Producto o servicio */}
        <div>
          <label className="block text-xs font-medium text-sd-silver mb-1">
            Producto o servicio
          </label>
          <input
            type="text"
            value={producto}
            onChange={(e) => setProducto(e.target.value)}
            className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
          />
        </div>

        {/* Fila: Cantidad y Precio unitario USD */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-sd-silver mb-1">
              Cantidad
            </label>
            <input
              type="number"
              min="1"
              value={cantidad}
              onChange={(e) => setCantidad(Math.max(1, parseFloat(e.target.value) || 0))}
              className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-sd-silver mb-1">
              Precio unitario USD
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={precioUnitarioUSD}
              onChange={(e) => setPrecioUnitarioUSD(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
            />
          </div>
        </div>

        {/* Fila: Descuento (%) e IVA de ejemplo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-sd-silver mb-1">
              Descuento (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={descuentoPorcentaje}
              onChange={(e) => setDescuentoPorcentaje(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
              className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-sd-silver mb-1">
              IVA de ejemplo
            </label>
            <select
              value={alicuotaIVA}
              onChange={(e) => setAlicuotaIVA(parseFloat(e.target.value))}
              aria-label="Seleccionar Alícuota de IVA"
              className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
            >
              <option value="16">16 % (Alícuota General)</option>
              <option value="8">8 % (Alícuota Reducida)</option>
              <option value="0">0 % (Exento / Exonerado)</option>
            </select>
          </div>
        </div>

        {/* Tasa de cambio ilustrativa */}
        <div>
          <label className="block text-xs font-medium text-sd-silver mb-1">
            Tasa de cambio ilustrativa (Bs. por USD)
          </label>
          <input
            type="number"
            min="0"
            step="0.0001"
            value={tasaCambio}
            onChange={(e) => setTasaCambio(parseFloat(e.target.value) || 0)}
            className="w-full bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sd-cyan transition-colors"
          />
        </div>

        {/* Checkbox: Simular IGTF del 3% */}
        <div className="pt-2">
          <label className="flex items-center space-x-2 text-xs font-medium text-sd-pearl cursor-pointer">
            <input
              type="checkbox"
              checked={simularIGTF}
              onChange={(e) => setSimularIGTF(e.target.checked)}
              className="w-4 h-4 rounded text-sd-electric bg-sd-charcoal border-sd-metallic focus:ring-sd-cyan"
            />
            <span>Simular IGTF del 3 % sobre el pago total</span>
          </label>
        </div>

        {/* Desglose de Totales (Página 31 del PDF) */}
        <div className="mt-6 pt-5 border-t border-sd-charcoal space-y-2 text-sm">
          <div className="flex justify-between text-sd-silver">
            <span>Subtotal</span>
            <span className="font-mono text-white">USD {subtotalUSD.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sd-silver">
            <span>Descuento</span>
            <span className="font-mono text-white">USD {descuentoUSD.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sd-silver">
            <span>Base imponible</span>
            <span className="font-mono text-white">USD {baseImponibleUSD.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sd-silver">
            <span>IVA ({alicuotaIVA} %)</span>
            <span className="font-mono text-white">USD {montoIVAUSD.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sd-silver">
            <span>IGTF simulado</span>
            <span className="font-mono text-white">USD {montoIGTFUSD.toFixed(2)}</span>
          </div>

          {/* Totales Grandes */}
          <div className="pt-4 border-t border-sd-charcoal flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs text-sd-silver block">Total USD</span>
              <span className="text-2xl font-black text-sd-cyan">
                ${totalUSD.toFixed(2)}
              </span>
            </div>
            <div className="sm:text-right">
              <span className="text-xs text-sd-silver block">Equivalente en bolívares</span>
              <span className="text-xl font-bold text-white">
                Bs. {totalVES.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Botón Copiar Simulación */}
        <div className="pt-4">
          <button
            onClick={handleCopiar}
            className="w-full py-2.5 rounded-xl bg-white text-sd-obsidian hover:bg-sd-pearl font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95"
          >
            {copiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copiado ? '¡Simulación copiada al portapapeles!' : 'Copiar simulación'}</span>
          </button>
        </div>

        {/* Advertencia Legal Oficial (Página 31) */}
        <p className="text-[11px] text-sd-steel mt-2 text-center">
          Los porcentajes y la tasa son ilustrativos. El IGTF y las demás obligaciones deben determinarse según el hecho imponible y la normativa aplicable.
        </p>
      </div>
    </div>
  );
};
