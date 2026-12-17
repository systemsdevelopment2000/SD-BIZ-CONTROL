import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { tablaDisponible } from './disponibilidad.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { faltaEnClaveMinusculas, faltaEnCodigo, faltaEnFechaRango, leerOpcional, normalizarCodigo } from './parametrosNumeros.js';
const T_CLASIFICACIONES = 'retencion_clasificaciones';
const T_CODIGOS = 'retencion_clasificacion_codigos';
const T_VALORES = 'retencion_clasificacion_valores';
export const r4Disponible = () => tablaDisponible(T_CLASIFICACIONES);
export const SUJETOS_VALIDOS = ['PJD', 'PJND', 'PNR', 'PNNR'];
export const UNIDADES_MINIMO = ['UT', 'Bs', 'MMV'];
export const SUJETOS_GT = [
    { key: 'PJD', label: 'P. jurídica domiciliada' },
    { key: 'PJND', label: 'P. jurídica no domiciliada' },
    { key: 'PNR', label: 'P. natural residente' },
    { key: 'PNNR', label: 'P. natural no residente' },
    { key: null, label: 'Todos los sujetos' },
];
const texto = (v) => (v == null || String(v).trim() === '' ? null : String(v));
const num = (v) => (v == null || v === '' ? null : Number(v));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hoyIso = hoyVenezuela;
export function aClasificacion(r) {
    return {
        id: String(r.id), clave: texto(r.clave), nombre: String(r.nombre ?? ''), impuestoClave: texto(r.impuesto_clave),
        enteId: texto(r.ente_id), descripcion: texto(r.descripcion), fuente: texto(r.fuente), activo: r.activo !== false,
    };
}
export function aValorCodigo(r) {
    return {
        id: String(r.id), codigoId: String(r.codigo_id ?? ''), sujeto: texto(r.sujeto),
        pct: num(r.pct), basePct: num(r.base_pct) ?? 100, minimo: num(r.minimo), minimoUnidad: texto(r.minimo_unidad),
        sustraendoFactor: num(r.sustraendo_factor), tarifaId: texto(r.tarifa_id), desde: String(r.desde ?? ''), hasta: texto(r.hasta),
        fuente: texto(r.fuente), motivo: String(r.motivo ?? ''), nota: texto(r.nota), actualizadoPor: texto(r.actualizado_por),
    };
}
export function aCodigo(r) {
    const vs = r.retencion_clasificacion_valores ?? [];
    return {
        id: String(r.id), clasificacionId: String(r.clasificacion_id ?? ''), codigo: String(r.codigo ?? ''),
        descripcion: String(r.descripcion ?? ''), orden: Number(r.orden ?? 100) || 0, activo: r.activo !== false, nota: texto(r.nota),
        valores: vs.map(aValorCodigo).sort((a, b) => b.desde.localeCompare(a.desde)),
    };
}
export function valorVigenteCodigo(valores, sujeto, fecha = hoyIso()) {
    const vale = (v) => v.desde <= fecha && (!v.hasta || v.hasta >= fecha);
    const orden = (xs) => xs.sort((a, b) => b.desde.localeCompare(a.desde))[0] ?? null;
    return (sujeto ? orden(valores.filter((v) => v.sujeto === sujeto && vale(v))) : null)
        ?? orden(valores.filter((v) => v.sujeto == null && vale(v)));
}
const n2 = (v) => v.toLocaleString('es-VE', { maximumFractionDigits: 4 });
export function resumenValor(v) {
    if (!v)
        return '—';
    const partes = [v.tarifaId ? 'tarifa por tramos' : v.pct == null ? 'sin %' : `${n2(v.pct)} %`];
    if (v.basePct !== 100)
        partes.push(`base ${n2(v.basePct)} %`);
    if (v.minimo != null)
        partes.push(`mín. ${n2(v.minimo)} ${v.minimoUnidad ?? ''}`.trim());
    if (v.sustraendoFactor != null)
        partes.push(`sustraendo × ${n2(v.sustraendoFactor)}`);
    return partes.join(' · ');
}
export function faltaEnValorCodigo(v, desde, motivo) {
    if (v.sujeto != null && !SUJETOS_VALIDOS.includes(v.sujeto))
        return 'El sujeto es PJD, PJND, PNR, PNNR o todos.';
    if (v.minimoUnidad != null && !UNIDADES_MINIMO.includes(v.minimoUnidad))
        return 'La unidad del mínimo es UT, Bs o MMV.';
    if (v.pct != null && (!Number.isFinite(v.pct) || v.pct < 0 || v.pct > 100))
        return 'El % va de 0 a 100.';
    if (v.pct != null && v.tarifaId)
        return 'Un valor usa un % o una tarifa, no los dos.';
    if (!Number.isFinite(v.basePct) || v.basePct <= 0 || v.basePct > 100)
        return 'La porción de la base va de más de 0 a 100.';
    if ((v.minimo == null) !== (v.minimoUnidad == null))
        return 'El mínimo va con su unidad (UT, Bs o MMV).';
    if (v.minimo != null && v.minimo < 0)
        return 'El mínimo no puede ser negativo.';
    if (v.sustraendoFactor != null && v.sustraendoFactor < 0)
        return 'El factor del sustraendo no puede ser negativo.';
    if (!FECHA.test(desde))
        return 'Indica desde qué fecha vale.';
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «desde»');
    if (faltaDesde)
        return faltaDesde;
    if (!motivo.trim())
        return 'Indica el motivo: queda en el historial.';
    return null;
}
export function leerTablaPegada(crudo) {
    const lineas = crudo.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const filas = [];
    const errores = [];
    const vistos = new Set();
    lineas.forEach((linea, i) => {
        const cols = (linea.includes('\t') ? linea.split('\t') : linea.split(';')).map((c) => c.trim());
        const [crudoCodigo = '', descripcion = '', alic = '', min = ''] = cols;
        if (i === 0 && /c[oó]digo/i.test(crudoCodigo))
            return;
        const n = i + 1;
        const codigo = normalizarCodigo(crudoCodigo);
        if (!codigo) {
            errores.push(`Fila ${n}: falta el código.`);
            return;
        }
        const faltaCodigo = faltaEnCodigo(codigo);
        if (faltaCodigo) {
            errores.push(`Fila ${n} (${codigo}): ${faltaCodigo}`);
            return;
        }
        if (descripcion.length < 2) {
            errores.push(`Fila ${n} (${codigo}): falta la descripción.`);
            return;
        }
        const a = leerOpcional(alic, 'la alícuota');
        const m = leerOpcional(min, 'el mínimo');
        if ('error' in a) {
            errores.push(`Fila ${n} (${codigo}): ${a.error}`);
            return;
        }
        if ('error' in m) {
            errores.push(`Fila ${n} (${codigo}): ${m.error}`);
            return;
        }
        const alicuota = a.valor;
        const minimo = m.valor;
        if (alicuota != null && (alicuota < 0 || alicuota > 100)) {
            errores.push(`Fila ${n} (${codigo}): la alícuota no va de 0 a 100.`);
            return;
        }
        if (minimo != null && minimo < 0) {
            errores.push(`Fila ${n} (${codigo}): el mínimo no puede ser negativo.`);
            return;
        }
        if (vistos.has(codigo)) {
            errores.push(`Fila ${n}: el código ${codigo} está repetido.`);
            return;
        }
        vistos.add(codigo);
        filas.push({ codigo, descripcion, alicuota, minimo });
    });
    return { filas, errores };
}
export function planCarga(existentes, filas, fecha = hoyIso()) {
    const porCodigo = new Map(existentes.map((c) => [normalizarCodigo(c.codigo), c]));
    const plan = { nuevos: [], cambian: [], iguales: [] };
    for (const f of filas) {
        const c = porCodigo.get(normalizarCodigo(f.codigo));
        if (!c) {
            plan.nuevos.push(f);
            continue;
        }
        const v = valorVigenteCodigo(c.valores, null, fecha);
        const cambiaDescripcion = c.descripcion.trim() !== f.descripcion.trim();
        const cambiaValor = (f.alicuota != null && v?.pct !== f.alicuota) || (f.minimo != null && v?.minimo !== f.minimo);
        if (cambiaDescripcion || cambiaValor)
            plan.cambian.push({ fila: f, codigo: c, cambiaDescripcion, cambiaValor });
        else
            plan.iguales.push(f);
    }
    return plan;
}
export function valorDeFilaPegada(f, vigente, o) {
    const conAlicuota = f.alicuota != null;
    const conMinimo = f.minimo != null;
    const tarifaVigente = !conAlicuota && vigente?.tarifaId ? vigente.tarifaId : null;
    return {
        sujeto: null,
        pct: conAlicuota ? f.alicuota : tarifaVigente ? null : vigente?.pct ?? null,
        basePct: vigente?.basePct ?? 100,
        minimo: conMinimo ? f.minimo : vigente?.minimo ?? null,
        minimoUnidad: conMinimo ? o.minimoUnidad : vigente?.minimo != null ? vigente.minimoUnidad : null,
        sustraendoFactor: vigente?.sustraendoFactor ?? null,
        ...(tarifaVigente ? { tarifaId: tarifaVigente } : {}),
        fuente: o.fuente,
    };
}
export async function listClasificaciones() {
    const { data, error } = await supabase.from(T_CLASIFICACIONES).select('*').order('nombre');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer las clasificaciones.');
    return (data ?? []).map((r) => aClasificacion(r));
}
export async function listCodigos(clasificacionId) {
    const { data, error } = await supabase.from(T_CODIGOS).select(`*, ${T_VALORES}(*)`)
        .eq('clasificacion_id', clasificacionId).order('orden').order('codigo');
    if (error)
        throw errorRetencion(error, 'No se pudieron leer los códigos.');
    return (data ?? []).map((r) => aCodigo(r));
}
const sinTilde = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
export async function conceptosMunicipalesDeOrdenanza(municipio, fecha) {
    try {
        if (!(await r4Disponible()))
            return [];
        const todas = await listClasificaciones();
        const municipales = todas.filter((k) => k.activo && k.impuestoClave?.toUpperCase() === 'MUNICIPAL');
        if (!municipales.length)
            return [];
        const munNorm = sinTilde(municipio ?? '').trim();
        const filtradas = munNorm
            ? municipales.filter((k) => {
                const txt = sinTilde(`${k.nombre} ${k.descripcion ?? ''} ${k.enteId ?? ''}`);
                return txt.includes(munNorm);
            })
            : municipales;
        const elegir = filtradas.length ? filtradas : municipales;
        const listas = await Promise.all(elegir.map(async (k) => ({ k, cods: await listCodigos(k.id) })));
        const fRef = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : hoyIso();
        const out = [];
        const vistos = new Set();
        for (const { k, cods } of listas) {
            for (const cod of cods) {
                if (!cod.activo)
                    continue;
                const val = valorVigenteCodigo(cod.valores, null, fRef) ?? cod.valores[0] ?? null;
                if (!val || val.pct == null || val.pct < 0)
                    continue;
                const key = `${k.enteId ?? k.id}:${cod.codigo}`;
                if (vistos.has(key))
                    continue;
                vistos.add(key);
                out.push({
                    id: `ordenanza:${key}`,
                    tipo: 'municipal',
                    codigo: cod.codigo,
                    nombre: cod.descripcion,
                    sujeto: 'todos',
                    porcentaje: val.pct,
                    basePct: val.basePct ?? 100,
                    aplicaSustraendo: false,
                    baseMinimaUt: val.minimoUnidad === 'UT' ? (val.minimo ?? 0) : 0,
                    fundamento: val.fuente || k.fuente || k.nombre,
                    activo: true,
                    orden: out.length + 1,
                    esActividadOrdenanza: true,
                });
            }
        }
        return out.sort((a, b) => (a.codigo ?? '').localeCompare(b.codigo ?? '', 'es-VE', { numeric: true }));
    }
    catch {
        return [];
    }
}
export function fusionarConceptosConOrdenanza(base, ordenanza) {
    if (!ordenanza.length)
        return base;
    const noOrdenanza = base.filter((c) => !c.esActividadOrdenanza && !c.id.startsWith('ordenanza:'));
    const otrosTipos = noOrdenanza.filter((c) => c.tipo !== 'municipal');
    const munGenericos = noOrdenanza.filter((c) => c.tipo === 'municipal');
    return [...otrosTipos, ...ordenanza, ...munGenericos];
}
export function conceptoIdParaActividadProveedor(conceptos, tipo, actividades) {
    if (tipo !== 'municipal' || !actividades.length)
        return null;
    const ordenadas = [...actividades]
        .filter((a) => a.activa !== false)
        .sort((a, b) => Number(b.principal) - Number(a.principal));
    const mun = conceptos.filter((c) => c.tipo === 'municipal' && c.activo !== false);
    const ordenanza = mun.filter((c) => c.esActividadOrdenanza || c.id.startsWith('ordenanza:'));
    const buscarEn = ordenanza.length ? ordenanza : mun;
    for (const act of ordenadas) {
        for (const raw of [act.ordenanzaCodigo, act.ciiuCodigo]) {
            const cod = String(raw ?? '').trim().toUpperCase();
            if (!cod)
                continue;
            const hit = buscarEn.find((c) => (c.codigo ?? '').trim().toUpperCase() === cod);
            if (hit)
                return hit.id;
        }
    }
    return null;
}
export async function codigosDeEnte(enteId) {
    const { data: ks, error } = await supabase.from(T_CLASIFICACIONES).select('id').eq('ente_id', enteId).eq('activo', true);
    if (error)
        throw errorRetencion(error, 'No se pudo leer la clasificación del municipio.');
    const ids = (ks ?? []).map((k) => k.id);
    if (!ids.length)
        return [];
    const { data, error: e2 } = await supabase.from(T_CODIGOS).select(`*, ${T_VALORES}(*)`).in('clasificacion_id', ids).eq('activo', true).order('orden').order('codigo');
    if (e2)
        throw errorRetencion(e2, 'No se pudieron leer las actividades del municipio.');
    return (data ?? []).map((r) => aCodigo(r));
}
const exigir = (data, que) => {
    const id = data?.[0]?.id;
    if (!id)
        throw new Error(`No se guardó ${que}: sin permiso de escritura en Retenciones, o ya no existe.`);
    return id;
};
export function faltaEnClasificacion(k) {
    if (k.nombre.trim().length < 3)
        return 'El nombre necesita al menos 3 letras.';
    if (!k.impuestoClave && !k.enteId)
        return 'Una clasificación es de un impuesto, de un ente o de ambos.';
    if (k.clave)
        return faltaEnClaveMinusculas(k.clave);
    return null;
}
export function faltaEnCodigoNuevo(c) {
    return faltaEnCodigo(normalizarCodigo(c.codigo))
        ?? (c.descripcion.trim().length < 2 ? 'Indica la descripción (al menos 2 letras).' : null)
        ?? (c.orden != null && c.orden < 0 ? 'El orden no puede ser negativo.' : null);
}
export async function crearClasificacion(k) {
    const falta = faltaEnClasificacion(k);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_CLASIFICACIONES).insert({
        clave: k.clave || null, nombre: k.nombre.trim(), impuesto_clave: k.impuestoClave, ente_id: k.enteId,
        descripcion: k.descripcion?.trim() || null, fuente: k.fuente?.trim() || null,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear la clasificación.', { unico: 'Ya hay una clasificación con esa clave.' });
    return exigir(data, 'la clasificación');
}
export async function crearCodigo(clasificacionId, c) {
    const falta = faltaEnCodigoNuevo(c);
    if (falta)
        throw new Error(falta);
    const codigo = normalizarCodigo(c.codigo);
    const { data, error } = await supabase.from(T_CODIGOS).insert({
        clasificacion_id: clasificacionId, codigo, descripcion: c.descripcion.trim(), orden: c.orden ?? 100, nota: c.nota?.trim() || null,
    }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo crear el código.', { unico: `El código ${codigo} ya está en esta clasificación.` });
    return exigir(data, 'el código');
}
export async function editarCodigo(id, cambios) {
    const patch = {};
    if (cambios.descripcion !== undefined) {
        if (cambios.descripcion.trim().length < 2)
            throw new Error('Indica la descripción.');
        patch.descripcion = cambios.descripcion.trim();
    }
    if (cambios.orden !== undefined) {
        if (!Number.isInteger(cambios.orden) || cambios.orden < 0)
            throw new Error('El orden es un entero desde 0.');
        patch.orden = cambios.orden;
    }
    if (cambios.nota !== undefined)
        patch.nota = cambios.nota?.trim() || null;
    if (cambios.activo !== undefined)
        patch.activo = cambios.activo;
    const { data, error } = await supabase.from(T_CODIGOS).update(patch).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el código.');
    exigir(data, 'el código');
}
const filaValor = (v) => ({
    sujeto: v.sujeto, pct: v.pct, base_pct: v.basePct, minimo: v.minimo, minimo_unidad: v.minimo == null ? null : v.minimoUnidad,
    sustraendo_factor: v.sustraendoFactor, fuente: v.fuente?.trim() || null, nota: v.nota?.trim() || null,
    ...(v.tarifaId !== undefined ? { tarifa_id: v.tarifaId || null } : {}),
});
const TEXTOS_VALOR = {
    unico: 'Ya hay un valor de ese código y sujeto que empieza en esa fecha: elige otra fecha o corrige ese.',
    regla: 'Revisa el valor: % de 0 a 100, la porción de la base de más de 0 a 100 y el mínimo con su unidad.',
};
export async function nuevoValorCodigo(codigoId, v, desde, motivo) {
    const falta = faltaEnValorCodigo(v, desde, motivo);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(T_VALORES).insert({ codigo_id: codigoId, ...filaValor(v), desde, motivo: motivo.trim() }).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar el valor.', TEXTOS_VALOR);
    return exigir(data, 'el valor');
}
export async function corregirValorCodigo(id, v, motivo) {
    const falta = faltaEnValorCodigo(v, '2000-01-01', motivo);
    if (falta)
        throw new Error(falta);
    const { sujeto: _s, ...resto } = filaValor(v);
    void _s;
    const { data, error } = await supabase.from(T_VALORES).update({ ...resto, motivo: motivo.trim() }).eq('id', id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo corregir el valor.', TEXTOS_VALOR);
    exigir(data, 'el valor');
}
export async function cargarClasificador(clasificacionId, plan, o) {
    if (!FECHA.test(o.desde))
        throw new Error('Indica desde qué fecha valen las alícuotas.');
    if (!o.motivo.trim())
        throw new Error('Indica el motivo de la carga: queda en el historial.');
    const r = { creados: 0, actualizados: 0, valores: 0, fallas: [] };
    for (const f of plan.nuevos) {
        try {
            const id = await crearCodigo(clasificacionId, { codigo: f.codigo, descripcion: f.descripcion });
            r.creados += 1;
            if (f.alicuota != null || f.minimo != null) {
                await nuevoValorCodigo(id, valorDeFilaPegada(f, null, o), o.desde, o.motivo);
                r.valores += 1;
            }
        }
        catch (e) {
            r.fallas.push(`${f.codigo}: ${e instanceof Error ? e.message : 'error'}`);
        }
    }
    for (const c of plan.cambian) {
        try {
            if (c.cambiaDescripcion) {
                await editarCodigo(c.codigo.id, { descripcion: c.fila.descripcion, nota: o.motivo });
                r.actualizados += 1;
            }
            if (c.cambiaValor) {
                const vigente = valorVigenteCodigo(c.codigo.valores, null, o.desde);
                await nuevoValorCodigo(c.codigo.id, valorDeFilaPegada(c.fila, vigente, o), o.desde, o.motivo);
                r.valores += 1;
            }
        }
        catch (e) {
            r.fallas.push(`${c.fila.codigo}: ${e instanceof Error ? e.message : 'error'}`);
        }
    }
    return r;
}
