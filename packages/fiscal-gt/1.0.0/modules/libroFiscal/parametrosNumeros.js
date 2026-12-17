import { leerMonto, textoLeido } from './validarCarga.js';
export const noSeEntiende = (campo) => `No se entiende ${campo}: escribe 1.234,56 o 1234,56.`;
const vacio = (t) => String(t ?? '').trim() === '';
const sinPct = (t) => String(t ?? '').replace(/%/g, '');
export function leerOpcional(texto, campo) {
    if (vacio(sinPct(texto)))
        return { valor: null };
    const n = leerMonto(sinPct(texto));
    return n == null ? { error: noSeEntiende(campo) } : { valor: n };
}
export function leerObligatorio(texto, campo, siFalta) {
    if (vacio(sinPct(texto)))
        return { error: siFalta };
    const n = leerMonto(sinPct(texto));
    return n == null ? { error: noSeEntiende(campo) } : { valor: n };
}
export function leerConDefecto(texto, campo, porDefecto) {
    if (vacio(sinPct(texto)))
        return { valor: porDefecto };
    const n = leerMonto(sinPct(texto));
    return n == null ? { error: noSeEntiende(campo) } : { valor: n };
}
export function leerEntero(texto, campo, porDefecto) {
    const r = leerConDefecto(texto, campo, porDefecto);
    if ('error' in r)
        return r;
    return Number.isInteger(r.valor) ? r : { error: `${campo.charAt(0).toUpperCase()}${campo.slice(1)} va sin decimales.` };
}
export function pistaLeido(texto, decimales = 2) {
    if (!/[.,]/.test(String(texto ?? '')))
        return null;
    const t = textoLeido(sinPct(texto), decimales);
    return t ? `Se leyó ${t}` : null;
}
export function filasATramos(filas) {
    const tramos = [];
    for (const [i, f] of filas.entries()) {
        const n = i + 1;
        const desde = leerObligatorio(f.desde, `«Más de» del tramo ${n}`, `Indica «Más de» del tramo ${n}.`);
        if ('error' in desde)
            return desde;
        const hasta = leerOpcional(f.hasta, `«Hasta» del tramo ${n}`);
        if ('error' in hasta)
            return hasta;
        const pct = leerObligatorio(f.pct, `el % del tramo ${n}`, `Indica el % del tramo ${n}.`);
        if ('error' in pct)
            return pct;
        const sustraendo = leerConDefecto(f.sustraendo, `el sustraendo del tramo ${n}`, 0);
        if ('error' in sustraendo)
            return sustraendo;
        tramos.push({ id: f.id, desdeMonto: desde.valor, hastaMonto: hasta.valor, pct: pct.valor, sustraendo: sustraendo.valor });
    }
    return { valor: tramos };
}
export function leerValorCodigo(t, conTarifa) {
    const pct = conTarifa ? { valor: null } : leerOpcional(t.pct, 'el %');
    if ('error' in pct)
        return pct;
    const basePct = leerObligatorio(t.basePct, 'la porción de la base', 'Indica la porción de la base (%).');
    if ('error' in basePct)
        return basePct;
    const minimo = leerOpcional(t.minimo, 'el mínimo');
    if ('error' in minimo)
        return minimo;
    const sustraendo = leerOpcional(t.sustraendo, 'el factor del sustraendo');
    if ('error' in sustraendo)
        return sustraendo;
    return { valor: { pct: pct.valor, basePct: basePct.valor, minimo: minimo.valor, sustraendoFactor: sustraendo.valor } };
}
export function entradaDePrueba(e, t) {
    const tasa = e.moneda === 'Bs' ? { valor: null } : leerOpcional(t.tasa, 'la tasa');
    if ('error' in tasa)
        return tasa;
    if (e.moneda !== 'Bs' && tasa.valor != null && tasa.valor <= 0) {
        return { error: 'La tasa tiene que ser mayor a cero.' };
    }
    const pago = leerConDefecto(t.pago, 'el pago', 0);
    if ('error' in pago)
        return pago;
    if (pago.valor < 0)
        return { error: 'El pago no puede ser negativo.' };
    const base = leerConDefecto(t.base, 'la base imponible', 0);
    if ('error' in base)
        return base;
    if (base.valor < 0)
        return { error: 'La base imponible no puede ser negativa.' };
    const iva = leerConDefecto(t.iva, 'el IVA', 0);
    if ('error' in iva)
        return iva;
    if (iva.valor < 0)
        return { error: 'El IVA no puede ser negativo.' };
    return { valor: { ...e, tasa: tasa.valor || null, pago: pago.valor, baseImponible: base.valor, iva: iva.valor } };
}
export function leerSupuestoNumeros(pct, orden) {
    const p = leerObligatorio(pct, 'el %', 'Indica el %.');
    if ('error' in p)
        return p;
    const o = leerEntero(orden, 'la posición en la lista', 10);
    if ('error' in o)
        return o;
    return { valor: { pct: p.valor, orden: o.valor } };
}
export function leerPrioridad(texto) {
    const r = leerEntero(texto, 'la prioridad', 100);
    if ('error' in r)
        return r;
    return r.valor < 0 ? { error: 'La prioridad no puede ser negativa.' } : r;
}
export const ENTEROS_IMPUESTO = {
    orden: { campo: 'la posición en la lista', porDefecto: 0 },
    serieInicial: { campo: 'el primer número de la serie', porDefecto: 1 },
    plazoEntregaDias: { campo: 'el plazo de entrega', porDefecto: 2 },
};
export function faltaEnEnteros(x) {
    for (const k of Object.keys(ENTEROS_IMPUESTO)) {
        const v = x[k];
        if (v !== undefined && !Number.isFinite(v))
            return noSeEntiende(ENTEROS_IMPUESTO[k].campo);
    }
    return null;
}
const mayuscula = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
export function faltaPct(n, campo) {
    if (n == null)
        return null;
    return Number.isFinite(n) && n >= 0 && n <= 100 ? null : `${mayuscula(campo)} va de 0 a 100.`;
}
export function faltaNoNegativo(n, campo) {
    if (n == null)
        return null;
    return Number.isFinite(n) && n >= 0 ? null : `${mayuscula(campo)} no puede ser negativo.`;
}
export function faltaPositivo(n, campo) {
    if (n == null)
        return null;
    return Number.isFinite(n) && n > 0 ? null : `${mayuscula(campo)} tiene que ser mayor que 0.`;
}
export const FECHA_MINIMA = '2000-01-01';
export const FECHA_MAXIMA = '2100-12-31';
export function faltaEnFechaRango(fecha, campo) {
    const f = String(fecha ?? '').trim();
    if (!f)
        return null;
    const [y, m, d] = f.split('-').map(Number);
    const real = /^\d{4}-\d{2}-\d{2}$/.test(f) && new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) === f;
    if (!real)
        return `${mayuscula(campo)} no es una fecha válida.`;
    if (f < FECHA_MINIMA || f > FECHA_MAXIMA)
        return `${mayuscula(campo)} tiene que estar entre el 01/01/2000 y el 31/12/2100.`;
    return null;
}
const sinAcentos = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '');
export const normalizarClave = (t) => sinAcentos(String(t ?? '').trim()).toLowerCase().replace(/[\s-]+/g, '_');
export const normalizarClaveImpuesto = (t) => sinAcentos(String(t ?? '').trim()).toUpperCase().replace(/[\s-]+/g, '_');
export const normalizarCodigoSupuesto = (t) => sinAcentos(String(t ?? '').trim()).replace(/[\s-]+/g, '_');
export const normalizarCodigo = (t) => String(t ?? '').trim().toUpperCase();
const sobrantes = (clave, permitido) => [...new Set([...clave].filter((c) => !permitido.test(c)))].map((c) => `«${c}»`).join(', ');
export function pistaClave(escrito, normalizada) {
    if (!String(escrito ?? '').trim() || escrito === normalizada)
        return null;
    return `Se guardará como: ${normalizada}`;
}
export function faltaEnClaveMinusculas(clave, campo = 'la clave') {
    if (!clave)
        return `Indica ${campo}.`;
    const sobra = sobrantes(clave, /[a-z0-9_]/);
    if (sobra)
        return `${mayuscula(campo)} va en minúsculas, sin espacios (letras sin acento, números y _); sobra ${sobra}.`;
    if (!/^[a-z]/.test(clave))
        return `${mayuscula(campo)} empieza con una letra.`;
    if (clave.length < 2 || clave.length > 41)
        return `${mayuscula(campo)} lleva de 2 a 41 caracteres.`;
    return null;
}
export function faltaEnCodigo(codigo, campo = 'el código') {
    if (!codigo)
        return `Indica ${campo}.`;
    if (/[\r\n]/.test(codigo))
        return `${mayuscula(campo)} va en una sola línea.`;
    if (codigo.length > 30)
        return `${mayuscula(campo)} lleva hasta 30 caracteres.`;
    return null;
}
