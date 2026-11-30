import React, { useState } from 'react';
import { 
  Settings, 
  Building2, 
  Scale, 
  Printer, 
  Bell, 
  Database, 
  Save, 
  CheckCircle2, 
  Percent, 
  DollarSign, 
  ShieldCheck,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';
import { Empresa, TasaBCV } from '../../types';

interface SettingsScreenProps {
  empresa: Empresa;
  tasaBCV: TasaBCV;
  onUpdateEmpresa?: (empresa: Empresa) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  empresa,
  tasaBCV,
  onUpdateEmpresa
}) => {
  const [razonSocial, setRazonSocial] = useState(empresa.razonSocial);
  const [rif, setRif] = useState(empresa.rif);
  const [direccion, setDireccion] = useState(empresa.domicilioFiscal || '');
  const [telefono, setTelefono] = useState(empresa.telefono);
  const [email, setEmail] = useState(empresa.email);
  const [esSujetoPasivoEspecial, setEsSujetoPasivoEspecial] = useState(empresa.esSujetoPasivoEspecial);
  const [alicuotaIGTF, setAlicuotaIGTF] = useState(3.0);
  const [porcentajeRetencionIVA, setPorcentajeRetencionIVA] = useState(75);
  const [modoImpresora, setModoImpresora] = useState<'termica80' | 'carta' | 'fiscal'>('termica80');
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);

  const handleGuardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateEmpresa) {
      onUpdateEmpresa({
        ...empresa,
        razonSocial,
        rif,
        domicilioFiscal: direccion,
        telefono,
        email,
        esSujetoPasivoEspecial
      });
    }
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 3000);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto font-sans text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Ajustes & Configuración</span>
      </div>

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(2,95,245,0.4)]">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Ajustes del Sistema</h1>
            <p className="text-xs text-slate-400">
              Configuración de empresa, parámetros fiscales SENIAT y preferencias de emisión
            </p>
          </div>
        </div>

        {guardadoExitoso && (
          <div className="flex items-center space-x-2 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-4 py-2 rounded-xl text-xs font-bold animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Configuración guardada exitosamente</span>
          </div>
        )}
      </div>

      <form onSubmit={handleGuardar} className="space-y-6">
        {/* 1. Datos Fiscales de la Empresa */}
        <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
          <h2 className="text-sm font-black text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
            <Building2 className="w-4 h-4 text-cyan-400" />
            <span>Datos Fiscales de la Empresa</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Razón Social *</label>
              <input
                type="text"
                required
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-bold focus:border-cyan-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">RIF Fiscal SENIAT *</label>
              <input
                type="text"
                required
                value={rif}
                onChange={(e) => setRif(e.target.value.toUpperCase())}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono uppercase focus:border-cyan-400 outline-none font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Teléfono Principal</label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Correo de Facturación</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">Dirección Fiscal Completa</label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Parámetros Tributarios Venezolanos (SENIAT) */}
        <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
          <h2 className="text-sm font-black text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
            <Scale className="w-4 h-4 text-cyan-400" />
            <span>Parámetros Tributarios y Retenciones (SENIAT)</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Alícuota IGTF Divisas (%)</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  step="0.1"
                  value={alicuotaIGTF}
                  onChange={(e) => setAlicuotaIGTF(Number(e.target.value))}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono font-bold focus:border-cyan-400 outline-none"
                />
                <span className="font-bold text-slate-400">%</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Retención de IVA por Defecto (%)</label>
              <select
                value={porcentajeRetencionIVA}
                onChange={(e) => setPorcentajeRetencionIVA(Number(e.target.value))}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-bold text-cyan-300 focus:border-cyan-400 outline-none"
              >
                <option value={75}>75% (General Ordinario)</option>
                <option value={100}>100% (Total / Sin RIF actualizado)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Condición SENIAT</label>
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="esSujetoEspecial"
                  checked={esSujetoPasivoEspecial}
                  onChange={(e) => setEsSujetoPasivoEspecial(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                />
                <label htmlFor="esSujetoEspecial" className="text-slate-300 font-bold cursor-pointer">
                  Agente de Retención (Sujeto Pasivo Especial)
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Formato de Impresión y Salida de Documentos */}
        <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
          <h2 className="text-sm font-black text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
            <Printer className="w-4 h-4 text-cyan-400" />
            <span>Formato de Impresión Predeterminado</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { id: 'termica80', label: 'Ticket Térmico (80mm)', desc: 'Ideal para POS y venta en mostrador rápido.' },
              { id: 'carta', label: 'Hoja Carta / Formato Libre', desc: 'Factura formal con membrete y código QR.' },
              { id: 'fiscal', label: 'Impresora Fiscal Conectada', desc: 'Protocolo serial para equipos homologados.' },
            ].map(m => (
              <div
                key={m.id}
                onClick={() => setModoImpresora(m.id as any)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  modoImpresora === m.id
                    ? 'bg-blue-600/20 border-cyan-400 text-white shadow-md'
                    : 'bg-[#040d1e] border-cyan-500/20 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="font-bold block mb-1 text-white">{m.label}</span>
                <span className="text-[11px] leading-tight block text-slate-400">{m.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Botón Guardar */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-[0_0_20px_rgba(2,95,245,0.4)] transition-all transform active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Todos los Cambios</span>
          </button>
        </div>
      </form>
    </div>
  );
};
