import {empresaActual} from './../../../../../src/services/gtAdapter.js';
import { supabase } from './../../../../../src/services/gtAdapter.js';
import { todasLasFilas } from './../../shared/lib/todasLasFilas.js';
import { EMPRESA_DOMICILIO, EMPRESA_EMAIL, EMPRESA_NOMBRE, EMPRESA_RIF } from './../../../../../src/services/gtAdapter.js';
import { normalizarRif, rifValido } from './../../shared/lib/rif.js';
import { CONFIG_RETENCION_DEFECTO, enBolivares, formatoComprobante, formatoSerie, labelImpuesto, motivoNoPuedePracticar, numeroConFormato, textoDeFormato, } from './retencionesCalculo.js';
export { formatoComprobante, formatoSerie };
import { mensajeDobleRegistro, normalizarFactura, retencionYaRegistrada } from './dobleRegistro.js';
import { faltaEnLaCarga } from './validarCarga.js';
import { errorRetencion } from './erroresRetencion.js';
import { configDeFecha } from './parametros.repository.js';
import { serieDeImpuesto } from './impuestos.repository.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
const T_RETENCIONES = 'retenciones';
const T_CONCEPTOS = 'retenciones_conceptos';
const CLAVE_CONFIG = 'retenciones.parametros';
const BUCKET = 'sd-fiscal-comprobantes';
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const texto = (v) => (v == null || v === '' ? null : String(v));
export const SIN_PERMISO = 'No se guardó el cambio: el usuario no tiene permiso de escritura en Retenciones, o la retención ya no existe.';
export function tipoAGt(t) {
    return t === 'regional' ? 'ESTADAL' : t.toUpperCase();
}
export function tipoDeGt(t) {
    const s = String(t ?? '').toUpperCase();
    return s === 'ESTADAL' ? 'regional' : s.toLowerCase();
}
export const rolAGt = (d) => (d === 'recibida' ? 'sufrida' : 'practicada');
export const direccionDeGt = (rol) => (rol === 'practicada' ? 'practicada' : 'recibida');
const SUJETO_A_GT = {
    pj_domiciliada: 'PJD', pj_no_domiciliada: 'PJND', pn_residente: 'PNR', pn_no_residente: 'PNNR',
};
const SUJETO_DE_GT = {
    PJD: 'pj_domiciliada', PJND: 'pj_no_domiciliada', PNR: 'pn_residente', PNNR: 'pn_no_residente',
};
export function sujetoAGt(s) {
    return s && s !== 'todos' ? SUJETO_A_GT[s] : null;
}
export function sujetoDeGt(s) {
    return SUJETO_DE_GT[s] ?? null;
}
export function configDeJson(v) {
    const j = v ?? {};
    const bool = (k, def) => (typeof j[k] === 'boolean' ? j[k] : def);
    return {
        rif: texto(j.empresa_rif) ?? texto(j.agente_rif) ?? EMPRESA_RIF,
        razonSocial: texto(j.empresa_nombre) ?? texto(j.agente_nombre) ?? EMPRESA_NOMBRE,
        direccionFiscal: texto(j.agente_direccion) ?? EMPRESA_DOMICILIO,
        municipio: texto(j.municipio),
        alicuotaMunicipal: j.municipal_alicuota == null ? undefined : n(j.municipal_alicuota),
        estado: null,
        email: texto(j.empresa_email) ?? texto(j.agente_email) ?? EMPRESA_EMAIL,
        esAgenteRetencionIva: bool('agente_retencion_iva', CONFIG_RETENCION_DEFECTO.esAgenteRetencionIva),
        esContribuyenteEspecial: bool('contribuyente_especial', CONFIG_RETENCION_DEFECTO.esContribuyenteEspecial),
        retieneIslr: bool('retiene_islr', true),
        retieneMunicipal: bool('retiene_municipal', false),
        estadosKanbanRetencion: Array.isArray(j.estados_kanban_retencion) ? j.estados_kanban_retencion : CONFIG_RETENCION_DEFECTO.estadosKanbanRetencion,
        pctIvaGeneral: n(j.iva_retencion) || 75,
        pctIvaEspecial: n(j.iva_retencion_especial) || 100,
        valorUt: n(j.unidad_tributaria),
        pctIgtf: j.igtf_alicuota == null ? CONFIG_RETENCION_DEFECTO.pctIgtf : n(j.igtf_alicuota),
        ivaAlicuota: n(j.iva_alicuota) || CONFIG_RETENCION_DEFECTO.ivaAlicuota,
        licenciaMunicipal: texto(j.licencia_municipal) ?? texto(j.licencia_numero) ?? texto(j.rim) ?? null,
        imprimirOriginalYCopia: bool('imprimir_original_copia', false),
        incluirLogo: bool('comprobante_logo', true),
        incluirFirma: bool('comprobante_firma', true),
        incluirSello: bool('comprobante_sello', true),
        incluirQr: bool('comprobante_qr', true),
        buzonActivo: bool('buzon_activo', true),
        multiempresaActivo: bool('multiempresa_activo', true),
    };
}
export function jsonDeConfig(c, previo) {
    return {
        ...(previo ?? {}),
        empresa_rif: c.rif ?? '', empresa_nombre: c.razonSocial ?? '', agente_direccion: c.direccionFiscal ?? '',
        municipio: c.municipio ?? '',
        empresa_email: c.email ?? '',
        licencia_municipal: c.licenciaMunicipal ?? '',
        agente_retencion_iva: c.esAgenteRetencionIva,
        contribuyente_especial: c.esContribuyenteEspecial,
        retiene_islr: c.retieneIslr !== false,
        retiene_municipal: c.retieneMunicipal === true,
        estados_kanban_retencion: c.estadosKanbanRetencion ?? CONFIG_RETENCION_DEFECTO.estadosKanbanRetencion,
        iva_retencion: c.pctIvaGeneral,
        iva_retencion_especial: c.pctIvaEspecial,
        unidad_tributaria: c.valorUt,
        igtf_alicuota: c.pctIgtf,
        imprimir_original_copia: c.imprimirOriginalYCopia === true,
        comprobante_logo: c.incluirLogo !== false,
        comprobante_firma: c.incluirFirma !== false,
        comprobante_sello: c.incluirSello !== false,
        comprobante_qr: c.incluirQr !== false,
        buzon_activo: c.buzonActivo !== false,
        multiempresa_activo: c.multiempresaActivo !== false,
    };
}
async function leerJsonParametros() {
    const { data, error } = await supabase.from('sd_fiscal_config').select('value').eq('key', CLAVE_CONFIG).maybeSingle();
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los parámetros fiscales.');
    return data?.value ?? null;
}
export async function getConfigRetencion() {
    const cfg = configDeJson(await leerJsonParametros());
    if (await tablaDisponible('retencion_empresas_receptoras')) {
        const { data: ficha, error } = await supabase.from('retencion_empresas_receptoras')
            .select('alicuota_municipal, municipio').eq('id', empresaActual().id).maybeSingle();
        if (error)
            throw errorRetencion(error, 'No se pudo leer la tarifa de ISAE de la empresa.');
        if (ficha?.alicuota_municipal != null)
            cfg.alicuotaMunicipal = n(ficha.alicuota_municipal);
        if (ficha?.municipio)
            cfg.municipio = String(ficha.municipio);
    }
    try {
        const { data: conds } = await supabase.from('retencion_agente_condiciones')
            .select('condicion, valor, desde, hasta, empresa_id')
            .eq('empresa_id',empresaActual().id)
            .eq('condicion', 'contribuyente_especial');
        if (conds && conds.length > 0) {
            const hoy = hoyVenezuela().slice(0, 10);
            const vigente = conds
                .filter((c) => String(c.desde) <= hoy && (!c.hasta || String(c.hasta) >= hoy))
                .sort((a, b) => String(b.desde).localeCompare(String(a.desde)))[0];
            cfg.esContribuyenteEspecial = vigente ? vigente.valor === true : false;
            cfg.esAgenteRetencionIva = cfg.esContribuyenteEspecial;
        }
        else {
            cfg.esContribuyenteEspecial = false;
            cfg.esAgenteRetencionIva = false;
        }
    }
    catch {
    }
    return {...cfg,esAgenteRetencionIva:empresaActual().esAgenteRetencionIVA,retieneIslr:empresaActual().esAgenteRetencionISLR,pctIvaGeneral:empresaActual().porcentajeRetencionIVA};
}
export const PORCENTAJES_IVA = [75, 100];
export function errorPorcentajesIva(c) {
    const vale = (p) => PORCENTAJES_IVA.includes(n(p));
    return vale(c.pctIvaGeneral) && vale(c.pctIvaEspecial)
        ? null
        : 'La retención de IVA solo puede ser 75% o 100% (Providencia SNAT/2025/000054).';
}
export function alicuotasLocalesDeJson(j) {
    return { municipal: n(j?.municipal_alicuota), estadal: n(j?.estadal_alicuota) };
}
export async function getAlicuotasLocales() {
    return alicuotasLocalesDeJson(await leerJsonParametros());
}
const CLAVES_R3 = ['unidad_tributaria', 'iva_alicuota', 'iva_retencion', 'iva_retencion_especial', 'igtf_alicuota', 'municipal_alicuota', 'estadal_alicuota'];
export async function guardarConfigRetencion(c, locales, opciones) {
    const falla = errorPorcentajesIva(c);
    if (falla)
        throw new Error(falla);
    const previo = await leerJsonParametros();
    const parametros = opciones?.conservarParametros && previo
        ? Object.fromEntries(CLAVES_R3.filter((k) => k in previo).map((k) => [k, previo[k]]))
        : {};
    const value = {
        ...jsonDeConfig(c, previo),
        ...(locales && !opciones?.conservarParametros ? { municipal_alicuota: n(locales.municipal), estadal_alicuota: n(locales.estadal) } : {}),
        agente_retencion_iva: c.esAgenteRetencionIva === true,
        contribuyente_especial: c.esContribuyenteEspecial === true,
        retiene_municipal: c.retieneMunicipal === true,
        retiene_islr: c.retieneIslr !== false,
        ...parametros,
    };
    const { data, error } = await supabase.from('sd_fiscal_config')
        .upsert({ key: CLAVE_CONFIG, value }, { onConflict: 'key' })
        .select('key');
    if (error)
        throw errorRetencion(error, 'No se pudieron guardar los parámetros fiscales.');
    if (!data?.length)
        throw new Error('Los parámetros fiscales aún no se pueden guardar con este permiso: falta aplicar un cambio pendiente en la base.');
}
const T_LICENCIA_TIPOS = 'retencion_licencia_tipos';
const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function tiposLicenciaDeJson(j) {
    const xs = Array.isArray(j?.licencia_tipos) ? j?.licencia_tipos : [];
    return xs.flatMap((x) => {
        const t = x;
        return typeof t?.id === 'string' && typeof t?.nombre === 'string' && t.nombre.trim()
            ? [{ id: t.id, nombre: t.nombre.trim(), activo: t.activo !== false }]
            : [];
    });
}
export async function listTiposLicencia() {
    if (await tablaDisponible(T_LICENCIA_TIPOS)) {
        const { data, error } = await supabase.from(T_LICENCIA_TIPOS).select('id, nombre, activo').order('orden').order('nombre');
        if (error)
            throw errorRetencion(error, 'No se pudieron leer los tipos de licencia.');
        return (data ?? []).map((t) => ({ id: t.id, nombre: t.nombre, activo: t.activo !== false }));
    }
    return tiposLicenciaDeJson(await leerJsonParametros());
}
async function guardarTiposLicenciaR3(tipos) {
    const filas = tipos.map((t, i) => ({ ...(ES_UUID.test(t.id) ? { id: t.id } : {}), nombre: t.nombre.trim(), activo: t.activo, orden: i }));
    const existentes = filas.filter((f) => 'id' in f);
    const nuevas = filas.filter((f) => !('id' in f));
    const textos = { unico: 'Ese tipo de licencia ya existe.' };
    if (existentes.length) {
        const { data, error } = await supabase.from(T_LICENCIA_TIPOS).upsert(existentes, { onConflict: 'id' }).select('id');
        if (error)
            throw errorRetencion(error, 'No se guardaron los tipos de licencia.', textos);
        if ((data?.length ?? 0) < existentes.length)
            throw new Error('No se guardaron los tipos de licencia: sin permiso de escritura en Retenciones.');
    }
    if (nuevas.length) {
        const { data, error } = await supabase.from(T_LICENCIA_TIPOS).insert(nuevas).select('id');
        if (error)
            throw errorRetencion(error, 'No se guardaron los tipos de licencia nuevos.', textos);
        if ((data?.length ?? 0) < nuevas.length)
            throw new Error('No se guardaron los tipos de licencia nuevos: sin permiso de escritura en Retenciones.');
    }
}
export async function guardarTiposLicencia(tipos) {
    const nombres = tipos.map((t) => t.nombre.trim().toLocaleLowerCase('es'));
    if (nombres.some((x) => !x))
        throw new Error('Un tipo de licencia no puede quedar sin nombre.');
    if (new Set(nombres).size !== nombres.length)
        throw new Error('Ese tipo de licencia ya existe.');
    if (await tablaDisponible(T_LICENCIA_TIPOS)) {
        await guardarTiposLicenciaR3(tipos);
        return;
    }
    const previo = await leerJsonParametros();
    const value = { ...(previo ?? {}), licencia_tipos: tipos.map((t) => ({ id: t.id, nombre: t.nombre.trim(), activo: t.activo })) };
    const { data, error } = await supabase.from('sd_fiscal_config')
        .upsert({ key: CLAVE_CONFIG, value }, { onConflict: 'key' })
        .select('key');
    if (error)
        throw error;
    if (!data?.length)
        throw new Error('No se guardó: tu cuenta no tiene permiso para cambiar los parámetros de retenciones.');
}
const COLUMNA_SUJETO = {
    PJD: 'pjd', PJND: 'pjnd', PNR: 'pnr', PNNR: 'pnnr',
};
export function conceptosDeFilaGt(r) {
    const out = [];
    for (const s of ['PJD', 'PJND', 'PNR', 'PNNR']) {
        const pct = r[COLUMNA_SUJETO[s]];
        if (pct == null)
            continue;
        out.push({
            id: `${r.codigo}:${s}`, tipo: 'islr', codigo: texto(r.codigo), nombre: String(r.concepto ?? ''),
            sujeto: SUJETO_DE_GT[s], porcentaje: n(pct), basePct: n(r.base_pct) || 100,
            aplicaSustraendo: s === 'PNR', baseMinimaUt: s === 'PNR' ? 83.3334 : 0,
            fundamento: texto(r.nota), activo: r.activo !== false, orden: n(r.orden),
        });
    }
    return out;
}
export function conceptosLocales(j) {
    const v = j ?? {};
    const base = { codigo: null, sujeto: 'todos', basePct: 100, aplicaSustraendo: false, baseMinimaUt: 0, activo: true };
    return [
        { ...base, id: 'municipal:todos', tipo: 'municipal', nombre: `ISAE${v.municipio ? ` · ${v.municipio}` : ''}`,
            porcentaje: n(v.municipal_alicuota), fundamento: 'Ordenanza de actividades económicas del municipio', orden: 900 },
        { ...base, id: 'regional:todos', tipo: 'regional', nombre: 'Estadal (timbre fiscal)',
            porcentaje: n(v.estadal_alicuota), fundamento: 'Ley de timbre fiscal del estado', orden: 901 },
    ];
}
export async function listConceptos(soloActivos = false) {
    let q = supabase.from(T_CONCEPTOS).select('codigo, concepto, pjd, pjnd, pnr, pnnr, base_pct, activo, orden, nota')
        .order('orden', { ascending: true });
    if (soloActivos)
        q = q.eq('activo', true);
    const { data, error } = await q;
    if (error)
        throw errorRetencion(error, 'No se pudo leer el catálogo de conceptos.');
    const islr = (data ?? []).flatMap((r) => conceptosDeFilaGt(r));
    return [...islr, ...conceptosLocales(await leerJsonParametros())];
}
export function partirIdConcepto(id) {
    const [codigo, s] = String(id).split(':');
    return { codigo, sujeto: ['PJD', 'PJND', 'PNR', 'PNNR'].includes(s) ? s : null };
}
export async function guardarConcepto(c) {
    if (c.tipo !== 'islr')
        throw new Error('La alícuota municipal y la estadal se cambian en Parámetros.');
    const codigo = (c.id ? partirIdConcepto(c.id).codigo : c.codigo)?.trim();
    const sujeto = sujetoAGt(c.sujeto);
    if (!codigo)
        throw new Error('Código del concepto requerido (Decreto 1.808).');
    if (!sujeto)
        throw new Error('Sujeto requerido: indicar a quién se le aplica el porcentaje.');
    const { data, error } = await supabase.from(T_CONCEPTOS).upsert({
        codigo, concepto: c.nombre.trim(), base_pct: n(c.basePct) || 100,
        [COLUMNA_SUJETO[sujeto]]: n(c.porcentaje), nota: c.fundamento ?? null,
        ...(c.orden != null ? { orden: n(c.orden) } : {}),
    }, { onConflict: 'codigo' }).select('codigo');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el concepto.');
    if (!data?.length)
        throw new Error(SIN_PERMISO);
}
export async function activarConcepto(id, activo) {
    const { codigo } = partirIdConcepto(id);
    if (id.endsWith(':todos'))
        throw new Error('La alícuota municipal y la estadal se cambian en Parámetros.');
    const { data, error } = await supabase.from(T_CONCEPTOS).update({ activo }).eq('codigo', codigo).select('codigo');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el concepto.');
    if (!data?.length)
        throw new Error(SIN_PERMISO);
}
export function aRetencion(r) {
    const doc = (r.retencion_documentos && typeof r.retencion_documentos === 'object' && !Array.isArray(r.retencion_documentos))
        ? r.retencion_documentos
        : (Array.isArray(r.retencion_documentos) && r.retencion_documentos[0] && typeof r.retencion_documentos[0] === 'object'
            ? r.retencion_documentos[0]
            : null);
    const ordenId = r.orden_id ?? doc?.orden_id;
    const compraDirectaId = r.compra_directa_id ?? doc?.compra_directa_id;
    const servicioDirectoId = r.servicio_directo_id ?? doc?.servicio_directo_id;
    const docKind = ordenId ? 'oc' : compraDirectaId ? 'compra_directa' : servicioDirectoId ? 'servicio_directo' : 'manual';
    const sujeto = sujetoDeGt(r.sujeto ?? doc?.sujeto);
    const fechaFactura = texto(r.factura_fecha ?? doc?.factura_fecha);
    const fechaEmision = texto(r.fecha);
    const fechaRef = String(fechaFactura ?? fechaEmision ?? '');
    const tipoDocRaw = r.tipo_documento ?? doc?.tipo_documento;
    const facturaAfectadaRaw = r.factura_afectada_nro ?? doc?.factura_afectada_nro;
    const facturaTotalRaw = r.factura_total ?? doc?.factura_total;
    const exentoRaw = r.exento ?? doc?.exento;
    return {
        id: String(r.id), documentoId: texto(r.documento_id), tipo: tipoDeGt(r.tipo),
        direccion: direccionDeGt(r.rol ?? doc?.rol),
        estado: r.declarada_at || r.estado === 'declarada' ? 'declarada' : 'registrada',
        docKind,
        docId: texto(ordenId ?? compraDirectaId ?? servicioDirectoId),
        docCodigo: null,
        contraparteId: texto(r.proveedor_id ?? doc?.proveedor_id),
        contraparteRif: texto(r.rif ?? doc?.rif),
        contraparteNombre: texto(r.razon_social ?? doc?.razon_social),
        contraparteSujeto: sujeto,
        contraparteDireccion: texto(r.direccion ?? r.proveedor_direccion ?? r.contraparte_direccion),
        contraparteEmail: texto(r.email ?? r.proveedor_email ?? r.contraparte_email),
        facturaNumero: texto(r.factura_nro ?? doc?.factura_nro),
        facturaControl: texto(r.factura_control ?? doc?.factura_control),
        facturaFecha: fechaFactura,
        fecha: fechaEmision,
        fechaEntrega: texto(r.fecha_entrega ?? doc?.fecha_entrega),
        tipoDocumento: tipoDocRaw === 'nota_debito' || tipoDocRaw === 'nota_credito' ? tipoDocRaw : (tipoDocRaw === 'factura' ? 'factura' : null),
        facturaAfectadaNro: texto(facturaAfectadaRaw),
        facturaTotal: facturaTotalRaw == null ? null : n(facturaTotalRaw),
        exento: exentoRaw == null ? null : n(exentoRaw),
        sinDerechoCreditoIva: (r.monto_sin_derecho_credito_iva ?? doc?.monto_sin_derecho_credito_iva) == null
            ? null : n(r.monto_sin_derecho_credito_iva ?? doc?.monto_sin_derecho_credito_iva),
        licenciaSujeto: texto(r.licencia_numero ?? r.contraparte_licencia),
        periodo: String(r.comprobante_periodo ?? (fechaRef.length >= 7 ? `${fechaRef.slice(0, 4)}${fechaRef.slice(5, 7)}` : '')),
        quincena: r.quincena === 1 || r.quincena === 2 ? r.quincena : null,
        numeroComprobante: texto(r.comprobante_nro),
        numeroOrigen: r.numero_origen === 'sistema' || r.numero_origen === 'dado' ? r.numero_origen : null,
        operacionNumero: r.operacion_numero == null ? null : n(r.operacion_numero),
        conceptoId: r.concepto_codigo ? `${r.concepto_codigo}${(r.sujeto ?? doc?.sujeto) ? `:${r.sujeto ?? doc?.sujeto}` : ''}` : null,
        conceptoNombre: texto(r.concepto),
        moneda: String(r.moneda ?? doc?.moneda ?? 'Bs'), tasa: (r.tasa ?? doc?.tasa) == null ? null : n(r.tasa ?? doc?.tasa),
        baseImponible: n(r.base),
        baseBs: r.base_bs == null ? null : n(r.base_bs),
        alicuota: n(r.iva_alicuota ?? doc?.iva_alicuota), impuesto: n(r.iva_monto ?? doc?.iva_monto),
        impuestoCausado: (r.impuesto_causado ?? doc?.impuesto_causado) == null
            ? null : n(r.impuesto_causado ?? doc?.impuesto_causado),
        porcentaje: n(r.porcentaje), sustraendo: n(r.sustraendo), montoRetenido: n(r.monto),
        montoBs: r.monto_bs == null ? null : n(r.monto_bs),
        valorUt: r.valor_ut == null ? null : n(r.valor_ut),
        comprobantePath: texto(r.comprobante_path),
        comprobanteNombre: texto(r.comprobante_nombre),
        observacion: texto(r.descripcion),
        anulada: r.estado === 'anulada',
        anuladaMotivo: texto(r.anulada_motivo),
        declaradaEn: texto(r.declarada_at),
        declaradaPor: texto(r.declarada_por),
        actorName: texto(r.actor_name),
        empresaId: texto(r.empresa_id ?? doc?.empresa_id),
        createdAt: String(r.created_at ?? ''),
        updatedAt: texto(r.updated_at),
    };
}
export async function listRetenciones(f = {}) {
    const conDocumentos = await tablaDisponible('retencion_documentos');
    const columnas = conDocumentos
        ? '*, retencion_documentos(tipo_documento, factura_afectada_nro, factura_total, exento, orden_id, compra_directa_id, servicio_directo_id)'
        : '*';
    const filas = await todasLasFilas((desde, hasta) => {
        let q = supabase.from(T_RETENCIONES).select(columnas)
            .order('factura_fecha', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .range(desde, hasta);
        if (f.direccion)
            q = q.eq('rol', rolAGt(f.direccion));
        if (f.tipo)
            q = q.eq('tipo', tipoAGt(f.tipo));
        if (f.estado)
            q = q.eq('estado', f.estado);
        if (f.periodo)
            q = q.eq('comprobante_periodo', f.periodo);
        if (f.desde)
            q = q.gte('factura_fecha', f.desde);
        if (f.hasta)
            q = q.lte('factura_fecha', f.hasta);
        if (f.docId)
            q = q.or(`orden_id.eq.${f.docId},compra_directa_id.eq.${f.docId},servicio_directo_id.eq.${f.docId}`);
        if (f.empresaId)
            q = q.eq('empresa_id', f.empresaId);
        if (!f.incluirAnuladas)
            q = q.neq('estado', 'anulada');
        return q;
    });
    const resultado = filas.map((r) => aRetencion(r));
    await enriquecerCodigosDocumentos(resultado).catch(() => { });
    return resultado;
}
export async function enriquecerCodigosDocumentos(retenciones) {
    if (!retenciones.length)
        return;
    const ordenIds = new Set();
    const compraIds = new Set();
    const servicioIds = new Set();
    const docIds = new Set();
    for (const r of retenciones) {
        if (r.docId) {
            if (r.docKind === 'oc')
                ordenIds.add(r.docId);
            else if (r.docKind === 'compra_directa')
                compraIds.add(r.docId);
            else if (r.docKind === 'servicio_directo')
                servicioIds.add(r.docId);
        }
        if (r.documentoId)
            docIds.add(r.documentoId);
    }
    const docIdAOrdenId = new Map();
    if (docIds.size > 0) {
        try {
            const { data: puente } = await supabase
                .from('retencion_documento_origenes')
                .select('documento_id, orden_id, compra_directa_id, servicio_directo_id')
                .in('documento_id', Array.from(docIds));
            for (const p of (puente ?? [])) {
                const docId = String(p.documento_id);
                if (p.orden_id) {
                    ordenIds.add(String(p.orden_id));
                    docIdAOrdenId.set(docId, String(p.orden_id));
                }
                if (p.compra_directa_id)
                    compraIds.add(String(p.compra_directa_id));
                if (p.servicio_directo_id)
                    servicioIds.add(String(p.servicio_directo_id));
            }
        }
        catch { }
        try {
            const { data: docs } = await supabase
                .from('retencion_documentos')
                .select('id, orden_id, compra_directa_id, servicio_directo_id')
                .in('id', Array.from(docIds));
            for (const d of (docs ?? [])) {
                const docId = String(d.id);
                if (d.orden_id && !docIdAOrdenId.has(docId)) {
                    ordenIds.add(String(d.orden_id));
                    docIdAOrdenId.set(docId, String(d.orden_id));
                }
                if (d.compra_directa_id)
                    compraIds.add(String(d.compra_directa_id));
                if (d.servicio_directo_id)
                    servicioIds.add(String(d.servicio_directo_id));
            }
        }
        catch { }
        try {
            const { data: porOrigen } = await supabase
                .from('retencion_documentos_por_origen')
                .select('documento_id, origen_id, origen_tipo')
                .in('documento_id', Array.from(docIds));
            for (const po of (porOrigen ?? [])) {
                const docId = String(po.documento_id);
                const origId = String(po.origen_id ?? '');
                if (po.origen_tipo === 'oc' && origId && !docIdAOrdenId.has(docId)) {
                    ordenIds.add(origId);
                    docIdAOrdenId.set(docId, origId);
                }
            }
        }
        catch { }
    }
    const codigos = new Map();
    const promesas = [];
    if (ordenIds.size > 0) {
        promesas.push((async () => {
            try {
                const { data } = await supabase.from('ordenes').select('id, oc_codigo, codigo').in('id', Array.from(ordenIds));
                for (const o of (data ?? [])) {
                    const cod = o.oc_codigo || o.codigo;
                    if (cod)
                        codigos.set(o.id, { codigo: cod, kind: 'oc' });
                }
            }
            catch { }
        })());
    }
    if (compraIds.size > 0) {
        promesas.push((async () => {
            try {
                const { data } = await supabase.from('compras_directas').select('id, codigo').in('id', Array.from(compraIds));
                for (const c of (data ?? [])) {
                    if (c.codigo)
                        codigos.set(c.id, { codigo: c.codigo, kind: 'compra_directa' });
                }
            }
            catch { }
        })());
    }
    if (servicioIds.size > 0) {
        promesas.push((async () => {
            try {
                const { data } = await supabase.from('servicios_directos').select('id, codigo').in('id', Array.from(servicioIds));
                for (const s of (data ?? [])) {
                    if (s.codigo)
                        codigos.set(s.id, { codigo: s.codigo, kind: 'servicio_directo' });
                }
            }
            catch { }
        })());
    }
    await Promise.allSettled(promesas);
    for (const r of retenciones) {
        const oid = r.docId || (r.documentoId ? docIdAOrdenId.get(r.documentoId) : null);
        if (oid && codigos.has(oid)) {
            const match = codigos.get(oid);
            r.docCodigo = match.codigo;
            r.docId = oid;
            r.docKind = match.kind;
        }
    }
}
export async function listPeriodos() {
    const { data, error } = await supabase.from(T_RETENCIONES).select('comprobante_periodo')
        .not('comprobante_periodo', 'is', null).order('comprobante_periodo', { ascending: false });
    if (error)
        throw error;
    return [...new Set((data ?? []).map((r) => String(r.comprobante_periodo)))];
}
async function retencionVigenteDeLaFactura(input) {
    const factura = normalizarFactura(input.facturaNumero);
    if (input.tipo === 'igtf' || !factura || !input.contraparteRif?.trim())
        return null;
    const cola = factura.match(/\d+$/)?.[0] ?? factura;
    let q = supabase.from(T_RETENCIONES).select('*')
        .eq('rol', rolAGt(input.direccion)).eq('tipo', tipoAGt(input.tipo)).neq('estado', 'anulada')
        .ilike('factura_nro', `%${cola}%`);
    if (input.empresaId)
        q = q.eq('empresa_id', input.empresaId);
    const { data, error } = await q;
    if (error)
        throw error;
    return retencionYaRegistrada((data ?? []).map((r) => aRetencion(r)), input);
}
export const llevaNumeroPropio = (i) => i.direccion === 'practicada' && i.tipo !== 'igtf' && (i.montoRetenido == null || i.montoRetenido > 0);
export function filaGtDeNueva(input, numero) {
    const tasa = input.tasa ?? null;
    const conceptoCodigo = input.conceptoId && !input.conceptoId.endsWith(':todos') ? partirIdConcepto(input.conceptoId).codigo : null;
    const fecha = (input.fechaRetencion || input.facturaFecha || hoyVenezuela()).slice(0, 10);
    return {
        rol: rolAGt(input.direccion), tipo: tipoAGt(input.tipo), estado: 'registrada', fecha,
        fecha_entrega: input.fechaEntrega?.slice(0, 10) || null,
        numero: numero.entero, comprobante_nro: numero.texto,
        comprobante_periodo: input.periodo, quincena: input.quincena ?? null,
        proveedor_id: input.direccion === 'practicada' ? input.contraparteId ?? null : null,
        rif: input.contraparteRif ? normalizarRif(input.contraparteRif) : null,
        razon_social: input.contraparteNombre?.trim() || null,
        sujeto: sujetoAGt(input.contraparteSujeto),
        factura_nro: input.facturaNumero?.trim() || null,
        factura_control: input.facturaControl?.trim() || null,
        factura_fecha: input.facturaFecha || null,
        factura_total: input.facturaTotal ?? null,
        base: r2(input.baseImponible),
        iva_alicuota: input.tipo === 'iva' ? input.alicuota ?? null : null,
        iva_monto: input.tipo === 'iva' ? input.impuesto ?? null : null,
        impuesto_causado: r2(input.impuestoCausado ?? input.impuesto ?? 0),
        monto_sin_derecho_credito_iva: input.tipo === 'iva' ? r2(input.sinDerechoCreditoIva ?? 0) : null,
        porcentaje: n(input.porcentaje),
        concepto_codigo: conceptoCodigo,
        concepto: input.conceptoNombre?.trim() || null,
        municipio: input.tipo === 'municipal' ? input.municipio?.trim() || null : null,
        sustraendo: input.sustraendo ?? null,
        monto: r2(input.montoRetenido), moneda: input.moneda || 'Bs', tasa,
        base_bs: enBolivares(r2(input.baseImponible), input.moneda, tasa) || null,
        monto_bs: enBolivares(r2(input.montoRetenido), input.moneda, tasa) || null,
        descripcion: input.observacion?.trim() || null,
        orden_id: input.docKind === 'oc' ? input.docId ?? null : null,
        compra_directa_id: input.docKind === 'compra_directa' ? input.docId ?? null : null,
        servicio_directo_id: input.docKind === 'servicio_directo' ? input.docId ?? null : null,
        actor: input.actor, actor_name: input.actorName ?? null,
        updated_at: new Date().toISOString(),
        ...(input.empresaId ? { empresa_id: input.empresaId } : {}),
    };
}
function errorLegible(e) {
    return errorRetencion(e, 'No se pudo registrar la retención.', { unico: 'Ya hay en el libro un comprobante de ese impuesto con el mismo número. Revisa el número del comprobante.' });
}
export async function registrarRetencion(input, config) {
    if (input.direccion === 'practicada') {
        const motivo = motivoNoPuedePracticar(input.tipo, config);
        if (motivo)
            throw new Error(motivo);
    }
    const falta = faltaEnLaCarga({ tipo: input.tipo, facturaNumero: input.facturaNumero ?? '', facturaFecha: input.facturaFecha ?? '' });
    if (falta)
        throw new Error(falta);
    if (input.contraparteRif?.trim() && !rifValido(input.contraparteRif)) {
        throw new Error('El RIF de la contraparte no es válido: revisa la letra, los números y el dígito verificador.');
    }
    if (input.montoRetenido < 0)
        throw new Error('La retención no puede ser negativa.');
    if (input.montoRetenido === 0 && !input.observacion?.trim()) {
        throw new Error('Una retención en 0 debe llevar el motivo (por qué no se retiene).');
    }
    if (!/^\d{6}$/.test(input.periodo))
        throw new Error('El período de la retención no es válido.');
    const previa = await retencionVigenteDeLaFactura(input);
    if (previa)
        throw new Error(mensajeDobleRegistro(previa));
    const vigente = await configDeFecha(config, (input.facturaFecha ?? '').slice(0, 10), [input.tipo]);
    const numero = { entero: null, texto: input.numeroComprobante?.trim() || null };
    if (numero.texto && input.direccion === 'practicada') {
        const serie = await serieDeImpuesto(tipoAGt(input.tipo));
        const numera = serie ? serie.numera : llevaNumeroPropio(input);
        const formato = serie ? serie.formato : formatoSerie(input.tipo);
        if (numera && formato && !numeroConFormato(numero.texto, formato)) {
            throw new Error(`El número del comprobante de ${labelImpuesto(input.tipo)} lleva ${textoDeFormato(formato)}.`);
        }
        if (numera && formato === 'AAAAMM8' && numero.texto.slice(0, 6) !== input.periodo) {
            throw new Error(`El número del comprobante empieza con ${numero.texto.slice(0, 6)} y debe coincidir con el período ${input.periodo} (AAAAMMSSSSSSSS).`);
        }
    }
    const conRegla = input.regla && (await tablaDisponible('retencion_reglas')) ? input.regla : null;
    const fila = { ...filaGtDeNueva(input, numero), valor_ut: vigente.valorUt > 0 ? vigente.valorUt : null, ...(conRegla ?? {}) };
    const { data, error } = await supabase.from(T_RETENCIONES).insert(fila).select('*').single();
    if (error)
        throw errorLegible(error);
    return aRetencion(data);
}
function exigirFilas(data) {
    if (!data?.length)
        throw new Error(SIN_PERMISO);
}
export async function anularRetencion(id, motivo) {
    const m = motivo.trim();
    if (!m)
        throw new Error('Motivo de anulación requerido: queda en el libro como constancia.');
    const { data, error } = await supabase.from(T_RETENCIONES)
        .update({ estado: 'anulada', anulada_motivo: m, updated_at: new Date().toISOString() })
        .eq('id', id).neq('estado', 'anulada').select('id');
    if (error)
        throw error;
    exigirFilas(data);
}
export async function marcarDeclarada(id, declarada, actor) {
    const ahora = new Date().toISOString();
    const { data, error } = await supabase.from(T_RETENCIONES).update({
        estado: declarada ? 'declarada' : 'registrada',
        declarada_at: declarada ? ahora : null,
        declarada_por: declarada ? actor : null,
        updated_at: ahora,
    }).eq('id', id).neq('estado', 'anulada').select('id');
    if (error)
        throw error;
    exigirFilas(data);
}
export async function corregirBaseRetencion(id, datos) {
    const ahora = new Date().toISOString();
    const patch = {
        base: datos.base,
        monto: datos.monto,
        impuesto_causado: datos.impuestoCausado ?? datos.ivaMonto ?? datos.monto,
        updated_at: ahora,
    };
    if (datos.ivaMonto !== undefined)
        patch.iva_monto = datos.ivaMonto;
    if (datos.ivaAlicuota !== undefined)
        patch.iva_alicuota = datos.ivaAlicuota;
    if (datos.baseBs !== undefined)
        patch.base_bs = datos.baseBs;
    if (datos.montoBs !== undefined)
        patch.monto_bs = datos.montoBs;
    const { data, error } = await supabase.from(T_RETENCIONES)
        .update(patch)
        .eq('id', id)
        .neq('estado', 'anulada')
        .select('id, documento_id');
    if (error)
        throw error;
    exigirFilas(data);
    const docId = data[0]?.documento_id;
    if (docId && datos.ivaMonto != null) {
        try {
            await supabase.from('retencion_documentos')
                .update({
                iva_monto: datos.ivaMonto,
                iva_alicuota: datos.ivaAlicuota ?? 16,
                updated_at: ahora,
            })
                .eq('id', docId);
        }
        catch {
        }
    }
}
export async function adjuntarComprobante(id, file, tipo) {
    if (file.type && file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
        throw new Error('El comprobante debe ser PDF o imagen.');
    }
    const safe = file.name.replace(/[^\w.-]+/g, '_');
    const path = `retenciones/${id}/${safe}`;
    const { error: upErr } = await supabase.storage.from(BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type || 'application/pdf' });
    if (upErr)
        throw upErr;
    const { data, error } = await supabase.from(T_RETENCIONES)
        .update({ comprobante_path: path, comprobante_nombre: tipo ? `${tipo} · ${file.name}` : file.name, updated_at: new Date().toISOString() })
        .eq('id', id).select('id');
    if (error)
        throw error;
    exigirFilas(data);
}
export async function urlComprobante(path) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
    if (error)
        throw error;
    return data.signedUrl;
}
export async function consultarCorrelativoEstimado(tipo, periodo, formatoFicha, empresaId) {
    if (tipo === 'igtf') {
        return {
            numero: 0,
            comprobante: 'No aplica (Percepción)',
            formato: null,
            explicacion: 'El IGTF no emite comprobante de retención propio (es percepción sobre el pago).',
        };
    }
    const tipoGt = tipoAGt(tipo);
    const fmt = formatoFicha !== undefined ? formatoFicha : formatoSerie(tipo);
    const conPeriodo = fmt === 'AAAAMM8';
    try {
        let q = supabase
            .from(T_RETENCIONES)
            .select('numero, comprobante_nro')
            .eq('rol', 'practicada')
            .eq('tipo', tipoGt);
        if (conPeriodo && periodo) {
            q = q.eq('comprobante_periodo', periodo);
        }
        if (empresaId) {
            q = q.eq('empresa_id', empresaId);
        }
        const { data } = await q
            .order('numero', { ascending: false, nullsFirst: false })
            .limit(20);
        let maxNum = 0;
        if (data && data.length > 0) {
            for (const fila of data) {
                const numFila = fila.numero != null ? Number(fila.numero) : null;
                if (numFila != null && !Number.isNaN(numFila) && numFila > maxNum) {
                    maxNum = numFila;
                }
                if (fila.comprobante_nro) {
                    const digitos = String(fila.comprobante_nro).replace(/\D/g, '');
                    if (conPeriodo && digitos.length >= 14 && digitos.startsWith(periodo)) {
                        const sec = Number(digitos.slice(6));
                        if (!Number.isNaN(sec) && sec > maxNum)
                            maxNum = sec;
                    }
                    else if (!conPeriodo && digitos.length >= 1) {
                        const sec = Number(digitos.length === 14 ? digitos.slice(6) : digitos.slice(-10));
                        if (!Number.isNaN(sec) && sec > maxNum)
                            maxNum = sec;
                    }
                }
            }
        }
        const siguienteNumero = maxNum + 1;
        const compTexto = formatoComprobante(periodo, siguienteNumero, tipo, fmt);
        return {
            numero: siguienteNumero,
            comprobante: compTexto,
            formato: fmt,
            explicacion: conPeriodo
                ? `Correlativo #${siguienteNumero} para ${labelImpuesto(tipo)} en el período ${periodo} (${compTexto}).`
                : `Correlativo #${siguienteNumero} para ${labelImpuesto(tipo)} (${compTexto}).`,
        };
    }
    catch {
        const compTexto = formatoComprobante(periodo, 1, tipo, fmt);
        return {
            numero: 1,
            comprobante: compTexto,
            formato: fmt,
            explicacion: `Correlativo #1 para ${labelImpuesto(tipo)}.`,
        };
    }
}
