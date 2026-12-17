import { fraseCondicion, NOMBRE_PIEZA, sinRotulo } from './rotulos.js';
const r = (v, d = 2) => { const f = 10 ** d; return Math.round((Number(v) || 0) * f) / f; };
const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
export const VALORES_PIEZA = {
    direccion: ['practicada', 'sufrida'],
    tipo_documento: ['factura', 'nota_debito', 'nota_credito', 'pago'],
    tipo_operacion: ['bienes', 'servicios', 'ambos'],
    sujeto: ['PJD', 'PJND', 'PNR', 'PNNR'],
    tipo_contribuyente: ['ordinario', 'especial', 'formal', 'agente_percepcion'],
    condicion_agente: ['agente_retencion', 'agente_percepcion', 'contribuyente_especial'],
};
export const PIEZAS = ['direccion', 'tipo_documento', 'tipo_operacion', 'sujeto', 'tipo_contribuyente', 'condicion_agente', 'clasificacion', 'monto_minimo'];
export const OPERACIONES_PASO = {
    1: ['componer_base'], 2: ['convertir_moneda'], 3: ['comparar_minimo'],
    4: ['pct_fijo', 'pct_parametro', 'pct_clasificacion', 'tramos', 'monto_fijo'],
    5: ['restar_sustraendo'], 6: ['retener_pct', 'retener_todo'], 7: ['topes'], 8: ['redondear'],
};
export const NOMBRE_PASO = {
    1: 'Base', 2: 'Conversión', 3: 'Mínimo', 4: 'Tasa', 5: 'Sustraendo', 6: 'Cuánto se retiene', 7: 'Topes', 8: 'Redondeo',
};
export const CAMPOS_MONTO = ['base_imponible', 'exento', 'iva', 'igtf', 'subtotal', 'total', 'pago', 'pago_divisas', 'descuento', 'flete', 'otros'];
export function validarCondicion(c) {
    const lista = VALORES_PIEZA[c.pieza];
    if (lista) {
        if (c.operador === 'es' || c.operador === 'no_es') {
            return typeof c.valor === 'string' && lista.includes(c.valor) ? null : `${c.pieza} admite: ${lista.join(', ')}`;
        }
        if (!Array.isArray(c.valor) || !c.valor.length)
            return `${c.pieza} con «${c.operador}» lleva una lista`;
        return c.valor.every((x) => typeof x === 'string' && lista.includes(x)) ? null : `${c.pieza} admite: ${lista.join(', ')}`;
    }
    if ((c.operador !== 'es' && c.operador !== 'no_es') || typeof c.valor !== 'object' || c.valor == null || Array.isArray(c.valor)) {
        return `${c.pieza} va con «es» o «no_es» y un objeto`;
    }
    const v = c.valor;
    if (c.pieza === 'clasificacion') {
        if (typeof v.clasificacion !== 'string' || !v.clasificacion)
            return 'clasificacion: indica la clasificación';
        if ('codigos' in v && !Array.isArray(v.codigos))
            return 'clasificacion: «codigos» es una lista';
    }
    if (c.pieza === 'monto_minimo') {
        if (n(v.monto) == null || v.monto < 0 || !['UT', 'Bs'].includes(String(v.unidad)) || !['base', 'pago'].includes(String(v.sobre))) {
            return 'monto_minimo: {"monto": n ≥ 0, "unidad": "UT" | "Bs", "sobre": "base" | "pago"}';
        }
    }
    return null;
}
export function validarPaso(p) {
    const permitidas = OPERACIONES_PASO[p.paso];
    if (!permitidas || !permitidas.includes(p.operacion))
        return `el paso ${p.paso} admite: ${permitidas?.join(', ') ?? 'nada (pasos 1 a 8)'}`;
    const v = p.valores ?? {};
    switch (p.operacion) {
        case 'componer_base': {
            const cs = v.componentes;
            if (!Array.isArray(cs) || !cs.length)
                return 'componer_base lleva «componentes»: [{"campo", "signo"}]';
            if (cs.some((c) => !CAMPOS_MONTO.includes(c?.campo) || !['+', '-'].includes(c?.signo ?? ''))) {
                return `componer_base: campo de ${CAMPOS_MONTO.join(', ')}; signo + o -`;
            }
            if ('porcion' in v && !(v.porcion === 'clasificacion' || (n(v.porcion) != null && v.porcion > 0 && v.porcion <= 100))) {
                return 'componer_base: «porcion» es un % (0-100] o "clasificacion"';
            }
            return null;
        }
        case 'convertir_moneda': return v.tasa === 'bcv_fecha_factura' ? null : 'convertir_moneda: {"tasa": "bcv_fecha_factura"}';
        case 'comparar_minimo':
            return v.desde === 'clasificacion' || (n(v.monto) != null && v.monto >= 0 && ['UT', 'Bs', 'MMV'].includes(String(v.unidad)))
                ? null : 'comparar_minimo: {"desde": "clasificacion"} o {"monto": n, "unidad": "UT" | "Bs" | "MMV"}';
        case 'pct_fijo':
            return n(v.pct) != null && v.pct >= 0 && v.pct <= 100 ? null : 'pct_fijo lleva {"pct": n} de 0 a 100';
        case 'retener_pct':
            if (n(v.pct) != null)
                return v.pct >= 0 && v.pct <= 100 ? null : 'retener_pct: el % va de 0 a 100';
            return typeof v.parametro === 'string' && v.parametro ? null : 'retener_pct lleva {"pct": n} o {"parametro", "supuestos"}';
        case 'pct_parametro': return typeof v.parametro === 'string' && v.parametro ? null : 'pct_parametro: indica el parámetro';
        case 'pct_clasificacion': return typeof v.clasificacion === 'string' && v.clasificacion ? null : 'pct_clasificacion: indica la clasificación';
        case 'tramos': return typeof v.tarifa === 'string' && v.tarifa ? null : 'tramos: indica la tarifa';
        case 'monto_fijo':
            return n(v.monto) != null && v.monto >= 0 && ['UT', 'Bs'].includes(String(v.unidad)) ? null : 'monto_fijo: {"monto": n ≥ 0, "unidad": "UT" | "Bs"}';
        case 'restar_sustraendo':
            return v.desde === 'clasificacion' || (n(v.factor) != null && v.factor >= 0) || (n(v.monto) != null && v.monto >= 0)
                ? null : 'restar_sustraendo: {"desde": "clasificacion"}, {"factor": n} o {"monto": n}';
        case 'retener_todo': return null;
        case 'topes':
            if ('minimo' in v && n(v.minimo) == null)
                return 'topes: «minimo» es un número';
            if ('maximo' in v && v.maximo != null && !['impuesto_causado', 'base'].includes(String(v.maximo)))
                return 'topes: «maximo» es "impuesto_causado", "base" o null';
            return null;
        case 'redondear': return [0, 1, 2, 3, 4].includes(v.decimales) ? null : 'redondear: {"decimales": 0 a 4}';
        default: return 'operación desconocida';
    }
}
function datoDePieza(p, ctx) {
    switch (p) {
        case 'direccion': return ctx.direccion;
        case 'tipo_documento': return ctx.tipoDocumento ?? undefined;
        case 'tipo_operacion': return ctx.tipoOperacion ?? undefined;
        case 'sujeto': return ctx.sujeto ?? undefined;
        case 'tipo_contribuyente': return ctx.tipoContribuyente ?? undefined;
        case 'condicion_agente': return ctx.condicionesAgente;
        default: return undefined;
    }
}
const esMonedaBs = (moneda) => String(moneda ?? 'Bs').toUpperCase() === 'BS';
const enBs = (monto, ctx) => {
    if (esMonedaBs(ctx.moneda))
        return monto;
    return ctx.tasa && ctx.tasa > 0 ? monto * ctx.tasa : null;
};
export function condicionesQueFallan(regla, ctx) {
    const fallas = [];
    for (const c of regla.condiciones) {
        if (c.pieza === 'clasificacion') {
            const v = c.valor;
            const coincide = !!ctx.clasificacion && ctx.clasificacion.clave === v.clasificacion
                && (!Array.isArray(v.codigos) || v.codigos.includes(ctx.clasificacion.codigo));
            if (coincide !== (c.operador === 'es'))
                fallas.push(`No se cumple: ${fraseCondicion(c)}`);
            continue;
        }
        if (c.pieza === 'monto_minimo') {
            const v = c.valor;
            const monto = enBs(Number(ctx.montos[v.sobre === 'base' ? 'base_imponible' : 'pago'] ?? 0), ctx);
            if (monto == null) {
                fallas.push('El documento está en divisas y falta la tasa de cambio para comparar el mínimo en Bs.');
                continue;
            }
            const umbral = v.unidad === 'UT' ? (ctx.ut && ctx.ut > 0 ? v.monto * ctx.ut : null) : v.monto;
            if (umbral == null) {
                fallas.push('El mínimo va en UT y no hay UT cargada para esa fecha.');
                continue;
            }
            const supera = monto >= umbral;
            if (supera !== (c.operador === 'es'))
                fallas.push(`No se cumple: ${fraseCondicion(c)}`);
            continue;
        }
        const dato = datoDePieza(c.pieza, ctx);
        if (dato === undefined || dato === null) {
            fallas.push(`Falta el dato: ${NOMBRE_PIEZA[c.pieza]}.`);
            continue;
        }
        const tiene = (x) => (Array.isArray(dato) ? dato.includes(x) : dato === x);
        const esta = c.operador === 'es' || c.operador === 'no_es'
            ? tiene(String(c.valor))
            : (Array.isArray(c.valor) ? c.valor : []).some((x) => tiene(String(x)));
        const cumple = c.operador === 'es' || c.operador === 'en' ? esta : !esta;
        if (!cumple)
            fallas.push(`No se cumple: ${fraseCondicion(c)}`);
    }
    return fallas;
}
export function elegirRegla(reglas, ctx) {
    return [...reglas].sort((a, b) => a.prioridad - b.prioridad || a.nombre.localeCompare(b.nombre) || b.version - a.version)
        .find((x) => condicionesQueFallan(x, ctx).length === 0) ?? null;
}
export function calcularConRegla(regla, ctx) {
    const pasos = [];
    const foto = () => ({ regla: { id: regla.id ?? null, impuesto: regla.impuestoClave, nombre: regla.nombre, version: regla.version }, pasos });
    const de = (k) => regla.pasos.find((p) => p.paso === k) ?? null;
    const esBs = esMonedaBs(ctx.moneda);
    const tasaDoc = esBs ? 1 : (ctx.tasa && ctx.tasa > 0 ? ctx.tasa : 0);
    const vc = ctx.valorClasificacion ?? null;
    const resultado = (aplica, motivo, base, baseBs, pct, sustraendo, impuesto, monto) => ({
        aplica, motivo, base, baseBs, pct, sustraendo, impuesto, monto, montoBs: tasaDoc > 0 ? r(monto * tasaDoc) : 0, foto: foto(),
    });
    const p1 = de(1);
    if (!p1)
        return resultado(false, 'La regla no tiene el paso 1 (base).', 0, 0, null, 0, 0, 0);
    const comps = p1.valores.componentes ?? [];
    const suma = comps.reduce((a, c) => a + (c.signo === '-' ? -1 : 1) * Number(ctx.montos[c.campo] ?? 0), 0);
    let porcion = 100;
    if (p1.valores.porcion === 'clasificacion')
        porcion = vc?.basePct ?? 100;
    else if (n(p1.valores.porcion) != null)
        porcion = p1.valores.porcion;
    const base = r((suma * porcion) / 100);
    pasos.push({ paso: 1, operacion: 'componer_base', detalle: `${comps.map((c) => `${c.signo}${c.campo}`).join(' ')}${porcion !== 100 ? ` × ${porcion} %` : ''}`, valores: { suma: r(suma), porcion, base } });
    if (base <= 0)
        return resultado(false, 'La base no tiene monto.', base, 0, null, 0, 0, 0);
    const p2 = de(2);
    const baseBs = tasaDoc > 0 ? r(base * tasaDoc) : 0;
    if (p2) {
        if (!esBs && tasaDoc <= 0)
            return resultado(false, 'Falta la tasa de cambio para convertir la moneda del documento a Bs.', base, 0, null, 0, 0, 0);
        pasos.push({ paso: 2, operacion: 'convertir_moneda', detalle: tasaDoc > 0 && tasaDoc !== 1 ? `× tasa ${tasaDoc}` : 'ya en Bs', valores: { tasa: tasaDoc || null, baseBs } });
    }
    const p3 = de(3);
    if (p3) {
        let minimo = null;
        let unidad = null;
        let cant = null;
        if (p3.valores.desde === 'clasificacion') {
            cant = vc?.minimo ?? null;
            unidad = vc?.minimoUnidad ?? null;
        }
        else {
            cant = n(p3.valores.monto);
            unidad = String(p3.valores.unidad ?? '');
        }
        if (cant != null && cant > 0) {
            if (!esBs && tasaDoc <= 0)
                return resultado(false, 'Falta la tasa de cambio para comparar el mínimo en Bs.', base, 0, null, 0, 0, 0);
            minimo = unidad === 'UT' ? (ctx.ut && ctx.ut > 0 ? r(cant * ctx.ut) : null) : unidad === 'MMV' ? (ctx.mmv && ctx.mmv > 0 ? r(cant * ctx.mmv) : null) : cant;
            if (minimo == null)
                return resultado(false, `Falta el valor de la ${unidad} para comparar el mínimo.`, base, baseBs, null, 0, 0, 0);
        }
        pasos.push({ paso: 3, operacion: 'comparar_minimo', detalle: minimo ? `mínimo ${cant} ${unidad} = ${minimo} Bs` : 'sin mínimo', valores: { minimo, baseBs } });
        if (minimo && baseBs < minimo)
            return resultado(false, `No se retiene: la base (${baseBs} Bs) no llega al mínimo de ${minimo} Bs.`, base, baseBs, null, 0, 0, 0);
    }
    const p4 = de(4);
    let pct = null;
    let impuesto = base;
    let sustraendoTramoBs = 0;
    if (p4) {
        const v = p4.valores;
        if (p4.operacion === 'pct_fijo')
            pct = n(v.pct);
        else if (p4.operacion === 'pct_parametro')
            pct = ctx.parametro(String(v.parametro));
        else if (p4.operacion === 'pct_clasificacion') {
            if (vc?.tarifa) {
                if (!esBs && tasaDoc <= 0)
                    return resultado(false, 'Falta la tasa de cambio para aplicar la tarifa por tramos en Bs.', base, 0, null, 0, 0, 0);
                const ap = aplicarTramos(vc.tarifa.tramos, vc.tarifa.unidad, baseBs, ctx.ut);
                if (!ap)
                    return resultado(false, 'La tarifa de la clasificación no da tramo para esa base.', base, baseBs, null, 0, 0, 0);
                pct = ap.pct;
                sustraendoTramoBs = ap.sustraendoBs;
            }
            else
                pct = vc?.pct ?? null;
        }
        else if (p4.operacion === 'tramos') {
            if (!esBs && tasaDoc <= 0)
                return resultado(false, 'Falta la tasa de cambio para aplicar la tarifa por tramos en Bs.', base, 0, null, 0, 0, 0);
            const t = ctx.tarifa?.(String(v.tarifa)) ?? null;
            const ap = t ? aplicarTramos(t.tramos, t.unidad, baseBs, ctx.ut) : null;
            if (!ap)
                return resultado(false, `La tarifa por tramos «${sinRotulo(v.tarifa)}» no da tramo para esa base (o falta publicarla).`, base, baseBs, null, 0, 0, 0);
            pct = ap.pct;
            sustraendoTramoBs = ap.sustraendoBs;
        }
        else if (p4.operacion === 'monto_fijo') {
            if (!esBs && tasaDoc <= 0)
                return resultado(false, 'Falta la tasa de cambio para llevar el monto fijo a la moneda del documento.', base, 0, null, 0, 0, 0);
            const montoBs = String(v.unidad) === 'UT' ? (ctx.ut && ctx.ut > 0 ? Number(v.monto) * ctx.ut : null) : Number(v.monto);
            if (montoBs == null)
                return resultado(false, 'Falta la UT para el monto fijo.', base, baseBs, null, 0, 0, 0);
            impuesto = tasaDoc > 0 ? r(montoBs / tasaDoc) : montoBs;
        }
        if (p4.operacion !== 'monto_fijo') {
            if (pct == null || pct <= 0)
                return resultado(false, 'La tasa está en 0 o no está cargada para esa fecha.', base, baseBs, pct, 0, 0, 0);
            impuesto = r((base * pct) / 100);
        }
        pasos.push({ paso: 4, operacion: p4.operacion, detalle: pct != null ? `${pct} % de ${base}` : `monto fijo ${impuesto}`, valores: { pct, impuesto } });
    }
    const p5 = de(5);
    let sustraendo = 0;
    if (p5 || sustraendoTramoBs) {
        let sBs = sustraendoTramoBs;
        if (p5) {
            const v = p5.valores;
            const requiereUt = (v.desde === 'clasificacion' && vc?.sustraendoFactor && vc.sustraendoFactor > 0)
                || (n(v.factor) != null && v.factor > 0);
            if (requiereUt && !(ctx.ut && ctx.ut > 0)) {
                return resultado(false, 'Falta el valor de la UT para calcular el sustraendo.', base, baseBs, pct, 0, impuesto, 0);
            }
            const ut = ctx.ut && ctx.ut > 0 ? ctx.ut : 0;
            if (v.desde === 'clasificacion')
                sBs += vc?.sustraendoFactor && pct ? r((pct / 100) * ut * vc.sustraendoFactor) : 0;
            else if (n(v.factor) != null && pct)
                sBs += r((pct / 100) * ut * v.factor);
            else if (n(v.monto) != null)
                sBs += v.monto;
        }
        if (sBs > 0 && !esBs && tasaDoc <= 0) {
            return resultado(false, 'Falta la tasa de cambio para llevar el sustraendo a la moneda del documento.', base, baseBs, pct, 0, impuesto, 0);
        }
        sustraendo = tasaDoc > 0 && tasaDoc !== 1 ? r(sBs / tasaDoc) : sBs;
        impuesto = r(impuesto - sustraendo);
        pasos.push({ paso: 5, operacion: 'restar_sustraendo', detalle: `− ${sustraendo}`, valores: { sustraendoBs: sBs, sustraendo, impuesto } });
    }
    const p6 = de(6);
    let monto = impuesto;
    if (p6?.operacion === 'retener_pct') {
        const v = p6.valores;
        let pct6 = n(v.pct);
        if (pct6 == null)
            pct6 = ctx.supuesto && v.supuestos ? ctx.parametro(String(v.supuestos)) : ctx.parametro(String(v.parametro));
        if (pct6 == null)
            return resultado(false, 'El % de retención no está cargado para esa fecha.', base, baseBs, pct, sustraendo, impuesto, 0);
        monto = r((impuesto * pct6) / 100);
        if (pct == null)
            pct = pct6;
        pasos.push({ paso: 6, operacion: 'retener_pct', detalle: `${pct6} %${ctx.supuesto && v.supuestos ? ' (supuesto)' : ''} de ${impuesto}`, valores: { pct: pct6, monto } });
    }
    else if (p6) {
        pasos.push({ paso: 6, operacion: 'retener_todo', detalle: 'todo el impuesto', valores: { monto } });
    }
    const p7 = de(7);
    if (p7) {
        const v = p7.valores;
        const antes = monto;
        if (n(v.minimo) != null)
            monto = Math.max(monto, v.minimo);
        if (v.maximo === 'impuesto_causado')
            monto = Math.min(monto, impuesto);
        if (v.maximo === 'base')
            monto = Math.min(monto, base);
        pasos.push({ paso: 7, operacion: 'topes', detalle: antes !== monto ? `${antes} → ${monto}` : 'sin cambio', valores: { minimo: n(v.minimo), maximo: v.maximo ?? null, monto } });
    }
    else if (monto < 0) {
        monto = 0;
    }
    const p8 = de(8);
    if (p8) {
        const d = Number(p8.valores.decimales ?? 2);
        monto = r(monto, d);
        pasos.push({ paso: 8, operacion: 'redondear', detalle: `${d} decimales`, valores: { monto } });
    }
    return resultado(monto > 0, monto > 0 ? null : 'El cálculo da 0.', base, baseBs, pct, sustraendo, impuesto, monto);
}
export function aplicarTramos(tramos, unidad, baseBs, ut) {
    const factor = unidad === 'UT' ? (ut && ut > 0 ? ut : null) : 1;
    if (factor == null || !Number.isFinite(baseBs) || baseBs < 0)
        return null;
    const b = baseBs / factor;
    const topesPrevios = new Set(tramos.map((x) => x.hastaMonto).filter((h) => h != null));
    const t = [...tramos]
        .sort((x, y) => y.desdeMonto - x.desdeMonto)
        .find((x) => (topesPrevios.has(x.desdeMonto) ? b > x.desdeMonto : b >= x.desdeMonto) && (x.hastaMonto == null || b <= x.hastaMonto));
    return t ? { pct: t.pct, sustraendoBs: r(t.sustraendo * factor) } : null;
}
export function textoCondicion(c) {
    if (c.pieza === 'clasificacion') {
        const v = c.valor;
        return `clasificación ${c.operador === 'es' ? 'es' : 'no es'} ${v.clasificacion}${v.codigos?.length ? ` (${v.codigos.join(', ')})` : ''}`;
    }
    if (c.pieza === 'monto_minimo') {
        const v = c.valor;
        return `el ${v.sobre} ${c.operador === 'es' ? 'llega a' : 'no llega a'} ${v.monto} ${v.unidad}`;
    }
    const op = { es: 'es', no_es: 'no es', en: 'es uno de', no_en: 'no es ninguno de' }[c.operador];
    return `${c.pieza.replace(/_/g, ' ')} ${op} ${Array.isArray(c.valor) ? c.valor.join(', ') : String(c.valor)}`;
}
export function textoPaso(p) {
    const v = p.valores ?? {};
    const det = {
        componer_base: `${(v.componentes ?? []).map((c) => `${c.signo}${c.campo}`).join(' ')}${v.porcion ? ` × ${v.porcion === 'clasificacion' ? 'porción de la clasificación' : `${String(v.porcion)} %`}` : ''}`,
        convertir_moneda: 'a Bs con la tasa BCV de la fecha de la factura',
        comparar_minimo: v.desde === 'clasificacion' ? 'el de la clasificación' : `${String(v.monto)} ${String(v.unidad)}`,
        pct_fijo: `${String(v.pct)} %`, pct_parametro: `el parámetro «${String(v.parametro)}»`,
        pct_clasificacion: `el % de la clasificación ${String(v.clasificacion)}`, tramos: `la tarifa ${String(v.tarifa)}`,
        monto_fijo: `${String(v.monto)} ${String(v.unidad)}`,
        restar_sustraendo: v.desde === 'clasificacion' ? 'el de la clasificación' : v.factor != null ? `factor ${String(v.factor)}` : `${String(v.monto)} Bs`,
        retener_pct: v.pct != null ? `${String(v.pct)} %` : `el parámetro «${String(v.parametro)}»${v.supuestos ? ` (con supuesto: «${String(v.supuestos)}»)` : ''}`,
        retener_todo: 'todo el impuesto',
        topes: [v.minimo != null ? `mínimo ${String(v.minimo)}` : '', v.maximo ? `máximo ${String(v.maximo)}` : ''].filter(Boolean).join(' · ') || 'sin topes',
        redondear: `${String(v.decimales)} decimales`,
    };
    return `${NOMBRE_PASO[p.paso] ?? `Paso ${p.paso}`} · ${det[p.operacion] ?? p.operacion}`;
}
