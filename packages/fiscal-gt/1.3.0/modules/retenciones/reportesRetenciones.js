import { norm } from './../../shared/lib/texto.js';
import { TIPOS_IMPUESTO, enBolivares, labelDireccion, labelEstadoRetencion, } from './../libroFiscal/retencionesCalculo.js';
import { rotuloImpuesto } from './../libroFiscal/rotulos.js';
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const iso = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const fechaUtc = (s) => new Date(`${s.slice(0, 10)}T00:00:00Z`);
const finDeMes = (y, m) => new Date(Date.UTC(y, m + 1, 0));
const sumarDias = (d, n) => new Date(d.getTime() + n * 86400000);
function semanaDe(dia) {
    const d = fechaUtc(dia);
    const lunes = sumarDias(d, -((d.getUTCDay() + 6) % 7));
    return { desde: iso(lunes), hasta: iso(sumarDias(lunes, 6)) };
}
function quincenaDe(dia) {
    const d = fechaUtc(dia);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    return d.getUTCDate() <= 15
        ? { desde: iso(new Date(Date.UTC(y, m, 1))), hasta: iso(new Date(Date.UTC(y, m, 15))) }
        : { desde: iso(new Date(Date.UTC(y, m, 16))), hasta: iso(finDeMes(y, m)) };
}
function mesDe(y, m) {
    return { desde: iso(new Date(Date.UTC(y, m, 1))), hasta: iso(finDeMes(y, m)) };
}
const anioDe = (y) => ({ desde: `${y}-01-01`, hasta: `${y}-12-31` });
export function rangoDePeriodo(p, hoy, e = {}) {
    const d = fechaUtc(hoy);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    switch (p) {
        case 'semana_actual': return semanaDe(hoy);
        case 'semana_anterior': return semanaDe(iso(sumarDias(d, -7)));
        case 'quincena_actual': return quincenaDe(hoy);
        case 'quincena_anterior': return quincenaDe(iso(sumarDias(fechaUtc(quincenaDe(hoy).desde), -1)));
        case 'mes_actual': return mesDe(y, m);
        case 'mes_anterior': return mesDe(m === 0 ? y - 1 : y, m === 0 ? 11 : m - 1);
        case 'anio_actual': return anioDe(y);
        case 'anio_anterior': return anioDe(y - 1);
        case 'semana': return e.dia && /^\d{4}-\d{2}-\d{2}$/.test(e.dia) ? semanaDe(e.dia) : null;
        case 'quincena': return e.dia && /^\d{4}-\d{2}-\d{2}$/.test(e.dia) ? quincenaDe(e.dia) : null;
        case 'mes': {
            const mm = /^(\d{4})-(\d{2})$/.exec(e.mes ?? '');
            return mm ? mesDe(Number(mm[1]), Number(mm[2]) - 1) : null;
        }
        case 'anio': return /^\d{4}$/.test(e.anio ?? '') ? anioDe(Number(e.anio)) : null;
        case 'rango':
            if (!e.desde || !e.hasta || !/^\d{4}-\d{2}-\d{2}$/.test(e.desde) || !/^\d{4}-\d{2}-\d{2}$/.test(e.hasta))
                return null;
            return e.desde <= e.hasta ? { desde: e.desde, hasta: e.hasta } : { desde: e.hasta, hasta: e.desde };
        default: return null;
    }
}
export const IMPUESTOS_REPORTE = [
    { key: 'iva', label: 'IVA', tipo: 'iva' },
    { key: 'islr', label: 'ISLR', tipo: 'islr' },
    { key: 'isae', label: 'ISAE', tipo: 'municipal' },
    { key: 'estadal', label: 'Estadal', tipo: 'regional' },
    { key: 'igtf', label: 'IGTF', tipo: 'igtf' },
];
export function impuestosReporteActivos(activos) {
    return activos ? IMPUESTOS_REPORTE.filter((i) => activos.has(i.tipo)) : IMPUESTOS_REPORTE;
}
export function fechaDe(r, base) {
    return (base === 'registro' ? r.createdAt : (r.facturaFecha ?? r.createdAt) ?? '').slice(0, 10);
}
export function retenidoBs(r) {
    if (r.montoBs != null)
        return r2(r.montoBs);
    if (String(r.moneda).toUpperCase() === 'BS')
        return r2(r.montoRetenido);
    return r.tasa && r.tasa > 0 ? enBolivares(r.montoRetenido, r.moneda, r.tasa) : null;
}
export function filtrarReporte(filas, f, rango) {
    const tipos = new Set(IMPUESTOS_REPORTE.filter((i) => f.impuestos[i.key]).map((i) => i.tipo));
    const q = norm(f.proveedor.trim());
    const qRif = f.proveedor.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return filas.filter((r) => {
        if (!tipos.has(r.tipo))
            return false;
        if (f.direccion && r.direccion !== f.direccion)
            return false;
        if (f.estado === '' && r.anulada)
            return false;
        if (f.estado === 'ok' && (r.anulada || r.estado !== 'registrada'))
            return false;
        if (f.estado === 'declarada' && (r.anulada || r.estado !== 'declarada'))
            return false;
        if (f.estado === 'anulada' && !r.anulada)
            return false;
        if (f.moneda && (f.moneda === 'Bs') !== (String(r.moneda).toUpperCase() === 'BS'))
            return false;
        if (q) {
            const enNombre = norm(r.contraparteNombre).includes(q);
            const enRif = qRif.length > 0 && String(r.contraparteRif ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').includes(qRif);
            if (!enNombre && !enRif)
                return false;
        }
        const fecha = fechaDe(r, f.fechaBase);
        return fecha >= rango.desde && fecha <= rango.hasta;
    });
}
function compararComprobante(na, nb) {
    const ma = /^(\d{4})\d{2}(\d{8})$/.exec(na);
    const mb = /^(\d{4})\d{2}(\d{8})$/.exec(nb);
    if (ma && mb) {
        return ma[1].localeCompare(mb[1]) || (Number(ma[2]) - Number(mb[2])) || na.localeCompare(nb);
    }
    return na.localeCompare(nb, 'es', { numeric: true });
}
export function ordenarReporte(filas, orden, base) {
    const xs = [...filas];
    if (orden === 'comprobante' || orden === 'comprobante_desc') {
        xs.sort((a, b) => {
            const na = a.numeroComprobante?.trim() || '';
            const nb = b.numeroComprobante?.trim() || '';
            if (!na || !nb)
                return Number(!na) - Number(!nb);
            return compararComprobante(na, nb) * (orden === 'comprobante_desc' ? -1 : 1)
                || fechaDe(a, base).localeCompare(fechaDe(b, base)) || a.id.localeCompare(b.id);
        });
    }
    else if (orden === 'proveedor') {
        xs.sort((a, b) => (a.contraparteNombre ?? '').localeCompare(b.contraparteNombre ?? '', 'es') || fechaDe(a, base).localeCompare(fechaDe(b, base)));
    }
    else if (orden === 'retenido') {
        xs.sort((a, b) => (retenidoBs(b) ?? 0) - (retenidoBs(a) ?? 0));
    }
    else {
        xs.sort((a, b) => fechaDe(a, base).localeCompare(fechaDe(b, base)) || compararComprobante(a.numeroComprobante?.trim() || '', b.numeroComprobante?.trim() || ''));
    }
    return xs;
}
export function totalesReporte(filas) {
    const porMoneda = new Map();
    let bs = 0;
    let sinTasa = 0;
    for (const r of filas) {
        if (r.anulada)
            continue;
        const factor = r.tipoDocumento === 'nota_credito' ? -1 : 1;
        const b = retenidoBs(r);
        if (b == null)
            sinTasa += 1;
        else
            bs += b * factor;
        const t = porMoneda.get(r.moneda) ?? { moneda: r.moneda, registros: 0, base: 0, retenido: 0 };
        t.registros += 1;
        t.base = r2(t.base + r.baseImponible * factor);
        t.retenido = r2(t.retenido + r.montoRetenido * factor);
        porMoneda.set(r.moneda, t);
    }
    return { retenidoBs: r2(bs), sinTasa, porMoneda: [...porMoneda.values()].sort((a, b) => a.moneda.localeCompare(b.moneda)) };
}
const corto = (t) => TIPOS_IMPUESTO.find((x) => x.key === t)?.corto ?? rotuloImpuesto(t);
const fechaVe = (s) => { const [y, m, d] = s.slice(0, 10).split('-'); return y && m && d ? `${d}/${m}/${y}` : ''; };
const estadoDe = (r) => (r.anulada ? 'Anulada' : labelEstadoRetencion(r.estado));
export const COLUMNAS_REPORTE = [
    { id: 'comprobante', label: 'N° comprobante', valor: (r) => r.numeroComprobante },
    { id: 'fecha', label: 'Fecha', valor: (r, b) => fechaVe(fechaDe(r, b)) },
    { id: 'periodo', label: 'Período', valor: (r) => r.periodo },
    { id: 'tipo', label: 'Impuesto', valor: (r) => corto(r.tipo) },
    { id: 'direccion', label: 'Dirección', valor: (r) => labelDireccion(r.direccion) },
    { id: 'nombre', label: 'Proveedor', valor: (r) => r.contraparteNombre },
    { id: 'rif', label: 'RIF', valor: (r) => r.contraparteRif },
    { id: 'factura', label: 'N° factura', valor: (r) => r.facturaNumero },
    { id: 'control', label: 'N° control', valor: (r) => r.facturaControl },
    { id: 'moneda', label: 'Moneda', valor: (r) => r.moneda },
    { id: 'base', label: 'Base imponible', numerica: true, valor: (r) => r.anulada ? 0 : r2(r.baseImponible * (r.tipoDocumento === 'nota_credito' ? -1 : 1)) },
    { id: 'pct', label: '% retención', numerica: true, valor: (r) => r.porcentaje },
    { id: 'retenido', label: 'Monto retenido', numerica: true, valor: (r) => r.anulada ? 0 : r2(r.montoRetenido * (r.tipoDocumento === 'nota_credito' ? -1 : 1)) },
    { id: 'retenido_bs', label: 'Retenido (Bs)', numerica: true, valor: (r) => { if (r.anulada)
            return 0; const b = retenidoBs(r); return b == null ? null : r2(b * (r.tipoDocumento === 'nota_credito' ? -1 : 1)); } },
    { id: 'estado', label: 'Estado', valor: (r) => estadoDe(r) },
];
export const COLUMNAS_POR_DEFECTO = ['comprobante', 'fecha', 'tipo', 'nombre', 'rif', 'factura', 'moneda', 'base', 'pct', 'retenido', 'retenido_bs', 'estado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function corteDe(r, modo, base) {
    const f = fechaDe(r, base);
    switch (modo) {
        case 'proveedor': {
            const clave = String(r.contraparteRif ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '') || norm(r.contraparteNombre) || '—';
            return { clave, etiqueta: `${r.contraparteNombre ?? 'Sin nombre'}${r.contraparteRif ? ` · ${r.contraparteRif}` : ''}` };
        }
        case 'periodo': return { clave: r.periodo, etiqueta: etiquetaPeriodo(r.periodo) };
        case 'tipo': return { clave: r.tipo, etiqueta: corto(r.tipo) };
        case 'semana': {
            const s = f ? semanaDe(f) : null;
            return { clave: s?.desde ?? '', etiqueta: s ? `Semana del ${fechaVe(s.desde)} al ${fechaVe(s.hasta)}` : 'Sin fecha' };
        }
        case 'quincena': {
            const q = f ? quincenaDe(f) : null;
            return { clave: q?.desde ?? '', etiqueta: q ? `Quincena del ${fechaVe(q.desde)} al ${fechaVe(q.hasta)}` : 'Sin fecha' };
        }
        case 'mes': return { clave: f.slice(0, 7), etiqueta: f ? etiquetaPeriodo(f.slice(0, 4) + f.slice(5, 7)) : 'Sin fecha' };
        case 'anio': return { clave: f.slice(0, 4), etiqueta: f.slice(0, 4) || 'Sin fecha' };
        default: return { clave: '', etiqueta: '' };
    }
}
export function etiquetaPeriodo(p) {
    const m = /^(\d{4})(\d{2})$/.exec(p ?? '');
    return m ? `${MESES[Number(m[2]) - 1] ?? m[2]} ${m[1]}` : (p || 'Sin período');
}
export function tablaDetalle(filas, columnas, agrupar, base) {
    const cols = COLUMNAS_REPORTE.filter((c) => columnas.includes(c.id));
    if (!cols.length)
        throw new Error('Elige al menos una columna del detalle.');
    const encabezados = cols.map((c) => c.label);
    const numeros = cols.flatMap((c, i) => (c.numerica ? [i] : []));
    const out = [];
    const totales = [];
    const iBs = cols.findIndex((c) => c.id === 'retenido_bs');
    const fila = (r) => cols.map((c) => c.valor(r, base));
    const filaTotal = (rotulo, xs) => {
        const t = totalesReporte(xs);
        const f = cols.map(() => null);
        f[0] = rotulo;
        if (iBs >= 0)
            f[iBs] = t.retenidoBs;
        else
            f[cols.length - 1] = `Bs ${formatoMonto(t.retenidoBs)}`;
        totales.push(out.length);
        out.push(f);
    };
    if (agrupar === 'ninguno') {
        filas.forEach((r) => out.push(fila(r)));
    }
    else {
        const grupos = new Map();
        for (const r of filas) {
            const { clave, etiqueta } = corteDe(r, agrupar, base);
            const g = grupos.get(clave);
            if (g)
                g.xs.push(r);
            else
                grupos.set(clave, { etiqueta, xs: [r] });
        }
        for (const g of grupos.values()) {
            g.xs.forEach((r) => out.push(fila(r)));
            filaTotal(`Subtotal · ${g.etiqueta}`, g.xs);
        }
    }
    if (filas.length)
        filaTotal('Total', filas);
    return { encabezados, filas: out, numeros, totales };
}
export function tablaCruzada(filas) {
    const periodos = new Set();
    const provs = new Map();
    const totalPorPeriodo = {};
    let total = 0;
    for (const r of filas) {
        if (r.anulada)
            continue;
        const bs = (retenidoBs(r) ?? 0) * (r.tipoDocumento === 'nota_credito' ? -1 : 1);
        const per = r.periodo || 'Sin período';
        periodos.add(per);
        const { clave } = corteDe(r, 'proveedor', 'factura');
        const p = provs.get(clave) ?? { clave, nombre: r.contraparteNombre ?? 'Sin nombre', rif: r.contraparteRif, porPeriodo: {}, total: 0 };
        p.porPeriodo[per] = r2((p.porPeriodo[per] ?? 0) + bs);
        p.total = r2(p.total + bs);
        provs.set(clave, p);
        totalPorPeriodo[per] = r2((totalPorPeriodo[per] ?? 0) + bs);
        total = r2(total + bs);
    }
    return {
        periodos: [...periodos].sort(),
        proveedores: [...provs.values()].sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es')),
        totalPorPeriodo,
        total,
    };
}
export function tablaDeCruzada(c) {
    const encabezados = ['Proveedor', 'RIF', ...c.periodos.map(etiquetaPeriodo), 'Total (Bs)'];
    const filas = c.proveedores.map((p) => [p.nombre, p.rif, ...c.periodos.map((per) => p.porPeriodo[per] ?? 0), p.total]);
    const totales = [];
    if (c.proveedores.length) {
        totales.push(filas.length);
        filas.push(['Total (Bs)', null, ...c.periodos.map((per) => c.totalPorPeriodo[per] ?? 0), c.total]);
    }
    const numeros = [...c.periodos.map((_, i) => i + 2), c.periodos.length + 2];
    return { encabezados, filas, numeros, totales };
}
export function formatoMonto(n) {
    return Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function numeroCsv(n) {
    return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',');
}
function celdaCsv(v, numerica) {
    if (v == null)
        return '';
    const s = typeof v === 'number' && numerica ? numeroCsv(v) : String(v);
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function armarCsv(t) {
    const lineas = [t.encabezados.map((h) => celdaCsv(h, false)).join(';')];
    for (const f of t.filas)
        lineas.push(f.map((v, i) => celdaCsv(v, t.numeros.includes(i))).join(';'));
    return `${lineas.join('\r\n')}\r\n`;
}
const clavePlantillas = (usuario) => `gt.retenciones.reportes.plantillas:${usuario.toLowerCase()}`;
function almacenLocal() {
    try {
        return globalThis.localStorage ?? null;
    }
    catch {
        return null;
    }
}
export function leerPlantillas(usuario, almacen = almacenLocal()) {
    try {
        const raw = almacen?.getItem(clavePlantillas(usuario));
        const xs = raw ? JSON.parse(raw) : [];
        return Array.isArray(xs) ? xs.filter((x) => x && typeof x.id === 'string' && typeof x.nombre === 'string') : [];
    }
    catch {
        return [];
    }
}
export function guardarPlantilla(usuario, p, almacen = almacenLocal()) {
    const nombre = p.nombre.trim();
    if (!nombre)
        throw new Error('Indica un nombre para la plantilla.');
    const previas = leerPlantillas(usuario, almacen);
    const misma = previas.find((x) => norm(x.nombre) === norm(nombre));
    const nueva = { ...p, nombre, id: misma?.id ?? `pl-${Date.now().toString(36)}`, creada: new Date().toISOString() };
    const lista = misma ? previas.map((x) => (x.id === misma.id ? nueva : x)) : [...previas, nueva];
    try {
        if (!almacen)
            throw new Error('sin almacenamiento');
        almacen.setItem(clavePlantillas(usuario), JSON.stringify(lista));
    }
    catch {
        throw new Error('El navegador no deja guardar la plantilla (almacenamiento bloqueado o lleno).');
    }
    return lista;
}
export function borrarPlantilla(usuario, id, almacen = almacenLocal()) {
    const lista = leerPlantillas(usuario, almacen).filter((x) => x.id !== id);
    try {
        almacen?.setItem(clavePlantillas(usuario), JSON.stringify(lista));
    }
    catch { }
    return lista;
}
