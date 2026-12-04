import { randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { checkAnswers, findLoginProfile, hashAnswer, validAnswers } from '../server/acceso.js';

function checked(result) {
  if (result.error) throw result.error;
  return result.data;
}

function invalid(message, status = 400) {
  throw Object.assign(new Error(message), { httpStatus: status });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return res.status(503).json({ error: 'Administración de Supabase pendiente de configurar.' });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const { action, ...input } = req.body || {};
    const authKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (action === 'login' || action === 'recover') {
      if (!authKey) invalid('El acceso de Supabase está pendiente de configurar.', 503);
      const client = createClient(url, authKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const recoveryUrl = process.env.SD_RECOVERY_URL;
      if (action === 'recover' && !recoveryUrl) invalid('La recuperación por correo está pendiente de configurar.', 503);
      const identity = await findLoginProfile(db, input.identifier);

      if (action === 'recover') {
        if (identity?.activo && !identity.archivado_en && identity.auth_user_id) {
          const hashes = checked(await db.rpc('sd_intento_recuperacion', { p_usuario: identity.id }));
          if (hashes && await checkAnswers(input.answers, hashes)) {
            const account = await db.auth.admin.getUserById(identity.auth_user_id);
            if (!account.error && account.data.user && !account.data.user.app_metadata.cambio_clave) {
              const result = await client.auth.resetPasswordForEmail(identity.email, { redirectTo: recoveryUrl });
              if (result.error) console.error('Recuperación SD-BIZ', result.error.code || result.error.name);
            }
          }
        }
        return res.json({ ok: true });
      }

      if (!identity?.activo || identity.archivado_en || !identity.auth_user_id ||
          typeof input.password !== 'string' || input.password.length > 256) {
        invalid('Verifica el usuario y la contraseña.', 401);
      }
      const { data, error } = await client.auth.signInWithPassword({ email: identity.email, password: input.password });
      if (error || !data.session || data.user?.id !== identity.auth_user_id) {
        invalid('Verifica el usuario y la contraseña.', 401);
      }
      return res.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
    }

    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) invalid('Inicia sesión.', 401);
    const auth = await db.auth.getUser(token);
    if (auth.error) invalid('Sesión inválida.', 401);
    const profile = checked(await db.from('usuarios').select('*, roles(clave,nombre)').eq('auth_user_id', auth.data.user.id).maybeSingle());
    if (!profile?.activo || profile.archivado_en) invalid('Cuenta sin acceso.', 403);
    const admin = profile.roles?.clave === 'admin';
    if (action === 'changePassword') {
      if (typeof input.next !== 'string' || input.next.length < 10 || input.next.length > 72 || input.next === input.current) invalid('Usa una contraseña nueva de 10 a 72 caracteres.');
      const verifier = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const proof = await verifier.auth.signInWithPassword({ email: auth.data.user.email, password: input.current });
      if (proof.error) invalid('La contraseña actual es incorrecta.');
      checked(await db.auth.admin.updateUserById(auth.data.user.id, { password: input.next, app_metadata: { cambio_clave: false } }));
      return res.json({ ok: true });
    }
    if (auth.data.user.app_metadata.cambio_clave) {
      if (action !== 'session') invalid('Debes cambiar tu contraseña.', 403);
      return res.json({ profile, admin: false, permissions: {}, mustChangePassword: true });
    }

    if (action === 'saveSecurityQuestions') {
      if (!validAnswers(input.answers)) invalid('Escribe dos respuestas distintas de 4 a 120 caracteres.');
      if (typeof input.current !== 'string' || !input.current || input.current.length > 256) invalid('Confirma tu contraseña actual.');
      if (!authKey) invalid('El acceso de Supabase está pendiente de configurar.', 503);
      const verifier = createClient(url, authKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const proof = await verifier.auth.signInWithPassword({ email: auth.data.user.email, password: input.current });
      if (proof.error) invalid('La contraseña actual es incorrecta.', 401);
      checked(await db.rpc('sd_configurar_preguntas', {
        p_usuario: profile.id,
        p_respuestas: await Promise.all(input.answers.map(hashAnswer))
      }));
      return res.json({ ok: true });
    }

    if (action === 'saveWorkspaceMode') {
      if (input.mode !== 'lite' && input.mode !== 'pro') invalid('Modo inválido.');
      checked(await db.rpc('sd_guardar_modo', { p_usuario: profile.id, p_modo: input.mode }));
      return res.json({ ok: true });
    }

    if (action === 'session' || action === 'settings') {
      const config = checked(await db.from('config').select('valor').eq('clave', 'empresa').maybeSingle());
      const role = profile.rol_id && checked(await db.from('roles_permisos').select('permisos').eq('rol_id', profile.rol_id).maybeSingle());
      return res.json({
        profile, admin, company: config?.valor, permissions: role?.permisos || {},
        mustChangePassword: false,
        lastSignIn: auth.data.user.last_sign_in_at
      });
    }

    if (action === 'saveSettings') {
      const { nombre, telefono, preferencias, company } = input;
      if (typeof nombre !== 'string' || !nombre.trim()) invalid('Indica el nombre.');
      if (company && !admin) invalid('Solo administración puede cambiar los datos de la empresa.', 403);
      checked(await db.rpc('sd_guardar_ajustes', {
        p_usuario: profile.id, p_nombre: nombre.trim(), p_telefono: telefono ?? null,
        p_preferencias: preferencias ?? {}, p_empresa: company ?? null
      }));
      return res.json({ ok: true });
    }

    if (!admin) invalid('Se requiere un rol administrador.', 403);

    if (action === 'directory') {
      const [users, roles, permissions] = await Promise.all([
        db.from('usuarios').select('*, roles(clave,nombre)').order('nombre_completo').limit(10000),
        db.from('roles').select('*').order('nombre').limit(10000),
        db.from('roles_permisos').select('*').limit(10000)
      ]);
      return res.json({ users: checked(users), roles: checked(roles), permissions: checked(permissions) });
    }

    if (action === 'saveRole') {
      const { id, nombre, descripcion, color } = input;
      if (typeof nombre !== 'string' || !nombre.trim() || !/^#[0-9a-f]{6}$/i.test(color)) invalid('Completa el nombre y el color del rol.');
      const values = { nombre: nombre.trim(), descripcion, color };
      if (id) checked(await db.from('roles').update(values).eq('id', id).neq('clave', 'admin').select('id').single());
      else checked(await db.from('roles').insert({ ...values, clave: randomUUID() }));
    } else if (action === 'deleteRole') {
      checked(await db.from('roles').delete().eq('id', input.id).neq('clave', 'admin').select('id').single());
    } else if (action === 'savePermissions') {
      const role = checked(await db.from('roles').select('clave').eq('id', input.id).single());
      if (role.clave === 'admin') invalid('El rol administrador tiene acceso completo.');
      checked(await db.from('roles_permisos').upsert({ rol_id: input.id, permisos: input.permisos }));
    } else if (action === 'createUser' || action === 'editUser') {
      const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
      const nombre = typeof input.nombre === 'string' ? input.nombre.trim() : '';
      if (!email || !nombre || !input.rol) invalid('Completa correo, nombre y rol.');
      const role = checked(await db.from('roles').select('id,clave').eq('id', input.rol).single());
      if (role.clave === 'admin') invalid('El rol administrador está reservado.');
      const values = { nombre_completo: nombre, departamento: input.departamento || null, rol_id: role.id };
      if (action === 'editUser') {
        const target = checked(await db.from('usuarios').select('id,email,auth_user_id,roles(clave)').eq('id', input.id).single());
        if (target.roles?.clave === 'admin') invalid('La cuenta administradora está protegida.');
        const emailChanged = target.email !== email;
        if (emailChanged) checked(await db.auth.admin.updateUserById(target.auth_user_id, { email, email_confirm: true }));
        try {
          checked(await db.from('usuarios').update({ ...values, email }).eq('id', target.id).select('id').single());
        } catch (error) {
          if (emailChanged) await db.auth.admin.updateUserById(target.auth_user_id, { email: target.email, email_confirm: true });
          throw error;
        }
      } else {
        const password = randomBytes(18).toString('base64url');
        const { user } = checked(await db.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { cambio_clave: true } }));
        try {
          checked(await db.from('usuarios').insert({ ...values, email, auth_user_id: user.id }));
        } catch (error) {
          await db.auth.admin.deleteUser(user.id);
          throw error;
        }
        return res.json({ password });
      }
    } else if (action === 'userStatus' || action === 'resetPassword') {
      const user = checked(await db.from('usuarios').select('*, roles(clave)').eq('id', input.id).single());
      if (user.roles?.clave === 'admin') invalid('La cuenta administradora está protegida.');
      if (action === 'resetPassword') {
        const password = randomBytes(18).toString('base64url');
        checked(await db.auth.admin.updateUserById(user.auth_user_id, { password, app_metadata: { cambio_clave: true } }));
        return res.json({ password });
      }
      const state = {
        disable: { activo: false }, enable: { activo: true },
        archive: { activo: false, archivado_en: new Date().toISOString() },
        restore: { activo: false, archivado_en: null }
      }[input.state];
      if (!state || (input.state === 'enable' && user.archivado_en)) invalid('Estado inválido.');
      checked(await db.from('usuarios').update(state).eq('id', user.id));
    } else if (action === 'backupHistory') {
      return res.json(checked(await db.from('respaldos').select('id,generado_en').order('id', { ascending: false }).limit(20)));
    } else if (action === 'backup') {
      const sql = checked(await db.rpc('sd_respaldo_sql'));
      const created = checked(await db.from('respaldos').insert({ usuario_id: profile.id }).select('generado_en').single());
      return res.json({ generatedAt: created.generado_en, sql });
    } else {
      invalid('Operación desconocida.');
    }
    return res.json({ ok: true });
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'Hay usuarios asociados a este rol.' });
    if (error.code === '23505') return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
    if (!error.httpStatus) console.error('Administración SD-BIZ', error.code || error.name);
    return res.status(error.httpStatus || 500).json({ error: error.httpStatus ? error.message : 'No se pudo completar la operación en Supabase.' });
  }
}
