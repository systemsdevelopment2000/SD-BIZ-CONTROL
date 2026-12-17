import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { r2Disponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { completarRif, normalizarRif } from './../../shared/lib/rif.js';
import { faltaEnFechaRango } from './parametrosNumeros.js';
export const BUCKET_LOGOS = 'sd-fiscal-logos';
const T_ENTES = 'retencion_entes';
const T_ENTE_IMPUESTOS = 'retencion_ente_impuestos';
const T_ENTE_LOGOS = 'retencion_ente_logos';
const T_AGENTE_IMAGENES = 'retencion_agente_imagenes';
export const MAX_IMAGEN_BYTES = 1024 * 1024;
export const CLAVES_IMPUESTO = ['IVA', 'ISLR', 'MUNICIPAL', 'ESTADAL', 'IGTF'];
const T_IMPUESTOS = 'retencion_impuestos';
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
function ordenClaves(a, b) {
    const ia = CLAVES_IMPUESTO.indexOf(a);
    const ib = CLAVES_IMPUESTO.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
}
export function impuestosPorEnte(impuestos) {
    const m = new Map();
    for (const i of impuestos) {
        if (!i.ente_id || i.activo === false)
            continue;
        m.set(i.ente_id, [...(m.get(i.ente_id) ?? []), i.clave].sort(ordenClaves));
    }
    return m;
}
function aVersion(r) {
    return {
        id: String(r.id), ruta: String(r.ruta ?? ''), nombreArchivo: texto(r.nombre_archivo),
        desde: String(r.desde ?? ''), activo: r.activo !== false, motivo: texto(r.motivo),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function aEnte(r) {
    const imps = r.retencion_ente_impuestos ?? [];
    const logos = r.retencion_ente_logos ?? [];
    return {
        id: String(r.id), nombre: String(r.nombre ?? ''), tipo: r.tipo ?? 'nacional',
        estado: texto(r.estado), municipio: texto(r.municipio), rif: texto(r.rif),
        activo: r.activo !== false, desde: String(r.desde ?? ''), hasta: texto(r.hasta), motivo: texto(r.motivo),
        impuestos: imps.filter((i) => i.activo !== false).map((i) => String(i.impuesto_clave))
            .sort(ordenClaves),
        logos: logos.map(aVersion).sort((a, b) => b.desde.localeCompare(a.desde)),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function versionVigente(versiones, fecha = hoyIso()) {
    return versiones.filter((v) => v.activo && v.desde <= fecha).sort((a, b) => b.desde.localeCompare(a.desde))[0] ?? null;
}
export const TIPOS_ENTE_VALIDOS = ['nacional', 'estadal', 'municipal'];
export const LETRAS_RIF_ENTE = ['V', 'E', 'J', 'P', 'G'];
export const MENSAJE_RIF_ENTE = 'El RIF del ente no es válido: letra (V, E, J, P o G), 8 dígitos y el verificador.';
export function leerRifEnte(texto) {
    const v = normalizarRif(texto);
    if (!v)
        return { valor: null };
    const completo = completarRif(v);
    if (!completo || !LETRAS_RIF_ENTE.includes(completo[0]))
        return { error: MENSAJE_RIF_ENTE };
    return { valor: completo };
}
export function faltaEnEnte(e) {
    if (e.nombre.trim().length < 3)
        return 'El nombre del ente necesita al menos 3 letras.';
    if (!TIPOS_ENTE_VALIDOS.includes(e.tipo))
        return 'El tipo del ente es nacional, estadal o municipal.';
    if (e.tipo === 'municipal' && (!e.estado?.trim() || !e.municipio?.trim()))
        return 'Un ente municipal lleva su estado y su municipio.';
    if (e.tipo === 'estadal' && !e.estado?.trim())
        return 'Un ente estadal lleva su estado.';
    if (e.rif !== undefined) {
        const rif = leerRifEnte(e.rif);
        if ('error' in rif)
            return rif.error;
    }
    return null;
}
export function enteRepetido(e, entes, idPropio) {
    const n = e.nombre.trim().toLocaleLowerCase('es');
    const otro = entes.find((x) => x.id !== idPropio && x.tipo === e.tipo && x.nombre.trim().toLocaleLowerCase('es') === n);
    return otro ? `Ya hay un ente ${e.tipo} con ese nombre: «${otro.nombre}» (sin distinguir mayúsculas).` : null;
}
export function faltaEnImagen(f) {
    if (f.type !== 'image/png' && f.type !== 'image/jpeg')
        return 'La imagen tiene que ser PNG o JPG.';
    if (f.size > MAX_IMAGEN_BYTES)
        return 'La imagen pasa de 1 MB: redúcela antes de subirla.';
    return null;
}
export function nombreSeguro(nombre) {
    const limpio = nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
        .replace(/[^a-z0-9.]+/g, '-').replace(/-+/g, '-').replace(/-\./g, '.').replace(/^-|-$/g, '');
    return limpio || 'imagen';
}
export const rutaLogoEnte = (enteId, desde, archivo) => `entes/${enteId}/${desde}-${nombreSeguro(archivo)}`;
export const rutaImagenAgente = (clase, desde, archivo) => `agente/${clase}/${desde}-${nombreSeguro(archivo)}`;
export async function listEntes() {
    const { data, error } = await supabase.from(T_ENTES)
        .select(`*, ${T_ENTE_IMPUESTOS}(*), ${T_ENTE_LOGOS}(*)`)
        .order('activo', { ascending: false }).order('nombre');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los entes.');
    const entes = (data ?? []).map((r) => aEnte(r));
    if (!(await r2Disponible()))
        return entes;
    const { data: imps, error: errImps } = await supabase.from(T_IMPUESTOS).select('clave, ente_id, activo');
    if (errImps)
        throw errorRetencion(errImps, 'No se pudieron leer los impuestos de los entes.');
    const porEnte = impuestosPorEnte((imps ?? []));
    return entes.map((e) => ({ ...e, impuestos: porEnte.get(e.id) ?? [] }));
}
export async function opcionesImpuestoEnte() {
    if (!(await r2Disponible()))
        return CLAVES_IMPUESTO.map((clave) => ({ clave, nombre: null }));
    const { data, error } = await supabase.from(T_IMPUESTOS).select('clave, nombre, activo').eq('activo', true).order('orden').order('clave');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los impuestos.');
    return (data ?? []).map((i) => ({ clave: i.clave, nombre: i.nombre }));
}
export async function urlImagen(ruta) {
    const { data, error } = await supabase.storage.from(BUCKET_LOGOS).createSignedUrl(ruta, 60 * 10);
    if (error)
        throw errorRetencion(error, 'No se pudo abrir la imagen.');
    return data.signedUrl;
}
export async function logoEnteVigente(enteId, fecha) {
    const { data, error } = await supabase.rpc('retencion_ente_logo_vigente', { p_ente: enteId, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo leer el logo del ente.');
    return texto(data);
}
const TEXTOS_ENTE = {
    unico: 'Ya hay un ente de ese tipo con ese nombre.',
    regla: 'Revisa los datos del ente: un municipal lleva estado y municipio; un estadal, el estado.',
};
export async function crearEnte(e) {
    const falta = faltaEnEnte(e);
    if (falta)
        throw new Error(falta);
    if (e.desde && !FECHA.test(e.desde))
        throw new Error('La fecha «desde» no es válida.');
    const faltaDesde = faltaEnFechaRango(e.desde, 'la fecha «desde» del ente');
    if (faltaDesde)
        throw new Error(faltaDesde);
    const rif = leerRifEnte(e.rif);
    if ('error' in rif)
        throw new Error(rif.error);
    const { data, error } = await supabase.from(T_ENTES).insert({
        nombre: e.nombre.trim(), tipo: e.tipo,
        estado: e.tipo === 'nacional' ? null : e.estado?.trim() || null,
        municipio: e.tipo === 'municipal' ? e.municipio?.trim() || null : null,
        rif: rif.valor,
        desde: e.desde || undefined,
        motivo: e.motivo?.trim() || null,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear el ente.', TEXTOS_ENTE);
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se creó el ente: sin permiso de escritura en Retenciones.');
    if (e.impuestos.length) {
        try {
            await fijarImpuestosEnte(id, e.impuestos);
        }
        catch (err) {
            throw new Error(`El ente quedó creado, pero sin sus impuestos: ${err instanceof Error ? err.message : 'error'}. Asígnalos desde «Editar».`);
        }
    }
    return id;
}
export async function editarEnte(id, cambios) {
    const patch = {};
    if (cambios.nombre !== undefined)
        patch.nombre = cambios.nombre.trim();
    if (cambios.tipo !== undefined)
        patch.tipo = cambios.tipo;
    if (cambios.estado !== undefined)
        patch.estado = cambios.estado?.trim() || null;
    if (cambios.municipio !== undefined)
        patch.municipio = cambios.municipio?.trim() || null;
    if (cambios.tipo === 'nacional') {
        patch.estado = null;
        patch.municipio = null;
    }
    else if (cambios.tipo === 'estadal') {
        patch.municipio = null;
    }
    if (cambios.rif !== undefined) {
        const rif = leerRifEnte(cambios.rif);
        if ('error' in rif)
            throw new Error(rif.error);
        patch.rif = rif.valor;
    }
    if (cambios.tipo !== undefined && !TIPOS_ENTE_VALIDOS.includes(cambios.tipo))
        throw new Error('El tipo del ente es nacional, estadal o municipal.');
    if (cambios.motivo !== undefined)
        patch.motivo = cambios.motivo?.trim() || null;
    if (cambios.nombre !== undefined && cambios.tipo !== undefined) {
        const falta = faltaEnEnte({ nombre: cambios.nombre, tipo: cambios.tipo, estado: cambios.estado, municipio: cambios.municipio });
        if (falta)
            throw new Error(falta);
    }
    const { data, error } = await supabase.from(T_ENTES).update(patch).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el ente.', TEXTOS_ENTE);
    if (!data?.length)
        throw new Error('No se guardó el ente: sin permiso de escritura en Retenciones, o el ente ya no existe.');
}
export async function activarEnte(id, activo, motivo) {
    const m = motivo.trim();
    if (!m)
        throw new Error(activo ? 'Indica por qué se reactiva el ente.' : 'Indica por qué se desactiva el ente.');
    const { data, error } = await supabase.from(T_ENTES)
        .update({ activo, hasta: activo ? null : hoyIso(), motivo: m }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el estado del ente.');
    if (!data?.length)
        throw new Error('No se cambió el ente: sin permiso de escritura en Retenciones, o el ente ya no existe.');
}
export async function fijarImpuestosEnte(enteId, claves, motivo = 'Impuestos del ente') {
    const elegidos = [...new Set(claves)];
    if (await r2Disponible()) {
        await fijarImpuestosEnteR2(enteId, elegidos, motivo);
        return;
    }
    if (elegidos.length) {
        const { data, error } = await supabase.from(T_ENTE_IMPUESTOS)
            .upsert(elegidos.map((c) => ({ ente_id: enteId, impuesto_clave: c, activo: true })), { onConflict: 'ente_id,impuesto_clave' })
            .select('id');
        if (error)
            throw errorRetencion(error, 'No se pudieron guardar los impuestos del ente.');
        if ((data?.length ?? 0) < elegidos.length)
            throw new Error('No se guardaron los impuestos del ente: sin permiso de escritura en Retenciones.');
    }
    let q = supabase.from(T_ENTE_IMPUESTOS).update({ activo: false }).eq('ente_id', enteId).eq('activo', true);
    if (elegidos.length)
        q = q.not('impuesto_clave', 'in', `(${elegidos.join(',')})`);
    const { error } = await q.select('id');
    if (error)
        throw errorRetencion(error, 'No se pudieron quitar los impuestos que ya no cobra el ente.');
}
async function fijarImpuestosEnteR2(enteId, elegidos, motivo) {
    const m = motivo.trim() || 'Impuestos del ente';
    if (elegidos.length) {
        const { data, error } = await supabase.from(T_IMPUESTOS)
            .update({ ente_id: enteId, motivo_cambio: m }).in('clave', elegidos).select('clave');
        if (error)
            throw errorRetencion(error, 'No se pudieron asignar los impuestos al ente.');
        if ((data?.length ?? 0) < elegidos.length)
            throw new Error('No se asignaron los impuestos al ente: sin permiso de escritura en Retenciones.');
    }
    let q = supabase.from(T_IMPUESTOS).update({ ente_id: null, motivo_cambio: m }).eq('ente_id', enteId);
    if (elegidos.length)
        q = q.not('clave', 'in', `(${elegidos.join(',')})`);
    const { error } = await q.select('clave');
    if (error)
        throw errorRetencion(error, 'No se pudieron quitar los impuestos que ya no cobra el ente.');
}
async function subirVersion(ruta, archivo, insertar, textos) {
    const falta = faltaEnImagen(archivo);
    if (falta)
        throw new Error(falta);
    const { error: errSubida } = await supabase.storage.from(BUCKET_LOGOS)
        .upload(ruta, archivo, { upsert: false, contentType: archivo.type });
    if (errSubida) {
        const ya = /exist|duplicate/i.test(errSubida.message ?? '');
        throw new Error(ya ? textos.unico : `No se pudo subir la imagen: ${errSubida.message}`);
    }
    const { data, error } = await insertar();
    const id = data?.[0]?.id;
    if (error || !id) {
        await supabase.storage.from(BUCKET_LOGOS).remove([ruta]).catch(() => { });
        if (error)
            throw errorRetencion(error, 'No se pudo guardar la imagen.', textos);
        throw new Error('No se guardó la imagen: sin permiso de escritura en Retenciones.');
    }
    return id;
}
export async function subirLogoEnte(enteId, archivo, desde, motivo) {
    if (!FECHA.test(desde))
        throw new Error('Indica desde qué fecha vale el logo.');
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «vale desde» del logo');
    if (faltaDesde)
        throw new Error(faltaDesde);
    const ruta = rutaLogoEnte(enteId, desde, archivo.name);
    return subirVersion(ruta, archivo, () => supabase.from(T_ENTE_LOGOS).insert({
        ente_id: enteId, ruta, nombre_archivo: archivo.name, desde, motivo: motivo?.trim() || null,
    }).select('id'), { unico: 'Ese ente ya tiene un logo que empieza en esa fecha: elige otra fecha.' });
}
export async function desactivarLogoEnte(logoId, motivo) {
    if (!motivo.trim())
        throw new Error('Indica por qué se desactiva el logo.');
    const { data, error } = await supabase.from(T_ENTE_LOGOS).update({ activo: false, motivo: motivo.trim() }).eq('id', logoId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo desactivar el logo.');
    if (!data?.length)
        throw new Error('No se cambió el logo: sin permiso de escritura en Retenciones.');
}
export function aImagenAgente(r) {
    return { ...aVersion(r), clase: r.clase, firmante: texto(r.firmante) };
}
export async function listImagenesAgente() {
    const { data, error } = await supabase.from(T_AGENTE_IMAGENES).select('*').order('clase').order('desde', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer el logo, la firma y el sello de la empresa.');
    return (data ?? []).map((r) => aImagenAgente(r));
}
export async function subirImagenAgente(clase, archivo, desde, opciones = {}) {
    if (!FECHA.test(desde))
        throw new Error('Indica desde qué fecha vale la imagen.');
    const faltaDesde = faltaEnFechaRango(desde, `la fecha «vale desde» ${clase === 'logo' ? 'del logo' : clase === 'firma' ? 'de la firma' : 'del sello'}`);
    if (faltaDesde)
        throw new Error(faltaDesde);
    if (clase === 'firma' && !opciones.firmante?.trim())
        throw new Error('Indica el nombre y el cargo de quien firma.');
    const ruta = rutaImagenAgente(clase, desde, archivo.name);
    return subirVersion(ruta, archivo, () => supabase.from(T_AGENTE_IMAGENES).insert({
        clase, ruta, nombre_archivo: archivo.name, desde,
        firmante: clase === 'firma' ? opciones.firmante?.trim() : null, motivo: opciones.motivo?.trim() || null,
    }).select('id'), { unico: `Ya hay una versión de ${clase === 'logo' ? 'logo' : clase === 'firma' ? 'firma' : 'sello'} que empieza en esa fecha: elige otra fecha.` });
}
export async function imagenAgenteVigente(clase, fecha) {
    const { data, error } = await supabase.rpc('retencion_agente_imagen_vigente', { p_clase: clase, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo leer la imagen de la empresa.');
    return texto(data);
}
