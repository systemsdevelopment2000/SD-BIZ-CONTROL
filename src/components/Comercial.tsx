import { DatosDespacho, Expediente, Tablero } from './SalidasGT';
import {
  actoresDeAccion,
  filtrarHistorico,
} from '../../packages/fiscal-gt/1.3.0/modules/salidas/historicoSolicitudes.js';
import { MenuInventario } from '../../packages/fiscal-gt/1.3.0/modules/inventario/DepositoMinaMovilView.js';
import React, { useState } from 'react';
import { Productos, usd, telefono } from './Catalogo';
import type { Estado, Guardar } from '../services/operaciones';
import '../../packages/fiscal-gt/1.3.0/styles/surtidor.css';
import '../../packages/fiscal-gt/1.3.0/styles/theme.css';
type Props = { x: Estado; guardar: Guardar; escribir: boolean };
function Enviar({
  guardar,
  op,
  datos,
  fin,
  children,
  label = 'Guardar',
}: {
  guardar: Guardar;
  op: string;
  datos: (f: FormData) => object;
  fin?: () => void;
  children?: React.ReactNode;
  label?: string;
}) {
  const [busy, set] = useState(false),
    [error, fallo] = useState('');
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set(true);
        fallo('');
        try {
          await guardar(op, datos(new FormData(form)));
          form.reset();
          fin?.();
        } catch (err) {
          fallo((err as Error).message);
        } finally {
          set(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Guardando…' : label}</button>
    </form>
  );
}
export function Crm({ x, guardar, escribir }: Props) {
  const [q, buscar] = useState(''),
    [id, seleccion] = useState(''),
    [etapa, filtro] = useState('');
  const contactos = x.clientes.map((c) => ({ c, actual: x.crm.find((r) => r.cliente_id === c.id) }));
  const lista = contactos.filter(
    ({ c, actual }) =>
      (!etapa || etapa === (actual?.etapa || 'Prospecto')) &&
      [c.razonSocial, c.rifCedula, c.telefono].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  const { c, actual } = lista.find((v) => v.c.id === id) ?? lista[0] ?? {};
  const etapas = ['Prospecto', 'Contacto', 'Propuesta', 'Ganada', 'Perdida'].map((v) => (
    <option key={v}>{v}</option>
  ));
  const ventas = x.facturas.filter((f) => f.clienteId === c?.id);
  return (
    <div className="biz">
      <section>
        <h2>CRM · Seguimiento comercial</h2>
        <p>
          {contactos.length} clientes ·{' '}
          {contactos.filter((v) => v.actual?.proxima && v.actual.proxima <= x.fecha).length} contactos pendientes ·
          Propuestas{' '}
          {usd(contactos.reduce((a, v) => a + (v.actual?.etapa === 'Propuesta' ? v.actual.importe : 0), 0))}
        </p>
        <div className="fila">
          <input placeholder="Nombre, teléfono o RIF" value={q} onChange={(e) => buscar(e.target.value)} />
          <select aria-label="Filtrar etapa" value={etapa} onChange={(e) => filtro(e.target.value)}>
            <option value="">Todas las etapas</option>
            {etapas}
          </select>
        </div>
        <div className="agenda">
          <aside>
            {lista.map(({ c: p, actual: r }) => (
              <button key={p.id} aria-pressed={p.id === c?.id} onClick={() => seleccion(p.id)}>
                {p.razonSocial}
                <br />
                {r?.etapa || 'Prospecto'} {r?.proxima && ' · ' + r.proxima}
              </button>
            ))}
          </aside>
          {c ? (
            <div key={c.id}>
              <h3>{c.razonSocial}</h3>
              <p>
                {c.email} · {c.telefono}
              </p>
              <div className="fila">
                {c.telefono && (
                  <a
                    className="wa"
                    href={'https://wa.me/' + telefono(c.telefono)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                )}
                {ventas.length > 0 && (
                  <span>
                    {ventas.length} facturas · {usd(ventas.reduce((a, f) => a + f.totalFacturaUSD, 0))}
                  </span>
                )}
              </div>
              {escribir && (
                <Enviar
                  key={actual?.id || c.id}
                  guardar={guardar}
                  op="crm"
                  label="Registrar seguimiento"
                  datos={(f) => ({ ...Object.fromEntries(f), cliente: c.id, importe: Number(f.get('importe')) })}
                >
                  <div className="fila">
                    <select aria-label="Etapa" name="etapa" defaultValue={actual?.etapa}>
                      {etapas}
                    </select>
                    <select name="canal" aria-label="Canal">
                      {['WhatsApp', 'Llamada', 'Correo', 'Visita'].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <label>
                    Oportunidad USD
                    <input name="importe" type="number" step=".01" min="0" defaultValue={actual?.importe} />
                  </label>
                  <label>
                    Próximo contacto
                    <input type="date" name="proxima" />
                  </label>
                  <textarea name="nota" placeholder="Qué se acordó y próximos pasos" maxLength={2000} required />
                </Enviar>
              )}
              {x.crm
                .filter((r) => r.cliente_id === c.id)
                .map((r) => (
                  <article key={r.id}>
                    <b>
                      {r.etapa} · {usd(r.importe)}
                    </b>
                    {r.nota}
                    <small>
                      {r.fecha.slice(0, 10)} · {r.canal} · {r.responsable} {r.proxima && ' · Próximo ' + r.proxima}
                    </small>
                  </article>
                ))}
            </div>
          ) : (
            <p>Sin coincidencias. Puedes registrar clientes más abajo.</p>
          )}
        </div>
      </section>
    </div>
  );
}
export function Vitrina({ x, guardar, escribir, inventario = false }: Props & { inventario?: boolean }) {
  const link = (globalThis.location?.origin || '') + '/?tienda=' + x.sede.id;
  const [aviso, mostrar] = useState('');
  const lista = x.productos.map((p) => {
    const b = x.publicaciones.find((r) => r.producto_id === p.id);
    return {
      ...b,
      nombre: p.nombre,
      sku: p.codigoInterno,
      precio: p.precioVentaUSD,
      disponible: p.tipoProducto === 'SERVICIO' || p.stockActual > 0,
      categoria: p.categoria,
      telefono: b?.telefono || x.publicaciones[0]?.telefono || telefono(x.sede.empresa.telefono),
    };
  });
  return (
    <div className="biz">
      <section>
        <h2>
          {inventario ? 'Inventario' : 'Catálogo'} · {x.sede.nombre}
        </h2>
        {!inventario && (
          <>
            <p>
              {lista.filter((p) => p.publicado).length} publicados · Los precios y la disponibilidad se actualizan
              desde este almacén.
            </p>
            <div className="fila">
              <a className="wa" href={link} target="_blank" rel="noreferrer">
                Ver tienda
              </a>
              <button
                onClick={() =>
                  navigator.clipboard.writeText(link).then(
                    () => mostrar('Enlace copiado'),
                    () => mostrar(link),
                  )
                }
              >
                Copiar enlace
              </button>
              {aviso}
            </div>
          </>
        )}
        <Productos
          lista={lista}
          acciones={(i) => {
            const p = lista[i],
              prod = x.productos[i];
            if (inventario)
              return (
                <>
                  <b>
                    {prod.stockActual} {prod.unidadMedida}
                  </b>
                  {x.lotes
                    .filter((l) => l.nombre === p.nombre)
                    .map((l) => (
                      <small key={l.numero_lote}>
                        {l.numero_lote} · {l.cantidad_disponible} · Vence {l.fecha_vencimiento}
                      </small>
                    ))}
                </>
              );
            return (
              <details key={prod.id + String(p.publicado)}>
                <summary>
                  {p.publicado ? '● Publicado' : 'Privado'} {escribir ? '· Editar' : ''}
                </summary>
                {escribir && (
                  <Enviar
                    guardar={guardar}
                    op="publicar"
                    label="Guardar visibilidad"
                    datos={(f) => ({
                      ...Object.fromEntries(f),
                      telefono: telefono(String(f.get('telefono'))),
                      publicado: f.has('publicado'),
                      producto: prod.id,
                    })}
                  >
                    <label>
                      WhatsApp con código de país
                      <input type="tel" name="telefono" required defaultValue={p.telefono} />
                    </label>
                    <label>
                      Foto pública HTTPS
                      <input type="url" name="imagen" defaultValue={p.imagen || ''} />
                    </label>
                    <textarea
                      name="descripcion"
                      placeholder="Descripción pública"
                      defaultValue={p.descripcion || ''}
                    />
                    <label>
                      <input type="checkbox" name="publicado" defaultChecked={p.publicado} /> Publicar en tienda
                    </label>
                  </Enviar>
                )}
              </details>
            );
          }}
        />
      </section>
    </div>
  );
}
const etiquetas: Record<string, string> = {
  entrada: 'Entrada',
  salida: 'Salida',
  traslado: 'Traslado',
  recepcion: 'Recepción',
  ingreso: 'Ingreso de fondos',
  egreso: 'Salida de dinero',
  traspaso: 'Traslado de dinero',
};
export function Movimientos({
  x,
  guardar,
  escribir,
  dinero,
  movil = false,
  aprobar,
  editar,
  nuevo,
}: Props & { editar: boolean; aprobar: boolean; nuevo: boolean; dinero: boolean; movil?: boolean }) {
  const [op, elegir] = useState(''),
    [lineas, cambiar] = useState([0]);
  const sede = (id: string) => x.sedes.find((s) => s.id === id)?.nombre || 'Otra sede';
  const [filtro, filtrar] = useState(''),
    [texto, buscar] = useState('');
  const [actor, autor] = useState(''),
    [desde, inicio] = useState(''),
    [hasta, fin] = useState(''),
    [tablero, mostrar] = useState(false);
  const solicitudes = x.movimientos.flatMap((m) => (m.solicitud ? [m.solicitud] : []));
  const filtradas = new Set(
    filtrarHistorico(solicitudes, { actor, desde, hasta, texto }).map((s: { id: string }) => s.id),
  );
  const historial = x.movimientos
    .filter((m) => !(actor || desde || hasta) || filtradas.has(m.id))
    .filter((m) =>
      op === 'retornos'
        ? m.estado === 'Temporal'
        : op === 'recepcion' ||
          ((!filtro || m.estado === filtro) &&
            (filtradas.has(m.id) ||
              [m.motivo, m.tipo, m.id, ...m.items.map((i) => i.nombre)]
                .join(' ')
                .toLowerCase()
                .includes(texto.toLowerCase()))),
    )
    .filter((m) => !movil || ['salida', 'entrada', 'traslado'].includes(m.tipo))
    .filter((m) => (op === 'recepcion' ? m.destino === x.sede.id && m.estado === 'En tránsito' : true));
  const pendientes = x.movimientos.filter((m) => m.destino === x.sede.id && m.estado === 'En tránsito').length;
  const fondos = ['ingreso', 'egreso', 'traspaso'];
  return (
    <div className="biz">
      <section>
        <h2>Salidas y traslados · {x.sede.nombre}</h2>
        {dinero && !movil && (
          <p>
            Fondos del almacén · {x.fondos.map((f) => f.saldo + ' ' + f.moneda).join(' · ') || 'Sin movimientos'}
          </p>
        )}
        <div className={movil ? 'gt-fiscal' : ''}>
          <div className={movil ? 'surtidor' : ''}>
            {movil ? (
              <MenuInventario
                DEP={x.sede}
                nuevo={nuevo}
                canWrite={escribir}
                trasladar={x.sedes.some(
                  (s) => s.empresaId === x.sede.empresaId && s.acceso === 'TOTAL' && s.id !== x.sede.id,
                )}
                trasPorRecibir={{ lista: { length: pendientes } }}
                totalRetornos={x.movimientos.filter((m) => m.estado === 'Temporal').length}
                setPaso={(k: string) => {
                  if (k === 'nuevo') {
                    const alta = document.querySelector<HTMLDetailsElement>('#alta-producto');
                    if (alta) {
                      alta.open = true;
                      alta.scrollIntoView({ behavior: 'smooth' });
                    }
                    return;
                  }
                  const target = k === 'recepTraslados' ? 'recepcion' : k;
                  elegir(target === op ? '' : target);
                  cambiar([0]);
                }}
              />
            ) : (
              <div className="fila">
                {Object.keys(etiquetas)
                  .filter((k) => (fondos.includes(k) ? dinero && !movil : escribir))
                  .map((k) => (
                    <button
                      className={movil ? 'surt-btn ' + k : ''}
                      key={k}
                      aria-pressed={op === k}
                      onClick={() => {
                        elegir(k === op ? '' : k);
                        cambiar([0]);
                      }}
                    >
                      {etiquetas[k]}
                      {k === 'recepcion' && ' (' + pendientes + ')'}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
        {op && op !== 'retornos' && op !== 'recepcion' && (
          <Enviar
            key={op}
            guardar={guardar}
            op={op}
            fin={() => elegir('')}
            label={(['salida', 'traslado'].includes(op) ? 'Solicitar · ' : 'Confirmar · ') + etiquetas[op]}
            datos={(f) => ({
              ...Object.fromEntries(f),
              consumo_interno: f.has('consumo_interno'),
              motivo: f.get('motivo'),
              destino: f.get('destino'),
              temporal: f.has('temporal'),
              ...(fondos.includes(op)
                ? { cantidad: Number(f.get('cantidad')), moneda: f.get('moneda') }
                : {
                    items: f
                      .getAll('producto')
                      .map((id, i) => ({ id, cantidad: Number(f.getAll('cantidad')[i]) })),
                  }),
            })}
          >
            {fondos.includes(op) ? (
              <div className="fila">
                <input type="number" step=".01" name="cantidad" min=".01" placeholder="Importe" required />
                <select name="moneda">
                  <option>USD</option>
                  <option>VES</option>
                </select>
              </div>
            ) : (
              <>
                {lineas.map((n) => (
                  <div key={n} className="fila">
                    <select name="producto" aria-label="Producto" required>
                      <option value="">Producto</option>
                      {x.productos
                        .filter((p) => p.tipoProducto === 'BIEN' && (op !== 'entrada' || !p.manejaLotes))
                        .map((p) => (
                          <option value={p.id} key={p.id}>
                            {p.codigoInterno} · {p.nombre} ({p.stockActual})
                          </option>
                        ))}
                    </select>
                    <input
                      name="cantidad"
                      placeholder="Cantidad"
                      type="number"
                      min=".0001"
                      step=".0001"
                      required
                    />
                    {lineas.length > 1 && (
                      <button type="button" onClick={() => cambiar(lineas.filter((i) => i !== n))}>
                        Quitar
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={() => cambiar([...lineas, Math.max(...lineas) + 1])}>
                  + Otro producto
                </button>
                <p>
                  {op === 'entrada'
                    ? 'Para ingresar lotes registra la compra.'
                    : 'Los lotes se asignan por vencimiento, solo entre los vigentes.'}
                </p>
              </>
            )}
            {op === 'salida' && (
              <label>
                <input type="checkbox" name="temporal" /> Salida temporal con retorno
              </label>
            )}
            {['traspaso', 'traslado'].includes(op) && (
              <select name="destino" required>
                <option value="">Almacén de destino</option>
                {x.sedes
                  .filter((s) => s.id !== x.sede.id && s.empresaId === x.sede.empresaId && s.acceso === 'TOTAL')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
              </select>
            )}
            {['salida', 'traslado'].includes(op) && <DatosDespacho />}
            <input
              required
              name="motivo"
              minLength={op === 'salida' ? 3 : 1}
              maxLength={500}
              placeholder="Motivo, responsable o referencia"
            />
          </Enviar>
        )}
        <p>El material se descuenta al ejecutar una solicitud aprobada.</p>
        {!movil && (
          <>
            <div className="fila">
              <button aria-pressed={tablero} onClick={() => mostrar(!tablero)}>
                Tablero de solicitudes
              </button>
            </div>
            {tablero && (
              <Tablero
                lista={solicitudes}
                abrir={(id) => {
                  filtrar('');
                  autor('');
                  inicio('');
                  fin('');
                  buscar(id);
                  elegir('');
                  mostrar(false);
                }}
              />
            )}
          </>
        )}
        <details open={!movil || op === 'recepcion' || op === 'retornos'}>
          <summary>Solicitudes y movimientos · {historial.length}</summary>
          {!['recepcion', 'retornos'].includes(op) && (
            <div className="fila">
              <input
                type="search"
                placeholder="Producto, motivo o referencia"
                value={texto}
                onChange={(e) => buscar(e.target.value)}
              />
              <select value={actor} aria-label="Responsable de la acción" onChange={(e) => autor(e.target.value)}>
                <option value="">Todas las personas</option>
                {actoresDeAccion(solicitudes, (a: string) => a).map((p: { email: string; nombre: string }) => (
                  <option value={p.email} key={p.email}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <label>
                Acción desde
                <input type="date" value={desde} onChange={(e) => inicio(e.target.value)} />
              </label>
              <label>
                Hasta
                <input type="date" value={hasta} onChange={(e) => fin(e.target.value)} />
              </label>
              <select value={filtro} aria-label="Estado" onChange={(e) => filtrar(e.target.value)}>
                <option value="">Todos los estados</option>
                {[...new Set(x.movimientos.map((m) => m.estado))].map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </div>
          )}
          {historial.length === 0 && <p>Sin movimientos para esta selección.</p>}
          {historial.map((m) => (
            <article key={m.id}>
              <strong>
                {etiquetas[m.tipo]} · {m.estado}
              </strong>
              <small>
                {m.fecha.slice(0, 10)} · {sede(m.origen)} {m.destino && ' → ' + sede(m.destino)} ·{' '}
                {m.id.slice(0, 8)}
              </small>
              {m.motivo}
              {m.items.map((p, i) => (
                <p key={i}>
                  {p.nombre} {p.lote} × {p.cantidad}{' '}
                  {p.cantidad_recibida != null && ' · Recibido ' + p.cantidad_recibida} {p.motivo}
                </p>
              ))}
              <Expediente almacen={sede(m.origen)} m={m} escribir={escribir} logo={x.sede.empresa.logotipoUrl} />
              {m.temporal && <b>Salida temporal</b>}
              {m.origen === x.sede.id && ['Por aprobar', 'Aprobada'].includes(m.estado) && (
                <div className="fila">
                  {editar && (
                    <details key={m.solicitud?.historial.length}>
                      <summary>Editar y solicitar nueva aprobación</summary>
                      <Enviar
                        op="editarSalida"
                        guardar={guardar}
                        datos={(f) => ({
                          id: m.id,
                          motivo: f.get('motivo'),
                          nota: f.get('nota'),
                          cantidades: f.getAll('cantidad').map(Number),
                        })}
                      >
                        {m.items.map((p, i) => (
                          <label key={i}>
                            {p.nombre}
                            <input
                              name="cantidad"
                              type="number"
                              min=".0001"
                              step=".0001"
                              required
                              defaultValue={p.cantidad}
                            />
                          </label>
                        ))}
                        <input required name="motivo" defaultValue={m.motivo} />
                        <input
                          name="nota"
                          placeholder="Nota de entrega"
                          defaultValue={m.solicitud?.nota_entrega || ''}
                        />
                      </Enviar>
                    </details>
                  )}
                  {aprobar && m.estado === 'Por aprobar' && (
                    <Enviar op="aprobar" guardar={guardar} datos={() => ({ id: m.id })} label="Aprobar" />
                  )}
                  {aprobar && (
                    <Enviar
                      op="cancelar"
                      guardar={guardar}
                      datos={(f) => ({ id: m.id, motivo: f.get('motivo') })}
                      label="Cancelar solicitud"
                    >
                      <input name="motivo" placeholder="Motivo de cancelación" required maxLength={500} />
                    </Enviar>
                  )}
                  {escribir && m.estado === 'Aprobada' && (
                    <Enviar
                      op="ejecutar"
                      guardar={guardar}
                      datos={() => ({ id: m.id })}
                      label="Ejecutar y descontar"
                    />
                  )}
                </div>
              )}
              {escribir && m.estado === 'Temporal' && (
                <Enviar
                  guardar={guardar}
                  op="retorno"
                  datos={() => ({ id: m.id })}
                  label="Confirmar retorno completo"
                />
              )}
              {escribir && m.destino === x.sede.id && m.estado === 'En tránsito' && (
                <Enviar
                  guardar={guardar}
                  op="recepcion"
                  datos={(f) => ({ id: m.id, conteo: f.getAll('cantidad'), motivos: f.getAll('motivo') })}
                  label="Confirmar recepción"
                >
                  {m.items.map((p, i) => (
                    <label key={i}>
                      {p.nombre} {p.lote}
                      <input
                        required
                        type="number"
                        step=".0001"
                        min="0"
                        max={p.cantidad}
                        name="cantidad"
                        placeholder="Cantidad recibida"
                      />
                      <input name="motivo" placeholder="Motivo si falta mercancía" />
                    </label>
                  ))}
                  <p>Las diferencias vuelven al saldo del almacén de origen.</p>
                </Enviar>
              )}
            </article>
          ))}
        </details>
      </section>
    </div>
  );
}
