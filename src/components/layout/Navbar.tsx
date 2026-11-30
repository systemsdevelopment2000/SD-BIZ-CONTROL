import React, { useState } from 'react';
import { Empresa, Sucursal, TasaBCV } from '../../types';
import { Building2, MapPin, DollarSign, Bell, Moon, Sun, ShieldCheck, KeyRound, LogOut, ChevronDown } from 'lucide-react';

interface NavbarProps {
  empresas: Empresa[];
  empresaActiva: Empresa;
  onSelectEmpresa: (empresa: Empresa) => void;
  sucursales: Sucursal[];
  sucursalActiva: Sucursal;
  onSelectSucursal: (sucursal: Sucursal) => void;
  tasaBCV: TasaBCV;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onOpenHelp: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  currentUser?: { username: string; nombre: string; rol: string };
}

export const Navbar: React.FC<NavbarProps> = ({
  empresas,
  empresaActiva,
  onSelectEmpresa,
  sucursales,
  sucursalActiva,
  onSelectSucursal,
  tasaBCV,
  isDarkMode,
  toggleDarkMode,
  onOpenHelp,
  onOpenChangePassword,
  onLogout,
  currentUser = { username: 'administrador', nombre: 'Carlos Mendoza', rol: 'Superadministrador' }
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Izquierda: Empresa y Sucursal */}
      <div className="flex items-center space-x-3 md:space-x-4">
        {/* Selector de Empresa */}
        <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
          <Building2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
          <select
            value={empresaActiva.id}
            onChange={(e) => {
              const selected = empresas.find(emp => emp.id === e.target.value);
              if (selected) onSelectEmpresa(selected);
            }}
            aria-label="Seleccionar Empresa"
            className="bg-transparent text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer max-w-[150px] md:max-w-[220px] truncate"
          >
            {empresas.map((emp) => (
              <option key={emp.id} value={emp.id} className="dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                {emp.nombreComercial || emp.razonSocial} ({emp.rif})
              </option>
            ))}
          </select>
          {empresaActiva.esSujetoPasivoEspecial && (
            <span className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700" title={`Sujeto Pasivo Especial - Res. ${empresaActiva.numeroResolucionEspecial || 'Activa'}`}>
              SPE
            </span>
          )}
        </div>

        {/* Selector de Sucursal */}
        <div className="hidden sm:flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
          <MapPin className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <select
            value={sucursalActiva.id}
            onChange={(e) => {
              const selected = sucursales.find(s => s.id === e.target.value);
              if (selected) onSelectSucursal(selected);
            }}
            aria-label="Seleccionar Sucursal"
            className="bg-transparent font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
          >
            {sucursales.map((suc) => (
              <option key={suc.id} value={suc.id} className="dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                {suc.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Derecha: Tasa BCV, Modo Oscuro, Ayuda, Notificaciones, Perfil */}
      <div className="flex items-center space-x-2 md:space-x-3">
        {/* Tasa Oficial BCV */}
        <div className="flex items-center space-x-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 rounded-lg text-emerald-800 dark:text-emerald-300">
          <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="text-right leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider block text-emerald-600 dark:text-emerald-400">
              Tasa Oficial BCV
            </span>
            <span className="text-xs md:text-sm font-extrabold tracking-tight">
              Bs. {tasaBCV.tasa.toFixed(4)}
            </span>
          </div>
        </div>

        {/* Botón Ayuda / Didáctica */}
        <button
          onClick={onOpenHelp}
          className="px-2.5 py-1.5 text-xs font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 rounded-lg hover:bg-brand-100 transition-colors flex items-center space-x-1"
          title="Centro de Ayuda y Normativa SENIAT"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Centro Fiscal</span>
        </button>

        {/* Modo Oscuro */}
        <button
          onClick={toggleDarkMode}
          className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notificaciones */}
        <button 
          aria-label="Ver notificaciones del sistema"
          className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
        </button>

        {/* Perfil con Menú Desplegable */}
        <div className="relative pl-2 border-l border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center space-x-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
              {currentUser.nombre.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div className="hidden xl:block leading-tight">
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block">
                {currentUser.nombre}
              </span>
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">
                {currentUser.rol}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden xl:block" />
          </button>

          {/* Menú Desplegable de Usuario */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-sd-obsidian border border-slate-200 dark:border-sd-charcoal rounded-2xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-sd-charcoal">
                <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.nombre}</p>
                <p className="text-[11px] text-sd-cyan font-mono">@{currentUser.username}</p>
              </div>

              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  onOpenChangePassword();
                }}
                className="w-full px-4 py-2 text-left hover:bg-slate-50 dark:hover:bg-sd-charcoal text-slate-700 dark:text-sd-pearl flex items-center space-x-2 font-medium transition-colors"
              >
                <KeyRound className="w-4 h-4 text-sd-electric" />
                <span>Cambiar Contraseña</span>
              </button>

              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  onLogout();
                }}
                className="w-full px-4 py-2 text-left hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center space-x-2 font-medium transition-colors"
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

