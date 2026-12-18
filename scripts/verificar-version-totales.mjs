import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('Ejecuta la demostración con npm run verificar:totales-version');

const root = fileURLToPath(new URL('../', import.meta.url));
const sandboxRoot = resolve(root);
const temporary = await mkdtemp(join(sandboxRoot, '.sd-totales-version-'));
const packagePath = 'packages/totales-venta';
const packageName = '@sd/totales-venta';

const runNpm = (...args) => execFileSync(process.execPath, [npm, ...args], {
  cwd: temporary, stdio: 'inherit'
});
const readJson = async path => JSON.parse(await readFile(join(temporary, path), 'utf8'));
const artifact = version => './' + packagePath + '/releases/sd-totales-venta-' + version + '.tgz';

async function verifyVersion(expected) {
  const lock = await readJson('package-lock.json');
  const installed = await readJson('node_modules/@sd/totales-venta/package.json');
  const entry = lock.packages['node_modules/@sd/totales-venta'];
  assert.equal(installed.version, expected);
  assert.equal(entry.version, expected);
  assert.equal(entry.resolved, 'file:' + artifact(expected).slice(2));
  assert.match(entry.integrity, /^sha512-/);
  console.log('Verificando consumidor con @sd/totales-venta ' + expected);
  runNpm('test');
}

try {
  for (const path of ['product.config.js','sd-core.lock.json','.sd-core','package.json', 'package-lock.json', 'tsconfig.json', 'src', 'tests', 'api', 'database', 'server', 'scripts','packages/fiscal-gt', packagePath]) {
    await cp(join(root, path), join(temporary, path), {
      recursive: true,
      filter: source => basename(source) !== 'dist' && basename(source) !== 'node_modules'
    });
  }

  runNpm('ci', '--offline', '--no-audit', '--ignore-scripts');
  await verifyVersion('0.1.0');

  const manifest = packagePath + '/package.json';
  const next = { ...await readJson(manifest), version: '0.1.1' };
  await writeFile(join(temporary, manifest), JSON.stringify(next, null, 2) + '\n');
  const changelog = join(temporary, packagePath, 'CHANGELOG.md');
  const previous = await readFile(changelog, 'utf8');
  await writeFile(changelog, previous.replace('## 0.1.0', '## 0.1.1\n\n- Demostración local de una actualización compatible.\n\n## 0.1.0'));
  runNpm('pack', './' + packagePath, '--pack-destination', './' + packagePath + '/releases');
  runNpm('install', artifact('0.1.1'), '--offline', '--no-audit', '--ignore-scripts');
  await verifyVersion('0.1.1');

  runNpm('install', artifact('0.1.0'), '--offline', '--no-audit', '--ignore-scripts');
  await verifyVersion('0.1.0');
  console.log('Adopción y reversión verificadas en una copia temporal.');
} finally {
  if (dirname(resolve(temporary)) === sandboxRoot && basename(temporary).startsWith('.sd-totales-version-')) {
    await rm(temporary, { recursive: true, force: true, maxRetries: 3 });
  }
}
