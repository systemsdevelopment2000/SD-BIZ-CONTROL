import React, { useState } from 'react';
import { 
  Users, 
  UserCheck, 
  Clock, 
  DollarSign, 
  Plus, 
  Search, 
  Filter, 
  RefreshCw, 
  MoreVertical, 
  Eye, 
  Edit2, 
  Trash2,
  Building,
  User,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { Cliente, Empresa } from '../../types';

interface ClientsScreenProps {
  empresa: Empresa;
}

export const ClientsScreen: React.FC<ClientsScreenProps> = ({ empresa }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('TODOS');
  const [selectedCategory, setSelectedCategory] = useState('TODAS');

  const demoClients = [
    {
      id: '001',
      tipo: 'JURIDICA',
      nombre: 'Inversiones Orinoco, C.A.',
      empresa: 'Inversiones Orinoco, C.A.',
      telefono: '(0414) 765-4321',
      correo: 'compras@orinoco.com',
      estado: 'Activo'
    },
    {
      id: '002',
      tipo: 'NATURAL',
      nombre: 'María Fernanda Rojas',
      empresa: 'Distribuidora Rojas, C.A.',
      telefono: '(0424) 332-1188',
      correo: 'm.rojas@disrojas.com',
      estado: 'Activo'
    },
    {
      id: '003',
      tipo: 'JURIDICA',
      nombre: 'Comercial Delta, C.A.',
      empresa: 'Comercial Delta, C.A.',
      telefono: '(0212) 555-7845',
      correo: 'ventas@deltaca.com',
      estado: 'Activo'
    },
    {
      id: '004',
      tipo: 'NATURAL',
      nombre: 'Carlos Alberto Méndez',
      empresa: 'Servicios AMG, C.A.',
      telefono: '(0412) 998-2211',
      correo: 'c.mendez@amg.com',
      estado: 'Activo'
    },
    {
      id: '005',
      tipo: 'JURIDICA',
      nombre: 'Tecnología Global, C.A.',
      empresa: 'Tecnología Global, C.A.',
      telefono: '(0212) 334-9900',
      correo: 'contacto@tecnologiaglobal.com',
      estado: 'En Revisión'
    },
    {
      id: '006',
      tipo: 'JURIDICA',
      nombre: 'Suministros Andinos, C.A.',
      empresa: 'Suministros Andinos, C.A.',
      telefono: '(0416) 447-7733',
      correo: 'admin@andinos.com',
      estado: 'Inactivo'
    }
  ];

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto font-sans">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Clientes</span>
      </div>

      {/* Header Banner Fiel a Imagen 1 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Clientes
            </h1>
            <p className="text-xs text-slate-400">
              Gestión de clientes, datos comerciales y estado de cuenta.
            </p>
          </div>
        </div>

        <button
          onClick={() => alert('Formulario de registro de nuevo cliente con RIF y condición fiscal.')}
          className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-xs rounded-xl shadow-[0_0_20px_rgba(2,95,245,0.4)] transition-all flex items-center space-x-2 self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Agregar Cliente</span>
        </button>
      </div>

      {/* 4 Tarjetas de Estadísticas Fieles a Imagen 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Clientes */}
        <div className="bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block">Total de Clientes</span>
            <span className="text-2xl font-black text-cyan-400 mt-1 block">248</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Clientes Activos */}
        <div className="bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block">Clientes Activos</span>
            <span className="text-2xl font-black text-emerald-400 mt-1 block">232</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Clientes Inactivos */}
        <div className="bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block">Clientes Inactivos</span>
            <span className="text-2xl font-black text-slate-300 mt-1 block">16</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-500/10 border border-slate-500/30 text-slate-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Límite de Crédito Total */}
        <div className="bg-[#071329] p-5 rounded-2xl border border-cyan-500/20 shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 block">Límite de Crédito Total</span>
            <span className="text-xl font-black text-white mt-1 block font-mono">USD 485,000.00</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="bg-[#071329] p-4 rounded-2xl border border-cyan-500/20 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre, empresa, RIF, correo o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-[#0d1c38] rounded-xl text-xs border border-cyan-500/30 text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <select 
            aria-label="Filtrar por Estado de Cliente"
            className="bg-[#0d1c38] border border-cyan-500/30 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none cursor-pointer"
          >
            <option>Todos los Estados</option>
            <option>Activo</option>
            <option>En Revisión</option>
            <option>Inactivo</option>
          </select>

          <select 
            aria-label="Filtrar por Categoría de Cliente"
            className="bg-[#0d1c38] border border-cyan-500/30 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none cursor-pointer"
          >
            <option>Todas las Categorías</option>
            <option>Mayoristas</option>
            <option>Corporativos</option>
            <option>Minoristas</option>
          </select>

          <button className="p-2.5 rounded-xl bg-[#0d1c38] border border-cyan-500/30 text-slate-300 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button className="p-2.5 rounded-xl bg-[#0d1c38] border border-cyan-500/30 text-slate-300 hover:text-white">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabla de Clientes Fiel a Imagen 1 */}
      <div className="bg-[#071329] rounded-2xl border border-cyan-500/20 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b1a38] text-white uppercase font-extrabold tracking-wider border-b border-cyan-500/20">
              <tr>
                <th className="py-3.5 px-4 text-center">#</th>
                <th className="py-3.5 px-4">Nombre / Razón Social</th>
                <th className="py-3.5 px-4">Empresa</th>
                <th className="py-3.5 px-4">Teléfono</th>
                <th className="py-3.5 px-4">Correo</th>
                <th className="py-3.5 px-4 text-center">Estado</th>
                <th className="py-3.5 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10 text-slate-300 font-medium">
              {demoClients.map((c) => (
                <tr key={c.id} className="hover:bg-[#0c1c3f]/50 transition-colors">
                  <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                    {c.id}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-white flex items-center space-x-2">
                    {c.tipo === 'JURIDICA' ? (
                      <Building className="w-4 h-4 text-cyan-400 shrink-0" />
                    ) : (
                      <User className="w-4 h-4 text-blue-400 shrink-0" />
                    )}
                    <span>{c.nombre}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    {c.empresa}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-300">
                    {c.telefono}
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    {c.correo}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      c.estado === 'Activo'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : c.estado === 'En Revisión'
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        c.estado === 'Activo' ? 'bg-emerald-400' : c.estado === 'En Revisión' ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                      <span>{c.estado}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button className="p-1 rounded text-cyan-400 hover:text-white hover:bg-cyan-500/20 transition-colors" title="Ver Detalles">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1 rounded text-blue-400 hover:text-white hover:bg-blue-500/20 transition-colors" title="Editar">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1 rounded text-rose-400 hover:text-white hover:bg-rose-500/20 transition-colors" title="Eliminar">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginación Fiel a Imagen 1 */}
        <div className="p-4 border-t border-cyan-500/20 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
          <span>Mostrando 1 a 6 de 248 registros</span>
          <div className="flex items-center space-x-1 font-bold">
            <button className="px-2.5 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-400">«</button>
            <button className="px-3 py-1 rounded-lg bg-blue-600 text-white shadow-md">1</button>
            <button className="px-3 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-300">2</button>
            <button className="px-3 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-300">3</button>
            <button className="px-3 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-300">4</button>
            <button className="px-3 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-300">5</button>
            <span className="px-2">...</span>
            <button className="px-3 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-300">42</button>
            <button className="px-2.5 py-1 rounded-lg bg-[#0d1c38] hover:bg-[#112345] text-slate-400">»</button>
          </div>
        </div>
      </div>
    </div>
  );
};
