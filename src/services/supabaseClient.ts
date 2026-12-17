// ============================================================================
// SD-BIZ-CONTROL — CLIENTE SUPABASE Y CONEXIÓN BACKEND
// ============================================================================

import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://rdyplxiwuodgsxziauzd.supabase.co';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_yuFQdfhrCWT3t9Dg3px0Og_lM6z28z1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: typeof window !== 'undefined',
    storage: {
      getItem: key => (localStorage.getItem('sd_ephemeral') ? sessionStorage : localStorage).getItem(key),
      setItem: (key, value) => (localStorage.getItem('sd_ephemeral') ? sessionStorage : localStorage).setItem(key, value),
      removeItem: key => { localStorage.removeItem(key); sessionStorage.removeItem(key); }
    },
    autoRefreshToken: typeof window !== 'undefined',
  }
});

/**
 * Verifica la conectividad con el backend Supabase
 */
export async function checkSupabaseConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY
      }
    });

    if (res.ok) {
      return {
        connected: true,
        message: 'Conectado exitosamente al backend Supabase (rdyplxiwuodgsxziauzd).'
      };
    } else {
      return {
        connected: false,
        message: `Servicio respondió con código: ${res.status}`
      };
    }
  } catch (error: any) {
    return {
      connected: false,
      message: `Error de red: ${error.message}`
    };
  }
}
