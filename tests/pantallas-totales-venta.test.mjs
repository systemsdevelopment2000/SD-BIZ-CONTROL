import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import React from 'react';
import renderer from 'react-test-renderer';
import { createServer } from 'vite';

const esperado = JSON.parse(await readFile(new URL('./fixtures/totales-antes-del-piloto.json', import.meta.url)));
const producto = {
  id: 'prod-prueba',
  codigoInterno: 'PRUEBA',
  nombre: 'Artículo de prueba',
  precioVentaUSD: 7.33759,
  clasificacionFiscal: 'GRAVADO_GENERAL',
  alicuotaIVAPorcentaje: 16,
  stockActual: 20
};
const props = {
  empresa: {
    id: 'emp-prueba',
    esSujetoPasivoEspecial: true,
    esAgentePercepcionIGTF: true,
    medioEmisionPredeterminado: 'FORMA_LIBRE'
  },
  clientes: [{ id: 'cliente-prueba', razonSocial: 'Cliente de prueba', rifCedula: 'PRUEBA' }],
  productos: [producto],
  tasaBCV: { tasa: 93.1587 }
};

let vite;
const fetchOriginal = globalThis.fetch;

before(async () => {
  globalThis.fetch = () => { throw new Error('Las pruebas de totales no admiten solicitudes de red'); };
  vite = await createServer({
    configFile: false,
    envFile: false,
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null }
  });
});

after(async () => {
  try { await vite?.close(); } finally { globalThis.fetch = fetchOriginal; }
});

function clickButton(tree, caption) {
  const buttons = tree.root.findAllByType('button').filter(button =>
    button.findAllByType('span').some(span => span.children.join('') === caption)
  );
  assert.equal(buttons.length, 1, caption);
  renderer.act(() => buttons[0].props.onClick());
}

function checkInvoice(invoice, totals) {
  assert.ok(invoice, 'la pantalla entregó el documento al llamador');
  assert.equal(invoice.subtotalBrutoUSD, totals.subtotalBrutoUSD);
  assert.equal(invoice.baseImponibleGeneralUSD, totals.baseImponibleGeneralUSD);
  assert.equal(invoice.montoIVAGeneralUSD, totals.montoIVAGeneralUSD);
  assert.equal(invoice.aplicaIGTF, totals.aplicaIGTF);
  assert.equal(invoice.montoIGTFUSD, totals.montoIGTFUSD);
  assert.equal(invoice.totalFacturaUSD, totals.totalUSD);
  assert.equal(invoice.totalFacturaVES, totals.totalVES);
}

test('Facturación Lite conserva la emisión y oculta el simulador', async (t) => {
  const { InvoiceScreen } = await vite.ssrLoadModule('/src/components/sales/InvoiceScreen.tsx');
  let emitted;
  const tree = renderer.create(React.createElement(InvoiceScreen, {
    ...props, advanced: false, facturas: [], onEmitirFactura: invoice => { emitted = invoice; }
  }));
  t.after(() => tree.unmount());
  assert.equal(tree.root.findAllByType('span').some(span => span.children.join('').includes('Simulador Didáctico')), false);
  clickButton(tree, 'Emitir Nueva Factura');
  clickButton(tree, 'Confirmar y Timbrar Factura Legal');
  checkInvoice(emitted, esperado['factura de un ítem']);
});

test('Facturación Pro muestra el simulador', async (t) => {
  const { InvoiceScreen } = await vite.ssrLoadModule('/src/components/sales/InvoiceScreen.tsx');
  const tree = renderer.create(React.createElement(InvoiceScreen, {
    ...props, advanced: true, facturas: [], onEmitirFactura() {}
  }));
  t.after(() => tree.unmount());
  clickButton(tree, 'Simulador Didáctico (Pág. 31)');
});

test('POS cobra dos unidades con los totales del motor previo', async (t) => {
  const { PosScreen } = await vite.ssrLoadModule('/src/components/pos/PosScreen.tsx');
  let emitted;
  const tree = renderer.create(React.createElement(PosScreen, {
    ...props, onCompletarVentaPOS: invoice => { emitted = invoice; }
  }));
  t.after(() => tree.unmount());
  const product = tree.root.findAllByType('div').find(node =>
    typeof node.props.onClick === 'function' &&
    node.findAllByType('h4').some(title => title.children.join('') === producto.nombre)
  );
  assert.ok(product, 'el catálogo muestra el artículo de prueba');
  renderer.act(() => product.props.onClick());
  renderer.act(() => product.props.onClick());
  clickButton(tree, 'COBRAR (F12)');
  clickButton(tree, 'Imprimir Ticket & Finalizar Venta');
  assert.equal(emitted?.detalles[0].cantidad, 2);
  checkInvoice(emitted, esperado['efectivo POS de dos ítems']);
});
