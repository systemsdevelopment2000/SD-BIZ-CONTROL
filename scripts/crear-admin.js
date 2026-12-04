import { createClient } from '@supabase/supabase-js';

const email = process.argv[2]?.trim().toLowerCase();
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !/^[^@\s]+@[^@\s]+$/.test(email) || !url || !key) {
  console.error('Indica el correo interno y configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
const password = process.env.SD_ADMIN_PASSWORD || (local ? '123456' : '');
if (!local && (process.env.SD_ALLOW_REMOTE_BOOTSTRAP !== 'yes' || password.length < 12 || password.startsWith('123456'))) {
  console.error('El alta remota requiere autorización explícita y una clave temporal de al menos 12 caracteres.');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const role = await db.from('roles').select('id').eq('clave', 'admin').single();
if (role.error) throw new Error('Aplica primero database/administracion.sql y database/acceso.sql.');

const existing = await db.from('usuarios').select('id').eq('usuario', 'administrador').maybeSingle();
if (existing.error) throw new Error('Comprueba que database/acceso.sql esté aplicada.');
if (existing.data) throw new Error('El usuario administrador ya existe.');

const account = await db.auth.admin.createUser({
  email, password, email_confirm: true, app_metadata: { cambio_clave: true }
});
if (account.error) throw new Error(account.error.message);

const profile = await db.from('usuarios').insert({
  usuario: 'administrador',
  email,
  auth_user_id: account.data.user.id,
  nombre_completo: process.env.SD_ADMIN_NAME || 'Administración',
  rol_id: role.data.id
});
if (profile.error) {
  const cleanup = await db.auth.admin.deleteUser(account.data.user.id);
  if (cleanup.error) throw new Error('Falló la creación del perfil. Revisa la cuenta de Auth creada para ese correo.');
  throw new Error(profile.error.message);
}
console.log('Usuario administrador creado. El primer ingreso exige cambiar la clave temporal.');
