import { supabase } from './../../../../../src/services/gtAdapter.js';
import { tablaDisponible } from './disponibilidad.js';
import { errorRetencion } from './erroresRetencion.js';
const T_HISTORIAL = 'retencion_historial';
export function historialDisponible() {
    return tablaDisponible(T_HISTORIAL);
}
export const LABEL_CATEGORIA = {
    retenciones: 'Retenciones',
    impuestos: 'Impuestos',
    parametros: 'Parámetros (valores)',
    regimen: 'Régimen (quién retiene)',
    buzon: 'Buzón de facturas',
    empresas: 'Empresas',
    reglas: 'Reglas',
    clasificaciones: 'Clasificaciones',
    tarifas: 'Tarifas',
    supuestos: 'Supuestos del IVA',
    formatos: 'Formatos de comprobante',
    periodos: 'Períodos',
    otros: 'Otros',
};
const TABLA_A_CATEGORIA = {
    retenciones: 'retenciones',
    retencion_documentos: 'retenciones',
    retencion_numeros: 'retenciones',
    retencion_impuestos: 'impuestos',
    retencion_impuesto_versiones: 'impuestos',
    retencion_parametros: 'parametros',
    retencion_parametro_claves: 'parametros',
    retencion_agente_condiciones: 'regimen',
    retencion_facturas_externas: 'buzon',
    retencion_empresas_receptoras: 'empresas',
    retencion_reglas: 'reglas',
    retencion_regla_pasos: 'reglas',
    retencion_regla_condiciones: 'reglas',
    retencion_clasificaciones: 'clasificaciones',
    retencion_clasificacion_codigos: 'clasificaciones',
    retencion_clasificacion_valores: 'clasificaciones',
    retencion_tarifas: 'tarifas',
    retencion_supuestos: 'supuestos',
    retencion_formatos: 'formatos',
    retencion_periodos: 'periodos',
};
export function tablasDeCategoria(categoria) {
    return Object.entries(TABLA_A_CATEGORIA)
        .filter(([, cat]) => cat === categoria)
        .map(([tabla]) => tabla);
}
export function categoriaDeTabla(tabla) {
    return TABLA_A_CATEGORIA[tabla] ?? 'otros';
}
export function accionDeFila(antes, despues) {
    const hayAntes = antes != null;
    const hayDespues = despues != null;
    if (!hayAntes && hayDespues)
        return 'alta';
    if (hayAntes && !hayDespues)
        return 'baja';
    return 'cambio';
}
export function diffHistorial(antes, despues) {
    const a = antes ?? {};
    const d = despues ?? {};
    const campos = Array.from(new Set([...Object.keys(a), ...Object.keys(d)])).sort();
    const igual = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);
    return campos
        .filter((c) => !igual(a[c], d[c]))
        .map((c) => ({ campo: c, antes: a[c] ?? null, despues: d[c] ?? null }));
}
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const texto = (v) => (v == null || v === '' ? null : String(v));
function mapearFila(r) {
    const tabla = String(r.tabla ?? '');
    const categoria = categoriaDeTabla(tabla);
    const antes = obj(r.antes);
    const despues = obj(r.despues);
    return {
        id: Number(r.id),
        tabla,
        clave: texto(r.clave),
        categoria,
        categoriaLabel: LABEL_CATEGORIA[categoria],
        accion: accionDeFila(antes, despues),
        antes,
        despues,
        motivo: texto(r.motivo),
        actor: texto(r.actor),
        at: String(r.at ?? ''),
    };
}
export function resumenCambioHistorial(fila) {
    const ref = fila.accion === 'baja' ? fila.antes : (fila.despues ?? fila.antes);
    if (fila.tabla === 'retencion_facturas_externas' && ref) {
        const prov = texto(ref.proveedor_nombre) ?? 'Proveedor';
        const nro = texto(ref.factura_numero);
        const mon = texto(ref.moneda) ?? 'Bs';
        const montoNum = ref.monto_total != null ? Number(ref.monto_total) : null;
        const montoTxt = montoNum != null && Number.isFinite(montoNum)
            ? `${mon} ${montoNum.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : null;
        const partes = [prov, nro ? `Fact. ${nro}` : 'Sin N°', montoTxt].filter(Boolean);
        if (fila.accion === 'cambio') {
            const cambios = diffHistorial(fila.antes, fila.despues).map((c) => c.campo);
            const detalle = cambios.length
                ? ` · editó: ${cambios.slice(0, 3).join(', ')}${cambios.length > 3 ? `, +${cambios.length - 3}` : ''}`
                : '';
            return `${partes.join(' · ')}${detalle}`;
        }
        return partes.join(' · ');
    }
    if (fila.motivo)
        return fila.motivo;
    if (fila.accion === 'cambio') {
        const cambios = diffHistorial(fila.antes, fila.despues);
        if (cambios.length) {
            return `${cambios.slice(0, 3).map((c) => c.campo).join(', ')}${cambios.length > 3 ? `, +${cambios.length - 3}` : ''}`;
        }
    }
    return '—';
}
export async function listHistorial(filtro = {}) {
    let q = supabase.from(T_HISTORIAL).select('*').order('at', { ascending: false });
    if (filtro.tablas?.length)
        q = q.in('tabla', filtro.tablas);
    if (filtro.desde)
        q = q.gte('at', `${filtro.desde}T00:00:00-04:00`);
    if (filtro.hasta)
        q = q.lte('at', `${filtro.hasta}T23:59:59.999-04:00`);
    q = q.limit(filtro.limite ?? 1000);
    const { data, error } = await q;
    if (error)
        throw errorRetencion(error, 'No se pudo leer el log de auditoría.');
    return (data ?? []).map((r) => mapearFila(r));
}
export function celdaCsvSegura(valor) {
    const s = String(valor ?? '');
    const seguro = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${seguro.replace(/"/g, '""')}"`;
}
export function resumenHistorial(filas) {
    let altas = 0, cambios = 0, bajas = 0;
    for (const f of filas) {
        if (f.accion === 'alta')
            altas += 1;
        else if (f.accion === 'baja')
            bajas += 1;
        else
            cambios += 1;
    }
    return { total: filas.length, altas, cambios, bajas };
}
