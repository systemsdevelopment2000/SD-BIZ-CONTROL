import { supabase } from '#fiscal-producto';
import { DESTINATARIOS_DEFECTO_JORNADA, normalizarDestinatariosMapa, reemplazarDepartamentoEnMapa, } from './recordatorioJornada.js';
export const CLAVE_CONFIG_DESTINATARIOS_JORNADA = 'reportes_jornada.destinatarios';
export async function cargarDestinatariosJornada() {
    try {
        const { data, error } = await supabase
            .from('sd_fiscal_config')
            .select('value')
            .eq('key', CLAVE_CONFIG_DESTINATARIOS_JORNADA)
            .maybeSingle();
        if (error || !data)
            return normalizarDestinatariosMapa(null);
        return normalizarDestinatariosMapa(data.value);
    }
    catch {
        return normalizarDestinatariosMapa(null);
    }
}
export async function guardarDestinatariosModulo(modulo, cfg, actorEmail) {
    const actual = await cargarDestinatariosJornada();
    const siguiente = {
        ...actual,
        [modulo]: {
            departamentos: Array.from(new Set(cfg.departamentos.map((d) => d.trim()).filter(Boolean))),
            incluirAdmins: cfg.incluirAdmins,
        },
    };
    const { error } = await supabase.from('sd_fiscal_config').upsert({
        key: CLAVE_CONFIG_DESTINATARIOS_JORNADA,
        value: siguiente,
        updated_by: actorEmail ?? null,
        updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });
    if (error)
        throw error;
    return siguiente;
}
export async function renombrarDepartamentoEnDestinatarios(oldNombre, newNombre, actorEmail) {
    const actual = await cargarDestinatariosJornada();
    const { mapa, cambio } = reemplazarDepartamentoEnMapa(actual, oldNombre, newNombre);
    if (!cambio)
        return;
    await supabase.from('sd_fiscal_config').upsert({
        key: CLAVE_CONFIG_DESTINATARIOS_JORNADA,
        value: mapa,
        updated_by: actorEmail ?? null,
        updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });
}
export { DESTINATARIOS_DEFECTO_JORNADA };
