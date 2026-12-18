import { date } from './../../shared/lib/format.js';
import { r2 } from './nominaCalculo.js';
import { letraQueEntra } from './exportarPersonal.js';
export { letraQueEntra };
const txt = (v) => (v ?? '').trim();
const n = (v) => Number(v) || 0;
const dia = (iso) => (iso ? date(iso) : '');
export const EMPRESA_LABEL = { GT: 'SD', MTO: 'SD' };
export function bonoNeto(f) {
    return r2(n(f.bono_quincena_usd) + n(f.asignaciones) - n(f.deduc_prestamos) - n(f.deduc_anticipos));
}
export function fechasPeriodo(p) {
    const d = dia(p.periodo_desde), h = dia(p.periodo_hasta);
    if (d && h)
        return `${d} al ${h}`;
    return d || h;
}
export const CAMPOS_RESUMEN = [
    { clave: 'trabajador', etiqueta: 'Trabajador', ancho: 24, tipo: 'texto', suma: false, valor: (f) => txt(f.nombre) },
    { clave: 'cedula', etiqueta: 'Cédula', ancho: 12, tipo: 'texto', suma: false, valor: (f) => txt(f.cedula) },
    { clave: 'cargo', etiqueta: 'Cargo', ancho: 18, tipo: 'texto', suma: false, valor: (f) => txt(f.cargo) },
    { clave: 'departamento', etiqueta: 'Departamento', ancho: 16, tipo: 'texto', suma: false, valor: (f) => txt(f.departamento) },
    { clave: 'empresa', etiqueta: 'Nómina', ancho: 7, tipo: 'texto', suma: false, valor: (f) => EMPRESA_LABEL[f.periodo.empresa] ?? f.periodo.empresa },
    { clave: 'periodo', etiqueta: 'Período', ancho: 15, tipo: 'texto', suma: false, valor: (f) => txt(f.periodo.codigo) },
    { clave: 'fechas', etiqueta: 'Desde - hasta', ancho: 20, tipo: 'texto', suma: false, valor: (f) => fechasPeriodo(f.periodo) },
    { clave: 'dias_trabajados', etiqueta: 'Días trab.', ancho: 6, tipo: 'num', suma: true, valor: (f) => n(f.dias_trabajados) },
    { clave: 'dias_descanso', etiqueta: 'Días desc.', ancho: 6, tipo: 'num', suma: true, valor: (f) => n(f.dias_descanso) },
    { clave: 'total_mes', etiqueta: 'Acordado/mes $', ancho: 10, tipo: 'usd', suma: 'periodo', valor: (f) => n(f.sueldo_base_mensual) },
    { clave: 'sueldo_usd', etiqueta: 'Sueldo quincena $', ancho: 10, tipo: 'usd', suma: true, valor: (f) => n(f.sueldo_quincena_usd) },
    { clave: 'sueldo_bs', etiqueta: 'Recibo Bs', ancho: 12, tipo: 'bs', suma: true, valor: (f) => n(f.sueldo_quincena_bs) },
    { clave: 'tasa', etiqueta: 'Tasa Bs/$', ancho: 8, tipo: 'tasa', suma: false, valor: (f) => n(f.tasa_bs ?? f.periodo.tasa_bcv) },
    { clave: 'bono', etiqueta: 'Bono $', ancho: 9, tipo: 'usd', suma: true, valor: (f) => n(f.bono_quincena_usd) },
    { clave: 'asignaciones', etiqueta: 'Asignaciones $', ancho: 9, tipo: 'usd', suma: true, valor: (f) => n(f.asignaciones) },
    { clave: 'prestamos', etiqueta: 'Préstamos $', ancho: 9, tipo: 'usd', suma: true, valor: (f) => n(f.deduc_prestamos) },
    { clave: 'anticipos', etiqueta: 'Anticipos $', ancho: 9, tipo: 'usd', suma: true, valor: (f) => n(f.deduc_anticipos) },
    { clave: 'bono_neto', etiqueta: 'Bono neto $', ancho: 9, tipo: 'usd', suma: true, valor: (f) => bonoNeto(f) },
    { clave: 'neto', etiqueta: 'Neto $', ancho: 10, tipo: 'usd', suma: true, valor: (f) => n(f.neto_usd) },
    { clave: 'estado', etiqueta: 'Estado', ancho: 9, tipo: 'texto', suma: false, valor: (f) => (f.estado === 'pagada' ? 'Pagada' : 'Por pagar') },
    { clave: 'fecha_pago', etiqueta: 'Fecha de pago', ancho: 10, tipo: 'texto', suma: false, valor: (f) => (f.estado === 'pagada' ? dia(f.pagada_en) : '') },
    { clave: 'caja', etiqueta: 'Caja', ancho: 14, tipo: 'texto', suma: false, valor: (f) => txt(f.caja_nombre) },
    { clave: 'moneda_pago', etiqueta: 'Moneda', ancho: 7, tipo: 'texto', suma: false, valor: (f) => txt(f.moneda_pago) },
    { clave: 'monto_pagado', etiqueta: 'Monto pagado', ancho: 11, tipo: 'monto', suma: false, valor: (f) => (f.monto_pagado == null ? '' : n(f.monto_pagado)) },
];
export const CAMPOS_BASICOS = ['trabajador', 'cedula', 'cargo', 'periodo', 'sueldo_usd', 'bono', 'bono_neto', 'neto', 'estado'];
export function camposResumen(claves) {
    const set = new Set(claves);
    return CAMPOS_RESUMEN.filter((c) => set.has(c.clave));
}
export function orientacionResumen(claves, elegida = 'auto') {
    if (elegida === 'vertical')
        return 'portrait';
    if (elegida === 'horizontal')
        return 'landscape';
    return camposResumen(claves).reduce((a, c) => a + c.ancho, 0) > 90 ? 'landscape' : 'portrait';
}
const diaIso = (v) => (v ? String(v).slice(0, 10) : '');
function rangoPeriodo(p) {
    const ini = diaIso(p.periodo_desde) || diaIso(p.periodo_hasta) || diaIso(p.created_at);
    const fin = diaIso(p.periodo_hasta) || ini;
    return { ini, fin };
}
export function filtrarGeneral(filas, f) {
    const desde = diaIso(f.desde), hasta = diaIso(f.hasta);
    return filas.filter((x) => {
        if (x.periodo.eliminado_en)
            return false;
        if (f.empresa && f.empresa !== 'ambas' && x.periodo.empresa !== f.empresa)
            return false;
        const { ini, fin } = rangoPeriodo(x.periodo);
        if (desde && fin && fin < desde)
            return false;
        if (hasta && ini && ini > hasta)
            return false;
        return true;
    });
}
const cmpTexto = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });
function cmpPeriodo(a, b) {
    const ra = rangoPeriodo(a).ini, rb = rangoPeriodo(b).ini;
    if (ra !== rb)
        return ra < rb ? -1 : 1;
    return cmpTexto(a.codigo ?? '', b.codigo ?? '');
}
const claveTrabajador = (f) => f.personal_id || `nombre:${f.nombre.trim().toUpperCase()}`;
function sumar(campos, filas, mismoPeriodo) {
    return campos.map((c) => {
        if (c.suma === false || (c.suma === 'periodo' && !mismoPeriodo))
            return null;
        return r2(filas.reduce((a, f) => a + (Number(c.valor(f)) || 0), 0));
    });
}
export function calcularTotales(filas) {
    const pagadas = filas.filter((f) => f.estado === 'pagada');
    const porMoneda = new Map();
    for (const f of pagadas) {
        if (f.monto_pagado == null)
            continue;
        const m = txt(f.moneda_pago) || 'USD';
        porMoneda.set(m, r2((porMoneda.get(m) ?? 0) + n(f.monto_pagado)));
    }
    const sum = (xs, k) => r2(xs.reduce((a, f) => a + k(f), 0));
    return {
        renglones: filas.length,
        trabajadores: new Set(filas.map(claveTrabajador)).size,
        periodos: new Set(filas.map((f) => f.periodo.id)).size,
        pagados: pagadas.length,
        porPagar: filas.length - pagadas.length,
        netoUsd: sum(filas, (f) => n(f.neto_usd)),
        netoPagadoUsd: sum(pagadas, (f) => n(f.neto_usd)),
        netoPorPagarUsd: sum(filas.filter((f) => f.estado !== 'pagada'), (f) => n(f.neto_usd)),
        bonoNetoUsd: sum(filas, bonoNeto),
        reciboBs: sum(filas, (f) => n(f.sueldo_quincena_bs)),
        prestamosUsd: sum(filas, (f) => n(f.deduc_prestamos)),
        anticiposUsd: sum(filas, (f) => n(f.deduc_anticipos)),
        pagadoPorMoneda: [...porMoneda.entries()].sort(([a], [b]) => cmpTexto(a, b)).map(([moneda, monto]) => ({ moneda, monto })),
    };
}
export function tituloPeriodo(p) {
    const partes = [p.codigo, txt(p.nombre), fechasPeriodo(p), EMPRESA_LABEL[p.empresa] ?? p.empresa].filter(Boolean);
    return partes.join(' · ');
}
export function armarResumen(filas, claves, op) {
    const campos = camposResumen(claves);
    const agrupar = op.alcance === 'periodo' ? 'ninguno' : (op.agrupar ?? 'periodo');
    const unSoloPeriodo = new Set(filas.map((f) => f.periodo.id)).size <= 1;
    const valores = (xs) => xs.map((f) => campos.map((c) => c.valor(f)));
    const porNombre = (a, b) => cmpTexto(a.nombre, b.nombre) || cmpPeriodo(a.periodo, b.periodo);
    const porPeriodo = (a, b) => cmpPeriodo(a.periodo, b.periodo) || cmpTexto(a.nombre, b.nombre);
    let bloques;
    if (agrupar === 'periodo') {
        const grupos = new Map();
        for (const f of [...filas].sort(porPeriodo)) {
            const g = grupos.get(f.periodo.id) ?? [];
            g.push(f);
            grupos.set(f.periodo.id, g);
        }
        bloques = [...grupos.values()].map((g) => ({
            titulo: tituloPeriodo(g[0].periodo), filas: valores(g), subtotal: sumar(campos, g, true),
        }));
    }
    else if (agrupar === 'trabajador') {
        const grupos = new Map();
        for (const f of [...filas].sort(porNombre)) {
            const k = claveTrabajador(f);
            const g = grupos.get(k) ?? [];
            g.push(f);
            grupos.set(k, g);
        }
        bloques = [...grupos.values()].map((g) => {
            const ced = g.map((f) => txt(f.cedula)).find(Boolean);
            return {
                titulo: `${g[0].nombre}${ced ? ` · C.I. ${ced}` : ''} · ${g.length} pago(s)`,
                filas: valores(g), subtotal: sumar(campos, g, new Set(g.map((f) => f.periodo.id)).size <= 1),
            };
        });
    }
    else {
        const orden = [...filas].sort(op.alcance === 'periodo' ? porNombre : porPeriodo);
        bloques = [{ titulo: null, filas: valores(orden), subtotal: null }];
    }
    return {
        campos,
        bloques,
        total: op.totales ? sumar(campos, filas, unSoloPeriodo) : null,
        totales: op.totales ? calcularTotales(filas) : null,
    };
}
export function formatoCelda(tipo, v) {
    if (v == null || v === '')
        return '';
    if (typeof v === 'string')
        return v;
    const num = (d) => v.toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
    switch (tipo) {
        case 'usd': return `$ ${num(2)}`;
        case 'bs': return `Bs ${num(2)}`;
        case 'tasa': return v ? num(2) : '';
        case 'monto': return num(2);
        case 'num': return String(v);
        default: return String(v);
    }
}
export function lineasTotales(t) {
    const usd = (v) => formatoCelda('usd', v);
    const l = [
        ['Renglones (pagos)', String(t.renglones)],
        ['Trabajadores', String(t.trabajadores)],
        ['Períodos de nómina', String(t.periodos)],
        ['Pagados / por pagar', `${t.pagados} / ${t.porPagar}`],
        ['Neto total', usd(t.netoUsd)],
        ['Neto pagado', usd(t.netoPagadoUsd)],
        ['Neto por pagar', usd(t.netoPorPagarUsd)],
        ['Bono neto', usd(t.bonoNetoUsd)],
        ['Préstamos descontados', usd(t.prestamosUsd)],
        ['Anticipos descontados', usd(t.anticiposUsd)],
        ['Recibos (sueldo en Bs)', formatoCelda('bs', t.reciboBs)],
    ];
    for (const p of t.pagadoPorMoneda)
        l.push([`Salió de caja en ${p.moneda}`, formatoCelda('monto', p.monto)]);
    return l;
}
