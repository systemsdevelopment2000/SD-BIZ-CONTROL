import { supabase } from './../../../../../src/services/gtAdapter.js';
import { norm } from './../../shared/lib/texto.js';
import { sujetoDeGt } from './retencionesFiscal.repository.js';
import { sujetoDesdePersona } from './residenciaSujeto.js';
import { errorRetencion } from './erroresRetencion.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { faltaEnCodigo, faltaEnFechaRango, normalizarCodigo } from './parametrosNumeros.js';
const T_PERFILES = 'retencion_contraparte_perfiles';
const T_ACTIVIDADES = 'retencion_contraparte_actividades';
const V_ESTADO = 'retencion_contraparte_estado';
export const ESTADOS_LICENCIA = [
    { key: 'por_solicitar', label: 'Por solicitar' },
    { key: 'solicitada', label: 'Solicitada' },
    { key: 'vigente', label: 'Vigente' },
    { key: 'vencida', label: 'Vencida' },
    { key: 'no_aplica', label: 'No aplica' },
];
export const TEXTO_FALTA = {
    perfil: 'Sin perfil fiscal',
    actividad: 'Sin actividad económica',
    licencia_vencida: 'Licencia vencida',
};
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
export function unirPerfiles(proveedores, estados) {
    const porProveedor = new Map(estados.map((e) => [String(e.proveedor_id), e]));
    return proveedores.filter((p) => (p.estado ?? 'activo') === 'activo').map((p) => {
        const e = porProveedor.get(p.id);
        const faltan = Array.isArray(e?.faltan) ? e?.faltan : ['perfil', 'actividad'];
        return {
            proveedorId: p.id,
            razonSocial: p.razon_social,
            rif: texto(p.rif),
            telefonoAdministracion: texto(p.numero_administracion) ?? texto(p.telefono),
            actividadFicha: texto(p.actividad_economica),
            perfilId: texto(e?.perfil_id),
            sujeto: sujetoDeGt(e?.sujeto),
            tipoContribuyente: texto(e?.tipo_contribuyente),
            licenciaEstado: texto(e?.licencia_estado),
            licenciaVence: texto(e?.licencia_vence),
            actividades: Number(e?.actividades ?? 0) || 0,
            faltan,
            completo: e ? e.completo === true : false,
        };
    });
}
export function filtrarPerfiles(filas, f = {}) {
    const q = norm(f.texto?.trim() ?? '');
    const qRif = (f.texto ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return filas.filter((r) => {
        if (f.soloIncompletos && r.completo)
            return false;
        if (f.tipoContribuyente && r.tipoContribuyente !== f.tipoContribuyente)
            return false;
        if (f.licencia && r.licenciaEstado !== f.licencia)
            return false;
        if (q) {
            const enNombre = norm(r.razonSocial).includes(q);
            const enRif = qRif.length > 0 && String(r.rif ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').includes(qRif);
            if (!enNombre && !enRif)
                return false;
        }
        return true;
    }).sort((a, b) => Number(a.completo) - Number(b.completo)
        || b.faltan.length - a.faltan.length
        || a.razonSocial.localeCompare(b.razonSocial, 'es'));
}
export const pideLicencia = (r) => !r.perfilId || r.licenciaEstado === 'por_solicitar';
export async function listPerfiles() {
    const [prov, est] = await Promise.all([
        supabase.from('sd_gt_proveedores').select('id, razon_social, rif, telefono, numero_administracion, actividad_economica, estado').order('razon_social'),
        supabase.from(V_ESTADO).select('*'),
    ]);
    if (prov.error)
        throw errorRetencion(prov.error, 'No se pudieron leer los proveedores.');
    if (est.error)
        throw errorRetencion(est.error, 'No se pudo leer el estado de los perfiles fiscales.');
    return unirPerfiles((prov.data ?? []), (est.data ?? []));
}
export function aPerfil(r) {
    return {
        id: String(r.id), proveedorId: String(r.proveedor_id),
        tipoPersona: r.tipo_persona === 'natural' ? 'natural' : 'juridica',
        residente: r.residente !== false,
        sujeto: sujetoDeGt(r.sujeto),
        tipoContribuyente: texto(r.tipo_contribuyente) ?? 'ordinario',
        esAgenteRetencion: r.es_agente_retencion === true,
        licenciaTipo: texto(r.licencia_tipo), licenciaNumero: texto(r.licencia_numero),
        licenciaEstado: texto(r.licencia_estado) ?? 'por_solicitar',
        licenciaVence: texto(r.licencia_vence), licenciaEnteId: texto(r.licencia_ente_id),
        datosSolicitadosEn: texto(r.datos_solicitados_en), observacion: texto(r.observacion), motivo: texto(r.motivo),
        desde: String(r.desde ?? ''), hasta: texto(r.hasta),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function perfilVigente(versiones, fecha = hoyIso()) {
    const f = String(fecha ?? '').slice(0, 10);
    return [...versiones]
        .sort((a, b) => b.desde.localeCompare(a.desde))
        .find((v) => v.desde <= f && (!v.hasta || v.hasta >= f)) ?? null;
}
export async function versionesPerfil(proveedorId) {
    const { data, error } = await supabase.from(T_PERFILES).select('*').eq('proveedor_id', proveedorId).order('desde', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudo leer el perfil fiscal.');
    return (data ?? []).map((r) => aPerfil(r));
}
export const sujetoDelPerfil = (p) => sujetoDesdePersona(p.tipoPersona, p.residente ? 'residente' : 'no_residente');
export function faltaEnTipoLicencia(tipo, activos) {
    const t = String(tipo ?? '').trim();
    if (!t || !activos)
        return null;
    const igual = (x) => x.trim().toLocaleLowerCase('es') === t.toLocaleLowerCase('es');
    return activos.some(igual) ? null : `El tipo de licencia «${t}» no está en el catálogo o está inactivo: elígelo de la lista o agrégalo en Parámetros → Tipos de licencia.`;
}
export function faltaEnPerfil(p, desde, motivo, tiposLicencia) {
    if (!FECHA.test(desde))
        return 'Indica desde qué fecha vale el perfil.';
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «desde» del perfil');
    if (faltaDesde)
        return faltaDesde;
    if (!motivo.trim())
        return 'Indica el motivo del cambio: queda en el historial del perfil.';
    if (p.licenciaEstado === 'vigente' && !p.licenciaNumero?.trim())
        return 'Una licencia vigente lleva su número.';
    if (p.licenciaVence && !FECHA.test(p.licenciaVence))
        return 'La fecha de vencimiento de la licencia no es válida.';
    return faltaEnFechaRango(p.licenciaVence, 'la fecha de vencimiento de la licencia') ?? faltaEnTipoLicencia(p.licenciaTipo, tiposLicencia);
}
export async function guardarPerfil(proveedorId, p, desde, motivo) {
    const falta = faltaEnPerfil(p, desde, motivo);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_PERFILES).insert({
        proveedor_id: proveedorId,
        tipo_persona: p.tipoPersona, residente: p.residente,
        tipo_contribuyente: p.tipoContribuyente, es_agente_retencion: p.esAgenteRetencion,
        licencia_tipo: p.licenciaTipo?.trim() || null, licencia_numero: p.licenciaNumero?.trim() || null,
        licencia_estado: p.licenciaEstado, licencia_vence: p.licenciaVence || null, licencia_ente_id: p.licenciaEnteId || null,
        observacion: p.observacion?.trim() || null, motivo: motivo.trim(), desde,
    }).select('id');
    if (error) {
        throw errorRetencion(error, 'No se pudo guardar el perfil fiscal.', {
            unico: 'Ya hay una versión del perfil que empieza en esa fecha: elige una fecha posterior.',
            regla: 'Revisa el perfil: una licencia vigente lleva su número.',
        });
    }
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se guardó el perfil: sin permiso de escritura en Retenciones.');
    return id;
}
export async function anotarPerfil(perfilId, cambios) {
    const patch = {};
    if (cambios.datosSolicitadosEn !== undefined)
        patch.datos_solicitados_en = cambios.datosSolicitadosEn;
    if (cambios.observacion !== undefined)
        patch.observacion = cambios.observacion?.trim() || null;
    const { data, error } = await supabase.from(T_PERFILES).update(patch).eq('id', perfilId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la nota del perfil.');
    if (!data?.length)
        throw new Error('No se guardó la nota: sin permiso de escritura en Retenciones, o el perfil ya no existe.');
}
export function aActividad(r) {
    return {
        id: String(r.id), proveedorId: String(r.proveedor_id),
        ciiuCodigo: texto(r.ciiu_codigo), enteId: texto(r.ente_id), ordenanzaCodigo: texto(r.ordenanza_codigo),
        descripcion: texto(r.descripcion), principal: r.principal === true,
        desde: String(r.desde ?? ''), hasta: texto(r.hasta), activa: r.activa !== false, nota: texto(r.nota),
    };
}
export async function listActividades(proveedorId) {
    const { data, error } = await supabase.from(T_ACTIVIDADES).select('*').eq('proveedor_id', proveedorId)
        .order('activa', { ascending: false }).order('principal', { ascending: false }).order('desde', { ascending: false });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las actividades del proveedor.');
    return (data ?? []).map((r) => aActividad(r));
}
export function faltaEnActividad(a) {
    const ciiu = a.ciiuCodigo?.trim();
    const ord = normalizarCodigo(a.ordenanzaCodigo);
    if (!ciiu && !ord)
        return 'Indica la actividad: el código CIIU o el código de la ordenanza del municipio.';
    if (ord && !a.enteId)
        return 'El código de la ordenanza va con su alcaldía (el ente).';
    if (!ord && a.enteId)
        return 'Con la alcaldía va el código de su ordenanza.';
    if (ord) {
        const f = faltaEnCodigo(ord, 'el código de la ordenanza');
        if (f)
            return f;
    }
    if (a.desde && !FECHA.test(a.desde))
        return 'La fecha «desde» no es válida.';
    return null;
}
export async function agregarActividad(proveedorId, a) {
    const falta = faltaEnActividad(a);
    if (falta)
        throw new Error(falta);
    const prevPrincipales = a.principal ? await quitarPrincipal(proveedorId) : [];
    const ordenanza = normalizarCodigo(a.ordenanzaCodigo) || null;
    const { data, error } = await supabase.from(T_ACTIVIDADES).insert({
        proveedor_id: proveedorId,
        ciiu_codigo: a.ciiuCodigo?.trim() || null,
        ente_id: ordenanza ? a.enteId : null,
        ordenanza_codigo: ordenanza,
        descripcion: a.descripcion?.trim() || null,
        principal: !!a.principal,
        desde: a.desde || undefined,
        nota: a.nota?.trim() || null,
    }).select('id');
    if (error) {
        if (prevPrincipales.length)
            await restaurarPrincipal(prevPrincipales);
        throw errorRetencion(error, 'No se pudo agregar la actividad.', {
            unico: 'Esa actividad ya está cargada y activa para este proveedor.',
            regla: 'Revisa la actividad: lleva un código CIIU o el código de la ordenanza con su alcaldía.',
        });
    }
    const id = data?.[0]?.id;
    if (!id) {
        if (prevPrincipales.length)
            await restaurarPrincipal(prevPrincipales);
        throw new Error('No se agregó la actividad: sin permiso de escritura en Retenciones.');
    }
    return id;
}
async function quitarPrincipal(proveedorId) {
    const { data, error } = await supabase.from(T_ACTIVIDADES).update({ principal: false })
        .eq('proveedor_id', proveedorId).eq('activa', true).eq('principal', true).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar la actividad principal.');
    return (data ?? []).map((x) => String(x.id));
}
async function restaurarPrincipal(ids) {
    if (!ids.length)
        return;
    try {
        await supabase.from(T_ACTIVIDADES).update({ principal: true }).in('id', ids);
    }
    catch {
    }
}
export async function marcarPrincipal(proveedorId, actividadId) {
    const prevPrincipales = await quitarPrincipal(proveedorId);
    const { data, error } = await supabase.from(T_ACTIVIDADES).update({ principal: true }).eq('id', actividadId).eq('activa', true).select('id');
    if (error) {
        if (prevPrincipales.length)
            await restaurarPrincipal(prevPrincipales);
        throw errorRetencion(error, 'No se pudo marcar la actividad principal.');
    }
    if (!data?.length) {
        if (prevPrincipales.length)
            await restaurarPrincipal(prevPrincipales);
        throw new Error('No se marcó la actividad: sin permiso de escritura en Retenciones, o la actividad ya no está activa.');
    }
}
export async function bajaActividad(actividadId, hasta = hoyIso(), nota) {
    if (!FECHA.test(hasta))
        throw new Error('La fecha de baja no es válida.');
    const patch = { activa: false, principal: false, hasta };
    if (nota !== undefined)
        patch.nota = nota?.trim() || null;
    const { data, error } = await supabase.from(T_ACTIVIDADES).update(patch).eq('id', actividadId).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo dar de baja la actividad.', { regla: 'La fecha de baja no puede ser anterior a la de alta.' });
    if (!data?.length)
        throw new Error('No se dio de baja la actividad: sin permiso de escritura en Retenciones, o la actividad ya no existe.');
}
