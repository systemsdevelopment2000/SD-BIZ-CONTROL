import { supabase } from './../../../../../src/services/gtAdapter.js';
const CLAVE_CONFIG = 'retenciones.parametros';
export async function cargarSoportesFisicos() {
    const { data, error } = await supabase
        .from('sd_fiscal_config')
        .select('value')
        .eq('key', CLAVE_CONFIG)
        .maybeSingle();
    if (error || !data?.value)
        return {};
    const val = data.value;
    return val.soportes_fisicos || {};
}
export async function guardarSoporteFisico(clave, registro) {
    const { data } = await supabase
        .from('sd_fiscal_config')
        .select('value')
        .eq('key', CLAVE_CONFIG)
        .maybeSingle();
    const value = data?.value || {};
    const previos = value.soportes_fisicos || {};
    const previo = previos[clave] || { recibido: false };
    const entregadoTexto = registro.entregadoPor !== undefined ? registro.entregadoPor.trim() : (previo.entregadoPor || '');
    const tipoFinal = registro.tipo !== undefined
        ? registro.tipo
        : (previo.tipo ?? (registro.recibido ? 'original' : null));
    const actualizado = {
        recibido: registro.recibido,
        tipo: registro.recibido ? tipoFinal : null,
        entregadoPor: entregadoTexto,
        recibidoEn: registro.recibido
            ? (previo.recibido && previo.recibidoEn ? previo.recibidoEn : new Date().toISOString())
            : undefined,
        recibidoPor: registro.recibido
            ? (previo.recibido && previo.recibidoPor ? previo.recibidoPor : (registro.usuarioEmail || null))
            : undefined,
        actualizadoEn: new Date().toISOString(),
    };
    const nuevoMapa = {
        ...previos,
        [clave]: actualizado,
    };
    const { error } = await supabase.from('sd_fiscal_config').upsert({
        key: CLAVE_CONFIG,
        value: {
            ...value,
            soportes_fisicos: nuevoMapa,
        },
    }, { onConflict: 'key' });
    if (error) {
        throw new Error(`No se pudo guardar el soporte físico: ${error.message}`);
    }
    return nuevoMapa;
}
export function resolverSoporteFisicoClave(id, ordenId, mapa) {
    if (!mapa)
        return undefined;
    if (mapa[id])
        return mapa[id];
    if (ordenId) {
        if (mapa[`orden-${ordenId}`])
            return mapa[`orden-${ordenId}`];
        if (mapa[ordenId])
            return mapa[ordenId];
    }
    return undefined;
}
