import React, { useState } from 'react';
import { 
  Users, 
  ShieldCheck, 
  KeyRound, 
  Plus, 
  Search, 
  Filter, 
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
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Empresa } from '../../types';

interface UsersAndRolesScreenProps {
  empresa: Empresa;
}

interface UsuarioItem {
  id: string;
  username: string;
  nombreCompleto: string;
  email: string;
  rol: string;
  activo: boolean;
  ultimoAcceso: string;
}

interface RolPermiso {
  modulo: string;
  ver: boolean;
  crear: boolean;
  editar: boolean;
  anular: boolean;
  exportar: boolean;
}

export const UsersAndRolesScreen: React.FC<UsersAndRolesScreenProps> = ({ empresa }) => {
  const [activeSubTab, setActiveSubTab] = useState<'usuarios' | 'roles'>('usuarios');
  const [searchTerm, setSearchTerm] = useState('');

  // Lista de Usuarios Demo
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([
    {
      id: 'usr-1',
      username: 'administrador',
      nombreCompleto: 'Juan Dávila',
      email: 'admin@sdbizcontrol.com',
      rol: 'Superadministrador',
      activo: true,
      ultimoAcceso: 'En línea ahora'
    },
    {
      id: 'usr-2',
      username: 'carlos.mendoza',
      nombreCompleto: 'Carlos Alberto Mendoza',
      email: 'c.mendoza@sdbizcontrol.com',
      rol: 'Administrador de Finanzas',
      activo: true,
      ultimoAcceso: 'Hoy 14:32'
    },
    {
      id: 'usr-3',
      username: 'maria.rojas',
      nombreCompleto: 'María Fernanda Rojas',
      email: 'm.rojas@sdbizcontrol.com',
      rol: 'Cajero / Facturación',
      activo: true,
      ultimoAcceso: 'Hoy 11:15'
    },
    {
      id: 'usr-4',
      username: 'pedro.almacen',
      nombreCompleto: 'Pedro José Castillo',
      email: 'p.castillo@sdbizcontrol.com',
      rol: 'Jefe de Inventario',
      activo: true,
      ultimoAcceso: 'Ayer 17:40'
    },
    {
      id: 'usr-5',
      username: 'ana.contable',
      nombreCompleto: 'Ana Cecilia Romero',
      email: 'a.romero@sdbizcontrol.com',
      rol: 'Auditor Fiscal / Contador',
      activo: false,
      ultimoAcceso: '25/11/2026'
    }
  ]);

  // Roles seleccionados
  const [selectedRol, setSelectedRol] = useState<string>('Superadministrador');

  // Matriz de permisos
  const [permisosMatriz, setPermisosMatriz] = useState<Record<string, RolPermiso[]>>({
    Superadministrador: [
      { modulo: 'Dashboard Gerencial', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Ventas y Facturación Fiscal', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Compras y Proveedores', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Inventario y Kardex', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Tesoreria y Finanzas', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Contabilidad VEN-NIF', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Impuestos SENIAT', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Reportes y Analítica', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Usuarios y Seguridad', ver: true, crear: true, editar: true, anular: true, exportar: true },
    ],
    'Cajero / Facturación': [
      { modulo: 'Dashboard Gerencial', ver: true, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Ventas y Facturación Fiscal', ver: true, crear: true, editar: false, anular: false, exportar: true },
      { modulo: 'Compras y Proveedores', ver: false, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Inventario y Kardex', ver: true, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Tesoreria y Finanzas', ver: false, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Contabilidad VEN-NIF', ver: false, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Impuestos SENIAT', ver: false, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Reportes y Analítica', ver: false, crear: false, editar: false, anular: false, exportar: false },
      { modulo: 'Usuarios y Seguridad', ver: false, crear: false, editar: false, anular: false, exportar: false },
    ],
    'Auditor Fiscal / Contador': [
      { modulo: 'Dashboard Gerencial', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Ventas y Facturación Fiscal', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Compras y Proveedores', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Inventario y Kardex', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Tesoreria y Finanzas', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Contabilidad VEN-NIF', ver: true, crear: true, editar: true, anular: true, exportar: true },
      { modulo: 'Impuestos SENIAT', ver: true, crear: true, editar: true, anular: false, exportar: true },
      { modulo: 'Reportes y Analítica', ver: true, crear: false, editar: false, anular: false, exportar: true },
      { modulo: 'Usuarios y Seguridad', ver: false, crear: false, editar: false, anular: false, exportar: false },
    ]
  });

  // Modal nuevo usuario
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nuevoUsername, setNuevoUsername] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [nuevoRol, setNuevoRol] = useState('Cajero / Facturación');
  const [nuevaPassword, setNuevaPassword] = useState('123456');

  const handleCrearUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoUsername || !nuevoNombre) return;

    const nuevo: UsuarioItem = {
      id: `usr-${Date.now()}`,
      username: nuevoUsername.trim().toLowerCase(),
      nombreCompleto: nuevoNombre.trim(),
      email: nuevoEmail.trim() || `${nuevoUsername.trim()}@empresa.com`,
      rol: nuevoRol,
      activo: true,
      ultimoAcceso: 'Nunca'
    };

    setUsuarios([...usuarios, nuevo]);
    setNuevoUsername('');
    setNuevoNombre('');
    setNuevoEmail('');
    setIsModalOpen(false);
    alert(`Usuario ${nuevo.username} creado exitosamente con clave temporal: ${nuevaPassword}`);
  };

  const toggleActivo = (id: string) => {
    setUsuarios(usuarios.map(u => u.id === id ? { ...u, activo: !u.activo } : u));
  };

  const restablecerClave = (username: string) => {
    alert(`Contraseña de @${username} restablecida a "123456". En su próximo inicio de sesión el sistema le exigirá cambiarla.`);
  };

  const filteredUsuarios = usuarios.filter(u => 
    u.nombreCompleto.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.rol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto font-sans text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Seguridad & Usuarios</span>
      </div>

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(2,95,245,0.4)]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Usuarios, Roles y Permisos</h1>
            <p className="text-xs text-slate-400">
              Control de acceso basado en roles (RBAC) y auditoría de seguridad
            </p>
          </div>
        </div>

        {/* Tabs de Selección */}
        <div className="flex items-center space-x-2 bg-[#0a1733] p-1 rounded-xl border border-cyan-500/30">
          <button
            onClick={() => setActiveSubTab('usuarios')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center space-x-2 ${
              activeSubTab === 'usuarios'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Directorio de Usuarios</span>
          </button>
          <button
            onClick={() => setActiveSubTab('roles')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center space-x-2 ${
              activeSubTab === 'roles'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Matriz de Permisos</span>
          </button>
        </div>
      </div>

      {/* Subtab: Directorio de Usuarios */}
      {activeSubTab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#07142e] p-3 rounded-2xl border border-cyan-500/20">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por usuario, nombre o rol..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-[0_0_15px_rgba(2,95,245,0.4)] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Usuario</span>
            </button>
          </div>

          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#050f24] text-slate-300 font-extrabold uppercase border-b border-cyan-500/20 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Usuario</th>
                    <th className="py-3 px-4">Nombre Completo</th>
                    <th className="py-3 px-4">Rol Asignado</th>
                    <th className="py-3 px-4">Último Acceso</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-500/10 text-slate-300">
                  {filteredUsuarios.map((usr) => (
                    <tr key={usr.id} className="hover:bg-[#0c1f47]/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-cyan-400">@{usr.username}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-white">{usr.nombreCompleto}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-cyan-300 border border-blue-500/30">
                          {usr.rol}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">{usr.ultimoAcceso}</td>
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
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => restablecerClave(usr.username)}
                            className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                            title="Restablecer Contraseña (123456)"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleActivo(usr.id)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              usr.activo 
                                ? 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20' 
                                : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                            }`}
                            title={usr.activo ? 'Desactivar acceso' : 'Activar acceso'}
                          >
                            {usr.activo ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Subtab: Matriz de Permisos */}
      {activeSubTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex items-center space-x-3 bg-[#07142e] p-3 rounded-2xl border border-cyan-500/20">
            <span className="text-xs font-bold text-slate-300">Seleccionar Rol para Configurar:</span>
            <select
              value={selectedRol}
              onChange={(e) => setSelectedRol(e.target.value)}
              className="bg-[#040d1e] border border-cyan-500/30 rounded-xl px-4 py-2 text-xs font-extrabold text-cyan-300 focus:outline-none"
            >
              <option value="Superadministrador">Superadministrador (Total)</option>
              <option value="Cajero / Facturación">Cajero / Facturación</option>
              <option value="Auditor Fiscal / Contador">Auditor Fiscal / Contador</option>
            </select>
          </div>

          <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl overflow-hidden shadow-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#050f24] text-slate-300 font-extrabold uppercase border-b border-cyan-500/20 tracking-wider">
                <tr>
                  <th className="py-3 px-4">Módulo del ERP</th>
                  <th className="py-3 px-4 text-center">Ver</th>
                  <th className="py-3 px-4 text-center">Crear</th>
                  <th className="py-3 px-4 text-center">Editar</th>
                  <th className="py-3 px-4 text-center">Anular</th>
                  <th className="py-3 px-4 text-center">Exportar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10 text-slate-300">
                {(permisosMatriz[selectedRol] || permisosMatriz['Superadministrador']).map((permiso, idx) => (
                  <tr key={idx} className="hover:bg-[#0c1f47]/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">{permiso.modulo}</td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={permiso.ver}
                        readOnly
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={permiso.crear}
                        readOnly
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={permiso.editar}
                        readOnly
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={permiso.anular}
                        readOnly
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={permiso.exportar}
                        readOnly
                        className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Usuario */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#071329] border border-cyan-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-slate-100">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Nuevo Usuario</h3>
                <p className="text-xs text-slate-400">Crear credenciales de acceso al sistema</p>
              </div>
            </div>

            <form onSubmit={handleCrearUsuario} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre de Usuario (Login) *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. juan.perez"
                  value={nuevoUsername}
                  onChange={(e) => setNuevoUsername(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono lowercase focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Juan Carlos Pérez"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  placeholder="ej. jperez@empresa.com"
                  value={nuevoEmail}
                  onChange={(e) => setNuevoEmail(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Rol en el Sistema</label>
                <select
                  value={nuevoRol}
                  onChange={(e) => setNuevoRol(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none font-bold text-cyan-300"
                >
                  <option value="Superadministrador">Superadministrador</option>
                  <option value="Administrador de Finanzas">Administrador de Finanzas</option>
                  <option value="Cajero / Facturación">Cajero / Facturación</option>
                  <option value="Jefe de Inventario">Jefe de Inventario</option>
                  <option value="Auditor Fiscal / Contador">Auditor Fiscal / Contador</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-slate-300 text-[11px] leading-relaxed">
                ℹ️ La contraseña provisional será <span className="font-mono font-bold text-white">123456</span>. El sistema exigirá al usuario actualizarla en su primer inicio de sesión.
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-cyan-500/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold shadow-[0_0_15px_rgba(2,95,245,0.4)] hover:from-blue-500 hover:to-cyan-400"
                >
                  Crear Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
