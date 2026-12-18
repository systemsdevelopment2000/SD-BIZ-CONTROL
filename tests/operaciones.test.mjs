import { verificarContratoGT } from '../scripts/contrato-gt.mjs';
import { catalogo } from '../server/comercial.js';
import test from 'node:test';
import React from 'react';
import renderer from 'react-test-renderer';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { transaccion } from '../server/postgres.js';
import { partidas } from '../server/libro.js';

test('El caso mixto incluye ambas bases, exento, exonerado, IVA e IGTF', async () => {
  const t = JSON.parse(await readFile('tests/fixtures/totales-antes-del-piloto.json'))['valores por defecto'];
  const lines = partidas({ tipo: 'VENTAS', tasa: 93.1587, total: t.totalUSD, impuestos: t });
  assert.equal(lines.length, 8);
  assert.equal(
    lines.reduce((n, l) => n + Math.round(10000 * l.haber_usd), 0),
    559813,
  );
  assert.equal(
    lines.reduce((n, l) => n + Math.round(100 * l.haber_ves), 0),
    521515,
  );
});

test('PostgreSQL • compras, facturación, caja, inventario, cartera, roles y reversión', async (t) => {
  const db = new PGlite({ extensions: { 'uuid-ossp': uuid_ossp, pgcrypto } });
  t.after(() => db.close());
  await db.exec('create role anon; create role authenticated; create role service_role;');
  await db.exec(`create schema auth;
    create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
    grant usage on schema auth to authenticated;
    create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;`);
  for (let i = 0; i < 2; i++)
    for (const name of [
      'compatibilidad',
      'schema',
      'administracion',
      'acceso',
      'recuperacion-por-usuario',
      'respaldo-manual',
      'operaciones',
      'rol-api',
      ...(i === 0 ? ['gt-1.0.0'] : []),
      'ampliacion',
      'planes','fiscal-sd',
      'gt-1.1.0',
      'fiscal-enlaces',
      'comercial',
      ...(i === 0 ? ['rrhh-1.0'] : []),
      'pagos-rrhh',
      'salidas-gt',
    ]) {
      const sql = await readFile('database/' + name + '.sql', 'utf8');
      try {
        await db.exec(sql);
      } catch (err) {
        throw Error(
          name +
            ' ' +
            err.message +
            ' ' +
            err.detail +
            ' ' +
            sql.slice(Math.max(0, Number(err.position) - 60), Number(err.position) + 90),
        );
      }
    }
  await verificarContratoGT(db);
  const q = async (sql, params = []) => (await db.query(sql, params)).rows;
  assert.deepEqual(
    await q("select tablename from pg_tables where schemaname in ('public','sd_privado') and not rowsecurity"),
    [],
  );
  await db.exec('set role authenticated');
  await assert.rejects(q('select * from facturas_venta'), /permission denied/);
  await db.exec('reset role');
  const auth = randomUUID(),
    other = randomUUID();
  for (const [id, role] of [
    [auth, 'admin'],
    [other, 'almacen'],
  ])
    await q(
      "insert into usuarios(auth_user_id,email,nombre_completo,rol_id) select $1,$2,'Prueba',id from roles where clave=$3",
      [id, role, role],
    );
  await db.exec('set role sd_biz_api');
  let almacenId;
  const call = (op, data = {}, requestId = randomUUID(), id = auth) =>
    transaccion(db, id, { op, data, almacenId, requestId });
  const company = {
    razonSocial: 'Test',
    rif: 'J000000000',
    direccion: 'Calle',
    telefono: '123',
    email: 'a@b.c',
    codigo: 'A',
    sucursal: 'Principal',
    almacen: 'Principal',
    especial: true,
    igtf: true,
    retiene: true,
    islr: true,
  };
  almacenId = (await call('empresa', company)).id;
  const { sede, fecha } = await call('leer');
  assert.equal(sede.empresa.esAgentePercepcionIGTF,true)
  assert.equal((await call('leer')).plan,'pro')
  await assert.rejects(q("update sd_suscripcion set plan='lite'"),/permission denied/)
  await db.exec("reset role;update sd_suscripcion set plan='lite';set role sd_biz_api")
  const lite=await call('leer')
  assert.equal(lite.plan,'lite')
  for(const campo of ['asientos','cuentas','compras','proveedores','usuarios','conceptos'])assert.deepEqual(lite[campo],[])
  for(const op of ['compra','cobro','pago','proveedor','egreso','traspaso','empresa'])await assert.rejects(call(op),e=>e.httpStatus===403)
  await db.exec('reset role;set role authenticated')
  await q("select set_config('test.uid',$1,false)", [auth])
  assert.deepEqual(await q('select * from rrhh_empresas'),[])
  assert.equal((await q("select sd_fiscal_permiso('ver') permitido"))[0].permitido,false)
  await assert.rejects(q("insert into personal(nombre) values('No disponible')"),/row-level security/)
  await db.exec("reset role;update sd_suscripcion set plan='pro';set role sd_biz_api")

  await call('tasa', { tasa: 93.1587 });
  const tercero = { nombre: 'Test', rif: 'J000000001', telefono: '123', direccion: 'Calle', diasCredito: 15 };
  const clienteId = (await call('cliente', tercero)).id,
    proveedorId = (await call('proveedor', tercero)).id;
  const productoId = (
    await call('producto', {
      codigo: 'SKU',
      nombre: 'Test',
      clase: 'GRAVADO_GENERAL',
      tipo: 'BIEN',
      stock: 0,
      costo: 5,
      precio: 10,
      minimo: 0,
    })
  ).id;
  const doc = {
    medio: 'PAGO_MOVIL',
    tasa: 93.1587,
    condicionPago: 'CREDITO',
    clienteId,
    proveedorId,
    fecha,
    numero: '1',
    control: '22',
    detalles: [{ productoId, cantidad: 5, precioUnitarioUSD: 10 }],
    totalFacturaUSD: 58,
  };
  const compra = await call('compra', doc);
  assert.equal(compra.estado.productos[0].stockActual, 5);
  assert.equal(compra.estado.cuentas[0].saldo, 52);
  await assert.rejects(call('compra', doc), /unique/);
  await assert.rejects(
    call('venta', { ...doc, detalles: [...doc.detalles, ...doc.detalles], totalFacturaUSD: 116 }),
    /insuficiente/,
  );
  await assert.rejects(call('venta', { ...doc, totalFacturaUSD: 1 }), /total/);
  await assert.rejects(
    call('venta', { ...doc, detalles: [{ productoId, cantidad: 5, precioUnitarioUSD: 1 }] }),
    /precio/,
  );
  const after = await call('leer');
  assert.equal(after.productos[0].stockActual, 5);
  assert.equal(after.facturas.length, 0);
  assert.equal(after.asientos.length, 1);
  assert.equal(after.kardex.length, 1);
  const key = randomUUID();
  const venta = await call('venta', doc, key);
  assert.equal(venta.estado.facturas[0].numeroFactura, '00000001');
  assert.equal(venta.estado.productos[0].stockActual, 0);
  assert.equal((await call('venta', doc, key)).id, venta.id);
  for (const c of venta.estado.cuentas) {
    const pay = { id: c.id, monto: c.saldo, tasa: doc.tasa, medio: doc.medio };
    await call(c.tipo, pay);
    await assert.rejects(call(c.tipo, pay), /saldo/);
  }
  await call('compra', { ...doc, numero: '2', condicionPago: 'CONTADO' });
  const pos = {
    ...doc,
    condicionPago: 'CONTADO',
    pagoUSD: 60,
    pagoVES: 0,
    medio: 'DIVISA_EFECTIVO',
    totalFacturaUSD: 59.74,
  };
  await assert.rejects(call('pos', pos), /caja/);
  await call('abrir', { monto: 10 });
  await assert.rejects(call('pos', { ...pos, pagoUSD: 1 }), /importe/);
  await call('pos', pos);
  await call('cerrar', { monto: 69.74 });
  const final = await call('leer');
  assert.equal(final.facturas.length, 2);
  assert.equal(final.asientos.length, 6);
  assert.equal(
    final.cuentas.every((c) => c.saldo === 0),
    true,
  );
  assert.deepEqual(
    await q(
      'select asiento_id from asientos_detalles group by asiento_id having sum(debe_usd-haber_usd)<>0 or sum(debe_ves-haber_ves)<>0',
    ),
    [],
  );
  await assert.rejects(call('leer', {}, randomUUID(), other), /autorización/);
  const vite = await createServer({
    configFile: false,
    envFile: false,
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null },
  });
  t.after(() => vite.close());
  const { default: FiscalGT } = await vite.ssrLoadModule('/src/components/FiscalGT.tsx');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const html = renderToStaticMarkup(
    React.createElement(FiscalGT, { x: final, account: { profile: { usuario: 'admin' } } }),
  );
  assert.match(html, /Configuración fiscal/);
  const { conectar } = await vite.ssrLoadModule('/src/services/gtAdapter.js');
  conectar(
    final,
    { profile: { id: auth, email: 'prueba@example.org', nombre_completo: 'Prueba' }, admin: true },
    call,
    { ver: true },
    () => {},
  );
  for (const name of ['RetencionesPage', 'RetencionesMovilView']) {
    const module = await vite.ssrLoadModule('/packages/fiscal-gt/1.3.0/modules/retenciones/' + name + '.js');
    const vista = renderToStaticMarkup(React.createElement(module[name]));
    assert.match(vista, /Retenciones|Factura|Buzón/i);
  }
  const { Operaciones } = await vite.ssrLoadModule('/src/components/Operaciones.tsx');
  for (const tab of [
    'sales',
    'clients',
    'suppliers',
    'finance',
    'dashboard',
    'reports',
    'fiscal',
    'purchases',
    'users',
    'settings',
    'inventory',
    'catalog',
    'transfers',
    'pos',
  ]) {
    const tree = renderer.create(
      React.createElement(Operaciones, { tab, estado: final, account: { admin: true }, guardar: call }),
    );
    assert.ok(tree.toJSON(), tab);
    tree.unmount();
  }
  const { InvoiceScreen } = await vite.ssrLoadModule('/src/components/sales/InvoiceScreen.tsx');
  const invoice = renderer.create(
    React.createElement(InvoiceScreen, {
      empresa: final.sede.empresa,
      sede: final.sede,
      tasaBCV: { tasa: final.tasa },
      clientes: final.clientes,
      productos: final.productos,
      facturas: final.facturas,
      onEmitirFactura: async (f) => {
        const result = await call('venta', { ...f, tasa: final.tasa });
        return result.estado.facturas[0];
      },
    }),
  );
  const click = async (caption) => {
    const span = invoice.root.findAllByType('span').find((el) => el.children.join('') === caption);
    assert.ok(span, caption);
    await renderer.act(async () => {
      await span.parent.props.onClick();
    });
  };
  await click('Emitir Nueva Factura');
  await click('Confirmar venta');
  assert.match(JSON.stringify(invoice.toJSON()), /Existencia insuficiente/);
  assert.equal((await call('leer')).facturas.length, 2);
  await call('compra', { ...doc, numero: '3', condicionPago: 'CONTADO' });
  await click('Confirmar venta');
  assert.match(JSON.stringify(invoice.toJSON()), /Venta guardada/);
  assert.equal((await call('leer')).facturas.length, 3);
  invoice.unmount();
  await db.exec('reset role');
  await q("insert into roles_permisos select id,$1 from roles where clave='almacen'", [
    JSON.stringify({ inventario: { ver: true, crear: true }, almacenes: { [almacenId]: 'LECTURA' } }),
  ]);
  await q(
    'insert into usuarios_empresas(usuario_id,empresa_id) select id,$1 from usuarios where auth_user_id=$2',
    [sede.empresaId, other],
  );
  await db.exec('set role sd_biz_api');
  const second = await call('sede', {
    empresaId: sede.empresaId,
    sucursalId: sede.sucursalId,
    codigo: 'B',
    almacen: 'Otro',
  });
  assert.equal(second.estado.facturas.length, 0);
  assert.equal(second.estado.kardex.length, 0);
  await assert.rejects(transaccion(db, other, { op: 'leer', almacenId: second.id }), /autorización/);
  const restricted = await call('leer', {}, randomUUID(), other);
  assert.equal(restricted.productos.length, 1);
  assert.equal(restricted.facturas.length, 0);
  await assert.rejects(call('producto', {}, randomUUID(), other), /autorización/);
  const sku = (
    await call('producto', {
      codigo: 'LOT',
      nombre: 'Lote',
      lotes: true,
      tipo: 'BIEN',
      clase: 'GRAVADO_GENERAL',
      stock: 0,
      costo: 10,
      precio: 10,
      minimo: 0,
    })
  ).id;
  const item = { productoId: sku, cantidad: 3, precioUnitarioUSD: 10 };
  const concepto = compra.estado.conceptos.find((c) => c.id.endsWith(':PJD')).id;
  const loteDoc = {
    ...doc,
    numero: 'L1',
    concepto,
    detalles: [
      { ...item, lote: 'B', vence: '2099-01-01' },
      { ...item, lote: 'A', vence: '2098-01-01' },
    ],
  };
  const entrada = await call('compra', loteDoc);
  assert.ok(entrada.estado.compras.find((c) => c.id === entrada.id).retenidoISLR > 0);
  const salida = await call('venta', { ...doc, detalles: [{ ...item, cantidad: 5 }] });
  const factura = salida.estado.facturas[0];
  assert.equal(factura.medioEmision, 'DIGITAL');
  assert.equal(salida.estado.lotes[0].cantidad_disponible, 0);
  const nota = (n) => ({ facturaId: salida.id, motivo: 'Retorno', cantidades: { [factura.detalles[0].id]: n } });
  const parcial = await call('nota', nota(2));
  const { documentoDigital } = await vite.ssrLoadModule('/src/services/documentoDigital.ts');
  for (const n of [undefined, parcial.estado.notas[0]])
    assert.ok(documentoDigital(sede.empresa, factura, n).output().startsWith('%PDF'));
  assert.equal(parcial.estado.lotes[0].cantidad_disponible, 2);
  assert.equal(parcial.estado.notas[0].total_nota_usd, 23.2);
  await assert.rejects(call('nota', nota(4)), /supera/);
  const cierre = await call('nota', nota(3));
  assert.equal(cierre.estado.facturas[0].estado, 'ANULADA_POR_NC');
  assert.deepEqual(
    cierre.estado.lotes.map((z) => z.cantidad_disponible),
    [3, 3],
  );
  await assert.rejects(call('nota', nota(1)), /disponible/);
  const paid = await call('nota', {
    facturaId: final.facturas[0].id,
    motivo: 'Devolución de contado',
    cantidades: { [final.facturas[0].detalles[0].id]: 5 },
  });
  assert.equal(paid.estado.notas[0].credito_cliente_usd, 59.74);
  assert.deepEqual(await catalogo(db, almacenId), []);
  const b = { producto: sku, publicado: true, telefono: '584120000000' };
  await call('publicar', b);
  const listado = await catalogo(db, almacenId);
  assert.equal(listado.length, 1);
  assert.equal(listado[0].disponible, true);
  assert.deepEqual(Object.keys(listado[0]).sort(), [
    'categoria',
    'descripcion',
    'disponible',
    'imagen',
    'nombre',
    'precio',
    'telefono',
    'tienda',
  ]);
  await call('publicar', { ...b, publicado: false });
  assert.deepEqual(await catalogo(db, almacenId), []);
  const crm = await call('crm', {
    cliente: clienteId,
    nota: 'Seguimiento',
    importe: 50,
    canal: 'Correo',
    etapa: 'Propuesta',
  });
  assert.equal(crm.estado.crm[0].importe, 50);
  const mov = { motivo: 'Prueba', destino: second.id, items: [{ id: sku, cantidad: 4 }] };
  await assert.rejects(call('salida', { ...mov, motivo: 'ab' }), /motivo/);
  const solicitud = await call('traslado', {
    ...mov,
    solicitante: 'Persona',
    unidad_solicitante: 'Taller',
    vehiculo_placa: 'Prueba',
  });
  const sol = solicitud.estado.movimientos.find((m) => m.id === solicitud.id).solicitud;
  assert.equal(sol.unidad_solicitante, 'Taller');
  assert.equal(sol.estado, 'por_aprobar');
  const { Tablero } = await vite.ssrLoadModule('/src/components/SalidasGT.tsx');
  assert.match(renderToStaticMarkup(React.createElement(Tablero, { lista: [sol] })), /Persona/);
  const { descargarOrdenSalidaPdf } = await vite.ssrLoadModule(
    '/packages/fiscal-gt/1.3.0/modules/salidas/salidaPdf.js',
  );
  assert.ok((await descargarOrdenSalidaPdf(sol)).startsWith('%PDF'));
  await call('aprobar', { id: solicitud.id });
  const edicion = await call('editarSalida', {
    id: solicitud.id,
    motivo: 'Revisada',
    cantidades: [4],
    nota: 'Control',
  });
  const revisada = edicion.estado.movimientos.find((m) => m.id === solicitud.id).solicitud;
  assert.equal(revisada.estado, 'por_aprobar');
  assert.deepEqual(
    revisada.historial.map((h) => h.evento),
    ['creada', 'aprobada', 'editada'],
  );
  assert.deepEqual(
    solicitud.estado.lotes.map((z) => z.cantidad_disponible),
    [3, 3],
  );
  await assert.rejects(call('ejecutar', { id: solicitud.id }), /aprobar/);
  await call('aprobar', { id: solicitud.id });
  const tr = await call('ejecutar', { id: solicitud.id });
  await assert.rejects(call('ejecutar', { id: solicitud.id }), /disponible/);
  const cancelar = await call('traslado', mov);
  await call('cancelar', { id: cancelar.id, motivo: 'Sin despacho' });
  await assert.rejects(call('aprobar', { id: cancelar.id }), /disponible/);
  assert.deepEqual(
    tr.estado.lotes.map((l) => l.cantidad_disponible),
    [0, 2],
  );
  await assert.rejects(call('recepcion', { id: tr.id }), /cerrado/);
  const original = almacenId;
  almacenId = second.id;
  await assert.rejects(call('recepcion', { id: tr.id, conteo: [2, 1] }), /justifica/);
  const recibido = { id: tr.id, conteo: [2, 1], motivos: ['Faltante', ''] };
  assert.deepEqual(
    (await call('recepcion', recibido)).estado.lotes.map((l) => l.cantidad_disponible),
    [2, 1],
  );
  await assert.rejects(call('recepcion', recibido), /cerrado/);
  assert.equal((await q('select estado from traslados_transito where id=$1', [tr.id]))[0].estado, 'recibido');
  almacenId = original;
  const tmp = await call('salida', { ...mov, items: [{ id: sku, cantidad: 2 }], temporal: true });
  await call('aprobar', { id: tmp.id });
  await call('ejecutar', { id: tmp.id });
  assert.deepEqual(
    (await call('retorno', { id: tmp.id })).estado.lotes.map((l) => l.cantidad_disponible),
    [1, 2],
  );
  const ent = await call('entrada', { items: [{ id: productoId, cantidad: 1 }], motivo: 'Reposición' });
  const { docEntradaMovil } = await vite.ssrLoadModule(
    '/packages/fiscal-gt/1.3.0/modules/inventario/inventarioMovilPdf.js',
  );
  const comprobante = docEntradaMovil(
    {
      movId: ent.id,
      at: fecha,
      almacen: 'Principal',
      producto: { id: productoId, nombre: 'Test', unidad: 'UND', sku: 'SKU' },
      cantidad: 1,
    },
    { nombre: 'Prueba' },
  );
  assert.match(comprobante.sol.codigo, /^ENT-/);
  assert.ok((await descargarOrdenSalidaPdf(comprobante.sol, undefined, comprobante.opciones)).startsWith('%PDF'));
  const [pase] = await q('select * from salidas_temporales where id=$1', [tmp.id]);
  assert.equal(pase.estado, 'finalizada');
  const { descargarSalidaTemporalPdf } = await vite.ssrLoadModule(
    '/packages/fiscal-gt/1.3.0/modules/salidas/salidaTemporalPdf.js',
  );
  assert.ok((await descargarSalidaTemporalPdf(pase)).startsWith('%PDF'));
  const fondos = { motivo: 'Prueba', moneda: 'USD', cantidad: 15, destino: second.id };
  await assert.rejects(call('egreso', fondos), /insuficiente/);
  await call('ingreso', fondos);
  assert.equal((await call('traspaso', fondos)).estado.fondos[0].saldo, 0);
  await call('ingreso', fondos);

  assert.deepEqual(
    await q(
      'select asiento_id from asientos_detalles group by asiento_id having sum(debe_usd-haber_usd)<>0 or sum(debe_ves-haber_ves)<>0',
    ),
    [],
  );
  await db.exec('reset role;set role authenticated');
  await q("select set_config('test.uid',$1,false)", [other]);
  assert.deepEqual(await q('select * from retenciones'), []);
  assert.deepEqual(await q('select * from solicitudes_salida'), []);
  const adjunto = (i) =>
    q("insert into salidas_adjuntos(modulo,ref_id,path,nombre,tamano) values('traslado',$1,$2,'archivo.pdf',10)", [
      tr.id,
      tr.id + '/' + i + '.pdf',
    ]);
  await assert.rejects(adjunto(9), /row-level security/);
  await assert.rejects(q("insert into personal(nombre) values('Sin acceso')"), /row-level security/);
  await assert.rejects(q('select * from sd_publicaciones'), /permission denied/);
  assert.deepEqual(await q('select * from sd_gt_proveedores'), []);
  await q("select set_config('test.uid',$1,false)", [auth]);
  assert.ok((await q('select * from retenciones')).length > 0);
  for (let i = 0; i < 4; i++) await adjunto(i);
  await assert.rejects(adjunto(5), /cuatro/);
  assert.equal((await q('select * from salidas_adjuntos')).length, 4);
  await assert.rejects(q("update solicitudes_salida set motivo='x'"), /permission denied/);
  const [persona] = await q(
    "insert into personal(nombre,apellido,sueldo_base) values('Caso','Prueba',250) returning id,ficha_nro",
  );
  assert.ok(persona.ficha_nro);
  assert.equal((await q('select * from personal_sueldos where personal_id=$1', [persona.id])).length, 1);
  const [periodoPrueba] = await q("insert into nomina_periodos(codigo,total_usd) values('N-01',10) returning id");
  const [renglon] = await q(
    "insert into nomina_renglones(periodo_id,personal_id,nombre,neto_usd,estado) values($1,$2,'Prueba',10,'por_pagar') returning id",
    [periodoPrueba.id, persona.id],
  );
  await assert.rejects(q('select sd_pagar_nomina($1,$2,8)', [renglon.id, almacenId]), /importe/);
  await q('select sd_pagar_nomina($1,$2,10)', [renglon.id, almacenId]);
  await assert.rejects(q('select sd_pagar_nomina($1,$2,10)', [renglon.id, almacenId]));
  assert.equal(
    (await q('select estado from nomina_periodos where id=$1', [periodoPrueba.id]))[0].estado,
    'pagada',
  );
  const { resumirPermisos, detallePermisos } = await vite.ssrLoadModule(
    '/packages/fiscal-gt/1.3.0/modules/rrhh/ControlPermisos.js',
  );
  const permisosPrueba = ['2 días', '3 horas', '1 día'].map((duracion, i) => ({
    personal_id: persona.id,
    tipo: 'permiso',
    fecha_desde: '2026-01-10',
    solicitud: { tiempo_solicitado: duracion },
    estado: i === 2 ? 'cancelado' : 'activo',
  }));
  assert.equal(resumirPermisos(permisosPrueba, '2026').get(persona.id).dias, 2);
  assert.equal(detallePermisos(permisosPrueba, '2026', persona.id).length, 1);
  const { RrhhPage } = await vite.ssrLoadModule('/packages/fiscal-gt/1.3.0/modules/rrhh/RrhhPage.js');
  assert.match(renderToStaticMarkup(React.createElement(RrhhPage)), /Organigrama/);
  const { Productos } = await vite.ssrLoadModule('/src/components/Catalogo.tsx');
  const ficha = renderToStaticMarkup(React.createElement(Productos, { lista: listado }));
  assert.match(ficha, /wa.me\/584120000000/);
  assert.match(ficha, /Disponible/);

  assert.equal((await q('select * from sd_gt_proveedores')).length, 1);
  await assert.rejects(q('update retenciones set monto=0'), /contabilizada/);
  const registro = await q("select retencion_factura_registrar($1::jsonb,'[]'::jsonb) r", [
    JSON.stringify({
      empresa_id: sede.empresaId,
      rol: 'practicada',
      solo_documento: true,
      rif: tercero.rif,
      proveedor_id: proveedorId,
      factura_nro: 'EXT',
      factura_control: '100',
      factura_fecha: fecha,
      factura_total: 116,
      iva_monto: 16,
      moneda: 'USD',
      tasa: doc.tasa,
    }),
  ]);
  assert.ok(registro[0].r.factura.id);
  await q("select retencion_lineas_registrar($1,$2::jsonb,$3,'Prueba')", [
    registro[0].r.factura.id,
    JSON.stringify([{ tipo: 'IVA', monto: 12, base: 100, porcentaje: 75, iva_monto: 16, fecha }]),
    fecha.slice(0, 7).replace('-', ''),
  ]);
  assert.equal((await q("select count(*)::int n from pg_policies where policyname ~ '^gt_[0-9]+'"))[0].n, 118);
  const [metadatos] = await q(
    "select (select count(*)::int from pg_proc where pronamespace='public'::regnamespace and proname like 'retenc%') rutinas, (select count(*)::int from pg_trigger where not tgisinternal and tgname like 'trg_retenc%') disparadores",
  );
  assert.equal(metadatos.rutinas, 89);
  assert.equal(metadatos.disparadores, 72);
  const [inbox] = await q(
    "insert into retencion_facturas_externas(id,empresa_id,empresa_nombre,proveedor_nombre,factura_numero,monto_total,monto_bs) values('ext-101',$1,'Otra','Proveedor','101',100,100) returning *",
    [sede.empresaId],
  );
  assert.equal(inbox.empresa_nombre, company.razonSocial);
  assert.equal(inbox.created_by_name, 'Prueba');
  await assert.rejects(
    q(
      "insert into retencion_facturas_externas(id,empresa_id,empresa_nombre,proveedor_nombre,estatus) values('ext-102',$1,'Otra','Prueba','retenida')",
      [sede.empresaId],
    ),
    /RET_BUZON_ESTATUS/,
  );
  const [reint] = await q('select retencion_reintegro_guardar($1::jsonb) item', [
    JSON.stringify({
      empresa_id: sede.empresaId,
      documento_id: registro[0].r.factura.id,
      clave_origen: 'prueba',
      datos: {},
      monto: 12,
      moneda: 'USD',
      monto_bs: 1117.9,
      monto_usd: 12,
    }),
  ]);
  const [caja] = await q("select * from sd_gt_cajas where empresa_id=$1 and moneda='USD'", [sede.empresaId]);
  const cobrar = () =>
    q("select tesoreria_cobrar_reintegro_retencion($1,$2,'general','DEP-02','soporte.pdf',12,'USD',$3) id", [
      reint.item.id,
      caja.id,
      fecha,
    ]);
  const [cobrado] = await cobrar();
  assert.equal((await cobrar())[0].id, cobrado.id);
  assert.equal((await q('select * from movimientos_caja where caja_id=$1', [caja.id])).length, 1);
  await q('select retencion_periodos_generar($1)', [Number(fecha.slice(0, 4))]);
  assert.ok((await q('select * from retencion_periodos')).length);
  const [periodo] = await q(
    "select (retencion_periodo_de(tipo,comprobante_periodo,quincena,factura_fecha)).id pid from retenciones where tipo='IVA' and factura_nro='L1'",
  );
  assert.ok(periodo.pid);
  assert.ok((await q('select retencion_periodo_declarar($1) n', [periodo.pid]))[0].n > 0);
  await q("select retencion_periodo_reabrir($1,'Revisión de prueba')", [periodo.pid]);
  assert.ok((await q('select * from sd_gt_ordenes')).length);
  for (const v of [
    'sd_gt_usuarios',
    'sd_gt_proveedores',
    'sd_gt_compras',
    'sd_gt_servicios',
    'retencion_facturas_resumen',
    'retencion_contraparte_estado',
    'retencion_documentos_por_origen',
    'origen_facturas_adjuntos_estado',
    'origenes_sin_factura',
  ])
    await q('select * from ' + v + ' limit 1');
  await db.exec('reset role');
  await assert.rejects(q('delete from facturas_compra where id=$1', [compra.id]), /RET_ORIGEN_CON_DOCUMENTO/);
  const setPerfil = async (config) => {
    await db.exec('reset role');
    await q("update roles_permisos set permisos=$1 where rol_id=(select id from roles where clave='almacen')", [
      JSON.stringify(config),
    ]);
    await db.exec('set role authenticated');
    await q("select set_config('test.uid',$1,false)", [other]);
  };
  await setPerfil({ retenciones: { ver: true, crear: true, editar: true }, almacenes: { [almacenId]: 'TOTAL' } });
  assert.deepEqual(await q('select * from retenciones'), []);
  await setPerfil({ retenciones: { ver: true }, almacenes: { [almacenId]: 'LECTURA', [second.id]: 'LECTURA' } });
  assert.ok((await q('select * from retenciones')).length);
  assert.deepEqual(await q("update retencion_facturas_externas set estatus='en_revision' returning id"), []);
  await setPerfil({
    retenciones: { ver: true, crear: true, editar: true },
    almacenes: { [almacenId]: 'TOTAL', [second.id]: 'TOTAL' },
  });
  assert.equal((await q("update retencion_facturas_externas set estatus='en_revision' returning id")).length, 1);
  await assert.rejects(cobrar(), /Tesorería/);
  await q("select set_config('test.uid',$1,false)", [auth]);
  const { aRetencion } = await vite.ssrLoadModule(
    '/packages/fiscal-gt/1.3.0/modules/libroFiscal/retencionesFiscal.repository.js',
  );
  const { armarTxtIva } = await import('../packages/fiscal-gt/1.3.0/modules/retenciones/txtSeniatIva.js');
  const { armarXmlIslr } = await import('../packages/fiscal-gt/1.3.0/modules/retenciones/xmlSeniatIslr.js');
  const filas = (await q("select row_to_json(r) as fila from retenciones r where factura_nro='L1'")).map((x) =>
    aRetencion(x.fila),
  );
  for (const exportar of [armarTxtIva, armarXmlIslr]) {
    const archivo = exportar({
      filas,
      periodo: fecha.slice(0, 7).replace('-', ''),
      rifAgente: company.rif,
      razonSocial: company.razonSocial,
    });
    assert.equal(archivo.lineas, 1);
    assert.deepEqual(archivo.faltan, []);
    assert.ok(archivo.contenido.includes(tercero.rif));
  }
});
