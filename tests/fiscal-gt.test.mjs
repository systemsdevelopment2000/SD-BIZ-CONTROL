import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {
  calcularRetencionIslr,
  calcularRetencionIva,
  CONFIG_RETENCION_DEFECTO,
} from '../packages/fiscal-gt/1.1.0/modules/libroFiscal/retencionesCalculo.js';
import { conceptosDeFilaGt } from '../packages/fiscal-gt/1.1.0/conceptos.js';
test('GT fiscal 1.1.0 · integridad del módulo instalado', async () => {
  const dir = 'packages/fiscal-gt/1.1.0/';
  const { rev, fuentes, hashes, sql } = JSON.parse(await readFile(dir + 'manifest.json'));
  assert.equal(rev, '268822096d64985ca2b4f2641d977f408e4d1e66');
  assert.equal(Object.keys(fuentes).length, 149);
  for (const [name, digest] of Object.entries(sql)) {
    const ddl = (await readFile('database/' + name + '.sql', 'utf8')).replaceAll('\r', '');
    assert.equal(createHash('sha256').update(ddl).digest('hex'), digest, name);
  }
  for (const [path, expected] of Object.entries(hashes)) {
    const content = (await readFile(dir + path, 'utf8')).replaceAll('\r', '');
    assert.equal(createHash('sha256').update(content).digest('hex'), expected, path);
  }
});
test('GT · mínimo, sustraendo, IVA y sujetos del catálogo', () => {
  const cfg = { ...CONFIG_RETENCION_DEFECTO, valorUt: 43, esAgenteRetencionIva: true };
  const [pj, pn] = conceptosDeFilaGt({ codigo: '001', pnr: 3, pjd: 2, activo: true });
  const calcular = (concepto, montoPago) =>
    calcularRetencionIslr({ moneda: 'USD', tasa: 100, concepto, montoPago }, cfg);
  assert.equal(calcular(pj, 100).montoRetenido, 2);
  assert.equal(calcular(pn, 10).montoRetenido, 0);
  assert.ok(calcular(pn, 100).sustraendo > 0);
  assert.equal(
    calcularRetencionIva({ baseImponible: 100, ivaFactura: 16, supuesto: { pct: 100, texto: 'Artículo 5' } }, cfg)
      .montoRetenido,
    16,
  );
});
