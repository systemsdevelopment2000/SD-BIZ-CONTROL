import { timingSafeEqual } from 'node:crypto';
import { mailSettings, sendDatabaseBackup, serviceDatabase } from '../server/respaldo.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido.' });
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(req.headers.authorization || '');
  const expected = Buffer.from('Bearer ' + secret);
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return res.status(401).json({ error: 'Acceso denegado.' });
  }
  try {
    const settings = mailSettings();
    if (!settings) return res.status(503).json({ error: 'Correo de respaldo pendiente de configurar.' });
    const result = await sendDatabaseBackup(serviceDatabase(), settings, { automatic: true });
    return res.json({ sent: result.sent });
  } catch (error) {
    console.error('Respaldo automático SD-BIZ', error.code || error.message);
    return res.status(502).json({ error: 'Falló el respaldo automático.' });
  }
}
