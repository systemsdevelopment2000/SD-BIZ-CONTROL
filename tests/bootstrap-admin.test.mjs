import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const script = fileURLToPath(new URL('../scripts/crear-admin.js', import.meta.url));

test('el alta local crea administrador con clave inicial y cambio obligatorio', async (t) => {
  let authInput;
  let profile;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json');
    const done = value => res.end(JSON.stringify(value));
    if (url.pathname === '/rest/v1/roles') return done({ id: 'rol-admin' });
    if (url.pathname === '/rest/v1/usuarios' && req.method === 'GET') return done(profile ? [{ id: 'perfil-admin' }] : []);
    if (req.method === 'POST') {
      let raw = '';
      for await (const part of req) raw += part;
      if (url.pathname === '/auth/v1/admin/users') {
        authInput = JSON.parse(raw);
        return done({ id: 'auth-admin', email: authInput.email, app_metadata: authInput.app_metadata, user_metadata: {} });
      }
      if (url.pathname === '/rest/v1/usuarios') {
        profile = JSON.parse(raw);
        res.statusCode = 201;
        return res.end();
      }
    }
    res.statusCode = 404;
    return done({ message: 'Ruta de prueba no prevista' });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const env = {
    ...process.env,
    SUPABASE_URL: 'http://127.0.0.1:' + server.address().port,
    SUPABASE_SERVICE_ROLE_KEY: 'local-service-test',
    SD_ADMIN_PASSWORD: '',
    SD_ALLOW_REMOTE_BOOTSTRAP: ''
  };
  await run(process.execPath, [script], { env, timeout: 5000 });
  assert.equal(authInput.password, '123456');
  assert.match(authInput.email, /^.+@cuentas\.sd-biz\.invalid$/);
  assert.equal(authInput.app_metadata.cambio_clave, true);
  assert.equal(profile.usuario, 'administrador');
  assert.equal(profile.rol_id, 'rol-admin');
  assert.equal(profile.auth_user_id, 'auth-admin');
  await assert.rejects(run(process.execPath, [script], { env, timeout: 5000 }), /El usuario administrador ya existe/);
});

test('el script bloquea la clave de arranque conocida en un entorno remoto', async () => {
  const env = {
    ...process.env,
    SUPABASE_URL: 'https://never-connected.example.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'local-service-test',
    SD_ADMIN_PASSWORD: '123456',
    SD_ALLOW_REMOTE_BOOTSTRAP: 'yes'
  };
  await assert.rejects(run(process.execPath, [script], { env, timeout: 5000 }), /clave temporal de al menos 12 caracteres/);
});
