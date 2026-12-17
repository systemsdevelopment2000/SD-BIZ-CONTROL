import React, { useState } from 'react';
import { 
  Bell, 
  X, 
  Check, 
  Trash2, 
  AlertTriangle, 
  Clock, 
  DollarSign, 
  FileText, 
  Package, 
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export interface NotificacionItem {
  id: string;
  tipo: 'FISCAL' | 'INVENTARIO' | 'PAGO' | 'SISTEMA';
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
}

interface NotificationsDrawerProps {
  items?: NotificacionItem[];
  isOpen: boolean;
  onClose: () => void;
  preferences?: Record<string, boolean>;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,items,
  onClose,
  preferences
}) => {
  const [notificaciones, setNotificaciones] = useState<NotificacionItem[]>(items??[
    {
      id: 'notif-1',
      tipo: 'FISCAL',
      titulo: 'Declaración de IVA Quincenal',
      mensaje: 'Faltan 5 días para el cierre del período quincenal de IVA ante el SENIAT. Revise el Libro de Ventas.',
      fecha: 'Hace 25 min',
      leida: false,
      prioridad: 'ALTA'
    },
    {
      id: 'notif-2',
      tipo: 'INVENTARIO',
      titulo: 'Stock Mínimo Alcanzado',
      mensaje: '7 productos se encuentran por debajo del umbral de seguridad en Almacén Principal.',
      fecha: 'Hace 2 horas',
      leida: false,
      prioridad: 'ALTA'
    },
    {
      id: 'notif-3',
      tipo: 'PAGO',
      titulo: 'Facturas por Cobrar Vencidas',
      mensaje: '5 facturas a crédito han superado los 30 días sin abono registrado.',
      fecha: 'Ayer',
      leida: false,
      prioridad: 'MEDIA'
    },
    {
      id: 'notif-4',
      tipo: 'SISTEMA',
      titulo: 'Tasa Oficial BCV Actualizada',
      mensaje: 'Se sincronizó la tasa del Banco Central de Venezuela (USD y EUR) automáticamente.',
      fecha: 'Ayer',
      leida: true,
      prioridad: 'BAJA'
    }
  ]);

  if (!isOpen) return null;

  const modules = { FISCAL: 'fiscal', INVENTARIO: 'inventario', PAGO: 'tesoreria', SISTEMA: 'sistema' };
  const visible = notificaciones.filter(notification => preferences?.[modules[notification.tipo]] !== false);
  const noLeidas = visible.filter(n => !n.leida).length;

  const marcarComoLeida = (id: string) => {
    setNotificaciones(notificaciones.map(n => n.id === id ? { ...n, leida: true } : n));
  };

  const marcarTodasLeidas = () => {
    setNotificaciones(notificaciones.map(n => ({ ...n, leida: true })));
  };

  const eliminarNotificacion = (id: string) => {
    setNotificaciones(notificaciones.filter(n => n.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm animate-fadeIn flex justify-end">
      <div className="w-full max-w-md bg-[#071329] border-l border-cyan-500/30 h-full flex flex-col shadow-2xl text-slate-100 animate-slideLeft">
        {/* Cabecera del Drawer */}
        <div className="p-4 border-b border-cyan-500/20 flex items-center justify-between bg-[#050f24]">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm text-white">Centro de Notificaciones</h3>
              <p className="text-[11px] text-slate-400">
                {noLeidas > 0 ? `${noLeidas} no leídas` : 'Bandeja al día'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {noLeidas > 0 && (
              <button
                onClick={marcarTodasLeidas}
                className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20"
                title="Marcar todas como leídas"
              >
                Marcar leídas
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Lista de Notificaciones */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {visible.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <CheckCircle2 className="w-12 h-12 text-slate-600 mb-2" />
              <p className="text-sm font-bold text-slate-400">No hay notificaciones</p>
              <p className="text-xs">Todas las alertas operativas están atendidas.</p>
            </div>
          ) : (
            visible.map((notif) => {
              const esAlta = notif.prioridad === 'ALTA';
              return (
                <div
                  key={notif.id}
                  onClick={() => marcarComoLeida(notif.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
                    notif.leida
                      ? 'bg-[#091838]/40 border-slate-800/80 opacity-75'
                      : 'bg-[#0b1e47]/90 border-cyan-500/30 shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center space-x-2">
                      {notif.tipo === 'FISCAL' && (
                        <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                      )}
                      {notif.tipo === 'INVENTARIO' && (
                        <Package className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      {notif.tipo === 'PAGO' && (
                        <DollarSign className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      {notif.tipo === 'SISTEMA' && (
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      <span className="font-bold text-xs text-white leading-tight">
                        {notif.titulo}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        eliminarNotificacion(notif.id);
                      }}
                      className="text-slate-500 hover:text-rose-400 p-0.5"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed mb-2 pl-6">
                    {notif.mensaje}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pl-6">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{notif.fecha}</span>
                    </span>

                    {esAlta && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-extrabold text-[9px] border border-rose-500/30">
                        Prioridad Alta
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-cyan-500/20 bg-[#050f24] text-center text-[10px] text-slate-400">
          SD BIZ CONTROL · Sistema de Alertas Proactivas
        </div>
      </div>
    </div>
  );
};
