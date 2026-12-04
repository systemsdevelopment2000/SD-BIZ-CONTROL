import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Package,
  Users,
  Building,
  Wallet,
  BookOpen,
  Scale,
  BarChart3,
  Settings,
  ShieldCheck,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  Store
} from 'lucide-react';

export type TabType = 
  | 'dashboard' 
  | 'sales' 
  | 'purchases'
  | 'inventory' 
  | 'clients'
  | 'suppliers'
  | 'finance' 
  | 'accounting' 
  | 'fiscal' 
  | 'reports'
  | 'users'
  | 'settings'
  | 'pos'
  | 'help';

interface SidebarProps {
  canView?: (tab: TabType) => boolean;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  canView = () => true,
  setIsCollapsed
}) => {
  const menuItems = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard, hasSubmenu: false },
    { id: 'sales' as TabType, label: 'Ventas y Facturación', icon: ShoppingCart, hasSubmenu: true },
    { id: 'purchases' as TabType, label: 'Compras', icon: Truck, hasSubmenu: true },
    { id: 'inventory' as TabType, label: 'Inventario', icon: Package, hasSubmenu: true },
    { id: 'clients' as TabType, label: 'Clientes', icon: Users, hasSubmenu: false },
    { id: 'suppliers' as TabType, label: 'Proveedores', icon: Building, hasSubmenu: false },
    { id: 'finance' as TabType, label: 'Finanzas', icon: Wallet, hasSubmenu: false },
    { id: 'accounting' as TabType, label: 'Contabilidad', icon: BookOpen, hasSubmenu: false },
    { id: 'fiscal' as TabType, label: 'Impuestos y Fiscal', icon: Scale, hasSubmenu: true },
    { id: 'reports' as TabType, label: 'Reportes y Análisis', icon: BarChart3, hasSubmenu: false },
    { id: 'pos' as TabType, label: 'Punto de Venta (POS)', icon: Store, hasSubmenu: false },
    { id: 'users' as TabType, label: 'Usuarios y Roles', icon: ShieldCheck, hasSubmenu: false },
    { id: 'settings' as TabType, label: 'Configuración', icon: Settings, hasSubmenu: false },
    { id: 'help' as TabType, label: 'Centro de Ayuda', icon: HelpCircle, hasSubmenu: false },
  ];

  return (
    <aside
      className={`bg-[#050e21] text-slate-300 flex flex-col transition-all duration-300 ease-in-out border-r border-cyan-500/20 z-40 select-none relative ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Cabecera del Sidebar con Logo Oficial y Botón de Colapso */}
      <div className={`h-20 flex items-center border-b border-cyan-500/15 ${isCollapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        {!isCollapsed ? (
          <>
            <div className="flex items-center space-x-3 overflow-hidden">
              <img 
                src="/logo.png" 
                alt="SD BIZ CONTROL" 
                className="w-10 h-10 object-contain drop-shadow-[0_0_12px_rgba(5,228,253,0.5)]" 
              />
              <div className="flex flex-col">
                <span className="font-black text-sm text-white tracking-tight leading-none">
                  SD BIZ CONTROL
                </span>
                <span className="text-[8px] font-black text-cyan-400 tracking-[0.2em] uppercase mt-1">
                  CONTROL EMPRESARIAL
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#0c1c3f] transition-colors"
              title="Colapsar menú lateral"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={() => setIsCollapsed(false)}
            className="flex items-center justify-center p-1 rounded-lg hover:bg-[#0c1c3f] transition-all"
            title="Expandir menú lateral"
          >
            <img 
              src="/logo.png" 
              alt="SD" 
              className="w-9 h-9 object-contain drop-shadow-[0_0_8px_rgba(5,228,253,0.5)]" 
            />
          </button>
        )}
      </div>

      {/* Lista de Navegación Vertical */}
      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
        {menuItems.filter(item => canView(item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center rounded-xl py-2.5 text-xs font-bold transition-all group ${
                  isCollapsed ? 'justify-center px-0' : 'justify-between px-3.5'
                } ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(2,95,245,0.5)]'
                    : 'text-slate-300 hover:bg-[#0c1c3f] hover:text-white'
                }`}
                title={item.label}
              >
                <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'} truncate`}>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-400'}`} />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.hasSubmenu && (
                  <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-cyan-300'}`} />
                )}
              </button>

              {/* Subitems si Clientes está activo (Fiel a Imagen 1) */}
              {!isCollapsed && item.id === 'clients' && isActive && (
                <div className="pl-9 pr-2 py-1.5 space-y-1 text-[11px] font-semibold text-slate-400">
                  <div className="text-cyan-300 hover:text-white cursor-pointer py-1 flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    <span>Gestión de Clientes</span>
                  </div>
                  <div className="text-slate-400 hover:text-white cursor-pointer py-1 flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    <span>Categorías de Clientes</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Onda de luz y versión en pie del Sidebar */}
      {!isCollapsed ? (
        <div className="p-3 border-t border-cyan-500/15 relative overflow-hidden text-center">
          <div className="absolute -bottom-6 -left-6 w-36 h-20 bg-cyan-500/20 rounded-full blur-xl pointer-events-none" />
          <p className="text-[10px] font-bold text-slate-300">SD BIZ CONTROL v1.0.0</p>
          <p className="text-[9px] text-cyan-400/80 font-medium">© Systems Development</p>
        </div>
      ) : (
        <div className="p-2 border-t border-cyan-500/15 text-center">
          <span className="text-[9px] font-bold text-cyan-400 font-mono">v1.0</span>
        </div>
      )}
    </aside>
  );
};
