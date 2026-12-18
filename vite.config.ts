import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import administration from './api/administracion.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.SD_DATABASE_URL) process.env.SD_DATABASE_URL ??= env.SD_DATABASE_URL;
  if (env.DATABASE_URL) process.env.DATABASE_URL ??= env.DATABASE_URL;
  if (env.SUPABASE_CA) process.env.SUPABASE_CA ??= env.SUPABASE_CA;
  process.env.SUPABASE_URL ??= env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= env.SUPABASE_SERVICE_ROLE_KEY;
  if (env.VITE_SUPABASE_ANON_KEY) process.env.VITE_SUPABASE_ANON_KEY ??= env.VITE_SUPABASE_ANON_KEY;

  return {
    plugins: [
      react(),
      {
        name: 'sd-administracion-dev',
        configureServer(server) {
          server.middlewares.use('/api/administracion', async (request, response) => {
            const reply = {
              setHeader: response.setHeader.bind(response),
              status(code: number) { response.statusCode = code; return reply; },
              json(data: unknown) {
                response.setHeader('Content-Type', 'application/json');
                response.end(JSON.stringify(data));
              }
            };
            try {
              let body = '';
              for await (const part of request) {
                body += part;
                if (body.length > 128_000) return reply.status(413).json({ error: 'Solicitud demasiado grande.' });
              }
              const payload = body ? JSON.parse(body) : undefined;
              await administration({ method: request.method, query:Object.fromEntries(new URL(request.url||'/', 'http://localhost').searchParams), headers: request.headers, body: payload }, reply);
            } catch {
              reply.status(400).json({ error: 'Solicitud inválida.' });
            }
          });
        }
      }
    ],
    server: {
      port: 5173, host: true,
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.sd-core/**', '**/server/**', '**/database/**', '**/scripts/**', '**/api/**'] }
    }
  };
});
