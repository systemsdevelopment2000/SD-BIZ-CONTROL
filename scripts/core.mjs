import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const repository = 'systemsdevelopment2000/SD-CORE';
const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'core.autocrlf=false', ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
const digest = (b) => createHash('sha256').update(b).digest('hex');
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sibling = path.resolve(process.env.SD_CORE_PATH || '../SD-CORE');
const lockFile = 'sd-core.lock.json',
  cache = '.sd-core/manifest.json';
const pin = process.argv.includes('--pin'),
  verify = process.argv.includes('--verify');
if (pin) {
  assert.equal(git(sibling, 'status', '--porcelain').trim(), '', 'Revisa cambios locales en SD-CORE');
  const commit = git(sibling, 'rev-parse', 'HEAD').trim();
  const raw = git(sibling, 'show', commit + ':manifest.json');
  const { version, modules } = JSON.parse(raw);
  fs.writeFileSync(
    lockFile,
    JSON.stringify(
      {
        repository,
        commit,
        version,
        sha256: digest(raw),
        modules: Object.fromEntries(Object.entries(modules).map(([k, m]) => [k, m.version])),
      },
      null,
      2,
    ) + '\n',
  );
}
const lock = json(lockFile);
assert.equal(lock.repository, repository);
assert.match(lock.commit, /^[a-f0-9]{40}$/);
const check = (p, hash) => fs.existsSync(p) && fs.lstatSync(p).isFile() && digest(fs.readFileSync(p)) === hash;
function validate(raw) {
  assert.equal(digest(raw), lock.sha256, 'Manifiesto distinto a la versión fijada');
  const { version, files, modules } = JSON.parse(raw);
  assert.equal(version, lock.version);
  assert.deepEqual(
    Object.entries(modules).map(([k, v]) => [k, v.version]),
    Object.entries(lock.modules),
  );
  for (const [target, { module }] of Object.entries(files)) {
    assert.match(module, /^[a-z0-9-]+$/);
    assert.match(target, /^(src|server|scripts|packages|database)\/[a-zA-Z0-9_.\/-]+$/);
    assert.ok(!target.split('/').some((part) => !part || part.startsWith('.')));
  }
  return files;
}
function inspect() {
  const files = validate(fs.readFileSync(cache));
  for (const [p, { sha256 }] of Object.entries(files))
    assert.ok(check(p, sha256), 'Archivo del núcleo modificado o ausente: ' + p);
  console.log(
    'SD-CORE',
    lock.version,
    lock.commit.slice(0, 10),
    Object.keys(files).length,
    'archivos verificados',
  );
}
function install() {
  const work = fs.mkdtempSync(path.join(tmpdir(), 'sd-core-'));
  try {
    const key = process.env.SD_CORE_DEPLOY_KEY;
    let remote = 'https://github.com/' + repository + '.git';
    if (key) {
      fs.writeFileSync(path.join(work, 'identity'), Buffer.from(key.trim(), 'base64'), { mode: 0o600 });
      fs.writeFileSync(
        path.join(work, 'known_hosts'),
        '[ssh.github.com]:443 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n',
      );
      process.env.GIT_SSH_COMMAND =
        'ssh -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=18 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=known_hosts -i identity';
      remote = 'ssh://git@ssh.github.com:443/' + repository + '.git';
    } else if (fs.existsSync(path.join(sibling, '.git'))) remote = sibling;
    git(work, 'init', '-q');
    git(work, 'fetch', '--quiet', '--no-tags', '--depth=1', remote, lock.commit);
    fs.rmSync(path.join(work, 'identity'), { force: true });
    git(work, 'checkout', '--quiet', '--detach', lock.commit);
    const raw = fs.readFileSync(path.join(work, 'manifest.json')),
      files = validate(raw);
    const old = fs.existsSync(cache) ? json(cache).files : {};
    const paths = Object.entries(files);
    for (const [target, { module, sha256 }] of paths) {
      const src = path.join(work, 'packages', module, target);
      assert.ok(check(src, sha256), 'Distribución alterada: ' + target);
      if (fs.existsSync(target) && !check(target, sha256) && !check(target, old[target]?.sha256))
        throw Error('Se conserva la modificación local de ' + target + '. Revisa el archivo antes de reinstalar.');
    }
    for (const [target, { module }] of paths) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(work, 'packages', module, target), target);
    }
    fs.mkdirSync('.sd-core', { recursive: true });
    fs.writeFileSync(cache, raw);
  } finally {
    if (path.dirname(work) === tmpdir() && path.basename(work).startsWith('sd-core-'))
      fs.rmSync(work, { recursive: true, force: true, maxRetries: 3 });
    delete process.env.GIT_SSH_COMMAND;
  }
}
if (!verify && !check(cache, lock.sha256)) install();
inspect();
