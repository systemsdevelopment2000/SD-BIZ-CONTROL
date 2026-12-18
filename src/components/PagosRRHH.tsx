import React, { useState } from 'react';
import type { Estado } from '../services/operaciones';
import { supabase } from '../services/supabaseClient';
import { usd } from './Catalogo';
type Pendiente = {
  id: string;
  nombre: string;
  neto_usd: number;
  nomina_periodos: { codigo: string; empresa: string };
};
export function PagosRRHH({ x, actualizar }: { x: Estado; actualizar: () => void }) {
  const [lista, set] = useState<Pendiente[]>([]),
    [error, fallo] = useState(''),
    [busy, esperar] = useState(false);
  async function leer() {
    const { data, error } = await supabase
      .from('nomina_renglones')
      .select('id,nombre,neto_usd,nomina_periodos!inner(codigo,empresa)')
      .eq('estado', 'por_pagar')
      .is('nomina_periodos.eliminado_en', null)
      .order('nombre');
    if (error) fallo(error.message);
    else set(data as unknown as Pendiente[]);
  }
  async function pagar(p: Pendiente) {
    if (
      !confirm(
        '¿Registrar el pago de ' + usd(p.neto_usd) + ' para ' + p.nombre + ' con fondos de ' + x.sede.nombre + '?',
      )
    )
      return;
    esperar(true);
    fallo('');
    try {
      const { error } = await supabase.rpc('sd_pagar_nomina', {
        renglon: p.id,
        almacen: x.sede.id,
        importe: p.neto_usd,
      });
      if (error) throw error;
      await leer();
      actualizar();
    } catch (e) {
      fallo((e as Error).message);
    } finally {
      esperar(false);
    }
  }
  return (
    <details
      id="pagos-rrhh"
      className="biz mb-4 bg-white rounded-xl p-3"
      onToggle={(e) => {
        if (e.currentTarget.open) void leer();
      }}
    >
      <summary>Registrar pagos de nómina · {x.sede.nombre} · USD</summary>
      <p>
        Registra egresos internos con los fondos de Salidas y traslados. El pago bancario se realiza por separado.
      </p>
      <button disabled={busy} onClick={() => void leer()}>
        Actualizar pendientes
      </button>
      {error && <p role="alert">{error}</p>}
      {!lista.length && <p>Sin pagos pendientes en la lista.</p>}
      {lista.map((p) => (
        <div key={p.id} className="fila">
          <span>
            {p.nomina_periodos.empresa} · {p.nomina_periodos.codigo} · {p.nombre}
          </span>
          <button disabled={busy || p.neto_usd <= 0} onClick={() => void pagar(p)}>
            Registrar {usd(p.neto_usd)}
          </button>
        </div>
      ))}
    </details>
  );
}
