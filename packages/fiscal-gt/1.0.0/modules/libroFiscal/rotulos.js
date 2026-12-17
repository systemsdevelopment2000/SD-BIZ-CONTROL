const EN_DESARROLLO = (() => { try {
    return Boolean(import.meta.env?.DEV) && import.meta.env?.MODE !== 'test';
}
catch {
    return false;
} })();
export function sinRotulo(clave) {
    const t = String(clave ?? '').trim();
    if (!t)
        return '—';
    if (EN_DESARROLLO)
        return `(sin nombre: ${t})`;
    const palabras = t.replace(/[_-]+/g, ' ').toLowerCase();
    return palabras.charAt(0).toUpperCase() + palabras.slice(1);
}
const de = (dic, clave) => dic[String(clave ?? '')] ?? sinRotulo(clave);
const IMPUESTO = {
    IVA: 'IVA', ISLR: 'ISLR', MUNICIPAL: 'ISAE (municipal)', ESTADAL: 'Estadal (timbre fiscal)', IGTF: 'IGTF',
    iva: 'IVA', islr: 'ISLR', municipal: 'ISAE (municipal)', regional: 'Estadal (timbre fiscal)', estadal: 'Estadal (timbre fiscal)', igtf: 'IGTF',
};
export const rotuloImpuesto = (clave) => (clave == null || clave === '' ? 'Todos los impuestos' : de(IMPUESTO, clave));
const SUJETO = {
    PJD: 'Persona jurídica domiciliada', PJND: 'Persona jurídica no domiciliada', PNR: 'Persona natural residente', PNNR: 'Persona natural no residente',
    pj_domiciliada: 'Persona jurídica domiciliada', pj_no_domiciliada: 'Persona jurídica no domiciliada',
    pn_residente: 'Persona natural residente', pn_no_residente: 'Persona natural no residente', todos: 'Todos los sujetos',
};
export const rotuloSujeto = (s) => de(SUJETO, s);
export const siglaSujeto = (s) => (SUJETO[String(s)] && /^[A-Z]+$/.test(String(s)) ? `${String(s)} · ${SUJETO[String(s)]}` : rotuloSujeto(s));
const SERIE = { AAAAMM8: 'Año, mes y 8 dígitos (AAAAMM########)', N10: '10 dígitos continuos' };
export const rotuloSerie = (f) => (f == null || f === '' ? 'Sin número propio' : de(SERIE, f));
const UNIDAD = { '%': '%', Bs: 'Bs', UT: 'UT', dias: 'días', MMV: 'MMV (moneda de mayor valor)', USD: '$' };
export const rotuloUnidad = (u) => (u == null || u === '' ? 'Sin unidad' : de(UNIDAD, u));
const AMBITO = { general: 'General (todos los impuestos)', impuesto: 'De un impuesto' };
export const rotuloAmbito = (a) => de(AMBITO, a);
const TIPO_VALOR = { numero: 'Número', texto: 'Texto', si_no: 'Sí / no' };
export const rotuloTipoValor = (t) => de(TIPO_VALOR, t);
const TIPO_ENTE = { nacional: 'Nacional', estadal: 'Estadal', municipal: 'Municipal' };
export const rotuloTipoEnte = (t) => de(TIPO_ENTE, t);
const CONDICION_AGENTE = { agente_retencion: 'Agente de retención', agente_percepcion: 'Agente de percepción', contribuyente_especial: 'Contribuyente especial' };
export const rotuloCondicionAgente = (c) => de(CONDICION_AGENTE, c);
const PARAMETRO = {
    ut: 'Unidad tributaria', unidad_tributaria: 'Unidad tributaria', alicuota: 'Alícuota', iva_alicuota: 'Alícuota del IVA',
    pct_retencion: '% de retención', iva_retencion: '% de retención del IVA', pct_retencion_art5: '% de retención de los supuestos del art. 5',
    aviso_licencia_dias: 'Aviso de vencimiento de licencia', avisos_activos: 'Avisos activos',
    igtf_alicuota: 'Alícuota del IGTF', municipal_alicuota: 'Alícuota del ISAE', estadal_alicuota: 'Alícuota del timbre estadal',
    factor_sustraendo: 'Factor del sustraendo',
};
export const rotuloParametro = (clave, nombreDeLaBase) => (nombreDeLaBase?.trim() ? nombreDeLaBase.trim() : de(PARAMETRO, clave));
const ESTADO = {
    en_prueba: 'En prueba', vigente: 'Vigente', retirada: 'Retirada', retirado: 'Retirado',
    registrada: 'Registrada', declarada: 'Declarada', anulada: 'Anulada',
    abierto: 'Abierto', declarado: 'Declarado', vencido: 'Vencido', otro_sistema: 'Lo declara el otro sistema',
    practicada: 'La practica la empresa', sufrida: 'Recibida', recibida: 'Recibida',
    no_aplica: 'No aplica', aplica: 'Aplica',
};
export const rotuloEstado = (e) => de(ESTADO, e);
export function rotuloAutor(a) {
    const t = String(a ?? '').trim();
    if (!t)
        return '—';
    if (/^(postgres|supabase_admin|service_role|authenticator|reenlace P03)$/i.test(t))
        return 'Sistema (carga inicial)';
    return t;
}
export function rotuloMotivo(m) {
    const t = String(m ?? '').trim();
    if (/^Arranque R7/i.test(t))
        return 'Regla inicial: reproduce el cálculo actual. En prueba hasta compararla con el simulador.';
    if (/\b[RV]\d{1,2}\b|\.(ts|tsx|sql)\b|Carga inicial R\d|Valor de arranque/i.test(t))
        return 'Carga inicial del sistema';
    return t;
}
const TABLA_HISTORIAL = {
    retencion_impuestos: 'Datos del impuesto', retencion_impuesto_versiones: 'Cambio de valores vigentes',
    retencion_parametros: 'Cambio de un valor', retencion_parametro_claves: 'Datos de un valor',
    retencion_reglas: 'Regla', retencion_regla_condiciones: 'Condición de una regla', retencion_regla_pasos: 'Paso de una regla',
    retencion_tarifas: 'Tarifa', retencion_tarifa_versiones: 'Versión de una tarifa', retencion_tarifa_tramos: 'Tramo de una tarifa',
    retencion_formatos: 'Formato de impresión', retencion_entes: 'Ente', retencion_ente_logos: 'Logo de un ente',
    retencion_agente_imagenes: 'Firma, sello o logo de la empresa', retencion_agente_condiciones: 'Régimen de la empresa',
    retencion_contraparte_perfiles: 'Perfil fiscal del proveedor', retencion_contraparte_actividades: 'Actividad del proveedor',
    retencion_motivos_no_aplica: 'Motivo de «No aplica»', retencion_supuestos: 'Supuesto del %',
    retencion_clasificaciones: 'Clasificación', retencion_clasificacion_codigos: 'Código de una clasificación', retencion_clasificacion_valores: 'Valor de un código',
    retencion_documentos: 'Factura', adjuntos_directos: 'Archivo de factura',
};
export const rotuloTablaHistorial = (t) => de(TABLA_HISTORIAL, t);
export const ROTULO_ORDEN = 'Posición en la lista';
export const AYUDA_ORDEN = 'Los de número menor aparecen primero (por ejemplo 10, 20, 30).';
export const NOMBRE_PIEZA = {
    direccion: 'Quién retiene', tipo_documento: 'Tipo de documento', tipo_operacion: 'Tipo de operación', sujeto: 'Tipo de proveedor',
    tipo_contribuyente: 'Tipo de contribuyente del proveedor', condicion_agente: 'Condición de la empresa',
    clasificacion: 'Concepto (clasificación)', monto_minimo: 'Monto mínimo',
};
export const NOMBRE_OPERADOR = { es: 'es', no_es: 'no es', en: 'es uno de', no_en: 'no es ninguno de' };
export const ROTULO_VALOR = {
    direccion: { practicada: 'La practica la empresa', sufrida: 'Recibida (se la practicaron a la empresa)' },
    tipo_documento: { factura: 'Factura', nota_debito: 'Nota de débito', nota_credito: 'Nota de crédito', pago: 'Pago' },
    tipo_operacion: { bienes: 'Compra de bienes', servicios: 'Servicios', ambos: 'Bienes y servicios' },
    sujeto: { PJD: 'Persona jurídica domiciliada', PJND: 'Persona jurídica no domiciliada', PNR: 'Persona natural residente', PNNR: 'Persona natural no residente' },
    tipo_contribuyente: { ordinario: 'Ordinario', especial: 'Especial', formal: 'Formal', agente_percepcion: 'Agente de percepción' },
    condicion_agente: { ...CONDICION_AGENTE },
};
export const rotuloValorPieza = (p, v) => ROTULO_VALOR[p]?.[String(v)] ?? sinRotulo(v);
export const NOMBRE_MONTO = {
    base_imponible: 'la base imponible', exento: 'lo exento', iva: 'el IVA de la factura', igtf: 'el IGTF', subtotal: 'el subtotal', total: 'el total',
    pago: 'el pago', pago_divisas: 'el pago en divisas', descuento: 'el descuento', flete: 'el flete', otros: 'otros cargos',
};
export const SOBRE_MINIMO = { base: 'la base', pago: 'el pago' };
export const TOPE_MAXIMO = { impuesto_causado: 'el impuesto causado', base: 'la base' };
const enMinuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const QUIEN = {
    tipo_documento: 'El documento', tipo_operacion: 'La operación', sujeto: 'El proveedor', tipo_contribuyente: 'El proveedor', condicion_agente: 'La empresa',
};
export function fraseCondicion(c) {
    if (c.pieza === 'direccion') {
        const vals = Array.isArray(c.valor) ? c.valor.map(String) : [String(c.valor)];
        const practica = vals.includes('practicada') && !vals.includes('sufrida');
        const recibe = vals.includes('sufrida') && !vals.includes('practicada');
        const niega = c.operador === 'no_es' || c.operador === 'no_en';
        if ((practica && !niega) || (recibe && niega))
            return 'La retención la practica la empresa (no la recibe)';
        if ((recibe && !niega) || (practica && niega))
            return 'La retención se la practicaron a la empresa (recibida)';
        return 'Vale para las practicadas y las recibidas';
    }
    if (c.pieza === 'clasificacion') {
        const v = (c.valor ?? {});
        const cods = v.codigos?.length ? `, códigos ${v.codigos.join(', ')}` : '';
        return `El concepto ${c.operador === 'no_es' ? 'no es' : 'es'} de la clasificación «${sinRotulo(v.clasificacion)}»${cods}`;
    }
    if (c.pieza === 'monto_minimo') {
        const v = (c.valor ?? {});
        const sobre = v.sobre ? SOBRE_MINIMO[String(v.sobre)] ?? NOMBRE_MONTO[v.sobre] ?? sinRotulo(v.sobre) : 'el monto';
        return `${conMayuscula(sobre)} ${c.operador === 'no_es' ? 'no llega a' : 'llega a'} ${String(v.monto ?? '')} ${rotuloUnidad(v.unidad)}`.trim();
    }
    const quien = QUIEN[c.pieza] ?? NOMBRE_PIEZA[c.pieza];
    const vals = (Array.isArray(c.valor) ? c.valor : [c.valor]).map((v) => enMinuscula(rotuloValorPieza(c.pieza, v)));
    if (c.operador === 'no_es' || c.operador === 'no_en')
        return `${quien} no es ${vals.join(' ni ')}`;
    return `${quien} es ${vals.join(' o ')}`;
}
export const PASO_LEGIBLE = {
    1: { nombre: 'Base', explica: 'Sobre qué monto de la factura se calcula.' },
    2: { nombre: 'Moneda', explica: 'Lleva los montos a bolívares con la tasa BCV de la fecha de la factura.' },
    3: { nombre: 'Mínimo', explica: 'Si la base no llega al mínimo, no se retiene.' },
    4: { nombre: 'Porcentaje o tarifa', explica: 'El porcentaje (fijo, de Parámetros, del concepto o por tramos) que se aplica a la base.' },
    5: { nombre: 'Sustraendo', explica: 'Lo que se resta al resultado (personas naturales residentes en el ISLR).' },
    6: { nombre: 'Cuánto se retiene', explica: 'Qué parte del impuesto se retiene (por ejemplo, 75 % o 100 % del IVA).' },
    7: { nombre: 'Topes', explica: 'Un mínimo o un máximo para lo retenido.' },
    8: { nombre: 'Redondeo', explica: 'Con cuántos decimales queda el monto.' },
};
export const NOMBRE_OPERACION = {
    componer_base: 'Sumar y restar montos de la factura', convertir_moneda: 'Convertir a bolívares', comparar_minimo: 'Comparar con un mínimo',
    pct_fijo: 'Porcentaje fijo', pct_parametro: 'Porcentaje de Parámetros', pct_clasificacion: 'Porcentaje del concepto', tramos: 'Tarifa por tramos',
    monto_fijo: 'Monto fijo', restar_sustraendo: 'Restar el sustraendo', retener_pct: 'Retener un porcentaje del impuesto',
    retener_todo: 'Retener todo el impuesto', topes: 'Topes', redondear: 'Redondear',
};
export const rotuloOperacion = (o) => de(NOMBRE_OPERACION, o);
export function conArticulo(nombre) {
    const t = nombre.trim();
    if (/^(alícuota|unidad|tasa)/i.test(t))
        return `la ${enMinuscula(t)}`;
    if (/^(aviso|factor|%|valor)/i.test(t))
        return `el ${enMinuscula(t)}`;
    return `el valor «${t}»`;
}
export function frasePaso(p, valorVigente) {
    if (!p)
        return '—, no aplica a este impuesto';
    const v = p.valores ?? {};
    const conValor = (clave) => {
        const n = valorVigente?.(String(clave));
        return `${conArticulo(rotuloParametro(clave))}${n != null ? ` (${n} %)` : ''}`;
    };
    const comps = (v.componentes ?? [])
        .map((c, i) => `${i === 0 ? (c.signo === '-' ? 'menos ' : '') : c.signo === '-' ? 'menos ' : 'más '}${NOMBRE_MONTO[c.campo] ?? sinRotulo(c.campo)}`).join(' ');
    const detalle = {
        componer_base: `${comps || 'la base imponible'}${v.porcion ? ` × ${v.porcion === 'clasificacion' ? 'la porción del concepto' : `${String(v.porcion)} %`}` : ''}`,
        convertir_moneda: 'a bolívares con la tasa BCV de la fecha de la factura',
        comparar_minimo: v.desde === 'clasificacion' ? 'el mínimo del concepto' : `${String(v.monto)} ${rotuloUnidad(v.unidad)}`,
        pct_fijo: `${String(v.pct)} %`, pct_parametro: conValor(v.parametro),
        pct_clasificacion: `el % del concepto de la clasificación «${sinRotulo(v.clasificacion)}»`,
        tramos: `la tarifa por tramos «${sinRotulo(v.tarifa)}»`,
        monto_fijo: `${String(v.monto)} ${rotuloUnidad(v.unidad)}`,
        restar_sustraendo: v.desde === 'clasificacion' ? 'el del concepto' : v.factor != null ? `factor ${String(v.factor)} × UT` : `${String(v.monto)} Bs`,
        retener_pct: v.pct != null
            ? `${String(v.pct)} % del impuesto`
            : `${conValor(v.parametro)}${v.supuestos ? `, o ${valorVigente?.(String(v.supuestos)) ?? 100} % si aplica un supuesto del art. 5` : ''}`,
        retener_todo: 'todo el impuesto',
        topes: [v.minimo != null ? `mínimo ${String(v.minimo)}` : '', v.maximo ? `máximo ${TOPE_MAXIMO[String(v.maximo)] ?? sinRotulo(v.maximo)}` : ''].filter(Boolean).join(' · ') || 'sin topes',
        redondear: `${String(v.decimales)} decimales`,
    };
    return `${PASO_LEGIBLE[p.paso]?.nombre ?? `Paso ${p.paso}`}: ${detalle[p.operacion] ?? rotuloOperacion(p.operacion)}`;
}
export const ESTADO_REGLA = {
    en_prueba: { nombre: 'En prueba', ayuda: 'Se puede editar y probar; todavía no calcula retenciones reales.' },
    vigente: { nombre: 'Vigente', ayuda: 'Calcula las retenciones desde su fecha. Para cambiarla, haz una versión nueva.' },
    retirada: { nombre: 'Retirada', ayuda: 'Ya no calcula desde la fecha en que se retiró; queda en el historial.' },
};
export const AYUDA_ACCION = {
    activar: 'Activar: la regla pasa a vigente y calcula las retenciones desde su fecha; la vigente anterior del mismo nombre cierra el día antes.',
    retirar: 'Retirar: la regla deja de calcular desde la fecha que indiques; queda en el historial.',
    nuevaVersion: 'Nueva versión: copia condiciones y pasos en una versión en prueba, desde una fecha, para cambiarla sin tocar la vigente.',
    probar: 'Probar: calcula una operación de ejemplo con esta regla y la compara con el cálculo de hoy. No guarda nada.',
};
const DATO_FOTO = {
    suma: 'Suma', porcion: 'Porción (%)', base: 'Base', tasa: 'Tasa', baseBs: 'Base en Bs', minimo: 'Mínimo', pct: '%',
    impuesto: 'Impuesto', sustraendoBs: 'Sustraendo en Bs', sustraendo: 'Sustraendo', monto: 'Monto', maximo: 'Máximo',
};
export const rotuloDatoFoto = (k) => de(DATO_FOTO, k);
export function detalleFoto(operacion, detalle) {
    if (operacion !== 'componer_base')
        return detalle.replace(/impuesto_causado/g, 'el impuesto causado');
    return detalle.replace(/([+-])([a-z_]+)/g, (_m, signo, campo, i) => {
        const nombre = NOMBRE_MONTO[campo] ?? sinRotulo(campo);
        return `${i === 0 ? (signo === '-' ? 'menos ' : '') : signo === '-' ? 'menos ' : 'más '}${nombre}`;
    }).replace(/^\s+/, '');
}
