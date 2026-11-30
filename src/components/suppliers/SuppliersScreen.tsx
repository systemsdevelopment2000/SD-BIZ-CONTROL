import React, { useState } from 'react';
import { 
  Building2, 
  Truck, 
  Clock, 
  DollarSign, 
  Plus, 
  Search, 
  Filter, 
  RefreshCw, 
  Eye, 
  Edit2, 
  Trash2,
  FileText,
  Percent,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { Empresa, Proveedor, TasaBCV } from '../../types';

interface SuppliersScreenProps {
  empresa: Empresa;
  proveedores: Proveedor[];
  tasaBCV: TasaBCV;
  onCrearProveedor?: (proveedor: Proveedor) => void;
}

export const SuppliersScreen: React.FC<SuppliersScreenProps> = ({ 
  empresa, 
  proveedores: proveedoresIniciales,
  tasaBCV,
  onCrearProveedor
}) => {
  const [proveedores, setProveedores] = useState<Proveedor[]>(proveedoresIniciales);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('TODOS');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Formulario nuevo proveedor
  const [nuevoRif, setNuevoRif] = useState('');
  const [nuevaRazonSocial, setNuevaRazonSocial] = useState('');
  const [nuevoTelefono, setNuevoTelefono] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [nuevaDireccion, setNuevaDireccion] = useState('');
  const [esEspecial, setEsEspecial] = useState(true);
  const [diasCredito, setDiasCredito] = useState(15);
  const [datosBancarios, setDatosBancarios] = useState('Banesco - Cta Cte: 0134-XXXX-XXXX-XXXX');

  const filteredProveedores = proveedores.filter(p => {
    const matchesSearch = 
      p.razonSocial.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.rif.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const totalProveedores = proveedores.length;
  const saldoPendienteTotalUSD = proveedores.reduce((acc, p) => acc + (p.saldoPendienteUSD || 0), 0);

  const handleSubmitNuevo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoRif || !nuevaRazonSocial) {
      alert('Por favor complete RIF y Razón Social.');
      return;
    }

    const nuevo: Proveedor = {
      id: `prov-${Date.now()}`,
      empresaId: empresa.id,
      codigo: `PRV-${String(proveedores.length + 1).padStart(3, '0')}`,
      rif: nuevoRif.toUpperCase().trim(),
      razonSocial: nuevaRazonSocial.trim(),
      direccionFiscal: nuevaDireccion.trim() || 'Venezuela',
      telefono: nuevoTelefono.trim() || '(0212) 000-0000',
      email: nuevoEmail.trim() || 'contacto@proveedor.com',
      condicionTributaria: esEspecial ? 'SUJETO_PASIVO_ESPECIAL' : 'CONTRIBUYENTE_ORDINARIO',
      esSujetoPasivoEspecial: esEspecial,
      diasCredito: Number(diasCredito) || 15,
      datosBancarios: datosBancarios.trim(),
      saldoPendienteUSD: 0
    };

    const actualizados = [nuevo, ...proveedores];
    setProveedores(actualizados);
    if (onCrearProveedor) onCrearProveedor(nuevo);

    // Reset y cerrar
    setNuevoRif('');
    setNuevaRazonSocial('');
    setNuevoTelefono('');
    setNuevoEmail('');
    setNuevaDireccion('');
    setIsModalOpen(false);
  };

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto font-sans text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
        <span className="hover:text-cyan-400 cursor-pointer">Inicio</span>
        <span>›</span>
        <span className="text-cyan-400">Proveedores</span>
      </div>

      {/* Header Banner Fiel a la maqueta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(2,95,245,0.4)]">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Proveedores</h1>
            <p className="text-xs text-slate-400">
              Gestión de proveedores comerciales, cuentas por pagar y retenciones SENIAT.
            </p>
          </div>
        </div>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-[0_0_15px_rgba(2,95,245,0.4)] transition-all transform active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar Proveedor</span>
        </button>
      </div>

      {/* 4 Tarjetas de Estadísticas Fieles a la Maqueta */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Proveedores */}
        <div className="bg-[#0b1938]/80 backdrop-blur-md border border-cyan-500/25 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Total de Proveedores
            </span>
            <span className="text-2xl font-black text-white">{totalProveedores}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-cyan-400 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        {/* Proveedores Activos */}
        <div className="bg-[#0b1938]/80 backdrop-blur-md border border-cyan-500/25 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Proveedores Activos
            </span>
            <span className="text-2xl font-black text-emerald-400">{totalProveedores}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Agentes Especiales SENIAT */}
        <div className="bg-[#0b1938]/80 backdrop-blur-md border border-cyan-500/25 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Sujetos Pasivos Esp.
            </span>
            <span className="text-2xl font-black text-cyan-300">
              {proveedores.filter(p => p.esSujetoPasivoEspecial).length}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        {/* Cuentas por Pagar Total */}
        <div className="bg-[#0b1938]/80 backdrop-blur-md border border-cyan-500/25 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Cuentas por Pagar Total
            </span>
            <span className="text-xl font-black text-white font-mono">
              USD {saldoPendienteTotalUSD.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl p-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-md">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por Razón Social, RIF o correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 focus:outline-none"
          >
            <option value="TODOS">Todos los Estados</option>
            <option value="ACTIVO">Activos</option>
            <option value="ESPECIAL">Sujetos Pasivos Especiales</option>
          </select>

          <button
            onClick={() => setSearchTerm('')}
            className="p-2 rounded-xl bg-[#0b1938] border border-cyan-500/30 text-slate-300 hover:text-white hover:bg-cyan-500/20 transition-colors"
            title="Refrescar lista"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabla de Proveedores */}
      <div className="bg-[#07142e] border border-cyan-500/20 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#050f24] text-slate-300 font-extrabold uppercase border-b border-cyan-500/20 tracking-wider">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">RIF / Razón Social</th>
                <th className="py-3 px-4">Teléfono</th>
                <th className="py-3 px-4">Correo</th>
                <th className="py-3 px-4">Condición Fiscal</th>
                <th className="py-3 px-4">Días Crédito</th>
                <th className="py-3 px-4 text-right">Saldo CxP (USD)</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10 text-slate-300">
              {filteredProveedores.map((prov, index) => (
                <tr key={prov.id} className="hover:bg-[#0c1f47]/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-slate-400 font-bold">
                    {String(index + 1).padStart(3, '0')}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-white block">{prov.razonSocial}</span>
                        <span className="text-[11px] font-mono text-cyan-400">{prov.rif}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">{prov.telefono}</td>
                  <td className="py-3 px-4 text-slate-300">{prov.email}</td>
                  <td className="py-3 px-4">
                    {prov.esSujetoPasivoEspecial ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                        <span>Contribuyente Especial</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-500/15 text-slate-300 border border-slate-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Ordinario</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-white">
                    {prov.diasCredito} días
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                    USD {(prov.saldoPendienteUSD || 0).toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center space-x-2">
                      <button 
                        onClick={() => alert(`Proveedor: ${prov.razonSocial}\nRIF: ${prov.rif}\nDatos Bancarios: ${prov.datosBancarios}`)}
                        className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/25 transition-colors"
                        title="Ver Ficha"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => alert(`Editar ${prov.razonSocial}`)}
                        className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/25 transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer de Paginación */}
        <div className="p-3 bg-[#050f24] border-t border-cyan-500/20 flex items-center justify-between text-xs text-slate-400">
          <span>Mostrando 1 a {filteredProveedores.length} de {proveedores.length} registros</span>
          <div className="flex items-center space-x-1">
            <button className="px-2.5 py-1 rounded bg-[#0b1938] text-white font-bold border border-cyan-500/30">1</button>
          </div>
        </div>
      </div>

      {/* Modal Agregar Proveedor */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#071329] border border-cyan-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative text-slate-100">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Nuevo Proveedor</h3>
                <p className="text-xs text-slate-400">Registrar proveedor para compras y retenciones SENIAT</p>
              </div>
            </div>

            <form onSubmit={handleSubmitNuevo} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">RIF Fiscal *</label>
                  <input
                    type="text"
                    required
                    placeholder="J-12345678-9"
                    value={nuevoRif}
                    onChange={(e) => setNuevoRif(e.target.value)}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono uppercase focus:border-cyan-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Días de Crédito</label>
                  <input
                    type="number"
                    value={diasCredito}
                    onChange={(e) => setDiasCredito(Number(e.target.value))}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Razón Social *</label>
                <input
                  type="text"
                  required
                  placeholder="Distribuidora de Alimentos, C.A."
                  value={nuevaRazonSocial}
                  onChange={(e) => setNuevaRazonSocial(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Teléfono</label>
                  <input
                    type="text"
                    placeholder="(0212) 555-1234"
                    value={nuevoTelefono}
                    onChange={(e) => setNuevoTelefono(e.target.value)}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    placeholder="contacto@empresa.com"
                    value={nuevoEmail}
                    onChange={(e) => setNuevoEmail(e.target.value)}
                    className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Dirección Fiscal</label>
                <input
                  type="text"
                  placeholder="Av. Principal, Edificio Empresarial, Piso 3"
                  value={nuevaDireccion}
                  onChange={(e) => setNuevaDireccion(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Datos Bancarios para Pago</label>
                <input
                  type="text"
                  value={datosBancarios}
                  onChange={(e) => setDatosBancarios(e.target.value)}
                  className="w-full bg-[#040d1e] border border-cyan-500/30 rounded-xl px-3 py-2 text-white font-mono focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="esEspecial"
                  checked={esEspecial}
                  onChange={(e) => setEsEspecial(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 bg-[#040d1e] border-cyan-500/30"
                />
                <label htmlFor="esEspecial" className="text-slate-300 font-semibold cursor-pointer">
                  Es Sujeto Pasivo Especial (SENIAT)
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-cyan-500/20">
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
                  Guardar Proveedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
