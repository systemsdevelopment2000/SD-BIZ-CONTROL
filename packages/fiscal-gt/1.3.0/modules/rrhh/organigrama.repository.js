import { supabase } from '#fiscal-producto';
const keyPara = (empresa) => `rrhh_organigrama_${empresa.trim().toUpperCase() || 'SD'}`;
const localKeyPara = (empresa) => `sd.rrhh.organigrama.${empresa.trim().toUpperCase() || 'SD'}`;
function leerLocal(empresa) {
    try {
        const raw = localStorage.getItem(localKeyPara(empresa));
        if (!raw)
            return null;
        const parsed = JSON.parse(raw);
        return parsed && Array.isArray(parsed.nodos) ? parsed : null;
    }
    catch {
        return null;
    }
}
function guardarLocal(empresa, data) {
    try {
        localStorage.setItem(localKeyPara(empresa), JSON.stringify(data));
    }
    catch {
    }
}
export async function cargarOrganigrama(empresa) {
    const key = keyPara(empresa);
    try {
        const { data, error } = await supabase
            .from('sd_rrhh_config')
            .select('value, updated_by, updated_at')
            .eq('key', key)
            .maybeSingle();
        if (!error && data?.value && typeof data.value === 'object') {
            const val = data.value;
            if (Array.isArray(val.nodos) && val.nodos.length > 0) {
                const normalizado = {
                    ...val,
                    empresa,
                    historial: Array.isArray(val.historial) ? val.historial : [],
                    updatedAt: val.updatedAt ?? data.updated_at ?? null,
                    updatedBy: val.updatedBy ?? data.updated_by ?? null,
                    updatedByName: val.updatedByName ?? null,
                };
                guardarLocal(empresa, normalizado);
                return normalizado;
            }
        }
    }
    catch {
    }
    return leerLocal(empresa);
}
export async function guardarOrganigrama(empresa, actual, actorEmail, actorName, resumenCambio) {
    const ahora = new Date().toISOString();
    const usuarioMostrado = (actorName ?? '').trim() || actorEmail || 'sistema';
    const nuevoRegistro = {
        id: `chg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        fecha: ahora,
        usuario: usuarioMostrado,
        correo: actorEmail || null,
        resumen: resumenCambio,
    };
    const payload = {
        ...actual,
        version: 1,
        empresa,
        historial: [nuevoRegistro, ...(actual.historial ?? [])].slice(0, 100),
        updatedAt: ahora,
        updatedBy: actorEmail || null,
        updatedByName: usuarioMostrado,
    };
    guardarLocal(empresa, payload);
    const key = keyPara(empresa);
    let remotoOk = false;
    try {
        const { error: upsertErr } = await supabase.from('sd_rrhh_config').upsert({
            key,
            value: payload,
            updated_by: actorEmail || 'sistema',
            updated_at: ahora,
        }, { onConflict: 'key' });
        if (!upsertErr) {
            remotoOk = true;
        }
        else {
            const { error: updErr } = await supabase
                .from('sd_rrhh_config')
                .update({
                value: payload,
                updated_by: actorEmail || 'sistema',
                updated_at: ahora,
            })
                .eq('key', key);
            if (!updErr)
                remotoOk = true;
        }
    }
    catch {
        remotoOk = false;
    }
    return { data: payload, remotoOk };
}
