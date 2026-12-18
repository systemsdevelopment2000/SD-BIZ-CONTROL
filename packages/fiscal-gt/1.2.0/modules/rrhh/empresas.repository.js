import { supabase } from '#fiscal-producto';
import { claveEmpresaValida, monedaPagoValida } from '#fiscal-producto';
import { BUCKET_LOGOS_EMPRESAS, cargarEmpresasRrhh } from './../../shared/lib/empresasRrhh.js';
const TABLE = 'personal';
const T_EMPRESAS = 'rrhh_empresas';
const T_TRANSF = 'rrhh_transferencias_empresa';
export async function contarPersonalPorEmpresa() {
    const { data, error } = await supabase.from(TABLE).select('empresa').eq('activo', true);
    if (error)
        throw error;
    const conteo = {};
    for (const f of (data ?? [])) {
        const e = f.empresa || 'SD';
        conteo[e] = (conteo[e] ?? 0) + 1;
    }
    return conteo;
}
const limpio = (s) => (s ?? '').replace(/\s+/g, ' ').trim() || null;
function filaEmpresa(i) {
    const nombre = limpio(i.nombre)?.toUpperCase() ?? '';
    if (nombre.length < 3)
        throw new Error('Escribe la razón social de la empresa.');
    return {
        nombre,
        rif: limpio(i.rif)?.toUpperCase() ?? null,
        domicilio: limpio(i.domicilio),
        ciudad: limpio(i.ciudad),
        email: limpio(i.email)?.toLowerCase() ?? null,
        whatsapp: limpio(i.whatsapp),
        icono: limpio(i.icono) ?? '🏢',
        moneda_pago: monedaPagoValida(i.moneda_pago),
        ...(i.activa !== undefined ? { activa: i.activa } : {}),
    };
}
export async function crearEmpresa(i, actor) {
    const clave = (i.clave ?? '').trim().toUpperCase();
    if (!claveEmpresaValida(clave))
        throw new Error('La clave lleva de 2 a 8 letras o números, sin espacios (ej.: SD, SD2, SERV).');
    const { data: ult } = await supabase.from(T_EMPRESAS).select('orden').order('orden', { ascending: false }).limit(1);
    const orden = (Number(ult?.[0]?.orden) || 0) + 1;
    const { error } = await supabase.from(T_EMPRESAS).insert({ clave, ...filaEmpresa(i), orden, created_by: actor, updated_by: actor });
    if (error) {
        if (error.code === '23505')
            throw new Error(`Ya existe una empresa con la clave ${clave}.`);
        throw new Error(error.message || 'No se pudo crear la empresa.');
    }
    await cargarEmpresasRrhh(true);
}
export async function editarEmpresa(clave, i, actor) {
    const { error } = await supabase.from(T_EMPRESAS).update({ ...filaEmpresa(i), updated_by: actor }).eq('clave', clave);
    if (error)
        throw new Error(error.message || 'No se pudo guardar la empresa.');
    await cargarEmpresasRrhh(true);
}
export async function subirLogoEmpresa(clave, file, actor) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type))
        throw new Error('El logo tiene que ser PNG, JPG o WEBP.');
    if (file.size > 2 * 1024 * 1024)
        throw new Error('El logo pesa más de 2 MB.');
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${clave}/${Date.now()}.${ext}`;
    const { data: antes } = await supabase.from(T_EMPRESAS).select('logo_path').eq('clave', clave).maybeSingle();
    const { error: e1 } = await supabase.storage.from(BUCKET_LOGOS_EMPRESAS).upload(path, file, { contentType: file.type, upsert: false });
    if (e1)
        throw new Error(e1.message || 'No se pudo subir el logo.');
    const { error: e2 } = await supabase.from(T_EMPRESAS).update({ logo_path: path, updated_by: actor }).eq('clave', clave);
    if (e2) {
        await supabase.storage.from(BUCKET_LOGOS_EMPRESAS).remove([path]).catch(() => undefined);
        throw new Error(e2.message || 'No se pudo guardar el logo.');
    }
    const viejo = antes?.logo_path;
    if (viejo && viejo !== path)
        await supabase.storage.from(BUCKET_LOGOS_EMPRESAS).remove([viejo]).catch(() => undefined);
    await cargarEmpresasRrhh(true);
}
export async function transferirEmpresa(o) {
    const { data, error } = await supabase.rpc('rrhh_transferir_empresa', {
        p_personal_id: o.personalId, p_empresa: o.empresa, p_fecha: o.fecha || null,
        p_ficha_nro: o.fichaNro?.trim() || null, p_motivo: o.motivo, p_actor_name: o.actorName ?? null,
    });
    if (error)
        throw new Error(error.message || 'No se pudo transferir.');
    return data;
}
export async function listTransferencias(personalId) {
    const { data, error } = await supabase.from(T_TRANSF).select('*').eq('personal_id', personalId).order('created_at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
