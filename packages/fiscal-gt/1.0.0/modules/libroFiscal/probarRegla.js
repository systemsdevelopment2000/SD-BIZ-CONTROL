import { supabase } from './../../../../../src/services/gtAdapter.js';
import { calcularIgtf, calcularRetencionIslr, calcularRetencionIva, calcularRetencionLocal, } from './retencionesCalculo.js';
import { calcularConRegla, condicionesQueFallan } from './motorReglas.js';
export function loQueUsa(regla) {
    const parametros = new Set();
    const tarifas = new Set();
    let clasificacion = null;
    for (const p of regla.pasos) {
        const v = p.valores ?? {};
        for (const k of ['parametro', 'supuestos'])
            if (typeof v[k] === 'string')
                parametros.add(v[k]);
        if (typeof v.clasificacion === 'string')
            clasificacion = v.clasificacion;
        if (typeof v.tarifa === 'string')
            tarifas.add(v.tarifa);
    }
    for (const c of regla.condiciones) {
        if (c.pieza === 'clasificacion')
            clasificacion = c.valor.clasificacion ?? clasificacion;
    }
    return { parametros: [...parametros], clasificacion, tarifas: [...tarifas] };
}
export function contextoDePrueba(e, d) {
    return {
        direccion: e.direccion,
        tipoDocumento: e.tipoDocumento ?? 'factura',
        tipoOperacion: e.tipoOperacion,
        sujeto: e.sujeto,
        tipoContribuyente: e.tipoContribuyente ?? null,
        condicionesAgente: d.condicionesAgente,
        clasificacion: d.clasificacionClave && e.codigo ? { clave: d.clasificacionClave, codigo: e.codigo } : null,
        montos: {
            pago: e.pago,
            base_imponible: e.baseImponible,
            iva: e.iva,
            exento: e.exento ?? 0,
            igtf: e.igtf ?? 0,
            subtotal: e.subtotal ?? e.baseImponible + (e.exento ?? 0),
            pago_divisas: String(e.moneda).toUpperCase() !== 'BS' ? e.pago : 0,
            total: e.total ?? e.baseImponible + (e.exento ?? 0) + e.iva,
            descuento: e.descuento ?? 0,
            flete: e.flete ?? 0,
            otros: e.otros ?? 0,
        },
        moneda: e.moneda,
        tasa: e.tasa,
        ut: d.ut,
        mmv: d.mmv ?? null,
        parametro: (k) => d.parametros[k] ?? null,
        valorClasificacion: d.valorClasificacion ?? null,
        supuesto: e.supuesto,
        tarifa: (k) => d.tarifas[k] ?? null,
    };
}
export function calculoDeHoy(impuesto, e, d) {
    const cfg = {
        ...d.config, valorUt: d.ut ?? d.config.valorUt,
        pctIvaGeneral: d.parametros.pct_retencion ?? d.config.pctIvaGeneral,
        pctIvaEspecial: d.parametros.pct_retencion_art5 ?? d.config.pctIvaEspecial,
        pctIgtf: impuesto === 'IGTF' ? d.parametros.alicuota ?? d.config.pctIgtf : d.config.pctIgtf,
    };
    const vc = d.valorClasificacion;
    const concepto = (pct, base = 100, extra = {}) => ({
        id: 'prueba', tipo: 'islr', codigo: e.codigo, nombre: 'prueba', sujeto: 'todos', porcentaje: pct, basePct: base,
        aplicaSustraendo: false, baseMinimaUt: 0, fundamento: null, activo: true, orden: 0, ...extra,
    });
    let c;
    if (impuesto === 'IVA')
        c = calcularRetencionIva({ baseImponible: e.baseImponible, ivaFactura: e.iva, motivos: e.supuesto ? { ivaNoDiscriminado: true } : {} }, cfg);
    else if (impuesto === 'ISLR') {
        if (!vc || vc.pct == null)
            return null;
        c = calcularRetencionIslr({
            montoPago: e.pago, moneda: e.moneda, tasa: e.tasa ?? undefined,
            concepto: concepto(vc.pct, vc.basePct, { aplicaSustraendo: vc.sustraendoFactor != null, baseMinimaUt: vc.minimoUnidad === 'UT' ? vc.minimo ?? 0 : 0 }),
        }, cfg);
    }
    else if (impuesto === 'MUNICIPAL' || impuesto === 'ESTADAL') {
        const pct = d.parametros.alicuota ?? vc?.pct ?? null;
        if (pct == null)
            return null;
        c = calcularRetencionLocal({ montoPago: e.pago, concepto: concepto(pct, vc?.basePct ?? 100, { tipo: impuesto === 'MUNICIPAL' ? 'municipal' : 'regional' }) }, impuesto === 'MUNICIPAL' ? 'municipal' : 'regional');
    }
    else if (impuesto === 'IGTF')
        c = calcularIgtf({ montoPago: e.pago, enDivisas: e.moneda !== 'Bs' }, cfg);
    else
        return null;
    return { monto: c.montoRetenido, explicacion: c.explicacion };
}
export function correrPrueba(regla, e, d) {
    const ctx = contextoDePrueba(e, d);
    const motor = calcularConRegla(regla, ctx);
    const hoy = calculoDeHoy(regla.impuestoClave, e, d);
    return { condicionesQueFallan: condicionesQueFallan(regla, ctx), motor, hoy, coinciden: hoy ? Math.abs(hoy.monto - motor.monto) < 0.005 : null };
}
export async function cargarDatosPrueba(regla, e) {
    const usa = loQueUsa(regla);
    const [{ getConfigRetencion, getAlicuotasLocales }, { r3Disponible, parametroEnFecha }, { tablaDisponible }, { errorRetencion }] = await Promise.all([
        import('./retencionesFiscal.repository.js'), import('./parametros.repository.js'), import('./disponibilidad.js'), import('./erroresRetencion.js'),
    ]);
    const config = await getConfigRetencion();
    const conR3 = await r3Disponible();
    const ut = conR3 ? (await parametroEnFecha(null, 'ut', e.fecha)) : config.valorUt || null;
    const mmv = conR3 ? (await parametroEnFecha(null, 'mmv', e.fecha).catch(() => null)) : null;
    const parametros = {};
    const locales = conR3 ? null : await getAlicuotasLocales().catch(() => null);
    for (const k of usa.parametros) {
        if (conR3) {
            const v = await parametroEnFecha(regla.impuestoClave, k, e.fecha);
            parametros[k] = typeof v === 'number' ? v : null;
            continue;
        }
        parametros[k] = k === 'pct_retencion' ? config.pctIvaGeneral : k === 'pct_retencion_art5' ? config.pctIvaEspecial
            : k === 'alicuota' ? (regla.impuestoClave === 'IGTF' ? config.pctIgtf : regla.impuestoClave === 'MUNICIPAL' ? locales?.municipal ?? null : regla.impuestoClave === 'ESTADAL' ? locales?.estadal ?? null : null)
                : null;
    }
    const condicionesAgente = [];
    if (await tablaDisponible('retencion_agente_condiciones')) {
        const { consultarCondicion } = await import('./agenteCondiciones.repository.js');
        const impCond = regla.impuestoClave || 'IVA';
        if ((await consultarCondicion(impCond, 'agente_retencion', e.fecha)) || (impCond !== 'IVA' && await consultarCondicion('IVA', 'agente_retencion', e.fecha))) {
            condicionesAgente.push('agente_retencion');
        }
        if ((await consultarCondicion(impCond, 'agente_percepcion', e.fecha)) || (await consultarCondicion(null, 'agente_percepcion', e.fecha))) {
            condicionesAgente.push('agente_percepcion');
        }
        if (await consultarCondicion(null, 'contribuyente_especial', e.fecha))
            condicionesAgente.push('contribuyente_especial');
    }
    else {
        if (config.esAgenteRetencionIva)
            condicionesAgente.push('agente_retencion');
        if (config.esContribuyenteEspecial) {
            condicionesAgente.push('contribuyente_especial');
            if (regla.impuestoClave === 'IGTF')
                condicionesAgente.push('agente_percepcion');
        }
    }
    let valorClasificacion = null;
    if (usa.clasificacion && e.codigo && (await tablaDisponible('retencion_clasificaciones'))) {
        const { data: k, error: errK } = await supabase.from('retencion_clasificaciones').select('id').eq('clave', usa.clasificacion).maybeSingle();
        if (errK)
            throw errorRetencion(errK, 'No se pudo consultar la clasificación.');
        const { data: c, error: errC } = k ? await supabase.from('retencion_clasificacion_codigos').select('id').eq('clasificacion_id', k.id).eq('codigo', e.codigo).maybeSingle() : { data: null, error: null };
        if (errC)
            throw errorRetencion(errC, 'No se pudo consultar el código de clasificación.');
        if (c) {
            const { data: v, error: errV } = await supabase.rpc('retencion_clasificacion_valor', { p_codigo_id: c.id, p_sujeto: e.sujeto, p_fecha: e.fecha });
            if (errV)
                throw errorRetencion(errV, 'No se pudo consultar el valor vigente del código.');
            const fila = (Array.isArray(v) ? v[0] : v);
            if (fila) {
                valorClasificacion = {
                    pct: fila.pct == null ? null : Number(fila.pct), basePct: Number(fila.base_pct ?? 100),
                    minimo: fila.minimo == null ? null : Number(fila.minimo), minimoUnidad: fila.minimo_unidad ?? null,
                    sustraendoFactor: fila.sustraendo_factor == null ? null : Number(fila.sustraendo_factor),
                };
                if (fila.tarifa_id && valorClasificacion) {
                    const { listTarifas, versionAplicable } = await import('./tarifas.repository.js');
                    const t = (await listTarifas()).find((x) => x.id === String(fila.tarifa_id));
                    const v = t ? versionAplicable(t, e.fecha) : null;
                    valorClasificacion.tarifa = t && v ? { tramos: v.tramos, unidad: t.unidad } : null;
                }
            }
        }
    }
    const tarifas = {};
    if (usa.tarifas.length && (await tablaDisponible('retencion_tarifas'))) {
        const { listTarifas, versionAplicable } = await import('./tarifas.repository.js');
        for (const t of await listTarifas()) {
            if (!usa.tarifas.includes(t.clave))
                continue;
            const v = versionAplicable(t, e.fecha);
            if (v)
                tarifas[t.clave] = { tramos: v.tramos, unidad: t.unidad };
        }
    }
    return { ut, mmv, parametros, condicionesAgente, valorClasificacion, clasificacionClave: usa.clasificacion, tarifas, config };
}
