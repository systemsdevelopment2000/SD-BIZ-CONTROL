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
    ]) {
      await db.exec(await readFile('database/' + name + '.sql', 'utf8'));
    }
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
  };
  almacenId = (await call('empresa', company)).id;
  const { sede, fecha } = await call('leer');
  assert.equal(sede.empresa.esAgentePercepcionIGTF, true);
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
  const { Operaciones } = await vite.ssrLoadModule('/src/components/Operaciones.tsx');
  for (const tab of [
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
});
