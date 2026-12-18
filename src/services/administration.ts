import type { WorkspaceMode } from './workspaceMode';
import { supabase } from './supabaseClient';

export async function administration<T>(action: string, input: object = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch('/api/administracion', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (data.session?.access_token ?? '')
    },
    body: JSON.stringify({ action, ...input })
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('El servicio de administración no está disponible.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

export interface Profile {
  id: string;
  nombre_completo: string;
  email: string;
  usuario?: string | null;
  modo_interfaz?: WorkspaceMode;
  telefono: string | null;
  departamento: string | null;
  activo: boolean;
  archivado_en: string | null;
  rol_id: string;
  preferencias: { modoImpresora?: 'termica80' | 'carta' | 'fiscal'; notifModulos?: Record<string, boolean> };
  roles: { clave: string; nombre: string } | null;
}

export interface SessionData {
  plan?:WorkspaceMode;
  profile: Profile;
  admin: boolean;
  mustChangePassword: boolean;
  lastSignIn?: string;
  company?: Partial<import('../types').Empresa> & { alicuotaIGTF?: number; porcentajeRetencionIVA?: number };
  permissions: Record<string, Record<string, boolean | string>>;
}
