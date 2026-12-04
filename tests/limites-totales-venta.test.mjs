import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';

const root = new URL('../', import.meta.url);

test('el núcleo compila sin dependencias de la aplicación', async () => {
  const source = await readFile(new URL('packages/totales-venta/src/index.ts', root), 'utf8');
  const imports = ts.preProcessFile(source, true, true);
  assert.deepEqual(imports.importedFiles, []);
  assert.deepEqual(imports.referencedFiles, []);
  const manifest = JSON.parse(await readFile(new URL('packages/totales-venta/package.json', root)));
  assert.deepEqual(manifest.dependencies ?? {}, {});
  assert.deepEqual(Object.keys(manifest.exports), ['.']);
});
