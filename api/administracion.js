import { randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { mailSettings, sendDatabaseBackup } from '../server/respaldo.js';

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
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) invalid('Inicia sesión.', 401);
    const auth = await db.auth.getUser(token);
    if (auth.error) invalid('Sesión inválida.', 401);
    const profile = checked(await db.from('usuarios').select('*, roles(clave,nombre)').eq('auth_user_id', auth.data.user.id).maybeSingle());
    if (!profile?.activo || profile.archivado_en) invalid('Cuenta sin acceso.', 403);
    const admin = profile.roles?.clave === 'admin';
    const { action, ...input } = req.body || {};
    if (action === 'changePassword') {
      if (typeof input.next !== 'string' || input.next.length < 10 || input.next === input.current) invalid('Usa una contraseña nueva de al menos 10 caracteres.');
      const verifier = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const proof = await verifier.auth.signInWithPassword({ email: auth.data.user.email, password: input.current });
      if (proof.error) invalid('La contraseña actual es incorrecta.');
      checked(await db.auth.admin.updateUserById(auth.data.user.id, { password: input.next, app_metadata: { cambio_clave: false } }));
      return res.json({ ok: true });
    }
    if (action !== 'session' && auth.data.user.app_metadata.cambio_clave) invalid('Debes cambiar tu contraseña.', 403);

    if (action === 'session' || action === 'settings') {
      const config = checked(await db.from('config').select('valor').eq('clave', 'empresa').maybeSingle());
      const role = profile.rol_id && checked(await db.from('roles_permisos').select('permisos').eq('rol_id', profile.rol_id).maybeSingle());
      return res.json({
        profile, admin, company: config?.valor, permissions: role?.permisos || {},
        mustChangePassword: Boolean(auth.data.user.app_metadata.cambio_clave),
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
      const history = checked(await db.from('respaldos').select('id,generado_en,canal,estado').order('id', { ascending: false }).limit(20));
      return res.json({ history, mailReady: Boolean(mailSettings()) });
    } else if (action === 'backupEmail') {
      const settings = mailSettings();
      if (!settings) invalid('El correo de respaldo está pendiente de configurar.', 503);
      try {
        const result = await sendDatabaseBackup(db, settings, { userId: profile.id });
        return res.json(result);
      } catch (error) {
        console.error('Correo de respaldo SD-BIZ', error.code || error.message);
        invalid('No se pudo enviar el respaldo. Revisa el historial o descarga el SQL.', 502);
      }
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
