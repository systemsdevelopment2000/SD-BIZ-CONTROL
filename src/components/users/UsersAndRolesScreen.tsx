import { administration, Profile } from '../../services/administration';
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ShieldCheck, 
  KeyRound, 
  Plus, 
  Search, 
  Check, 
  X, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Eye, 
  Edit2, 
  UserCheck, 
  UserX,
  Shield,
  Smartphone,
  Warehouse,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Save,
  Trash2
} from 'lucide-react';
import { Empresa } from '../../types';
import type { Almacen } from '../../types';

interface UsersAndRolesScreenProps {
  empresa: Empresa; almacenes: Almacen[];
}

interface CustomRole {
  id: string;
  key: string;
  nombre: string;
  color: string;
  descripcion: string;
  usuariosCount: number;
  esSistema: boolean;
}

interface ModuloPermiso {
  key: string;
  nombre: string;
  descripcion: string;
  ver: boolean;
  crear: boolean;
  editar: boolean;
  anular: boolean;
  exportar: boolean;
}

interface GrupoProceso {
  key: string;
  titulo: string;
  descripcion: string;
  color: string;
  modulos: ModuloPermiso[];
}

export const UsersAndRolesScreen: React.FC<UsersAndRolesScreenProps> = ({ empresa,almacenes }) => {
  const [activeTab, setActiveTab] = useState<'usuarios' | 'roles'>('roles');
  const [searchTerm, setSearchTerm] = useState('');

  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [usuarios, setUsuarios] = useState<Profile[]>([]);
  const [permisos, setPermisos] = useState<Record<string, Access>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [roleForm, setRoleForm] = useState(false);
  type Access = Record<string, Record<string, boolean | string>>;
  type RoleRow = { id: string; clave: string; nombre: string; color: string; descripcion: string };
  type Directory = { users: Profile[]; roles: RoleRow[]; permissions: { rol_id: string; permisos: Access }[] };

  const cargar = async () => {
    const data = await administration<Directory>('directory');
    setUsuarios(data.users);
    setRoles(data.roles.map(role => ({
      ...role, key: role.clave, esSistema: role.clave === 'admin',
      usuariosCount: data.users.filter(user => user.rol_id === role.id && !user.archivado_en).length
    })));
    setPermisos(Object.fromEntries(data.permissions.map(row => [row.rol_id, row.permisos])));
  };
  useEffect(() => { void cargar().catch(err => setError(err.message)); }, []);

  const ejecutar = async (action: string, data: object, refresh = true) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await administration<{ password?: string }>(action, data);
      if (refresh) await cargar();
      setNotice(result.password ? 'Contraseña temporal: ' + result.password : 'Cambios guardados.');
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const [rolSeleccionadoKey, setRolSeleccionadoKey] = useState<string>('admin');
  const [temaFicha, setTemaFicha] = useState<'modulos' | 'telefono' | 'depositos'>('modulos');
  const [autoEstado, setAutoEstado] = useState<'idle' | 'guardado'>('idle');
  const [gruposAbiertos, setGruposAbiertos] = useState<Set<string>>(new Set(['comercial', 'suministro', 'fiscal']));

  // Permisos agrupados por Procesos (Estándar GT)
  const [catalogo] = useState<GrupoProceso[]>([
      {
        key: 'comercial',
        titulo: 'Operaciones Comerciales & Facturación',
        descripcion: 'Ventas fiscales SENIAT, cotizaciones, POS y clientes',
        color: '#38bdf8',
        modulos: [
          { key: 'ventas', nombre: 'Facturación Fiscal (Forma Libre)', descripcion: 'Emisión con IVA, IGTF y números de control', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'pos', nombre: 'Punto de Venta Touchscreen (POS)', descripcion: 'Ventas en mostrador y tickets térmicos', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'clientes', nombre: 'Directorio de Clientes', descripcion: 'Límites de crédito, RIF y condiciones', ver: true, crear: true, editar: true, anular: true, exportar: true },
        ]
      },
      {
        key: 'suministro',
        titulo: 'Cadena de Suministro & Kardex',
        descripcion: 'Inventario físico, Kardex promedio móvil y compras',
        color: '#f59e0b',
        modulos: [
          { key: 'compras', nombre: 'Facturas de Proveedores (Compras)', descripcion: 'Registro de gastos y compras con retención', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'inventario', nombre: 'Inventario & Kardex Perpetuo', descripcion: 'Existencias por almacén y costo promedio', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'proveedores', nombre: 'Gestión de Proveedores', descripcion: 'Fichas fiscales, cuentas por pagar y bancos', ver: true, crear: true, editar: true, anular: true, exportar: true },
        ]
      },
      {
        key: 'fiscal',
        titulo: 'Tributación Venezolana & Finanzas',
        descripcion: 'SENIAT Providencias 00071, 0141, 00054 y libros',
        color: '#a855f7',
        modulos: [
          { key: 'libros', nombre: 'Libros de Venta y Compra SENIAT', descripcion: 'TXT oficial y resumen de débitos/créditos', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'rrhh', nombre: 'Recursos humanos', descripcion: 'Personal y nómina de todas las sedes', ver: false, crear: false, editar: false, anular: false, exportar: false },
          { key: 'salidas', nombre: 'Salidas y traslados', descripcion: 'Movimientos entre almacenes', ver: false, crear: false, editar: false, anular: false, exportar: false },
          { key: 'catalogo', nombre: 'Catálogo público', descripcion: 'Publicación de productos', ver: false, crear: false, editar: false, anular: false, exportar: false },
          { key: 'retenciones', nombre: 'Comprobantes Retención IVA/ISLR', descripcion: 'Generación de vouchers 75%/100% en PDF', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'finanzas', nombre: 'Tesorería y Flujo de Caja', descripcion: 'Bancos, cajas en divisas y conciliaciones', ver: true, crear: true, editar: true, anular: true, exportar: true },
          { key: 'reportes', nombre: 'Reportes', descripcion: 'Indicadores y reportes del ERP', ver: true, crear: false, editar: false, anular: false, exportar: true },
          { key: 'contabilidad', nombre: 'Contabilidad VEN-NIF', descripcion: 'Partida doble, asientos y plan de cuentas', ver: true, crear: true, editar: true, anular: true, exportar: true }
        ]
      }  ]);

  const [modalNuevoUsuario, setModalNuevoUsuario] = useState(false);
  const [nuevoUsername, setNuevoUsername] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoRol, setNuevoRol] = useState('');
  const [nuevoDepartamento, setNuevoDepartamento] = useState('');
  const [editUser, setEditUser] = useState<Profile | null>(null);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  const abrirUsuario = (user: Profile | null) => {
    setEditUser(user);
    setNuevoUsername(user?.usuario ?? '');
    setNuevoNombre(user?.nombre_completo ?? '');
    setNuevoDepartamento(user?.departamento ?? '');
    setNuevoRol(user?.rol_id ?? roles.find(role => !role.esSistema)?.id ?? '');
    setModalNuevoUsuario(true);
  };

  const rolActual = roles.find(r => r.key === rolSeleccionadoKey) || roles[0];
  const acceso = permisos[rolActual?.id] ?? {};
  const gruposActuales = catalogo.map(group => ({
    ...group,
    modulos: group.modulos.map(mod => ({
      ...mod,
      ...Object.fromEntries(['ver', 'crear', 'editar', 'anular', 'exportar'].map(key => [key, rolActual?.esSistema || acceso[mod.key]?.[key] === true]))
    }))
  }));

  const alternarGrupo = (key: string) => {
    setGruposAbiertos(prev => {
      const nuevo = new Set(prev);
      if (nuevo.has(key)) nuevo.delete(key);
      else nuevo.add(key);
      return nuevo;
    });
  };

  const guardarAcceso = async (key: string, field: string, value: boolean | string) => {
    if (busy || !rolActual || rolActual.esSistema) return;
    const next = { ...acceso, [key]: { ...acceso[key], [field]: value } };
    if (await ejecutar('savePermissions', { id: rolActual.id, permisos: next }, false)) {
      setPermisos(previous => ({ ...previous, [rolActual.id]: next }));
      setAutoEstado('guardado');
    }
  };

  const handleCrearUsuario = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await ejecutar(editUser ? 'editUser' : 'createUser', {
      id: editUser?.id, usuario: nuevoUsername, nombre: nuevoNombre,
      departamento: nuevoDepartamento, rol: nuevoRol
    });
    if (saved) setModalNuevoUsuario(false);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto font-sans text-slate-100">
      {error && <p role="alert" className="rounded-xl bg-rose-950 p-3 text-rose-200">{error}</p>}
      {notice && <div role="status" className="flex justify-between gap-4 rounded-xl bg-emerald-950 p-3 text-emerald-200"><span>{notice}</span><button onClick={() => setNotice('')}><X size={16} aria-label="Cerrar aviso" /></button></div>}
      {activeTab === 'roles' && <div className="flex flex-wrap gap-4 text-sm text-cyan-300">
        <button disabled={busy} onClick={() => { setEditingRole(null); setRoleForm(true); }}>Nuevo rol</button>
        {rolActual && !rolActual.esSistema && <>
          <button disabled={busy} onClick={() => { setEditingRole(rolActual); setRoleForm(true); }}>Editar rol</button>
          <button disabled={busy} onClick={() => { if (window.confirm('¿Eliminar este rol?')) void ejecutar('deleteRole', { id: rolActual.id }); }}>Eliminar rol</button>
        </>}
      </div>}
      {roleForm && <form className="flex flex-wrap items-center gap-3 rounded-xl border border-cyan-700 bg-[#07142e] p-4 text-sm" onSubmit={async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        if (await ejecutar('saveRole', { ...data, id: editingRole?.id })) setRoleForm(false);
      }}>
        <label>Nombre <input className="bg-[#040d1e] p-2" name="nombre" required maxLength={50} defaultValue={editingRole?.nombre} /></label>
        <label>Descripción <input className="bg-[#040d1e] p-2" name="descripcion" defaultValue={editingRole?.descripcion} /></label>
        <label>Color <input name="color" type="color" defaultValue={editingRole?.color || '#38bdf8'} /></label>
        <button disabled={busy} type="submit">Guardar</button>
        <button type="button" onClick={() => setRoleForm(false)}>Cancelar</button>
      </form>}
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Seguridad & Permisos</span>
      </div>

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(2,95,245,0.4)]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Roles, Permisos & Usuarios</h1>
            <p className="text-xs text-slate-400">
              Arquitectura de seguridad RBAC basada en el estándar Golden Touch
            </p>
          </div>
        </div>

        {/* Pestañas Principales */}
        <div className="flex items-center space-x-2 bg-[#0a1733] p-1.5 rounded-xl border border-cyan-500/30">
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-2 ${
              activeTab === 'roles'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Matriz de Roles & Permisos</span>
          </button>

          <button
            onClick={() => setActiveTab('usuarios')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center space-x-2 ${
              activeTab === 'usuarios'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Directorio de Usuarios ({usuarios.length})</span>
          </button>
        </div>
      </div>

      {/* VISTA 1: ROLES Y PERMISOS (ESTILO GT: GALERÍA + FICHA) */}
      {activeTab === 'roles' && rolActual && (
        <div className="space-y-6">
          {/* Galería de Roles (Selector Horizontal) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {roles.map((r) => {
              const esSeleccionado = r.key === rolSeleccionadoKey;
              return (
                <div
                  key={r.key}
                  onClick={() => setRolSeleccionadoKey(r.key)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    esSeleccionado
                      ? 'bg-[#0c1f47] border-cyan-400 shadow-[0_0_20px_rgba(0,210,255,0.25)] scale-[1.02]'
                      : 'bg-[#07142e] border-cyan-500/20 hover:border-cyan-500/40 hover:bg-[#091b3e]'
                  }`}
                  style={{ borderLeftWidth: '4px', borderLeftColor: r.color }}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {r.usuariosCount} {r.usuariosCount === 1 ? 'usuario' : 'usuarios'}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-white mb-1 leading-snug">{r.nombre}</h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-tight">{r.descripcion}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-cyan-500/10 flex items-center justify-between text-[10px]">
                    <span className="text-cyan-400 font-bold">Configurar matriz →</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* FICHA DEL ROL SELECCIONADO (Estilo RolFicha.tsx de GT) */}
          <div className="bg-[#07142e] border border-cyan-500/25 rounded-2xl p-5 shadow-2xl space-y-5">
            {/* Cabecera de la Ficha */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cyan-500/20 pb-4">
              <div className="flex items-center space-x-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md"
                  style={{ backgroundColor: rolActual.color }}
                >
                  {rolActual.nombre.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-black text-white">{rolActual.nombre}</h2>
                    {rolActual.esSistema && (
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-blue-500/20 text-cyan-300 border border-blue-500/30">
                        Rol Base de Sistema
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{rolActual.descripcion}</p>
                </div>
              </div>

              {/* Indicador de Autoguardado al estilo GT */}
              <div className="flex items-center space-x-2 text-xs font-mono">
                {autoEstado === 'guardado' ? (
                  <span className="flex items-center space-x-1.5 text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Guardado automáticamente</span>
                  </span>
                ) : (
                  <span className="text-slate-400 flex items-center space-x-1.5 bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                    <span>💾 Los cambios se guardan al hacer clic</span>
                  </span>
                )}
              </div>
            </div>

            {/* Subpestañas del Rol (Módulos · Teléfono Móvil · Depósitos de Inventario) */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setTemaFicha('modulos')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                  temaFicha === 'modulos'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-[#050f24] text-slate-400 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Módulos del Sistema</span>
              </button>

              <button
                onClick={() => setTemaFicha('telefono')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                  temaFicha === 'telefono'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-[#050f24] text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Vistas Teléfono Móvil</span>
              </button>

              <button
                onClick={() => setTemaFicha('depositos')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                  temaFicha === 'depositos'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-[#050f24] text-slate-400 hover:text-white'
                }`}
              >
                <Warehouse className="w-3.5 h-3.5" />
                <span>Almacenes & Depósitos</span>
              </button>
            </div>

            {/* CONTENIDO 1: Matriz de Módulos agrupados por Proceso */}
            {temaFicha === 'modulos' && (
              <div className="space-y-4">
                {gruposActuales.map((grupo) => {
                  const estaAbierto = gruposAbiertos.has(grupo.key);
                  return (
                    <div 
                      key={grupo.key} 
                      className="bg-[#050f24] border border-cyan-500/20 rounded-2xl overflow-hidden shadow-lg transition-all"
                    >
                      {/* Cabecera de Acordeón de Proceso */}
                      <div 
                        onClick={() => alternarGrupo(grupo.key)}
                        className="p-4 bg-[#081836] flex items-center justify-between cursor-pointer hover:bg-[#0a1e45] transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: grupo.color }} />
                          <div>
                            <h3 className="font-extrabold text-sm text-white">{grupo.titulo}</h3>
                            <p className="text-[11px] text-slate-400">{grupo.descripcion}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 text-slate-400">
                          <span className="text-xs font-bold font-mono">{grupo.modulos.length} módulos</span>
                          {estaAbierto ? <ChevronUp className="w-4 h-4 text-cyan-400" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>

                      {/* Tabla de Permisos del Grupo */}
                      {estaAbierto && (
                        <div className="overflow-x-auto">
                          <table className="min-w-[760px] w-full text-left text-xs">
                            <thead className="bg-[#040c1d] text-slate-400 font-extrabold uppercase border-b border-cyan-500/20 tracking-wider">
                              <tr>
                                <th className="py-2.5 px-4 w-2/5">Módulo Funcional</th>
                                <th className="py-2.5 px-2 text-center">Ver</th>
                                <th className="py-2.5 px-2 text-center">Crear</th>
                                <th className="py-2.5 px-2 text-center">Editar</th>
                                <th className="py-2.5 px-2 text-center">Anular</th>
                                <th className="py-2.5 px-2 text-center">Exportar</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-cyan-500/10 text-slate-300">
                              {grupo.modulos.map((mod) => (
                                <tr key={mod.key} className="hover:bg-[#0c1f47]/40 transition-colors">
                                  <td className="py-3 px-4">
                                    <span className="font-bold text-white block">{mod.nombre}</span>
                                    <span className="text-[11px] text-slate-400">{mod.descripcion}</span>
                                  </td>
                                  {(['ver', 'crear', 'editar', 'anular', 'exportar'] as const).map(col => {
                                    const activo = mod[col];
                                    return (
                                      <td key={col} className="py-3 px-2 text-center">
                                        <button
                                          disabled={busy || rolActual.esSistema}
                                          onClick={() => void guardarAcceso(mod.key, col, !activo)}
                                          className={`w-7 h-7 rounded-lg transition-all inline-flex items-center justify-center ${
                                            activo 
                                              ? 'bg-cyan-500 text-white shadow-[0_0_10px_rgba(0,210,255,0.4)]' 
                                              : 'bg-slate-800 text-slate-600 hover:text-slate-400 hover:bg-slate-700'
                                          }`}
                                          title={`Permiso de ${col.toUpperCase()} en ${mod.nombre}`}
                                        >
                                          {activo ? <Check className="w-4 h-4 stroke-[3]" /> : <X className="w-3.5 h-3.5" />}
                                        </button>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* CONTENIDO 2: Vistas de Teléfono Móvil */}
            {temaFicha === 'telefono' && (
              <div className="p-4 bg-[#050f24] rounded-2xl border border-cyan-500/20 text-xs space-y-4">
                <div className="flex items-center space-x-2 text-cyan-400 font-bold">
                  <Smartphone className="w-4 h-4" />
                  <span>Configuración de Vistas Móviles Optimizadas</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Permite a los usuarios de este rol acceder a las interfaces táctiles rápidas desde teléfonos celulares sin ver menús pesados:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {[
                    { id: 'pos_movil', titulo: 'POS Móvil / Cobranza Rápida', desc: 'Emisión de tickets térmicos desde smartphone' },
                    { id: 'almacen_movil', titulo: 'Toma Física de Inventario', desc: 'Conteo y escaneo de códigos de barra en patio' },
                    { id: 'despacho_movil', titulo: 'Despacho y Control de Guías', desc: 'Firma digital de entrega y notas de remisión' },
                    { id: 'alertas_movil', titulo: 'Avisos Push y Notificaciones', desc: 'Alertas inmediatas de cobranzas y transferencias' },
                  ].map((v) => (
                    <div key={v.id} className="p-3.5 bg-[#081836] border border-cyan-500/20 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white block">{v.titulo}</span>
                        <span className="text-[11px] text-slate-400">{v.desc}</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={rolActual.esSistema || acceso.telefono?.[v.id] === true}
                        disabled={busy || rolActual.esSistema}
                        onChange={event => void guardarAcceso('telefono', v.id, event.target.checked)}
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30" 
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CONTENIDO 3: Permisos por Almacenes */}
            {temaFicha === 'depositos' && (
              <div className="p-4 bg-[#050f24] rounded-2xl border border-cyan-500/20 text-xs space-y-4">
                <div className="flex items-center space-x-2 text-cyan-400 font-bold">
                  <Warehouse className="w-4 h-4" />
                  <span>Acceso Específico por Almacén / Depósito</span>
                </div>
                <div className="space-y-2 pt-1">
                  {almacenes.map((alm) => (
                    <div key={alm.id} className="p-3 bg-[#081836] border border-cyan-500/20 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-mono text-cyan-400 font-bold mr-2">[{alm.codigo}]</span>
                        <span className="font-bold text-white">{alm.nombre}</span>
                      </div>
                      <select 
                        value={rolActual.esSistema ? 'TOTAL' : String(acceso.almacenes?.[alm.id] || 'DENEGADO')}
                        disabled={busy || rolActual.esSistema}
                        onChange={event => void guardarAcceso('almacenes', alm.id, event.target.value)}
                        className="bg-[#040d1e] border border-cyan-500/30 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                      >
                        <option value="TOTAL">Acceso Total (Kardex + Movimientos)</option>
                        <option value="LECTURA">Solo Consulta de Stock</option>
                        <option value="DENEGADO">Sin Acceso</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA 2: DIRECTORIO DE USUARIOS (ESTILO GT) */}
      {activeTab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#07142e] p-3 rounded-2xl border border-cyan-500/20">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por usuario, nombre o usuario..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <button
              onClick={() => abrirUsuario(null)}
              className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-[0_0_15px_rgba(2,95,245,0.4)] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Usuario</span>
            </button>
          </div>

          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showArchived} onChange={event => setShowArchived(event.target.checked)} /> Mostrar archivados</label>
          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl overflow-x-auto shadow-2xl">
            <table className="min-w-[760px] w-full text-left text-xs">
              <thead className="bg-[#050f24] text-slate-300 font-extrabold uppercase border-b border-cyan-500/20 tracking-wider">
                <tr>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Nombre Completo</th>
                  <th className="py-3 px-4">Rol Asignado</th>
                  <th className="py-3 px-4">Departamento</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10 text-slate-300">
                {usuarios.filter(user => Boolean(user.archivado_en) === showArchived &&
                  [user.usuario, user.nombre_completo, user.departamento].some(value => value?.toLowerCase().includes(searchTerm.trim().toLowerCase()))
                ).map((usr) => (
                  <tr key={usr.id} className="hover:bg-[#0c1f47]/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">{usr.usuario}</td>
                    <td className="py-3 px-4 font-bold text-white">{usr.nombre_completo}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-cyan-300 border border-blue-500/30">
                        {usr.roles?.nombre ?? 'Sin rol'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">{usr.departamento || '—'}</td>
                    <td className="py-3 px-4">
                      {usr.activo ? (
                        <span className="inline-flex items-center space-x-1 text-emerald-400 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                          <span>Activo</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-rose-400 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                          <span>Inactivo</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {usr.roles?.clave !== 'admin' && <div className="flex flex-wrap justify-center gap-2 text-cyan-300">
                        {!usr.archivado_en && <>
                          <button disabled={busy} onClick={() => abrirUsuario(usr)}>Editar</button>
                          <button disabled={busy} onClick={() => void ejecutar('resetPassword', { id: usr.id })}>Resetear clave</button>
                          <button disabled={busy} onClick={() => void ejecutar('userStatus', { id: usr.id, state: usr.activo ? 'disable' : 'enable' })}>{usr.activo ? 'Deshabilitar' : 'Habilitar'}</button>
                        </>}
                        <button disabled={busy} onClick={() => {
                          if (usr.archivado_en || window.confirm('¿Archivar esta cuenta?')) {
                            void ejecutar('userStatus', { id: usr.id, state: usr.archivado_en ? 'restore' : 'archive' });
                          }
                        }}>{usr.archivado_en ? 'Restaurar' : 'Archivar'}</button>
                      </div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Crear Usuario */}
      {modalNuevoUsuario && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#071329] border border-cyan-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-slate-100">
            <button
              onClick={() => setModalNuevoUsuario(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-black text-white mb-4">{editUser ? "Editar usuario" : "Nuevo usuario"}</h3>

            {error && <p role="alert" className="mb-3 rounded-lg bg-rose-950 p-2 text-sm text-rose-200">{error}</p>}
            <form onSubmit={handleCrearUsuario} className="space-y-3.5 text-xs">
              <label className="block">Departamento <input className="block w-full rounded-lg bg-[#040d1e] p-2" value={nuevoDepartamento} onChange={event => setNuevoDepartamento(event.target.value)} /></label>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre de usuario</label>
                <input
                  type="text" minLength={3} maxLength={40} autoCapitalize="none"
                  required
                  placeholder="ejemplo.usuario"
                  value={nuevoUsername}
                  onChange={(e) => setNuevoUsername(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono lowercase focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Pedro José Pérez"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Rol Asignado</label>
                <select
                  value={nuevoRol}
                  onChange={(e) => setNuevoRol(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none font-bold text-cyan-300"
                >
                  {roles.filter(r => !r.esSistema).map(r => (
                    <option key={r.key} value={r.id}>{r.nombre}</option>
                  ))}
                </select>
              </div>

              {!editUser && <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-slate-300 text-[11px]">
                ℹ️ La contraseña provisional será <span className="font-mono font-bold text-white">generada automáticamente</span>. El sistema solicitará el cambio al iniciar sesión.
              </div>}

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-cyan-500/20">
                <button
                  type="button"
                  onClick={() => setModalNuevoUsuario(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit" disabled={busy}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold"
                >
                  {editUser ? "Guardar cambios" : "Crear usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
