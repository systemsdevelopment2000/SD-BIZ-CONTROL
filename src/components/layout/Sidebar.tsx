import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  ShoppingCart,
  Package,
  Truck,
  Scale,
  Wallet,
  BookOpen,
  HelpCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export type TabType = 
  | 'dashboard' 
  | 'sales' 
  | 'pos' 
  | 'inventory' 
  | 'purchases' 
  | 'fiscal' 
  | 'finance' 
  | 'accounting' 
  | 'help';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed
}) => {
  const menuItems = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'sales' as TabType, label: 'Ventas y Facturación', icon: Receipt, badge: 'SENIAT' },
    { id: 'pos' as TabType, label: 'Punto de Venta (POS)', icon: ShoppingCart, badge: 'Touch' },
    { id: 'inventory' as TabType, label: 'Inventario y Kardex', icon: Package, badge: null },
    { id: 'purchases' as TabType, label: 'Compras y Proveedores', icon: Truck, badge: null },
    { id: 'fiscal' as TabType, label: 'Motor Fiscal & Libros', icon: Scale, badge: 'Ley' },
    { id: 'finance' as TabType, label: 'Tesorería, CxC y CxP', icon: Wallet, badge: null },
    { id: 'accounting' as TabType, label: 'Contabilidad VEN-NIF', icon: BookOpen, badge: null },
    { id: 'help' as TabType, label: 'Manual & Didáctica', icon: HelpCircle, badge: 'Guía' },
  ];

  return (
    <aside
      className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 ease-in-out border-r border-slate-800 z-40 select-none ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-3.5 border-b border-slate-800">
        {!isCollapsed && (
          <div className="flex items-center space-x-2.5 overflow-hidden">
            <img 
              src="/logo.png" 
              alt="SD BIZ CONTROL" 
              className="w-9 h-9 object-contain rounded-lg shrink-0 shadow-md drop-shadow-[0_0_8px_rgba(2,95,245,0.4)]" 
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-tight text-white leading-none">
                SD BIZ CONTROL
              </span>
              <span className="text-[10px] text-sd-cyan font-semibold tracking-wider uppercase mt-0.5">
                ERP Venezolano
              </span>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="mx-auto">
            <img 
              src="/logo.png" 
              alt="SD" 
              className="w-8 h-8 object-contain rounded-lg shadow-md drop-shadow-[0_0_8px_rgba(2,95,245,0.4)]" 
            />
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 py-4 px-2 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center rounded-xl px-3 py-2.5 text-xs font-semibold transition-all group ${
                isActive
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-brand-400'}`} />
              {!isCollapsed && (
                <div className="ml-3 flex-1 flex items-center justify-between overflow-hidden">
                  <span className="truncate text-left">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-800 text-brand-400 border border-slate-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Info */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-500 text-center">
          <p className="font-medium text-slate-400">Normativa SENIAT 2026</p>
          <p className="text-[10px] text-slate-600">Prov. 00093 / 00071 / 0141</p>
        </div>
      )}
    </aside>
  );
};
