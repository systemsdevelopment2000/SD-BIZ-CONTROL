import { createClient } from '@supabase/supabase-js';

const email = process.argv[2]?.trim().toLowerCase();
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SD_ADMIN_PASSWORD;
if (!email || !url || !key || !password || password.length < 12) {
  console.error('Indica el correo y configura SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL y SD_ADMIN_PASSWORD (12 caracteres como mínimo).');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const role = await db.from('roles').select('id').eq('clave', 'admin').single();
if (role.error) throw new Error('Aplica primero database/administracion.sql.');
const account = await db.auth.admin.createUser({
  email, password, email_confirm: true, app_metadata: { cambio_clave: true }
});
if (account.error) throw new Error(account.error.message);

const profile = await db.from('usuarios').insert({
  email,
  auth_user_id: account.data.user.id,
  nombre_completo: process.env.SD_ADMIN_NAME || 'Administración',
  rol_id: role.data.id
});
if (profile.error) {
  await db.auth.admin.deleteUser(account.data.user.id);
  throw new Error(profile.error.message);
}
console.log('Cuenta administradora creada. El primer ingreso solicita el cambio de contraseña.');
