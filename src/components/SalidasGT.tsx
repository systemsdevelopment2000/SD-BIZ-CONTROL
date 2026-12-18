import React, { useState } from 'react';
import type { Estado, SolicitudGT } from '../services/operaciones';
import { SOL_COLS } from '../../packages/fiscal-gt/1.3.0/modules/salidas/SalidasPage.js';
import {
  recortarColumna,
  accionDe,
  ETIQUETA_ACCION,
} from '../../packages/fiscal-gt/1.3.0/modules/salidas/historicoSolicitudes.js';
import { formatDuracion } from '../../packages/fiscal-gt/1.3.0/modules/salidas/salidasTemporales.repository.js';
const Archivos = React.lazy<
  React.ComponentType<{ modulo: string; refId: string; miniaturas: boolean; soloLectura: boolean }>
>(() =>
  import('../../packages/fiscal-gt/1.3.0/modules/salidas/AdjuntosSalida.js').then((m) => ({
    default: m.AdjuntosSalida,
  })),
);
const Avisos = React.lazy(() =>
  import('../../packages/fiscal-gt/1.3.0/shared/ui/Toast.js').then((m) => ({ default: m.ToastHost })),
);
export function Tablero({ lista, abrir }: { lista: SolicitudGT[]; abrir: (id: string) => void }) {
  return (
    <div className="tablero">
      {SOL_COLS.map(({ key, label }: { key: string; label: string }) => {
        const columna = lista.filter((s) => s.estado === key);
        const { visibles, ocultas } = recortarColumna(columna);
        return (
          <section key={key}>
            <b>
              {label} · {columna.length}
            </b>
            {visibles.map((s: SolicitudGT) => (
              <button type="button" key={s.id} onClick={() => abrir(s.id)}>
                <b>{s.codigo}</b>
                <br />
                {s.solicitante} · {s.motivo}
                <br />
                <small>{accionDe(s).actor}</small>
              </button>
            ))}
            {ocultas > 0 && <small>{ocultas} más en el histórico</small>}
          </section>
        );
      })}
    </div>
  );
}
export function DatosDespacho() {
  return (
    <details>
      <summary>Solicitante, transporte y entrega</summary>
      {Object.entries({
        solicitante: 'Solicitante',
        unidad_solicitante: 'Unidad solicitante',
        chofer_nombre: 'Responsable del transporte',
        chofer_cedula: 'Cédula',
        vehiculo_descripcion: 'Vehículo',
        vehiculo_placa: 'Placa',
        direccion_despacho: 'Dirección de despacho',
        direccion_destino: 'Dirección de destino',
        fecha_entrega: 'Fecha de entrega',
        nota_entrega: 'Nota de entrega',
      }).map(([k, v]) => (
        <label key={k}>
          {v}
          <input maxLength={500} type={k === 'fecha_entrega' ? 'date' : 'text'} name={k} />
        </label>
      ))}
      <label>
        <input name="consumo_interno" type="checkbox" /> Consumo interno
      </label>
    </details>
  );
}
export function Expediente({
  m,
  escribir,
  logo,
  almacen,
}: {
  m: Estado['movimientos'][number];
  escribir: boolean;
  almacen: string;
  logo?: string;
}) {
  const [archivos, ver] = useState(false),
    [error, fallo] = useState('');
  const s = m.solicitud;
  if (!s && m.tipo !== 'entrada') return null;
  async function pdf() {
    fallo('');
    try {
      const imagen = logo?.startsWith('data:image/') ? logo : null;
      if (m.tipo === 'entrada') {
        const { docEntradaMovil } = await import(
          '../../packages/fiscal-gt/1.3.0/modules/inventario/inventarioMovilPdf.js'
        );
        const docs = m.items.map((p) =>
          docEntradaMovil(
            {
              movId: m.id,
              at: m.fecha,
              almacen,
              producto: {
                id: p.producto_id,
                nombre: p.nombre,
                sku: p.producto_sku,
                unidad: p.unidad,
                precio: p.precio_unit,
              },
              cantidad: p.cantidad,
              nota: m.motivo,
            },
            { nombre: m.registrado_por },
          ),
        );
        const doc = docs[0];
        await (
          await import('../../packages/fiscal-gt/1.3.0/modules/salidas/salidaPdf.js')
        ).descargarOrdenSalidaPdf(
          { ...doc.sol, items: docs.flatMap((d) => d.sol.items) },
          undefined,
          doc.opciones,
          imagen,
        );
        return;
      }
      if (m.pase)
        await (
          await import('../../packages/fiscal-gt/1.3.0/modules/salidas/salidaTemporalPdf.js')
        ).descargarSalidaTemporalPdf(m.pase, undefined, imagen);
      else
        await (
          await import('../../packages/fiscal-gt/1.3.0/modules/salidas/salidaPdf.js')
        ).descargarOrdenSalidaPdf(m.solicitud, undefined, {}, imagen);
    } catch (e) {
      fallo((e as Error).message);
    }
  }
  if (!s)
    return (
      <div>
        <button type="button" onClick={pdf}>
          Orden de entrada PDF
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <div>
      <p>
        {[
          s.codigo,
          s.solicitante,
          s.unidad_solicitante,
          s.chofer_nombre,
          s.vehiculo_placa,
          s.direccion_destino,
          s.nota_entrega,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {m.pase?.duracion_min != null && <p>Tiempo fuera · {formatDuracion(m.pase.duracion_min)}</p>}
      <div className="fila">
        <button type="button" onClick={pdf}>
          Orden PDF
        </button>
        <button type="button" aria-pressed={archivos} onClick={() => ver(!archivos)}>
          Adjuntos {m.adjuntos || ''}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {archivos && (
        <div className="gt-fiscal">
          <React.Suspense fallback="Abriendo archivos…">
            <Avisos />
            <Archivos
              modulo={m.temporal ? 'salida_temporal' : m.tipo}
              refId={m.id}
              miniaturas
              soloLectura={!escribir}
            />
          </React.Suspense>
        </div>
      )}
      <details>
        <summary>Historial de la solicitud</summary>
        {s.historial.map((h, i) => (
          <p key={i}>
            {new Date(h.at).toLocaleString('es-VE', { timeZone: 'America/Caracas' })} ·{' '}
            {ETIQUETA_ACCION[h.evento] || h.evento} · {h.actor} · {h.motivo}
          </p>
        ))}
      </details>
    </div>
  );
}
