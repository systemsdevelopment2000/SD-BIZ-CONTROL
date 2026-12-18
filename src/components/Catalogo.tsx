import React, { useState, useEffect } from 'react';
import { MessageCircle, Package, Search, Store } from 'lucide-react';
import { coincideBusquedaProducto } from '../../packages/fiscal-gt/1.2.0/modules/inventario/busquedaProductos.js';
import './comercial.css';
export const usd = (v: number) => v.toLocaleString('es-VE', { style: 'currency', currency: 'USD' });
export const telefono = (tel: string) => (tel || '').replace(/\D/g, '').replace(/^0(?=\d{10}$)/, '58');
export type Articulo = {
  nombre: string;
  categoria: string;
  imagen?: string;
  descripcion?: string;
  precio: number;
  disponible: boolean;
  telefono: string;
  tienda?: string;
  sku?: string;
};
export function Productos({
  lista,
  acciones,
}: {
  lista: Articulo[];
  acciones?: (index: number) => React.ReactNode;
}) {
  const [q, buscar] = useState(''),
    [cat, filtrar] = useState(''),
    [stock, mostrar] = useState(false);
  const items = lista
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p }) => (!stock || p.disponible) && (!cat || cat === p.categoria) && coincideBusquedaProducto(p, q),
    );
  return (
    <div className="biz">
      <div className="buscador">
        <label>
          <Search size={18} />
          <input type="search" value={q} placeholder="Buscar productos" onChange={(e) => buscar(e.target.value)} />
        </label>
        <select aria-label="Categoría" value={cat} onChange={(e) => filtrar(e.target.value)}>
          <option value="">Todas las categorías</option>
          {[...new Set(lista.map((p) => p.categoria))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={stock} onChange={(e) => mostrar(e.target.checked)} /> Solo disponibles
        </label>
      </div>
      <div className="fichas">
        {items.map(({ p, i }) => (
          <article key={i}>
            <div className="foto">
              <Package size={52} />
              {p.imagen && (
                <img
                  key={p.imagen}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  src={p.imagen}
                  alt={p.nombre}
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              )}
            </div>
            <small>
              {p.categoria} {p.sku}
            </small>
            <h3>{p.nombre}</h3>
            <p>{p.descripcion}</p>
            <div className="precio">
              <strong>{usd(p.precio)}</strong>
              <span style={{ color: p.disponible ? '#047857' : '#a64b1b' }}>
                {p.disponible ? 'Disponible' : 'Agotado'}
              </span>
            </div>
            {acciones ? (
              acciones(i)
            ) : (
              <a
                className="wa"
                target="_blank"
                rel="noreferrer"
                href={
                  'https://wa.me/' +
                  p.telefono +
                  '?text=' +
                  encodeURIComponent(
                    'Hola, quisiera consultar por ' + p.nombre + ' · ' + usd(p.precio) + ' en ' + p.tienda,
                  )
                }
              >
                <MessageCircle size={17} /> Consultar por WhatsApp
              </a>
            )}
          </article>
        ))}
      </div>
      {!items.length && (
        <p>
          {lista.length ? 'Sin coincidencias. Prueba con otra búsqueda.' : 'Todavía no hay productos publicados.'}
        </p>
      )}
    </div>
  );
}
export default function Catalogo({ id }: { id: string }) {
  const [lista, set] = useState<Articulo[]>(),
    [error, fallo] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fetch('/api/catalogo?tienda=' + encodeURIComponent(id), { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => {
        if (!c.signal.aborted) fallo(true);
      });
    return () => c.abort();
  }, [id]);
  return (
    <main className="tienda">
      <header>
        <Store size={30} />
        <div>
          <small>CATÁLOGO DIGITAL</small>
          <h1>{lista?.[0]?.tienda || 'Productos'}</h1>
        </div>
      </header>
      {error ? (
        <p>
          No pudimos cargar la tienda. <button onClick={() => location.reload()}>Reintentar</button>
        </p>
      ) : lista ? (
        <Productos lista={lista} />
      ) : (
        <p>Cargando productos…</p>
      )}
    </main>
  );
}
