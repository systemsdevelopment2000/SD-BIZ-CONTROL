import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Client } = pg;

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.log('ℹ️ Para ejecutar la migración directamente, define DATABASE_URL en tus variables de entorno.');
    console.log('ℹ️ También puedes ejecutar database/schema.sql en el Supabase SQL Editor de tu proyecto.');
    return;
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('✅ Conectado a la base de datos PostgreSQL');
    const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf-8');
    await client.query(schemaSql);
    console.log('✅ Esquema y tablas actualizados exitosamente!');
  } catch (err) {
    console.error('❌ Error en migración:', err.message);
  } finally {
    await client.end().catch(() => {});
  }
}

runMigration();
