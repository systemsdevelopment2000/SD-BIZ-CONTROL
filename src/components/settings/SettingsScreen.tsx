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
  KeyRound,
  User,
  Smartphone,
  Globe,
  Sliders,
  LogOut
} from 'lucide-react';
import { Empresa, TasaBCV } from '../../types';

interface SettingsScreenProps {
  empresa: Empresa;
  tasaBCV: TasaBCV;
  onUpdateEmpresa?: (empresa: Empresa) => void;
  onOpenChangePassword?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  empresa,
  tasaBCV,
  onUpdateEmpresa,
  onOpenChangePassword
}) => {
  // Carnet de Identidad y Perfil (Estilo GT)
  const [nombre, setNombre] = useState('Juan');
  const [apellido, setApellido] = useState('Dávila');
  const [telefonoPersonal, setTelefonoPersonal] = useState('(0414) 889-1122');
  const [departamento, setDepartamento] = useState('Dirección General');

  // Datos Fiscales de la Empresa
  const [razonSocial, setRazonSocial] = useState(empresa.razonSocial);
  const [rif, setRif] = useState(empresa.rif);
  const [domicilio, setDomicilio] = useState(empresa.domicilioFiscal || 'Av. Las Américas, Torre Empresarial, Piso 4, Puerto Ordaz, Edo. Bolívar');
  const [telefonoEmpresa, setTelefonoEmpresa] = useState(empresa.telefono || '(0286) 923-4500');
  const [emailEmpresa, setEmailEmpresa] = useState(empresa.email || 'administracion@sdbizcontrol.com');

  // Parámetros Tributarios (SENIAT)
  const [esSujetoPasivoEspecial, setEsSujetoPasivoEspecial] = useState(empresa.esSujetoPasivoEspecial);
  const [alicuotaIGTF, setAlicuotaIGTF] = useState(3.0);
  const [porcentajeRetencionIVA, setPorcentajeRetencionIVA] = useState(75);

  // Formato de Impresión
  const [modoImpresora, setModoImpresora] = useState<'termica80' | 'carta' | 'fiscal'>('termica80');

  // Notificaciones por Módulo (Estilo GT)
  const [notifModulos, setNotifModulos] = useState<Record<string, boolean>>({
    ventas: true,
    compras: true,
    inventario: true,
    fiscal: true,
    tesoreria: true
  });

  const [guardadoExitoso, setGuardadoExitoso] = useState(false);

  const toggleNotifModulo = (key: string) => {
    setNotifModulos(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGuardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateEmpresa) {
      onUpdateEmpresa({
        ...empresa,
        razonSocial,
        rif,
        domicilioFiscal: domicilio,
        telefono: telefonoEmpresa,
        email: emailEmpresa,
        esSujetoPasivoEspecial
      });
    }
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 3000);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto font-sans text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Ajustes & Parámetros</span>
      </div>

      {/* 1. CARNET DE IDENTIDAD (DIRECTAMENTE DEL ESTÁNDAR GT) */}
      <div className="bg-[#07142e] border border-cyan-500/30 rounded-2xl p-5 shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ borderLeft: '4px solid #00d2ff' }}>
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white text-xl font-black shadow-[0_0_20px_rgba(0,210,255,0.4)] shrink-0">
            JD
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h2 className="text-lg font-black text-white">{nombre} {apellido}</h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono">
                Superadministrador
              </span>
              <span className="inline-flex items-center space-x-1 text-emerald-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                <span>Activo</span>
              </span>
            </div>
            <span className="font-mono text-xs text-slate-400 block mt-0.5">
              @administrador · administracion@sdbizcontrol.com
            </span>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-300">
              <span className="bg-[#040d1e] px-2.5 py-0.5 rounded-md border border-cyan-500/20">
                🏢 {empresa.nombreComercial || empresa.razonSocial}
              </span>
              <span className="bg-[#040d1e] px-2.5 py-0.5 rounded-md border border-cyan-500/20">
                📍 Sede Principal Puerto Ordaz
              </span>
            </div>
          </div>
        </div>

        <div className="text-left md:text-right border-t md:border-t-0 pt-3 md:pt-0 border-cyan-500/20 text-xs text-slate-400">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">Último Ingreso</span>
          <strong className="text-white font-mono block text-xs">Hoy a las 15:10</strong>
          <span className="text-[10px] text-cyan-400/80">Windows · Chrome Dev · IP Verificada</span>
        </div>
      </div>

      {guardadoExitoso && (
        <div className="flex items-center space-x-2 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl text-xs font-bold animate-fadeIn shadow-lg">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>Configuración, datos fiscales y preferencias guardados exitosamente.</span>
        </div>
      )}

      {/* 2. GRID DE DOS COLUMNAS AL ESTILO GT (AJU-GRID) */}
      <form onSubmit={handleGuardar} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUMNA IZQUIERDA: DATOS DE EMPRESA Y PERFIL (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Ficha Fiscal de la Empresa */}
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
              <h3 className="text-sm font-extrabold text-white flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <span>Datos Fiscales de la Empresa (SENIAT)</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-400 font-bold">Registro Principal</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Razón Social Jurídica *</label>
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
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono uppercase font-bold focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Teléfono Fiscal</label>
                <input
                  type="text"
                  value={telefonoEmpresa}
                  onChange={(e) => setTelefonoEmpresa(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Correo para Facturación y SENIAT</label>
                <input
                  type="email"
                  value={emailEmpresa}
                  onChange={(e) => setEmailEmpresa(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Domicilio Fiscal Registrado</label>
                <input
                  type="text"
                  value={domicilio}
                  onChange={(e) => setDomicilio(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Perfil del Operador */}
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-extrabold text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
              <User className="w-4 h-4 text-cyan-400" />
              <span>Información Personal del Usuario</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Apellido</label>
                <input
                  type="text"
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Teléfono Personal</label>
                <input
                  type="text"
                  value={telefonoPersonal}
                  onChange={(e) => setTelefonoPersonal(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Departamento</label>
                <input
                  type="text"
                  value={departamento}
                  onChange={(e) => setDepartamento(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: PARÁMETROS, NOTIFICACIONES Y SEGURIDAD (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Parámetros Fiscales SENIAT */}
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-extrabold text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
              <Scale className="w-4 h-4 text-cyan-400" />
              <span>Tributación Venezolana</span>
            </h3>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#040d1e] border border-cyan-500/20">
                <div>
                  <span className="font-bold text-white block">Sujeto Pasivo Especial</span>
                  <span className="text-[11px] text-slate-400">Agente de retención IVA/ISLR (SENIAT)</span>
                </div>
                <input
                  type="checkbox"
                  checked={esSujetoPasivoEspecial}
                  onChange={(e) => setEsSujetoPasivoEspecial(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Alícuota IGTF (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={alicuotaIGTF}
                    onChange={(e) => setAlicuotaIGTF(Number(e.target.value))}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono font-bold focus:border-cyan-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Retención IVA (%)</label>
                  <select
                    value={porcentajeRetencionIVA}
                    onChange={(e) => setPorcentajeRetencionIVA(Number(e.target.value))}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-bold text-cyan-300 focus:border-cyan-400 outline-none"
                  >
                    <option value={75}>75% (General)</option>
                    <option value={100}>100% (Total)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Notificaciones por Módulo (Directamente del estándar GT) */}
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-extrabold text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
              <Bell className="w-4 h-4 text-cyan-400" />
              <span>Alertas & Notificaciones Proactivas</span>
            </h3>

            <div className="space-y-2 text-xs">
              {[
                { key: 'ventas', label: 'Ventas y Facturación Fiscal', desc: 'Alertas de emisión y cierres de turno' },
                { key: 'inventario', label: 'Stock Mínimo en Inventario', desc: 'Avisos cuando un producto llega a reserva' },
                { key: 'fiscal', label: 'Calendario SENIAT & Retenciones', desc: 'Alertas de libros y pagos quincenales' },
                { key: 'tesoreria', label: 'Cuentas por Cobrar Vencidas', desc: 'Facturas a crédito con mora mayor a 30 días' },
              ].map((m) => {
                const activo = notifModulos[m.key] !== false;
                return (
                  <div key={m.key} className="flex items-center justify-between p-2.5 rounded-xl bg-[#040d1e] border border-cyan-500/15">
                    <div>
                      <span className="font-bold text-white block">{m.label}</span>
                      <span className="text-[10px] text-slate-400">{m.desc}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleNotifModulo(m.key)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all ${
                        activo 
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' 
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {activo ? 'ACTIVAS' : 'SILENCIADAS'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Formato de Impresión */}
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center space-x-2 border-b border-cyan-500/20 pb-3">
              <Printer className="w-4 h-4 text-cyan-400" />
              <span>Formato de Salida de Documentos</span>
            </h3>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'termica80', label: 'Térmica 80mm' },
                { id: 'carta', label: 'Hoja Carta' },
                { id: 'fiscal', label: 'Fiscal Serial' },
              ].map(m => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setModoImpresora(m.id as any)}
                  className={`p-2.5 rounded-xl border text-center font-bold transition-all ${
                    modoImpresora === m.id
                      ? 'bg-blue-600/30 border-cyan-400 text-white shadow-md'
                      : 'bg-[#040d1e] border-cyan-500/20 text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Botón de Guardado */}
          <button
            type="submit"
            className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-black text-xs py-3.5 rounded-xl shadow-[0_0_20px_rgba(2,95,245,0.4)] transition-all transform active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Ajustes y Parámetros</span>
          </button>
        </div>
      </form>
    </div>
  );
};
