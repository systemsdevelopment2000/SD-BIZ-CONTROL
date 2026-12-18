import { tienda } from '../server/postgres.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const id = req.query.tienda;
  if (typeof id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id))
    return res.status(400).end();
  try {
    return res.json(await tienda(id));
  } catch {
    return res.status(503).json({ error: 'Catálogo temporalmente no disponible' });
  }
}
