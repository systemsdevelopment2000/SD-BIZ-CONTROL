import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { supabase } from '#fiscal-producto';
import { rifEmpresaParaGuardar } from './../libroFiscal/parametrosEmpresa.js';
import { errorRetencion } from './../libroFiscal/erroresRetencion.js';
import { columnaDisponible } from './../libroFiscal/disponibilidad.js';
import { errorPorcentajesIva } from './../libroFiscal/retencionesFiscal.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
const TABLA = 'retencion_empresas_receptoras';
const CLAVE_CONFIG_RETENCIONES = 'retenciones.parametros';
const logosMemoriaCache = {};
export async function obtenerLogosConfig() {
    try {
        const { data } = await supabase.from('sd_fiscal_config').select('value').eq('key', CLAVE_CONFIG_RETENCIONES).maybeSingle();
        const val = data?.value || {};
        const deDb = val.logos_empresas || {};
        return { ...logosMemoriaCache, ...deDb };
    }
    catch {
        return { ...logosMemoriaCache };
    }
}
export async function guardarLogoEnConfig(id, clave, rif, logoUrl) {
    if (logoUrl) {
        if (id) {
            logosMemoriaCache[id] = logoUrl;
            logosMemoriaCache[id.trim().toLowerCase()] = logoUrl;
        }
        if (clave) {
            logosMemoriaCache[clave] = logoUrl;
            logosMemoriaCache[clave.trim().toLowerCase()] = logoUrl;
        }
        if (rif) {
            const rifLimpio = rif.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
            if (rifLimpio)
                logosMemoriaCache[rifLimpio] = logoUrl;
        }
    }
    else {
        if (id) {
            delete logosMemoriaCache[id];
            delete logosMemoriaCache[id.trim().toLowerCase()];
        }
        if (clave) {
            delete logosMemoriaCache[clave];
            delete logosMemoriaCache[clave.trim().toLowerCase()];
        }
        if (rif) {
            const rifLimpio = rif.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
            if (rifLimpio)
                delete logosMemoriaCache[rifLimpio];
        }
    }
    try {
        const { data } = await supabase.from('sd_fiscal_config').select('value').eq('key', CLAVE_CONFIG_RETENCIONES).maybeSingle();
        const val = data?.value || {};
        const logosMap = { ...(val.logos_empresas || {}) };
        if (logoUrl) {
            if (id)
                logosMap[id] = logoUrl;
            if (clave)
                logosMap[clave] = logoUrl;
            if (rif) {
                const rifLimpio = rif.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
                if (rifLimpio)
                    logosMap[rifLimpio] = logoUrl;
            }
        }
        else {
            if (id)
                delete logosMap[id];
            if (clave)
                delete logosMap[clave];
            if (rif) {
                const rifLimpio = rif.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
                if (rifLimpio)
                    delete logosMap[rifLimpio];
            }
        }
        await supabase.from('sd_fiscal_config').upsert({
            key: CLAVE_CONFIG_RETENCIONES,
            value: {
                ...val,
                logos_empresas: logosMap,
            },
        }, { onConflict: 'key' });
    }
    catch {
    }
}
export async function subirLogoEmpresaReceptora(empresaId, archivo) {
    if (archivo.size > 2 * 1024 * 1024) {
        throw new Error('El logo debe ser de hasta 2 MB.');
    }
    const ext = archivo.name.split('.').pop()?.toLowerCase() || 'png';
    const ruta = `empresas/${empresaId}/logo_${Date.now()}.${ext}`;

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('No se pudo procesar la imagen del logo.'));
        reader.readAsDataURL(archivo);
    });
}
export async function obtenerLogoEmpresaReceptora(empresaIdOClave) {
    if (!empresaIdOClave)
        return null;
    const idNorm = empresaIdOClave.trim().toLowerCase();
    if (idNorm === empresaPrincipal().id || idNorm === 'sd_biz' || idNorm === 'gt') {
        return null;
    }
    try {
        const logosMap = await obtenerLogosConfig().catch(() => ({}));
        if (logosMap[empresaIdOClave])
            return logosMap[empresaIdOClave];
        if (logosMap[idNorm])
            return logosMap[idNorm];
        const { data: emps } = await supabase
            .from(TABLA)
            .select('id, clave, rif, logo_url')
            .or(`id.eq.${empresaIdOClave},clave.eq.${empresaIdOClave},rif.ilike.%${empresaIdOClave}%`)
            .limit(1);
        if (emps && emps.length > 0) {
            const empRow = emps[0];
            if (empRow.logo_url && typeof empRow.logo_url === 'string') {
                return empRow.logo_url;
            }
            if (empRow.id && logosMap[String(empRow.id)])
                return logosMap[String(empRow.id)];
            if (empRow.clave && logosMap[String(empRow.clave)])
                return logosMap[String(empRow.clave)];
            if (empRow.rif) {
                const rClean = String(empRow.rif).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
                if (logosMap[rClean])
                    return logosMap[rClean];
            }
        }
        const clave = emps?.[0]?.clave ? String(emps[0].clave) : empresaIdOClave;
        const { loadLogoPdfEmpresa } = await import('#fiscal-producto');
        const logoLocal = await loadLogoPdfEmpresa(clave).catch(() => null);
        if (logoLocal && !logoLocal.includes('SD-BIZ')) {
            return logoLocal;
        }
    }
    catch {
    }
    return null;
}
export async function obtenerFichaElementosDigitales(empresaIdOClave) {
    const vacio = { logo: null, firma: null, sello: null };
    if (!empresaIdOClave)
        return vacio;
    const idNorm = empresaIdOClave.trim().toLowerCase();
    if (idNorm === empresaPrincipal().id || idNorm === 'sd_biz' || idNorm === 'gt') {
        return vacio;
    }
    try {
        const { data } = await supabase.from('sd_fiscal_config').select('value').eq('key', CLAVE_CONFIG_RETENCIONES).maybeSingle();
        const val = data?.value || {};
        const elementosMap = val.elementos_empresas || {};
        let match = elementosMap[empresaIdOClave] || elementosMap[idNorm];
        if (!match) {
            const { data: emps } = await supabase
                .from(TABLA)
                .select('id, clave, rif, logo_url')
                .or(`id.eq.${empresaIdOClave},clave.eq.${empresaIdOClave},rif.ilike.%${empresaIdOClave}%`)
                .limit(1);
            const emp = emps?.[0];
            if (emp) {
                if (emp.id && elementosMap[String(emp.id)])
                    match = elementosMap[String(emp.id)];
                if (!match && emp.clave && elementosMap[String(emp.clave)])
                    match = elementosMap[String(emp.clave)];
                if (!match && emp.rif) {
                    const rClean = String(emp.rif).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
                    if (elementosMap[rClean])
                        match = elementosMap[rClean];
                }
            }
        }
        const res = {
            logo: match?.logo ?? null,
            firma: match?.firma ?? null,
            sello: match?.sello ?? null,
        };
        if (!res.logo) {
            const logoUrl = await obtenerLogoEmpresaReceptora(empresaIdOClave).catch(() => null);
            if (logoUrl) {
                res.logo = {
                    ruta: logoUrl,
                    desde: '2026-01-01',
                    nombreArchivo: 'logo.png',
                };
            }
        }
        return res;
    }
    catch {
        return vacio;
    }
}
export async function guardarElementoDigitalEmpresa(empresaId, tipo, archivo, desde, opciones = {}) {
    if (archivo.size > 2 * 1024 * 1024) {
        throw new Error('La imagen debe ser de hasta 2 MB.');
    }
    const ext = archivo.name.split('.').pop()?.toLowerCase() || 'png';
    const rutaStorage = `empresas/${empresaId}/${tipo}_${Date.now()}.${ext}`;
    let rutaFinal = null;

    if (!rutaFinal) {
        rutaFinal = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('No se pudo procesar el archivo.'));
            reader.readAsDataURL(archivo);
        });
    }
    const version = {
        ruta: rutaFinal,
        nombreArchivo: archivo.name,
        desde: desde || hoyVenezuela(),
        firmante: tipo === 'firma' ? opciones.firmante?.trim() || null : null,
        motivo: opciones.motivo?.trim() || null,
        actualizadoEn: new Date().toISOString(),
    };
    try {
        const { data } = await supabase.from('sd_fiscal_config').select('value').eq('key', CLAVE_CONFIG_RETENCIONES).maybeSingle();
        const val = data?.value || {};
        const elementosMap = { ...(val.elementos_empresas || {}) };
        const empActual = { ...(elementosMap[empresaId] || {}) };
        empActual[tipo] = version;
        elementosMap[empresaId] = empActual;
        const nuevoVal = {
            ...val,
            elementos_empresas: elementosMap,
        };
        if (tipo === 'logo') {
            const logosMap = { ...(val.logos_empresas || {}) };
            logosMap[empresaId] = rutaFinal;
            nuevoVal.logos_empresas = logosMap;
            try {
                await supabase.from(TABLA).update({ logo_url: rutaFinal }).eq('id', empresaId);
            }
            catch { }
        }
        await supabase.from('sd_fiscal_config').upsert({
            key: CLAVE_CONFIG_RETENCIONES,
            value: nuevoVal,
            updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });
    }
    catch (err) {
        console.error('Error guardando elemento digital de empresa:', err);
    }
    return version;
}
export async function obtenerElementosDigitalesEmpresa(empresaIdOClave, fechaRef = hoyVenezuela()) {
    const resultado = {
        logoDataUrl: null,
        firmaDataUrl: null,
        selloDataUrl: null,
        firmante: null,
    };
    if (!empresaIdOClave)
        return resultado;
    const idNorm = empresaIdOClave.trim().toLowerCase();
    if (idNorm === empresaPrincipal().id || idNorm === 'sd_biz' || idNorm === 'gt') {
        return resultado;
    }
    const ficha = await obtenerFichaElementosDigitales(empresaIdOClave);
    if (ficha.logo?.ruta) {
        resultado.logoDataUrl = await urlADataUrlSeguro(ficha.logo.ruta).catch(() => null);
    }
    if (ficha.firma?.ruta && (!ficha.firma.desde || ficha.firma.desde <= fechaRef)) {
        resultado.firmaDataUrl = await urlADataUrlSeguro(ficha.firma.ruta).catch(() => null);
        resultado.firmante = ficha.firma.firmante || null;
    }
    if (ficha.sello?.ruta && (!ficha.sello.desde || ficha.sello.desde <= fechaRef)) {
        resultado.selloDataUrl = await urlADataUrlSeguro(ficha.sello.ruta).catch(() => null);
    }
    return resultado;
}
async function urlADataUrlSeguro(url) {
    if (!url)
        return null;
    if (url.startsWith('data:'))
        return url;
    try {
        const resp = await fetch(url);
        if (!resp.ok)
            return null;
        const blob = await resp.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }
    catch {
        return null;
    }
}
export function fichaFiscalEmpresaDisponible() {
    return columnaDisponible(TABLA, 'pct_iva_especial');
}
const texto = (v) => (v == null || v === '' ? undefined : String(v));
function mapearFilaEmpresa(r, idx, logosMap) {
    const impOrigCopia = r.imprimir_original_y_copia === true;
    const idStr = String(r.id);
    const claveStr = String(r.clave || r.id);
    const rifClean = r.rif ? String(r.rif).replace(/[^A-Za-z0-9]/g, '').toLowerCase() : '';
    const logoDeConfig = logosMap ? (logosMap[idStr] || logosMap[claveStr] || (rifClean ? logosMap[rifClean] : undefined)) : undefined;
    return {
        id: idStr,
        clave: claveStr,
        nombre: String(r.nombre ?? ''),
        nombreCorto: texto(r.nombre_corto),
        rif: String(r.rif ?? ''),
        colorBadge: String(r.color_badge || '#64748b'),
        activo: r.activo !== false,
        orden: Number(r.orden ?? idx + 1),
        email: texto(r.email),
        telefono: texto(r.telefono),
        direccionFiscal: texto(r.direccion_fiscal),
        municipio: texto(r.municipio),
        estado: texto(r.estado),
        licenciaMunicipal: texto(r.licencia_municipal),
        pctIvaGeneral: r.pct_iva_general != null ? Number(r.pct_iva_general) : 75,
        pctIvaEspecial: r.pct_iva_especial != null ? Number(r.pct_iva_especial) : undefined,
        pctIgtf: r.pct_igtf != null ? Number(r.pct_igtf) : undefined,
        ivaAlicuota: r.iva_alicuota != null ? Number(r.iva_alicuota) : undefined,
        alicuotaMunicipal: r.alicuota_municipal != null ? Number(r.alicuota_municipal) : undefined,
        imprimirOriginalYCopia: impOrigCopia,
        esContribuyenteEspecial: r.es_contribuyente_especial === true,
        logoUrl: texto(r.logo_url) ?? logoDeConfig,
    };
}
export async function listEmpresasReceptoras() {
    const { data, error } = await supabase
        .from(TABLA)
        .select('*')
        .order('orden', { ascending: true })
        .order('nombre', { ascending: true });
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las empresas.');
    const logosMap = await obtenerLogosConfig().catch(() => ({}));
    const hoy = hoyVenezuela().slice(0, 10);
    let mapaEspecial = null;
    try {
        const { data: conds } = await supabase
            .from('retencion_agente_condiciones')
            .select('empresa_id, valor, desde, hasta')
            .eq('condicion', 'contribuyente_especial');
        if (conds && conds.length > 0) {
            mapaEspecial = new Map();
            const validas = conds
                .filter((c) => String(c.desde) <= hoy && (!c.hasta || String(c.hasta) >= hoy))
                .sort((a, b) => String(a.desde).localeCompare(String(b.desde)));
            for (const c of validas) {
                const val = c.valor === true;
                if (c.empresa_id) {
                    mapaEspecial.set(String(c.empresa_id).trim().toLowerCase(), val);
                }
                else {
                    mapaEspecial.set(empresaPrincipal().id, val);
                    mapaEspecial.set('sd_biz', val);
                    mapaEspecial.set('null', val);
                }
            }
        }
    }
    catch {
    }
    return (data ?? []).map((r, idx) => {
        const emp = mapearFilaEmpresa(r, idx, logosMap);
        if (mapaEspecial) {
            const idClean = String(emp.id).trim().toLowerCase();
            const claveClean = String(emp.clave || '').trim().toLowerCase();
            const rifClean = (emp.rif || '').replace(/[^A-Za-z0-9]/g, '').toLowerCase();
            const esGt = idClean === empresaPrincipal().id || claveClean === 'sd_biz' || rifClean.includes('sin-rif');
            if (mapaEspecial.has(idClean)) {
                emp.esContribuyenteEspecial = mapaEspecial.get(idClean);
            }
            else if (claveClean && mapaEspecial.has(claveClean)) {
                emp.esContribuyenteEspecial = mapaEspecial.get(claveClean);
            }
            else if (rifClean && mapaEspecial.has(rifClean)) {
                emp.esContribuyenteEspecial = mapaEspecial.get(rifClean);
            }
            else if (esGt && (mapaEspecial.has(empresaPrincipal().id) || mapaEspecial.has('sd_biz') || mapaEspecial.has('null'))) {
                emp.esContribuyenteEspecial = (mapaEspecial.get(empresaPrincipal().id) ?? mapaEspecial.get('sd_biz') ?? mapaEspecial.get('null'));
            }
        }
        return emp;
    });
}
export function claveDeEmpresa(nombre) {
    return nombre
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 30);
}
export function faltaEnEmpresa(empresa) {
    if (!empresa.nombre?.trim())
        return 'Indica el nombre (razón social) de la empresa.';
    if (!String(empresa.rif ?? '').trim())
        return 'Indica el RIF de la empresa.';
    if (empresa.nombre.trim().length > 200)
        return 'El nombre de la empresa va hasta 200 caracteres.';
    if ((empresa.nombreCorto?.trim().length ?? 0) > 60)
        return 'El nombre corto de la empresa va hasta 60 caracteres.';
    const rif = rifEmpresaParaGuardar(empresa.rif);
    if (rif.error)
        return rif.error;
    if (rif.rif.startsWith('C'))
        return 'El RIF de la empresa no puede empezar por C: letra J, G, V, E o P.';
    for (const [etq, v] of [
        ['de retención de IVA', empresa.pctIvaGeneral ?? 75],
        ['de retención de IVA al contribuyente especial', empresa.pctIvaEspecial],
        ['del IGTF', empresa.pctIgtf],
        ['general del IVA', empresa.ivaAlicuota],
        ['del ISAE (municipal)', empresa.alicuotaMunicipal],
    ]) {
        if (v != null && (!Number.isFinite(v) || v < 0 || v > 100))
            return `El % ${etq} va de 0 a 100.`;
    }
    if (empresa.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(empresa.email.trim()))
        return 'El correo de la empresa no es válido.';
    return null;
}
export async function guardarEmpresaReceptora(empresa) {
    const falta = faltaEnEmpresa(empresa);
    if (falta)
        throw new Error(falta);
    const faltaIva = errorPorcentajesIva({ pctIvaGeneral: empresa.pctIvaGeneral ?? 75, pctIvaEspecial: empresa.pctIvaEspecial ?? 100 });
    if (faltaIva)
        throw new Error(faltaIva);
    const nombre = empresa.nombre.trim();
    const filaBase = {
        clave: empresa.clave || claveDeEmpresa(empresa.nombreCorto || nombre) || `empresa_${Date.now()}`,
        nombre,
        nombre_corto: empresa.nombreCorto?.trim() || null,
        rif: rifEmpresaParaGuardar(empresa.rif).rif,
        color_badge: empresa.colorBadge || '#2563eb',
        activo: empresa.activo !== false,
        orden: empresa.orden ?? 10,
        email: empresa.email?.trim() || null,
        telefono: empresa.telefono?.trim() || null,
        direccion_fiscal: empresa.direccionFiscal?.trim() || null,
        municipio: empresa.municipio?.trim() || null,
        estado: empresa.estado?.trim() || null,
        licencia_municipal: empresa.licenciaMunicipal?.trim() || null,
    };
    const filaFiscal = {};
    if (empresa.alicuotaMunicipal !== undefined)
        filaFiscal.alicuota_municipal = empresa.alicuotaMunicipal;
    if (empresa.imprimirOriginalYCopia !== undefined)
        filaFiscal.imprimir_original_y_copia = empresa.imprimirOriginalYCopia;
    if (empresa.esContribuyenteEspecial !== undefined)
        filaFiscal.es_contribuyente_especial = empresa.esContribuyenteEspecial;
    if (empresa.logoUrl !== undefined) {
        const tieneColLogo = await columnaDisponible(TABLA, 'logo_url').catch(() => false);
        if (tieneColLogo)
            filaFiscal.logo_url = empresa.logoUrl?.trim() || null;
    }
    const fila = { ...filaBase, ...filaFiscal };
    const textos = { unico: 'Ya hay una empresa con ese nombre corto: usa otro.' };
    const { data, error } = empresa.id
        ? await supabase.from(TABLA).update(fila).eq('id', empresa.id).select('*')
        : await supabase.from(TABLA).insert({ id: crypto.randomUUID(), ...fila }).select('*');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la empresa.', textos);
    const guardada = (data ?? [])[0];
    if (!guardada)
        throw new Error('No se guardó la empresa: sin permiso para modificarla, o ya no existe.');
    if (empresa.logoUrl !== undefined) {
        await guardarLogoEnConfig(guardada.id ? String(guardada.id) : empresa.id, guardada.clave ? String(guardada.clave) : empresa.clave, guardada.rif ? String(guardada.rif) : empresa.rif, empresa.logoUrl?.trim() || null).catch(() => { });
    }
    return mapearFilaEmpresa(guardada, 0);
}
export async function eliminarEmpresaReceptora(id) {
    const { data, error } = await supabase.from(TABLA).delete().eq('id', id).select('id');
    if (error?.code === '23503')
        throw new Error('No se puede borrar: tiene facturas cargadas. Desactívala para que no aparezca al cargar.');
    if (error)
        throw errorRetencion(error, 'No se pudo borrar la empresa.');
    if (!data?.length)
        throw new Error('No se borró la empresa: sin permiso para borrarla, o ya no existe.');
}
export async function sincronizarEmpresasDesdeAdmin() {
    const { data: adminData, error: errAdmin } = await supabase
        .from('sd_gt_empresas')
        .select('*')
        .order('orden', { ascending: true });
    if (errAdmin || !adminData) {
        return {
            totalAdmin: 0,
            creadas: 0,
            actualizadas: 0,
            mensajes: [errAdmin ? `No se pudo consultar admin_empresas: ${errAdmin.message}` : 'Sin empresas en Administración'],
        };
    }
    const { data: receptorasData, error: errRec } = await supabase
        .from(TABLA)
        .select('*');
    if (errRec) {
        return {
            totalAdmin: adminData.length,
            creadas: 0,
            actualizadas: 0,
            mensajes: [`Error al consultar ${TABLA}: ${errRec.message}`],
        };
    }
    const receptoras = (receptorasData ?? []);
    let creadas = 0;
    let actualizadas = 0;
    const mensajes = [];
    for (const adm of adminData) {
        const claveAdm = String(adm.clave || '').trim();
        const nombreAdm = String(adm.nombre || '').trim();
        const rifAdm = adm.rif ? String(adm.rif).trim() : '';
        const esGt = claveAdm.toUpperCase() === 'GT' || nombreAdm.toLowerCase().includes('SD-BIZ');
        const match = receptoras.find((r) => {
            if (esGt && (String(r.id) === empresaPrincipal().id || String(r.clave) === 'sd_biz'))
                return true;
            if (adm.id && String(r.id) === String(adm.id))
                return true;
            if (claveAdm && (String(r.clave).toLowerCase() === claveAdm.toLowerCase() || String(r.clave) === claveDeEmpresa(claveAdm)))
                return true;
            if (rifAdm && r.rif && String(r.rif).replace(/[^A-Za-z0-9]/g, '').toUpperCase() === rifAdm.replace(/[^A-Za-z0-9]/g, '').toUpperCase())
                return true;
            return false;
        });
        if (!match) {
            const nuevoId = esGt ? empresaPrincipal().id : (adm.id ? String(adm.id) : crypto.randomUUID());
            const nuevaClave = esGt ? 'sd_biz' : (claveDeEmpresa(nombreAdm) || claveAdm.toLowerCase() || `emp_${Date.now()}`);
            const color = esGt ? '#eab308' : (claveAdm.toUpperCase() === 'MTO' ? '#d97706' : '#2563eb');
            const filaInsert = {
                id: nuevoId,
                clave: nuevaClave,
                nombre: nombreAdm,
                nombre_corto: claveAdm || nombreAdm.slice(0, 30),
                rif: rifAdm || 'J-00000000-0',
                color_badge: color,
                activo: adm.activa !== false,
                orden: Number(adm.orden ?? 10),
                pct_iva_general: 75,
            };
            const { error: insErr } = await supabase.from(TABLA).insert(filaInsert);
            if (insErr) {
                mensajes.push(`No se pudo importar ${nombreAdm}: ${insErr.message}`);
            }
            else {
                creadas++;
                receptoras.push(filaInsert);
            }
        }
        else {
            const updates = {};
            const rifExistente = String(match.rif ?? '').trim();
            if ((!rifExistente || rifExistente === 'J-00000000-0') && rifAdm) {
                updates.rif = rifAdm;
            }
            if (!match.nombre_corto && claveAdm) {
                updates.nombre_corto = claveAdm;
            }
            if (Object.keys(updates).length > 0) {
                const { error: upErr } = await supabase.from(TABLA).update(updates).eq('id', match.id);
                if (!upErr)
                    actualizadas++;
            }
        }
    }
    return {
        totalAdmin: adminData.length,
        creadas,
        actualizadas,
        mensajes,
    };
}
