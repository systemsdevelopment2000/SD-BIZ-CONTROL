export const CLAVES_TEXTO = ['encabezado', 'nota_legal', 'leyenda_art19', 'pie'];
export const ROTULOS_FABRICA = {
    n_comprobante: 'N° DE COMPROBANTE',
    correlativo: 'CORRELATIVO N°',
    periodo: 'PERIODO FISCAL',
    fecha_emision: 'FECHA DE EMISION',
    fecha_entrega: 'FECHA DE ENTREGA',
    agente: 'AGENTE DE RETENCION',
    sujeto: 'SUJETO RETENIDO',
    total: 'TOTAL RETENIDO',
    firma_agente: 'Firma y sello del agente de retencion',
    firma_sujeto: 'Recibido por el sujeto retenido',
    verificacion_digital: 'VERIFICACION DIGITAL FISCAL',
};
export const NOMBRE_ROTULO = {
    n_comprobante: 'Recuadro del N° de comprobante', correlativo: 'Recuadro del correlativo (8 dígitos del número)',
    periodo: 'Recuadro del período', fecha_emision: 'Recuadro de la fecha de emisión', fecha_entrega: 'Recuadro de la fecha de entrega',
    agente: 'Columna del agente', sujeto: 'Columna del sujeto retenido', total: 'Total retenido',
    firma_agente: 'Firma del agente', firma_sujeto: 'Firma del sujeto retenido',
    verificacion_digital: 'Caja de verificación digital (QR y Hash)',
};
export function columnasFabrica(tipo) {
    const cols = tipo === 'iva'
        ? [
            ['operacion', 'OPER. N°'],
            ['fecha', 'FECHA DEL DOCUMENTO'],
            ['factura', 'NUMERO DE FACTURA'],
            ['control', 'NUM. CONTROL DOC.'],
            ['nd', 'NUMERO (NOTA DEBITO)'],
            ['nc', 'NUMERO (NOTA CREDITO)'],
            ['clase', 'CLASE DE OPERACION'],
            ['afectada', 'NUMERO DE FACTURA AFECTADA'],
            ['total_factura', 'MONTO TOTAL FACTURA / NOTA DEBITO'],
            ['sin_derecho', 'SIN DERECHO A CREDITO IVA'],
            ['base', 'BASE IMPONIBLE'],
            ['alicuota', 'ALICUOTA'],
            ['iva', 'IMPUESTO CAUSADO'],
            ['monto', 'IMPUESTO RETENIDO'],
        ]
        : tipo === 'islr'
            ? [['factura', 'DOCUMENTO'], ['fecha', 'FECHA'], ['control', 'N° CONTROL'], ['concepto', 'CONCEPTO'], ['total_factura', 'TOTAL FACTURA'], ['base', 'BASE IMPONIBLE'], ['causado', 'IMPUESTO CAUSADO'], ['sustraendo', 'SUSTRAENDO'], ['pct', '% RET.'], ['monto', 'MONTO RETENIDO']]
            : [['factura', 'DOCUMENTO'], ['fecha', 'FECHA'], ['control', 'N° CONTROL'], ['base', 'BASE IMPONIBLE'], ['pct', '% RET.'], ['monto', 'MONTO RETENIDO']];
    return cols.map(([campo, rotulo], i) => ({ campo, rotulo, visible: true, orden: i + 1, ancho: null }));
}
export function columnasCatalogo(tipo) {
    const base = columnasFabrica(tipo);
    const ya = new Set(base.map((c) => c.campo));
    const extras = tipo === 'iva'
        ? [['concepto', 'CONCEPTO'], ['exento', 'MONTO EXENTO']]
        : tipo === 'islr'
            ? [['exento', 'MONTO EXENTO']]
            : [['concepto', 'CONCEPTO'], ['total_factura', 'TOTAL FACTURA'], ['exento', 'MONTO EXENTO'], ['actividad_codigo', 'CODIGO ACTIVIDAD']];
    let nextOrden = base.length + 1;
    const adicionales = extras
        .filter(([campo]) => !ya.has(campo))
        .map(([campo, rotulo]) => ({ campo, rotulo, visible: false, orden: nextOrden++, ancho: null }));
    return [...base, ...adicionales];
}
export function textosFabrica(tipo) {
    const t = {
        iva: { encabezado: 'COMPROBANTE DE RETENCION DE IVA', nota_legal: 'Providencia Administrativa SNAT/2025/000054 (G.O. N° 43.171)' },
        islr: { encabezado: 'COMPROBANTE DE RETENCION DE IMPUESTO SOBRE LA RENTA', nota_legal: 'Decreto 1.808 · Reglamento Parcial de la Ley de ISLR en materia de retenciones' },
        municipal: { encabezado: 'COMPROBANTE DE RETENCION DEL IMPUESTO DE ACTIVIDAD ECONOMICA', nota_legal: 'Ordenanza sobre Agente de Retencion de Impuesto de Actividades Economicas' },
        regional: { encabezado: 'COMPROBANTE DE RETENCION DE TIMBRE FISCAL ESTADAL', nota_legal: '' },
        igtf: { encabezado: 'COMPROBANTE DE PERCEPCION DE IGTF', nota_legal: 'Ley de Impuesto a las Grandes Transacciones Financieras' },
    };
    const base = t[tipo] ?? t.iva;
    const pie = tipo === 'iva'
        ? 'Este comprobante se emite segun lo establecido en la Providencia Administrativa SNAT/2025/000054 (G.O. N° 43.171). El numero no se reusa: una retencion anulada conserva el suyo.'
        : 'Comprobante de retencion. El numero no se reusa: una retencion anulada conserva el suyo.';
    return { encabezado: base.encabezado, nota_legal: base.nota_legal, leyenda_art19: '', pie };
}
const textoDe = (v) => (typeof v === 'string' ? v : null);
export function aplicarFormato(tipo, f) {
    const fabricaCols = columnasFabrica(tipo);
    const fabricaTextos = textosFabrica(tipo);
    if (!f || f.deFabrica) {
        return { orientacion: 'horizontal', soportePapel: 'hoja_blanca_digital', textos: fabricaTextos, rotulos: { ...ROTULOS_FABRICA }, columnas: fabricaCols };
    }
    const textos = { ...fabricaTextos };
    for (const k of CLAVES_TEXTO) {
        const v = textoDe(f.textos?.[k]);
        if (v != null)
            textos[k] = v;
    }
    const rotulos = { ...ROTULOS_FABRICA };
    for (const k of Object.keys(ROTULOS_FABRICA)) {
        const v = textoDe(f.rotulos?.[k]);
        if (v != null && v.trim())
            rotulos[k] = v;
    }
    const catalogoCols = columnasCatalogo(tipo);
    const delFormato = new Map();
    for (const c of Array.isArray(f.columnas) ? f.columnas : []) {
        const x = c;
        if (typeof x?.campo === 'string')
            delFormato.set(x.campo, {
                rotulo: textoDe(x.rotulo) ?? undefined,
                visible: typeof x.visible === 'boolean' ? x.visible : undefined,
                orden: Number.isFinite(Number(x.orden)) ? Number(x.orden) : undefined,
                ancho: Number(x.ancho) > 0 ? Number(x.ancho) : null,
            });
    }
    const columnas = catalogoCols
        .map((c) => {
        const o = delFormato.get(c.campo);
        return o ? { ...c, rotulo: o.rotulo?.trim() || c.rotulo, visible: o.visible ?? c.visible, orden: o.orden ?? c.orden, ancho: o.ancho ?? null } : c;
    })
        .filter((c) => c.visible)
        .sort((a, b) => a.orden - b.orden);
    return {
        orientacion: f.orientacion === 'vertical' ? 'vertical' : 'horizontal',
        soportePapel: f.soportePapel === 'forma_libre_preimpresa' ? 'forma_libre_preimpresa' : 'hoja_blanca_digital',
        textos,
        rotulos,
        columnas: columnas.length ? columnas : fabricaCols,
    };
}
export function faltaEnFormato(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.desde) || v.desde < '2000-01-01' || v.desde > '2100-12-31')
        return 'Indica desde qué fecha vale el formato (entre 2000 y 2100).';
    if (!v.motivo.trim())
        return 'Indica el motivo: queda en el historial.';
    if (v.columnas.length && !v.columnas.some((c) => c.visible))
        return 'Deja al menos una columna visible en la tabla.';
    for (const c of v.columnas) {
        if (c.visible && !c.rotulo.trim())
            return `La columna «${c.campo}» necesita un rótulo.`;
        if (c.ancho != null && !(c.ancho > 0))
            return `El ancho de la columna «${c.rotulo || c.campo}» tiene que ser mayor que 0 (o vacío).`;
    }
    return null;
}
export function moverColumnaLista(columnas, from, to) {
    if (from === to || from < 0 || to < 0 || from >= columnas.length || to >= columnas.length)
        return [...columnas];
    const next = [...columnas];
    const [movida] = next.splice(from, 1);
    next.splice(to, 0, movida);
    return next.map((col, idx) => ({ ...col, orden: String(idx + 1) }));
}
export function ordenarColumnasPorNumero(columnas, parseNumero) {
    return [...columnas].sort((a, b) => (parseNumero(a.orden) ?? 999) - (parseNumero(b.orden) ?? 999));
}
export function columnasOrdenDesalineado(columnas, parseNumero) {
    return columnas.some((c, i) => i > 0 && (parseNumero(c.orden) ?? 0) < (parseNumero(columnas[i - 1].orden) ?? 0));
}
