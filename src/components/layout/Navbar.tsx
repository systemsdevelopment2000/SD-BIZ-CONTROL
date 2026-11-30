import React, { useState } from 'react';
import { Empresa, Sucursal, TasaBCV } from '../../types';
import { TasasEnVivo } from '../../services/tasasLiveService';
import { 
  Menu, 
  Search, 
  Bell, 
  HelpCircle, 
  ChevronDown, 
  KeyRound, 
  LogOut, 
  Building2,
  DollarSign,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

interface NavbarProps {
  empresas: Empresa[];
  empresaActiva: Empresa;
  onSelectEmpresa: (empresa: Empresa) => void;
  sucursales: Sucursal[];
  sucursalActiva: Sucursal;
  onSelectSucursal: (sucursal: Sucursal) => void;
  tasaBCV: TasaBCV;
  tasasEnVivo?: TasasEnVivo;
  onRefreshTasas?: () => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onOpenHelp: () => void;
  onOpenNotifications?: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  currentUser?: { username: string; nombre: string; rol: string };
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  empresas,
  empresaActiva,
  onSelectEmpresa,
  sucursales,
  sucursalActiva,
  onSelectSucursal,
  tasaBCV,
  tasasEnVivo,
  onRefreshTasas,
  isDarkMode,
  toggleDarkMode,
  onOpenHelp,
  onOpenNotifications,
  onOpenChangePassword,
  onLogout,
  currentUser = { username: 'administrador', nombre: 'Juan Dávila', rol: 'Administrador' },
  onToggleSidebar
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  return (
    <header className="h-16 bg-[#040c1d] border-b border-cyan-500/20 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shadow-md">
      {/* Lado Izquierdo: Toggle Hamburger y Selector de Empresa */}
      <div className="flex items-center space-x-3 md:space-x-5">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#0c1c3f] transition-colors"
          title="Alternar Menú Lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Branding en TopBar o Selector de Empresa con bordes sutiles */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2 bg-[#0a1733]/90 border border-cyan-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold text-white shadow-inner">
            <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Empresa:</span>
            <select
              value={empresaActiva.id}
              onChange={(e) => {
                const selected = empresas.find(emp => emp.id === e.target.value);
                if (selected) onSelectEmpresa(selected);
              }}
              aria-label="Seleccionar Empresa"
              className="bg-transparent font-bold text-cyan-300 focus:outline-none cursor-pointer max-w-[160px] md:max-w-[220px] truncate"
            >
              {empresas.map((emp) => (
                <option key={emp.id} value={emp.id} className="bg-[#050e21] text-white">
                  {emp.nombreComercial || emp.razonSocial}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Lado Derecho: Tasas en Vivo BCV USD, Euro y Binance, Notificaciones, Ayuda y Usuario */}
      <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
        {/* Tasas en Vivo Multi-Moneda */}
        <div className="hidden lg:flex items-center space-x-2">
          {/* Tasa BCV Dólar */}
          <div className="flex items-center space-x-1.5 bg-[#091836] border border-cyan-500/30 px-2.5 py-1 rounded-xl text-xs" title="Tasa Oficial Banco Central de Venezuela">
            <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">
              USD BCV:
            </span>
            <span className="font-extrabold text-white font-mono">
              Bs. {(tasasEnVivo ? tasasEnVivo.bcvUSD.promedio : tasaBCV.tasa).toFixed(2)}
            </span>
          </div>

          {/* Tasa BCV Euro */}
          <div className="flex items-center space-x-1.5 bg-[#091836] border border-blue-500/30 px-2.5 py-1 rounded-xl text-xs" title="Euro Oficial Banco Central de Venezuela">
            <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider">
              EUR BCV:
            </span>
            <span className="font-extrabold text-white font-mono">
              Bs. {(tasasEnVivo ? tasasEnVivo.bcvEUR.promedio : 1016.30).toFixed(2)}
            </span>
          </div>

          {/* Tasa Binance P2P / USDT */}
          <div className="flex items-center space-x-1.5 bg-[#091836] border border-amber-500/30 px-2.5 py-1 rounded-xl text-xs" title="Cotización Binance P2P / Paralelo">
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
              BINANCE:
            </span>
            <span className="font-extrabold text-white font-mono">
              Bs. {(tasasEnVivo ? tasasEnVivo.binanceUSDT.promedio : 1067.47).toFixed(2)}
            </span>
          </div>

          {onRefreshTasas && (
            <button
              onClick={onRefreshTasas}
              className="p-1 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-[#0c1c3f] transition-colors"
              title="Refrescar tasas en vivo desde API"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Notificaciones con Badge 3 */}
        <button 
          onClick={onOpenNotifications}
          className="p-2 text-slate-300 hover:text-white hover:bg-[#0c1c3f] rounded-xl transition-colors relative"
          title="Notificaciones y Alertas"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white font-extrabold text-[9px] rounded-full flex items-center justify-center shadow-md animate-pulse">
            3
          </span>
        </button>

        {/* Centro de Ayuda */}
        <button
          onClick={onOpenHelp}
          className="p-2 text-slate-300 hover:text-white hover:bg-[#0c1c3f] rounded-xl transition-colors"
          title="Ayuda y Didáctica"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Perfil de Usuario con Avatar y Menú Desplegable */}
        <div className="relative pl-2 border-l border-cyan-500/20">
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center space-x-2.5 p-1 rounded-xl hover:bg-[#0c1c3f] transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400 text-white flex items-center justify-center font-black text-xs shadow-md">
              JD
            </div>
            <div className="hidden md:block leading-tight">
              <span className="font-bold text-white text-xs block">
                {currentUser.nombre}
              </span>
              <span className="text-slate-400 text-[10px]">
                {currentUser.rol}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
          </button>

          {/* Menú Desplegable de Usuario */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-[#071329] border border-cyan-500/30 rounded-2xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-4 py-2 border-b border-cyan-500/20">
                <p className="font-bold text-white truncate">{currentUser.nombre}</p>
                <p className="text-[11px] text-cyan-400 font-mono">@{currentUser.username}</p>
              </div>

              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  onOpenChangePassword();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-[#0c1c3f] text-slate-200 hover:text-white flex items-center space-x-2"
              >
                <KeyRound className="w-4 h-4 text-cyan-400" />
                <span>Cambiar Contraseña</span>
              </button>

              <div className="border-t border-cyan-500/20 my-1" />

              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  onLogout();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 flex items-center space-x-2 font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
