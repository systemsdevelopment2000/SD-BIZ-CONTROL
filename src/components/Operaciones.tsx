import { Movimientos, Crm, Vitrina } from './Comercial';
import React, { useState } from 'react';
import type { Estado, Guardar } from '../services/operaciones';
import type { SessionData } from '../services/administration';
import type { TabType } from './layout/Sidebar';
import { calculateFiscalOperation } from '../services/fiscalEngine';

const FiscalGT = React.lazy(() => import('./FiscalGT'));
const button =
  'rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900';
const control =
  'mt-1 block w-full rounded-lg border border-slate-400 bg-transparent p-2 text-sm dark:bg-slate-950';
const usd = (value: number) =>
  value.toLocaleString('es-VE', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 });
function Field({
  name,
  label,
  type = 'text',
  value,
  options,
  optional = false,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string | number;
  options?: string[][];
  optional?: boolean;
}) {
  return (
    <label className="block text-xs font-semibold">
      {label}
      {options ? (
        <select className={control} name={name} required={!optional} defaultValue={value}>
          {options.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      ) : (
        <input
          className={type === 'checkbox' ? 'ml-3' : control}
          name={name}
          type={type}
          min={type === 'number' ? 0 : undefined}
          step={name === 'tasa' ? '0.000001' : name === 'diasCredito' ? 1 : '0.0001'}
          defaultValue={value}
          required={!optional && type !== 'checkbox'}
        />
      )}
    </label>
  );
}
function Form({
  op,
  title,
  guardar,
  children,
  extra = {},
  disabled = false,
}: {
  op: string;
  title: string;
  guardar: Guardar;
  children: React.ReactNode;
  extra?: object;
  disabled?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data: Record<string, unknown> = { ...extra };
        for (const [name, value] of new FormData(form)) {
          const el = form.elements.namedItem(name);
          data[name] = el instanceof HTMLInputElement && el.type === 'number' ? Number(value) : value;
        }
        setSaving(true);
        setError('');
        try {
          await guardar(op, data);
          form.reset();
          form.closest('details')?.removeAttribute('open');
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setSaving(false);
        }
      }}
    >
      {children}
      <button disabled={disabled || saving} className={button}>
        {saving ? 'Guardando…' : title}
      </button>
      {error && (
        <p role="alert" className="col-span-full text-rose-500">
          {error}
        </p>
      )}
    </form>
  );
}
const medios = [
  ['DIVISA_EFECTIVO', 'Efectivo USD'],
  ['PAGO_MOVIL', 'Pago móvil'],
  ['BOLIVARES_TRANSFERENCIA', 'Transferencia en bolívares'],
];
export function EmpresaForm({
  guardar,
  account,
  estado,
}: {
  guardar: Guardar;
  account: SessionData;
  estado?: Estado;
}) {
  const initial = estado?.sede ? undefined : account.company;
  return (
    <div className={panel}>
      <h2 className="mb-3 font-bold">Registrar empresa y primer almacén</h2>
      <Form op="empresa" title="Crear empresa" guardar={guardar}>
        <Field name="razonSocial" label="Razón social" value={initial?.razonSocial} />
        <Field name="rif" label="RIF" value={initial?.rif} />
        <Field name="telefono" label="Teléfono" value={initial?.telefono} />
        <Field name="email" label="Correo" type="email" value={initial?.email} />
        <Field name="direccion" label="Domicilio fiscal" value={initial?.domicilioFiscal} />
        <Field name="sucursal" label="Sucursal" value="Principal" />
        <Field name="codigo" label="Código" value="PRINCIPAL" />
        <Field name="almacen" label="Almacén" value="Principal" />
        <Field name="especial" label="Sujeto pasivo especial" type="checkbox" />
        <Field name="igtf" label="Agente de percepción IGTF" type="checkbox" />
        <Field name="islr" label="Agente de retención ISLR" type="checkbox" />
        <Field name="retiene" label="Agente de retención IVA" type="checkbox" />
      </Form>
    </div>
  );
}
function Table({ headers, rows, title }: { headers: string[]; rows: React.ReactNode[][]; title: string }) {
  const [filter, setFilter] = useState('');
  const visible = rows.filter((row) => row.join(' ').toLowerCase().includes(filter.toLowerCase()));
  async function exportar() {
    const x = await import('xlsx');
    const book = x.utils.book_new();
    x.utils.book_append_sheet(
      book,
      x.utils.aoa_to_sheet(
        [headers, ...visible].map((row) =>
          row.map((v) => (typeof v === 'number' || typeof v === 'string' ? v : '')),
        ),
      ),
      'Datos',
    );
    x.writeFile(book, title + '.xlsx');
  }
  return (
    <section className={panel}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold">
          {title} · {visible.length}
        </h2>
        <input
          type="search"
          className="rounded-lg border bg-transparent px-3 py-2 text-sm"
          placeholder="Buscar…"
          aria-label={'Buscar en ' + title}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button className={button} onClick={exportar}>
          Excel
        </button>
      </header>
      <div className="overflow-auto">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h} className="p-2 text-xs uppercase text-slate-500 dark:text-slate-300">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr className="border-t border-slate-200 dark:border-slate-700" key={i}>
                {row.map((v, j) => (
                  <td className="p-2" key={j}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && <p className="py-5 text-sm">Sin registros para esta selección.</p>}
    </section>
  );
}

function CompraForm({ estado: x, guardar }: { estado: Estado; guardar: Guardar }) {
  const nuevo = () => ({
    lote: '',
    vence: '',
    productoId: x.productos[0]?.id || '',
    cantidad: 1,
    precioUnitarioUSD: x.productos[0]?.costoPromedioUSD || 0,
  });
  const [items, setItems] = useState([nuevo()]);
  const totals = calculateFiscalOperation(
    items.map((i) => {
      const p = x.productos.find((p) => p.id === i.productoId)!;
      return {
        ...i,
        clasificacionFiscal: p.clasificacionFiscal,
        codigo: p.codigoInterno,
        descripcion: p.nombre,
        alicuotaIVA: p.alicuotaIVAPorcentaje,
        subtotalBrutoUSD: 0,
        montoIVAUSD: 0,
        subtotalNetoUSD: 0,
      };
    }),
    x.sede.empresa,
    x.tasa || 0,
    'PAGO_MOVIL',
  );
  const change = (i: number, patch: Partial<(typeof items)[number]>) =>
    setItems(items.map((item, j) => (j === i ? { ...item, ...patch } : item)));
  return (
    <div className={panel}>
      <Form
        op="compra"
        title="Registrar compra"
        guardar={async (op, data) => {
          const result = await guardar(op, data);
          setItems([nuevo()]);
          return result;
        }}
        extra={{ detalles: items, tasa: x.tasa }}
        disabled={!x.tasa}
      >
        <Field name="proveedorId" label="Proveedor" options={x.proveedores.map((p) => [p.id, p.razonSocial])} />
        <Field name="numero" label="Factura del proveedor" />
        <Field name="control" label="Control" />
        <Field name="fecha" label="Emisión" type="date" value={x.fecha} />
        <Field
          name="condicionPago"
          label="Condición"
          options={[
            ['CONTADO', 'Contado'],
            ['CREDITO', 'Crédito'],
          ]}
        />
        <Field name="medio" label="Medio para contado" options={medios} />
        <Field
          name="concepto"
          optional
          label="ISLR · concepto y sujeto"
          options={[
            ['', 'Sin retención ISLR'],
            ...x.conceptos.map((c) => [c.id, c.id + ' · ' + c.nombre + ' (' + c.porcentaje + '%)']),
          ]}
        />
        <Field name="art5" type="checkbox" label="IVA · supuesto del artículo 5" />
        {items.map((item, i) => (
          <div key={i} className="col-span-full grid gap-2 sm:grid-cols-4">
            <label>
              Artículo
              <select
                className={control}
                value={item.productoId}
                onChange={(ev) =>
                  change(i, {
                    productoId: ev.target.value,
                    lote: '',
                    vence: '',
                    precioUnitarioUSD: x.productos.find((p) => p.id === ev.target.value)!.costoPromedioUSD,
                  })
                }
              >
                {x.productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            {(['cantidad', 'precioUnitarioUSD'] as const).map((key) => (
              <label key={key}>
                {key === 'cantidad' ? 'Cantidad' : 'Costo unitario USD'}
                <input
                  className={control}
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  required
                  value={item[key] || ''}
                  onChange={(ev) => change(i, { [key]: Number(ev.target.value) })}
                />
              </label>
            ))}
            {x.productos.find((p) => p.id === item.productoId)?.manejaLotes && (
              <>
                <label>
                  Lote
                  <input
                    className={control}
                    required
                    maxLength={50}
                    value={item.lote}
                    onChange={(e) => change(i, { lote: e.target.value })}
                  />
                </label>
                <label>
                  Vencimiento
                  <input
                    type="date"
                    className={control}
                    min={x.fecha}
                    required
                    value={item.vence}
                    onChange={(e) => change(i, { vence: e.target.value })}
                  />
                </label>
              </>
            )}
            <button
              type="button"
              disabled={items.length === 1}
              onClick={() => setItems(items.filter((_, j) => i !== j))}
            >
              Quitar
            </button>
          </div>
        ))}
        <button className={button} type="button" onClick={() => setItems([...items, nuevo()])}>
          Añadir línea
        </button>
        <p>
          IVA {usd(totals.totalIVAUSD)} · Total {usd(totals.totalUSD)}
        </p>
      </Form>
    </div>
  );
}
export function Operaciones({
  tab,
  estado: x,
  guardar,
  account,
}: {
  tab: TabType;
  estado: Estado;
  guardar: Guardar;
  account: SessionData;
}) {
  const can = (module: string) =>
    x.sede.acceso === 'TOTAL' && (account.admin || account.permissions[module]?.crear === true);
  const isClient = tab === 'clients';
  const ventas = x.facturas;
  const summary = [
    [
      'Ventas',
      ventas.reduce((a, f) => a + f.totalFacturaUSD, 0) - x.notas.reduce((a, n) => a + n.total_nota_usd, 0),
    ],
    ['Compras', x.compras.reduce((a, f) => a + f.totalFacturaUSD, 0)],
    ['Por cobrar', x.cuentas.filter((c) => c.tipo === 'cobro').reduce((a, c) => a + c.saldo, 0)],
    ['Por pagar', x.cuentas.filter((c) => c.tipo === 'pago').reduce((a, c) => a + c.saldo, 0)],
  ] as const;
  const display = (...names: string[]) => account.admin || names.some((n) => account.permissions[n]?.ver);
  const saleBook = (
    <Table
      title="Libro de ventas"
      headers={[
        'Fecha',
        'Factura',
        'Control',
        'Cliente',
        'RIF',
        'Base general USD',
        'Base reducida USD',
        'Exento USD',
        'Exonerado USD',
        'IVA USD',
        'IGTF USD',
        'Total USD',
        'Total VES',
        'Estado',
      ]}
      rows={x.facturas.map((f) => [
        f.fechaEmision,
        f.serie + '-' + f.numeroFactura,
        f.numeroControl,
        f.cliente.razonSocial,
        f.cliente.rifCedula,
        f.baseImponibleGeneralUSD,
        f.baseImponibleReducidaUSD,
        f.montoExentoUSD,
        f.montoExoneradoUSD,
        f.montoIVAGeneralUSD + f.montoIVAReducidoUSD,
        f.montoIGTFUSD,
        f.totalFacturaUSD,
        f.totalFacturaVES,
        f.estado,
      ])}
    />
  );
  const purchaseBook = (
    <Table
      title="Libro de compras"
      headers={[
        'Fecha',
        'Factura',
        'Control',
        'Proveedor',
        'RIF',
        'IVA USD',
        'Total USD',
        'Total VES',
        'Retención IVA VES',
        'Comprobante IVA',
        'ISLR VES',
        'Comprobante ISLR',
        'Estado',
      ]}
      rows={x.compras.map((f) => [
        f.fechaEmision,
        f.numeroFacturaProveedor,
        f.numeroControlProveedor,
        f.proveedor,
        f.rif,
        f.montoIVAGeneralUSD + f.montoIVAReducidoUSD,
        f.totalFacturaUSD,
        f.totalFacturaVES,
        f.retenido || 0,
        f.numeroComprobante || '',
        f.retenidoISLR || 0,
        f.comprobanteISLR || '',
        f.estado,
      ])}
    />
  );
  return (
    <div className="mx-auto max-w-7xl space-y-5 p-2 md:p-5">
      {isClient && <Crm x={x} guardar={guardar} escribir={can('clientes')} />}
      {tab === 'catalog' && (
        <Vitrina
          x={x}
          guardar={guardar}
          escribir={x.sede.acceso === 'TOTAL' && (account.admin || !!account.permissions.catalogo?.editar)}
        />
      )}
      {tab === 'transfers' && (
        <Movimientos
          editar={x.sede.acceso === 'TOTAL' && (account.admin || !!account.permissions.salidas?.editar)}
          nuevo={can('inventario')}
          aprobar={x.sede.acceso === 'TOTAL' && (account.admin || !!account.permissions.salidas?.anular)}
          x={x}
          guardar={guardar}
          escribir={can('salidas')}
          dinero={can('finanzas')}
        />
      )}
      {tab === 'inventory' && (
        <div className={account.profile?.modo_interfaz === 'lite' ? 'space-y-3' : 'space-y-3 md:hidden'}>
          {(display('salidas') || can('inventario')) && (
            <Movimientos
              editar={x.sede.acceso === 'TOTAL' && (account.admin || !!account.permissions.salidas?.editar)}
              nuevo={can('inventario')}
              aprobar={x.sede.acceso === 'TOTAL' && (account.admin || !!account.permissions.salidas?.anular)}
              movil
              x={x}
              guardar={guardar}
              escribir={can('salidas')}
              dinero={false}
            />
          )}
          <Vitrina inventario x={x} guardar={guardar} escribir={false} />
        </div>
      )}
      {tab === 'settings' && account.admin && (
        <>
          <details className={panel}>
            <summary className="cursor-pointer font-bold">Empresas y almacenes</summary>
            <EmpresaForm account={account} estado={x} guardar={guardar} />
            <h3 className="my-4 font-bold">Nuevo almacén en {x.sede.empresa.razonSocial}</h3>
            <Form op="sede" title="Crear almacén" guardar={guardar} extra={{ empresaId: x.sede.empresaId }}>
              <Field
                name="sucursalId"
                label="Sucursal"
                options={[
                  [x.sede.sucursalId, x.sede.sucursal.nombre],
                  ['', 'Nueva sucursal'],
                ]}
                optional
              />
              <Field name="sucursal" label="Nombre si es nueva" optional />
              <Field name="direccion" label="Dirección si es nueva" optional />
              <Field name="codigo" label="Código" />
              <Field name="almacen" label="Nombre de almacén" />
            </Form>
          </details>
        </>
      )}
      {tab === 'users' && (
        <section className={panel}>
          <h2 className="mb-3 font-bold">Acceso a {x.sede.empresa.razonSocial}</h2>
          <p className="mb-3 text-sm">
            Los administradores tienen acceso global. Para otros roles, asigna la empresa y los permisos de módulo
            y almacén.
          </p>
          {x.usuarios.map((u) => (
            <label className="mr-5 inline-flex items-center gap-2" key={u.id}>
              <input
                type="checkbox"
                checked={u.asignado}
                onChange={() =>
                  void guardar('asignar', {
                    empresaId: x.sede.empresaId,
                    usuarioId: u.id,
                    activo: !u.asignado,
                  }).catch(() => {})
                }
              />
              {u.usuario}
            </label>
          ))}
        </section>
      )}
      {(tab === 'dashboard' || tab === 'reports') && (
        <>
          <h1 className="text-2xl font-bold">
            {x.sede.empresa.razonSocial} · {x.sede.nombre}
          </h1>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summary.map(
              ([label, total], i) =>
                (i === 0
                  ? display('ventas', 'pos', 'libros', 'reportes')
                  : i === 1
                    ? display('compras', 'libros', 'retenciones', 'reportes')
                    : display('finanzas', 'reportes')) && (
                  <section className={panel} key={label}>
                    <p className="text-sm">{label}</p>
                    <strong className="text-xl">{usd(total)}</strong>
                  </section>
                ),
            )}
          </div>
          {display('ventas', 'pos', 'libros', 'reportes') && saleBook}
          {display('compras', 'libros', 'retenciones', 'reportes') && purchaseBook}
        </>
      )}
      {tab === 'sales' && x.facturas.length > 0 && (
        <Digital
          key={x.sede.id}
          x={x}
          guardar={guardar}
          permitir={account.admin || account.permissions.ventas?.anular === true}
        />
      )}
      {['reports', 'dashboard', 'fiscal', 'finance', 'sales'].includes(tab) && x.notas.length > 0 && (
        <Table
          title="Notas de crédito"
          headers={['Fecha', 'Nota', 'Factura', 'Motivo', 'IVA USD', 'IGTF USD', 'Total USD', 'A favor USD']}
          rows={x.notas.map((n) => [
            n.fecha_emision,
            n.numero_nota,
            n.origen,
            n.motivo,
            n.monto_iva_usd,
            n.monto_igtf_usd,
            n.total_nota_usd,
            n.credito_cliente_usd,
          ])}
        />
      )}
      {tab === 'inventory' && (
        <Table
          title="Lotes por vencimiento"
          headers={['Artículo', 'Lote', 'Vence', 'Cantidad', 'Estado']}
          rows={x.lotes.map((l) => [
            l.nombre,
            l.numero_lote,
            l.fecha_vencimiento,
            l.cantidad_disponible,
            l.fecha_vencimiento < x.fecha ? 'Vencido' : 'Vigente',
          ])}
        />
      )}
      {(tab === 'rrhh' || (['taxes', 'fiscal'].includes(tab) && display('retenciones'))) && (
        <React.Suspense fallback="Cargando retenciones…">
          <FiscalGT tab={tab} key={tab + x.sede.id} x={x} account={account} guardar={guardar} />
        </React.Suspense>
      )}
      {tab === 'fiscal' && (
        <>
          {display('libros') && saleBook}
          {purchaseBook}
        </>
      )}
      {(isClient || tab === 'suppliers') && (
        <>
          {can(isClient ? 'clientes' : 'proveedores') && (
            <details className={panel}>
              <summary className="mb-3 cursor-pointer font-bold">
                {isClient ? 'Nuevo cliente' : 'Nuevo proveedor'}
              </summary>
              <Form op={isClient ? 'cliente' : 'proveedor'} guardar={guardar} title="Guardar">
                <Field name="nombre" label="Nombre o razón social" />
                <Field name="rif" label="RIF o cédula" />
                <Field name="telefono" label="Teléfono" />
                <Field name="direccion" label="Dirección fiscal" />
                <Field name="email" label="Correo" type="email" optional />
                <Field name="diasCredito" label="Días de crédito" type="number" value={0} />
                <Field name="especial" label="Sujeto pasivo especial" type="checkbox" />
                {!isClient && <Field name="banco" label="Datos bancarios" optional />}
              </Form>
            </details>
          )}
          <Table
            title={isClient ? 'Clientes' : 'Proveedores'}
            headers={[
              'Documento',
              'Nombre',
              'Dirección',
              'Teléfono',
              'Correo',
              'Días de crédito',
              ...(isClient ? [] : ['Datos bancarios']),
            ]}
            rows={(isClient ? x.clientes : x.proveedores).map((p) => [
              'rif' in p ? p.rif : p.rifCedula,
              p.razonSocial,
              p.direccionFiscal,
              p.telefono,
              p.email,
              p.diasCredito,
              ...('datosBancarios' in p ? [p.datosBancarios] : []),
            ])}
          />
        </>
      )}
      {tab === 'inventory' && can('inventario') && (
        <details id="alta-producto" className={panel}>
          <summary className="mb-3 cursor-pointer font-bold">Nuevo producto o servicio</summary>
          <Form op="producto" guardar={guardar} title="Guardar producto">
            <Field name="codigo" label="Código" />
            <Field name="nombre" label="Nombre" />
            <Field
              name="tipo"
              label="Tipo"
              options={[
                ['BIEN', 'Bien'],
                ['SERVICIO', 'Servicio'],
              ]}
            />
            <Field
              name="clase"
              label="Clasificación"
              options={['GRAVADO_GENERAL', 'GRAVADO_REDUCIDO', 'EXENTO', 'EXONERADO'].map((v) => [v, v])}
            />
            <Field name="precio" label="Precio USD" type="number" />
            <Field name="costo" label="Costo USD" type="number" value={0} />
            <Field name="lotes" type="checkbox" label="Control por lote (iniciar en cero)" />
            <Field name="stock" label="Existencia inicial de bienes" type="number" value={0} />
            <Field name="minimo" label="Stock mínimo" type="number" value={0} />
          </Form>
        </details>
      )}
      {tab === 'purchases' && (
        <>
          {can('compras') &&
            (x.productos.length && x.proveedores.length ? (
              <CompraForm estado={x} guardar={guardar} />
            ) : (
              <p>Registra un proveedor y un producto antes de comprar.</p>
            ))}
          {purchaseBook}
        </>
      )}
      {tab === 'finance' && (
        <>
          <Table
            title="Cuentas por cobrar y pagar"
            headers={['Operación', 'Documento', 'Nombre', 'Vence', 'Saldo USD']}
            rows={x.cuentas.map((c) => [c.tipo, c.numero, c.nombre, c.vence, c.saldo])}
          />
          {can('finanzas') &&
            x.cuentas
              .filter((c) => c.saldo > 0)
              .map((c) => (
                <section key={c.id} className={panel}>
                  <h3 className="mb-3 font-bold">
                    {c.nombre} · {c.numero} · {usd(c.saldo)}
                  </h3>
                  <Form
                    op={c.tipo}
                    title={'Registrar ' + c.tipo}
                    guardar={guardar}
                    extra={{ id: c.id, tasa: x.tasa }}
                    disabled={!x.tasa}
                  >
                    <Field name="monto" label="Abono USD" type="number" value={c.saldo} />
                    <Field name="medio" label="Medio" options={medios} />
                  </Form>
                </section>
              ))}
        </>
      )}
      {tab === 'pos' && can('pos') && (
        <section className={panel}>
          <Form
            key={String(x.cajaAbierta)}
            op={x.cajaAbierta ? 'cerrar' : 'abrir'}
            title={x.cajaAbierta ? 'Cerrar caja' : 'Abrir caja'}
            guardar={guardar}
          >
            <Field
              name="monto"
              type="number"
              label={x.cajaAbierta ? 'Efectivo al cierre USD' : 'Fondo inicial USD'}
              value={0}
            />
          </Form>
        </section>
      )}
    </div>
  );
}
function Digital({ x, guardar, permitir }: { x: Estado; guardar: Guardar; permitir: boolean }) {
  const [id, setId] = useState('');
  const f = x.facturas.find((f) => f.id === id) || x.facturas[0];
  const notas = x.notas.filter((n) => n.factura_origen_id === f.id);
  async function pdf(n?: Estado['notas'][number]) {
    const { documentoDigital } = await import('../services/documentoDigital');
    const doc = documentoDigital(x.sede.empresa, f, n);
    doc.save((n?.numero_nota || f.numeroControl) + '.pdf');
  }
  return (
    <details className={panel}>
      <summary className="cursor-pointer font-bold">Facturas digitales y notas de crédito</summary>
      <select
        aria-label="Factura de origen"
        className={control}
        value={f.id}
        onChange={(e) => setId(e.target.value)}
      >
        {x.facturas.map((v) => (
          <option key={v.id} value={v.id}>
            {v.numeroControl} · {v.cliente.razonSocial} · {usd(v.totalFacturaUSD)}
          </option>
        ))}
      </select>
      <div className="my-3 flex flex-wrap gap-2">
        <button className={button} onClick={() => pdf()}>
          Factura PDF
        </button>
        {notas.map((n) => (
          <button key={n.id} className={button} onClick={() => pdf(n)}>
            {n.numero_nota} · PDF
          </button>
        ))}
      </div>
      {permitir && f.estado !== 'ANULADA_POR_NC' && (
        <Form
          key={f.id + notas.length}
          op="nota"
          title="Emitir nota de crédito"
          guardar={(op, data) => {
            const { motivo, ...cantidades } = data as Record<string, unknown>;
            return guardar(op, { facturaId: f.id, motivo, cantidades });
          }}
        >
          <p className="col-span-full">
            Indica las cantidades a devolver. Se descontarán de la deuda y el excedente quedará a favor del
            cliente.
          </p>
          {f.detalles.map(
            (l) =>
              l.id && (
                <label key={l.id}>
                  {l.descripcion} {l.lotes} · máximo {Number((l.cantidad - (l.devuelto || 0)).toFixed(4))}
                  <input
                    name={l.id}
                    className={control}
                    type="number"
                    required
                    step="0.0001"
                    min={0}
                    max={(l.cantidad - (l.devuelto || 0)).toFixed(4)}
                    defaultValue={0}
                  />
                </label>
              ),
          )}
          <Field name="motivo" label="Motivo de la devolución" />
        </Form>
      )}
    </details>
  );
}
