import {empresaActual} from '#fiscal-producto';
import { supabase } from '#fiscal-producto';
import { errorRetencion } from './erroresRetencion.js';
import { faltaEnFechaRango } from './parametrosNumeros.js';
import { regimenPorEmpresaDisponible } from './disponibilidad.js';
import { esEmpresaGt } from './../retenciones/empresaActual.js';
const T_CONDICIONES = 'retencion_agente_condiciones';
export const IMPUESTOS_CONFIG_EMPRESA = [
    {
        clave: 'ISLR',
        condicion: 'agente_retencion',
        corto: 'ISLR',
        titulo: 'ISLR · Impuesto Sobre la Renta',
        descripcion: 'Retención Decreto 1.808 sobre servicios, honorarios y contratistas.',
    },
    {
        clave: 'MUNICIPAL',
        condicion: 'agente_retencion',
        corto: 'ISAE',
        titulo: 'ISAE · Impuesto Municipal (Actividades Económicas)',
        descripcion: 'Retención municipal según la ordenanza de la jurisdicción donde opera esta empresa.',
    },
    {
        clave: 'IVA',
        condicion: 'agente_retencion',
        corto: 'IVA',
        titulo: 'IVA · Impuesto al Valor Agregado',
        descripcion: 'Solo aplica si la empresa fue designada Agente de Retención / Contribuyente Especial por el SENIAT.',
        requiereEspecialHabitual: true,
    },
    {
        clave: 'IGTF',
        condicion: 'agente_percepcion',
        corto: 'IGTF',
        titulo: 'IGTF · Percepción en Divisas',
        descripcion: 'Percepción del 3 % sobre cobros en moneda extranjera (sujetos pasivos especiales / agentes designados).',
        requiereEspecialHabitual: true,
    },
    {
        clave: 'ESTADAL',
        condicion: 'agente_retencion',
        corto: 'Estadal',
        titulo: 'Timbre Fiscal Estadal',
        descripcion: 'Retención estadal sobre órdenes, contratos o gestiones sujetas a timbre fiscal.',
    },
];
export function impuestosVigentesDeCondiciones(conds, esEspecial, fecha, defaults) {
    const f = fecha.slice(0, 10);
    const res = (clave, cond, def) => {
        const vig = condicionVigente(conds, clave, cond, f);
        return vig ? vig.valor === true : def;
    };
    return {
        ISLR: res('ISLR', 'agente_retencion', defaults?.ISLR ?? true),
        MUNICIPAL: res('MUNICIPAL', 'agente_retencion', defaults?.MUNICIPAL ?? esEspecial),
        IVA: res('IVA', 'agente_retencion', defaults?.IVA ?? esEspecial),
        IGTF: res('IGTF', 'agente_percepcion', defaults?.IGTF ?? esEspecial),
        ESTADAL: res('ESTADAL', 'agente_retencion', defaults?.ESTADAL ?? false),
    };
}
export const CONDICIONES = [
    { key: 'agente_retencion', label: 'Agente de retención', porImpuesto: true },
    { key: 'agente_percepcion', label: 'Agente de percepción', porImpuesto: true },
    { key: 'contribuyente_especial', label: 'Contribuyente especial', porImpuesto: false },
];
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export function aCondicion(r) {
    return {
        id: String(r.id), empresaId: texto(r.empresa_id), impuestoClave: texto(r.impuesto_clave),
        condicion: r.condicion, valor: r.valor === true,
        desde: String(r.desde ?? ''), hasta: texto(r.hasta), motivo: String(r.motivo ?? ''), fuente: texto(r.fuente),
        actualizadoEn: texto(r.actualizado_en), actualizadoPor: texto(r.actualizado_por),
    };
}
export function condicionVigente(xs, impuesto, condicion, fecha) {
    return xs.filter((c) => c.impuestoClave === impuesto && c.condicion === condicion
        && c.desde <= fecha && (!c.hasta || c.hasta >= fecha))
        .sort((a, b) => b.desde.localeCompare(a.desde))[0] ?? null;
}
export async function listCondiciones(empresaId) {
    let q = supabase.from(T_CONDICIONES).select('*').order('desde', { ascending: false });
    empresaId??=empresaActual().id; if (empresaId && (await regimenPorEmpresaDisponible()))
        q = q.eq('empresa_id', empresaId);
    const { data, error } = await q;
    if (error)
        throw errorRetencion(error, 'No se pudo leer el régimen de la empresa.');
    return (data ?? []).map((r) => aCondicion(r));
}
export async function consultarCondicion(impuesto, condicion, fecha) {
    const { data, error } = await supabase.rpc('retencion_agente_condicion', { p_empresa:empresaActual().id,p_impuesto: impuesto, p_condicion: condicion, p_fecha: fecha });
    if (error)
        throw errorRetencion(error, 'No se pudo consultar el régimen de la empresa.');
    return data === true;
}
export function faltaEnCondicion(c) {
    if (!CONDICIONES.some((x) => x.key === c.condicion))
        return 'La condición es agente de retención, agente de percepción o contribuyente especial.';
    const porImpuesto = c.condicion !== 'contribuyente_especial';
    if (porImpuesto && !c.impuestoClave)
        return 'Indica el impuesto de esa condición.';
    if (!porImpuesto && c.impuestoClave)
        return 'Contribuyente especial es de la empresa, no de un impuesto.';
    if (!FECHA.test(c.desde))
        return 'Indica desde qué fecha vale.';
    const faltaDesde = faltaEnFechaRango(c.desde, 'la fecha «desde»');
    if (faltaDesde)
        return faltaDesde;
    if (c.hasta) {
        if (!FECHA.test(c.hasta))
            return 'La fecha «hasta» no es válida.';
        const faltaHasta = faltaEnFechaRango(c.hasta, 'la fecha «hasta»');
        if (faltaHasta)
            return faltaHasta;
        if (c.hasta < c.desde)
            return 'La fecha «hasta» no puede ser anterior a «desde».';
    }
    if (!c.motivo.trim())
        return 'Indica el motivo: queda en el historial del régimen.';
    return null;
}
export async function registrarCondicion(c, empresaId) {
    const falta = faltaEnCondicion(c);
    if (falta)
        throw new Error(falta);
    const fila = {
        impuesto_clave: c.condicion === 'contribuyente_especial' ? null : c.impuestoClave,
        condicion: c.condicion, valor: c.valor, desde: c.desde, hasta: c.hasta || null,
        motivo: c.motivo.trim(), fuente: c.fuente?.trim() || null,
    };
    empresaId??=empresaActual().id; if (empresaId && (await regimenPorEmpresaDisponible()))
        fila.empresa_id = empresaId;
    const { data, error } = await supabase.from(T_CONDICIONES).insert(fila).select('id');
    if (error) {
        throw errorRetencion(error, 'No se pudo guardar el régimen.', {
            unico: 'Ya hay un cambio de esa condición que empieza en esa fecha: elige otra fecha.',
            regla: 'Revisa el régimen: «especial» va sin impuesto; agente de retención o de percepción, con su impuesto.',
        });
    }
    const id = data?.[0]?.id;
    if (!id)
        throw new Error('No se guardó el régimen: sin permiso de escritura en Retenciones.');
    const esGt = !empresaId || esEmpresaGt({ id: empresaId });
    if (esGt) {
        try {
            const { data: cfgRow } = await supabase.from('sd_fiscal_config').select('value').eq('key', 'retenciones.parametros').maybeSingle();
            if (cfgRow?.value) {
                const v = { ...cfgRow.value };
                if (c.condicion === 'agente_retencion' && c.impuestoClave === 'IVA')
                    v.agente_retencion_iva = c.valor;
                if (c.condicion === 'contribuyente_especial')
                    v.contribuyente_especial = c.valor;
                if (c.condicion === 'agente_retencion' && c.impuestoClave === 'MUNICIPAL')
                    v.retiene_municipal = c.valor;
                if (c.condicion === 'agente_retencion' && c.impuestoClave === 'ISLR')
                    v.retiene_islr = c.valor;
                await supabase.from('sd_fiscal_config').update({ value: v }).eq('key', 'retenciones.parametros');
            }
        }
        catch {
        }
    }
    return id;
}
export async function guardarOActualizarCondicion(c, empresaId) {
    const falta = faltaEnCondicion(c);
    if (falta)
        throw new Error(falta);
    let q = supabase.from(T_CONDICIONES).select('id').eq('condicion', c.condicion).eq('desde', c.desde);
    if (c.condicion === 'contribuyente_especial') {
        q = q.is('impuesto_clave', null);
    }
    else {
        q = q.eq('impuesto_clave', c.impuestoClave);
    }
    empresaId??=empresaActual().id; if (empresaId && (await regimenPorEmpresaDisponible())) {
        q = q.eq('empresa_id', empresaId);
    }
    const { data: existente } = await q.maybeSingle();
    if (existente?.id) {
        await actualizarCondicion(existente.id, c);
        return existente.id;
    }
    return registrarCondicion(c, empresaId);
}
export async function aplicarRegimenMaestro({ empresaId, esEspecial, desde, motivo, fuente, impuestos, }) {
    const retieneIva = impuestos?.IVA !== undefined ? impuestos.IVA : esEspecial;
    const percibeIgtf = impuestos?.IGTF !== undefined ? impuestos.IGTF : esEspecial;
    const retieneIslr = impuestos?.ISLR !== undefined ? impuestos.ISLR : true;
    const retieneMun = impuestos?.MUNICIPAL !== undefined ? impuestos.MUNICIPAL : esEspecial;
    const retieneEst = impuestos?.ESTADAL !== undefined ? impuestos.ESTADAL : false;
    const condiciones = [
        {
            impuestoClave: 'IVA',
            condicion: 'agente_retencion',
            valor: retieneIva,
            desde,
            motivo,
            fuente: fuente || null,
        },
        {
            impuestoClave: null,
            condicion: 'contribuyente_especial',
            valor: esEspecial,
            desde,
            motivo,
            fuente: fuente || null,
        },
        {
            impuestoClave: 'IGTF',
            condicion: 'agente_percepcion',
            valor: percibeIgtf,
            desde,
            motivo,
            fuente: fuente || null,
        },
        {
            impuestoClave: 'ISLR',
            condicion: 'agente_retencion',
            valor: retieneIslr,
            desde,
            motivo,
            fuente: null,
        },
        {
            impuestoClave: 'MUNICIPAL',
            condicion: 'agente_retencion',
            valor: retieneMun,
            desde,
            motivo,
            fuente: null,
        },
        {
            impuestoClave: 'ESTADAL',
            condicion: 'agente_retencion',
            valor: retieneEst,
            desde,
            motivo,
            fuente: null,
        },
    ];
    for (const cond of condiciones) {
        await guardarOActualizarCondicion(cond, empresaId);
    }
    const esGt = !empresaId || esEmpresaGt({ id: empresaId });
    try {
        if (empresaId) {
            await supabase
                .from('retencion_empresas_receptoras')
                .update({ es_contribuyente_especial: esEspecial })
                .or(`id.eq.${empresaId},clave.eq.${empresaId}`);
        }
        if (esGt) {
            await supabase
                .from('retencion_empresas_receptoras')
                .update({ es_contribuyente_especial: esEspecial })
                .eq('id',empresaActual().id);
        }
    }
    catch {
    }
    if (esGt) {
        try {
            const { data: cfgRow } = await supabase.from('sd_fiscal_config').select('value').eq('key', 'retenciones.parametros').maybeSingle();
            if (cfgRow?.value) {
                const v = { ...cfgRow.value };
                v.agente_retencion_iva = retieneIva;
                v.contribuyente_especial = esEspecial;
                v.retiene_islr = retieneIslr;
                v.retiene_municipal = retieneMun;
                await supabase.from('sd_fiscal_config').update({ value: v }).eq('key', 'retenciones.parametros');
            }
        }
        catch {
        }
    }
}
export async function guardarImpuestosEmpresa({ empresaId, impuestos, desde, motivo, }) {
    const pares = [
        { impuestoClave: 'ISLR', condicion: 'agente_retencion', valor: impuestos.ISLR },
        { impuestoClave: 'MUNICIPAL', condicion: 'agente_retencion', valor: impuestos.MUNICIPAL },
        { impuestoClave: 'IVA', condicion: 'agente_retencion', valor: impuestos.IVA },
        { impuestoClave: 'IGTF', condicion: 'agente_percepcion', valor: impuestos.IGTF },
        { impuestoClave: 'ESTADAL', condicion: 'agente_retencion', valor: impuestos.ESTADAL },
    ];
    for (const p of pares) {
        await guardarOActualizarCondicion({ impuestoClave: p.impuestoClave, condicion: p.condicion, valor: p.valor, desde, motivo }, empresaId);
    }
}
export async function fechaDesdeAgenteRetencion() {
    try {
        const list = await listCondiciones();
        const agentes = list.filter((c) => c.valor && (c.condicion === 'contribuyente_especial' || (c.condicion === 'agente_retencion' && (c.impuestoClave === 'IVA' || !c.impuestoClave))));
        if (agentes.length > 0) {
            agentes.sort((a, b) => a.desde.localeCompare(b.desde));
            return agentes[0].desde;
        }
    }
    catch {
    }
    return '2026-10-01';
}
export function empresaEsAgenteEnFecha(xs, fecha, impuesto = 'IVA') {
    if (!xs || xs.length === 0)
        return false;
    const vImp = condicionVigente(xs, impuesto, 'agente_retencion', fecha);
    const vEsp = condicionVigente(xs, null, 'contribuyente_especial', fecha);
    return (vImp?.valor === true) || (vEsp?.valor === true);
}
export async function actualizarCondicion(id, c) {
    const updateData = {};
    if (c.desde !== undefined) {
        if (!FECHA.test(c.desde))
            throw new Error('Indica una fecha válida (AAAA-MM-DD).');
        const faltaDesde = faltaEnFechaRango(c.desde, 'la fecha «desde»');
        if (faltaDesde)
            throw new Error(faltaDesde);
        updateData.desde = c.desde;
    }
    if (c.hasta !== undefined) {
        if (c.hasta) {
            if (!FECHA.test(c.hasta))
                throw new Error('La fecha «hasta» no es válida.');
            const faltaHasta = faltaEnFechaRango(c.hasta, 'la fecha «hasta»');
            if (faltaHasta)
                throw new Error(faltaHasta);
            if (c.desde && c.hasta < c.desde)
                throw new Error('La fecha «hasta» no puede ser anterior a «desde».');
        }
        updateData.hasta = c.hasta || null;
    }
    if (c.valor !== undefined)
        updateData.valor = c.valor;
    if (c.motivo !== undefined) {
        if (!c.motivo.trim())
            throw new Error('Indica el motivo: queda en el historial del régimen.');
        updateData.motivo = c.motivo.trim();
    }
    if (c.fuente !== undefined)
        updateData.fuente = c.fuente?.trim() || null;
    if (c.impuestoClave !== undefined)
        updateData.impuesto_clave = c.impuestoClave;
    if (c.condicion !== undefined)
        updateData.condicion = c.condicion;
    const { data, error } = await supabase.from(T_CONDICIONES).update(updateData).eq('id', id).select('id');
    if (error) {
        throw errorRetencion(error, 'No se pudo actualizar el registro del régimen.', {
            unico: 'Ya hay un registro con esa misma fecha de inicio.',
        });
    }
    if (!data?.length)
        throw new Error('No se actualizó el régimen: sin permiso de escritura en Retenciones, o el registro ya no existe.');
    try {
        const { data: row } = await supabase.from(T_CONDICIONES).select('empresa_id, condicion, impuesto_clave, valor').eq('id', id).maybeSingle();
        if (row && (!row.empresa_id || esEmpresaGt({ id: String(row.empresa_id) }))) {
            const { data: cfgRow } = await supabase.from('sd_fiscal_config').select('value').eq('key', 'retenciones.parametros').maybeSingle();
            if (cfgRow?.value) {
                const v = { ...cfgRow.value };
                if (row.condicion === 'agente_retencion' && row.impuesto_clave === 'IVA')
                    v.agente_retencion_iva = row.valor;
                if (row.condicion === 'contribuyente_especial')
                    v.contribuyente_especial = row.valor;
                if (row.condicion === 'agente_retencion' && row.impuesto_clave === 'MUNICIPAL')
                    v.retiene_municipal = row.valor;
                if (row.condicion === 'agente_retencion' && row.impuesto_clave === 'ISLR')
                    v.retiene_islr = row.valor;
                await supabase.from('sd_fiscal_config').update({ value: v }).eq('key', 'retenciones.parametros');
            }
        }
    }
    catch {
    }
}
export async function eliminarCondicion(id) {
    const { data, error } = await supabase.from(T_CONDICIONES).delete().eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo eliminar el registro del régimen.');
    if (!data?.length)
        throw new Error('No se eliminó el registro del régimen: sin permiso de escritura en Retenciones, o ya no existe.');
}
