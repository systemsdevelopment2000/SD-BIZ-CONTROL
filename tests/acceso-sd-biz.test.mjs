import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import administration from '../api/administracion.js';
import { hashAnswer, checkAnswers, validAnswers } from '../server/acceso.js';
import { allowsWorkspaceTab } from '../src/services/workspaceMode.ts';

const base = 'http://127.0.0.1:54321';
const id = '2731b077-421c-4a58-884c-6ab3154c09ee';
const email = 'admin@example.invalid';
const token = 'test-access';
const profile = { id, email, usuario: 'administrador', auth_user_id: id, activo: true, roles: { clave: 'admin' } };
let password = '123456';
let temporary = true;
let answers = [];
let lastMode;
let recoveryLimit = false;
const savedEnv = new Map();
const nativeFetch = globalThis.fetch;

before(() => {
  for (const [key,value] of Object.entries({
    SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: 'local-service-test',
    VITE_SUPABASE_ANON_KEY: 'local-public-test'
  })) {
    savedEnv.set(key, process.env[key]);
    process.env[key] = value;
  }
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    assert.equal(url.origin, base, 'la prueba no permite conectarse fuera del origen local ficticio');
    const user = () => ({ id, email, app_metadata: { cambio_clave: temporary }, user_metadata: {} });
    const output = (value, status = 200) => Response.json(value, {status});
    const { pathname } = url;
    switch (pathname) {
      case '/rest/v1/sd_suscripcion':return output({plan:'pro'});
      case '/rest/v1/usuarios':
        if (url.searchParams.has('usuario') && url.searchParams.get('usuario') !== 'eq.administrador') return output([]);
        if (url.searchParams.has('email') && url.searchParams.get('email') !== 'eq.' + email) return output([]);
        return output([profile]);
      case '/auth/v1/token': {
        const body = await req.json();
        if (body.email !== email || body.password !== password) return output({ code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
        return output({ access_token: token, refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer', user: user() });
      }
      case '/auth/v1/user':
        return req.headers.get('authorization') === 'Bearer ' + token ? output(user()) : output({ msg: 'Invalid JWT' }, 401);
      case '/auth/v1/admin/users/' + id:
        if (req.method === 'PUT') {
          const body = await req.json();
          password = body.password;
          temporary = body.app_metadata.cambio_clave;
        }
        return output(user());
      case '/rest/v1/rpc/sd_configurar_preguntas':
        answers = (await req.json()).p_respuestas;
        return output(null);
      case '/rest/v1/rpc/sd_intento_recuperacion':
        return output(recoveryLimit ? null : answers);
      case '/rest/v1/rpc/sd_guardar_modo':
        lastMode = (await req.json()).p_modo;
        return output(null);
      default:
        throw Error('Ruta de prueba no prevista: ' + pathname);
    }
  };
});

after(() => {
  globalThis.fetch = nativeFetch;
  for (const [key,value] of savedEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function call(action, input = {}, accessToken) {
  let status = 200;
  let body;
  const response = {
    setHeader() {},
    status(value) { status = value; return this; },
    json(value) { body = value; }
  };
  await administration({
    method: 'POST',
    headers: accessToken ? { authorization: 'Bearer ' + accessToken } : {},
    body: { action, ...input }
  }, response);
  return { status, body };
}

test('acceso de administrador temporal, preguntas, recuperación y preferencia', async () => {
  const loggedIn = await call('login', { identifier: ' ADMINISTRADOR ', password: '123456' });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.access_token, token);
  assert.equal((await call('session', {}, token)).body.mustChangePassword, true);
  assert.equal((await call('erp',{op:'leer'})).status,401);
  assert.equal((await call('erp',{op:'leer'},token)).status,403);
  assert.equal((await call('directory', {}, token)).status, 403);
  assert.equal((await call('saveWorkspaceMode', { mode: 'lite' }, token)).status, 403);
  assert.equal((await call('changePassword', { current: 'mal', next: 'nueva clave extensa' }, token)).status, 400);
  assert.equal((await call('changePassword', { current: '123456', next: 'nueva clave extensa' }, token)).status, 200);
  assert.equal((await call('login', { identifier: 'administrador', password: '123456' })).status, 401);
  assert.equal((await call('login', { identifier: email, password })).status, 401);

  const correct = ['Luz de invierno sobre olas', 'Mi segunda frase con viento'];
  assert.equal((await call('recover', { identifier: 'administrador', answers: correct, next: 'sin preguntas registradas' })).status, 400);
  assert.equal((await call('saveSecurityQuestions', { current: 'mal', answers: correct }, token)).status, 401);
  assert.equal((await call('saveSecurityQuestions', { current: password, answers: correct }, token)).status, 200);
  assert.equal(answers.length, 2);
  assert.ok(answers.every((hash, index) => !hash.includes(correct[index])));

  const next = 'una nueva contraseña local';
  const missing = await call('recover', { identifier: 'inexistente', answers: correct, next });
  assert.equal(missing.status, 400);
  assert.deepEqual(await call('recover', { identifier: 'administrador', answers: ['respuesta inventada', 'otra frase inventada'], next }), missing);
  assert.equal((await call('recover', { identifier: 'administrador', answers: correct, next })).status, 200);
  assert.equal((await call('login', { identifier: 'administrador', password: next })).status, 200);
  assert.equal((await call('login', { identifier: 'administrador', password: 'nueva clave extensa' })).status, 401);
  recoveryLimit = true;
  assert.deepEqual(await call('recover', { identifier: 'administrador', answers: correct, next: 'reintento con otra clave' }), missing);
  assert.equal(password, next);

  assert.equal((await call('saveWorkspaceMode', { mode: 'otro' }, token)).status, 400);
  assert.equal((await call('saveWorkspaceMode', { mode: 'lite' }, token)).status, 200);
  assert.equal(lastMode, 'lite');
});

test('respuestas saladas y normalización de preguntas', async () => {
  const value = 'Café de prueba con nieve';
  const hashes = await Promise.all([hashAnswer(value), hashAnswer('Otra frase con viento')]);
  assert.notEqual(await hashAnswer(value), hashes[0]);
  assert.equal(await checkAnswers([' CAFÉ   de prueba con nieve ', 'otra frase con viento'], hashes), true);
  assert.equal(await checkAnswers(['incorrecta', 'otra frase con viento'], hashes), false);
  assert.equal(validAnswers([' frase larga repetida ', 'frase larga repetida']), false);
  assert.equal(validAnswers(['corta', 'frase larga distinta']), false);
  assert.equal(await checkAnswers(['Café de prueba con nieve', 'Otra frase con viento'], []), false);
});

test('Lite conserva la operación básica y Pro admite todos los módulos sujetos a permisos', () => {
  for (const page of ['dashboard', 'sales', 'pos', 'inventory', 'clients', 'settings', 'help']) assert.equal(allowsWorkspaceTab('lite', page), true);
  for (const page of ['purchases', 'suppliers', 'fiscal', 'finance', 'accounting', 'reports', 'users']) {
    assert.equal(allowsWorkspaceTab('lite', page), false);
    assert.equal(allowsWorkspaceTab('pro', page), true);
  }
});
