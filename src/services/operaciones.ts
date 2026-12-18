import { useEffect, useState, useRef } from 'react';
import type {
  Almacen,
  Empresa,
  Sucursal,
  Cliente,
  Proveedor,
  Producto,
  MovimientoKardex,
  FacturaVenta,
  AsientoContable,
} from '../types';
import { administration } from './administration';

export interface Sede extends Almacen {
  sucursal: Sucursal;
  empresa: Empresa & { porcentajeRetencionIVA: number };
  acceso: 'TOTAL' | 'LECTURA';
}
interface Compra {
  retenidoISLR: number | null;
  comprobanteISLR: string | null;
  id: string;
  numeroFacturaProveedor: string;
  numeroControlProveedor: string;
  fechaEmision: string;
  proveedor: string;
  rif: string;
  totalFacturaUSD: number;
  totalFacturaVES: number;
  estado: string;
  montoIVAGeneralUSD: number;
  montoIVAReducidoUSD: number;
  retenido: number | null;
  numeroComprobante: string | null;
}
export interface SolicitudGT {
  id: string;
  codigo: string;
  estado: string;
  solicitante: string;
  unidad_solicitante?: string;
  motivo: string;
  nota_entrega?: string;
  chofer_nombre?: string;
  vehiculo_placa?: string;
  direccion_destino?: string;
  creado?: string;
  historial: { actor: string; at: string; evento: string; motivo: string }[];
}
export interface Estado {
  crm: {
    id: string;
    cliente_id: string;
    etapa: string;
    canal: string;
    nota: string;
    proxima: string;
    fecha: string;
    importe: number;
    responsable: string;
  }[];
  publicaciones: {
    producto_id: string;
    publicado: boolean;
    imagen?: string;
    descripcion?: string;
    telefono: string;
  }[];
  fondos: { moneda: string; saldo: number }[];
  movimientos: {
    id: string;
    registrado_por?: string;
    adjuntos: number;
    solicitud?: SolicitudGT;
    pase?: { duracion_min?: number };
    temporal: boolean;
    ejecutado_en?: string;
    origen: string;
    destino?: string;
    tipo: string;
    estado: string;
    motivo: string;
    fecha: string;
    cierre?: string;
    items: {
      producto_id?: string;
      producto_sku?: string;
      precio_unit?: number;
      unidad?: string;
      nombre: string;
      cantidad: number;
      lote?: string;
      cantidad_recibida?: number;
      motivo?: string;
    }[];
  }[];

  lotes: { nombre: string; numero_lote: string; fecha_vencimiento: string; cantidad_disponible: number }[];
  conceptos: { id: string; nombre: string; porcentaje: number }[];
  notas: {
    id: string;
    factura_origen_id: string;
    origen: string;
    fecha_emision: string;
    numero_nota: string;
    motivo: string;
    total_nota_usd: number;
    total_nota_ves: number;
    credito_cliente_usd: number;
    monto_iva_usd: number;
    monto_igtf_usd: number;
    detalles: { descripcion: string; cantidad: number; base: number; iva: number }[];
  }[];
  sedes: Sede[];
  sede: Sede;
  tasa?: number;
  fecha: string;
  cajaAbierta: boolean;
  clientes: Cliente[];
  proveedores: Proveedor[];
  productos: Producto[];
  kardex: MovimientoKardex[];
  facturas: FacturaVenta[];
  compras: Compra[];
  asientos: AsientoContable[];
  usuarios: { id: string; usuario: string; asignado: boolean }[];
  cuentas: { id: string; tipo: 'pago' | 'cobro'; nombre: string; numero: string; saldo: number; vence: string }[];
}
export type Guardar = (op: string, data: object) => Promise<{ id: string; estado: Estado }>;

export function useOperaciones(usuario?: string) {
  const [value, setValue] = useState<{ usuario: string; estado: Estado }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const pending = useRef(false);
  const last = useRef({ payload: '', key: '' });
  const estado = value?.usuario === usuario ? value?.estado : undefined;
  async function leer(almacenId?: string) {
    if (!usuario || pending.current) return;
    const current = ++revision.current;
    setBusy(true);
    setError('');
    try {
      const data = await administration<Estado>('erp', { op: 'leer', almacenId });
      if (revision.current === current) setValue({ usuario, estado: data });
    } catch (e) {
      if (revision.current === current) {
        setError((e as Error).message);
        setValue(undefined);
      }
    } finally {
      if (revision.current === current) setBusy(false);
    }
  }
  useEffect(() => {
    setValue(undefined);
    setError('');
    pending.current = false;
    if (usuario) void leer();
    return () => {
      revision.current++;
    };
  }, [usuario]);
  const guardar: Guardar = async (op, data) => {
    if (!usuario || pending.current || busy) throw Error('Espera a que termine la operación.');
    const current = ++revision.current;
    const almacenId = estado?.sede?.id;
    const payload = JSON.stringify({ usuario, almacenId, op, data });
    if (last.current.payload !== payload) last.current = { payload, key: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await administration<{ id: string; estado: Estado }>('erp', {
        op,
        data,
        almacenId,
        requestId: last.current.key,
      });
      if (current !== revision.current) throw Error('La sesión cambió.');
      last.current = { payload: '', key: '' };
      setValue({ usuario, estado: result.estado });
      return result;
    } catch (e) {
      if (current === revision.current) setError((e as Error).message);
      throw e;
    } finally {
      if (current === revision.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  };
  return { estado, leer, guardar, busy, error };
}
