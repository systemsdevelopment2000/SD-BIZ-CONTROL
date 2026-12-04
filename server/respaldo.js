import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { strToU8, zipSync } from 'fflate';

export function serviceDatabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Administración de Supabase pendiente de configurar.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function mailSettings() {
  const address = /^[^\s,@]+@[^\s,@]+\.[^\s,@]+$/;
  const recipients = [...new Set((process.env.BACKUP_EMAIL_TO || '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean))];
  const sender = process.env.BACKUP_EMAIL_FROM?.trim();
  const key = process.env.BREVO_API_KEY;
  if (!key || !sender || !address.test(sender) || !recipients.length || !recipients.every(email => address.test(email))) {
    return null;
  }
  return { sender, recipients, key };
}

function checked({ data, error }) {
  if (error) throw error;
  return data;
}

export async function sendDatabaseBackup(db, settings, { userId = null, automatic = false } = {}) {
  const run = automatic
    ? checked(await db.rpc('sd_reclamar_respaldo_automatico'))[0]
    : checked(await db.from('respaldos').insert({
        usuario_id: userId, canal: 'correo', estado: 'en_proceso', intento: randomUUID()
      }).select('id,intento').single());
  if (!run) return { sent: false };

  let accepted = false;
  try {
    const sql = checked(await db.rpc('sd_respaldo_sql'));
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' }).format();
    const stem = 'sd-biz-respaldo-' + date;
    const attachment = Buffer.from(zipSync({ [stem + '.sql']: strToU8(sql) })).toString('base64');
    if (attachment.length > 18_000_000) throw new Error('El respaldo comprimido supera el límite de correo.');

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      signal: AbortSignal.timeout(25_000),
      headers: { 'api-key': settings.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'SD BIZ CONTROL', email: settings.sender },
        to: settings.recipients.map(email => ({ email })),
        headers: { idempotencyKey: run.intento },
        subject: 'Respaldo de base de datos SD-BIZ · ' + date,
        textContent: (automatic ? 'Respaldo automático cada 30 días.' : 'Respaldo manual.') + ' El ZIP adjunto contiene los datos SQL del esquema público de SD-BIZ.',
        attachment: [{ name: stem + '.zip', content: attachment }]
      })
    });
    if (!response.ok) throw new Error('Brevo rechazó el envío (HTTP ' + response.status + ').');
    accepted = true;
    checked(await db.from('respaldos').update({
      estado: 'completado', confirmado_en: new Date().toISOString()
    }).eq('id', run.id).eq('intento', run.intento).select('id').single());
    return { sent: true, recipients: settings.recipients };
  } catch (error) {
    if (!accepted) {
      checked(await db.from('respaldos').update({ estado: 'fallido' }).eq('id', run.id).eq('intento', run.intento));
    }
    throw error;
  }
}
