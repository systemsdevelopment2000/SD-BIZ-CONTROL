import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as api from '@sd/totales-venta';
import { calculateFiscalOperation } from '../src/services/fiscalEngine.ts';
import { casos } from './fixtures/casos-totales.mjs';

const esperado = JSON.parse(await readFile(new URL('./fixtures/totales-antes-del-piloto.json', import.meta.url)));

test('el paquete expone únicamente la operación pública en tiempo de ejecución', async () => {
  assert.deepEqual(Object.keys(api), ['calcularTotalesVenta']);
  await assert.rejects(import('@sd/totales-venta/dist/index.js'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
});

for (const { nombre, ...entrada } of casos) {
  test('núcleo: ' + nombre, () => {
    assert.deepEqual(api.calcularTotalesVenta(entrada), esperado[nombre]);
  });
  test('adaptador: ' + nombre, () => {
    const { lineas, emisor, tasaBCV, medioCobro, porcentajePagoEnDivisasEfectivo } = entrada;
    assert.deepEqual(
      calculateFiscalOperation(lineas, emisor, tasaBCV, medioCobro, porcentajePagoEnDivisasEfectivo),
      esperado[nombre]
    );
  });
}
