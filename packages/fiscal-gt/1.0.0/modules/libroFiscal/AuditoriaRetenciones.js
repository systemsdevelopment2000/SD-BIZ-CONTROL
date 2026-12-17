import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { norm } from './../../shared/lib/texto.js';
import { rotuloAutor } from './rotulos.js';
import { historialDisponible, listHistorial, resumenHistorial, diffHistorial, celdaCsvSegura, tablasDeCategoria, resumenCambioHistorial, LABEL_CATEGORIA, } from './historialRetenciones.repository.js';
function formatFechaHoraVE(iso) {
    if (!iso)
        return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime()))
        return iso ?? '—';
    return new Intl.DateTimeFormat('es-VE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: true, timeZone: 'America/Caracas',
    }).format(d);
}
function tiempoRelativo(iso) {
    if (!iso)
        return '';
    const diffHoras = Math.round((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60));
    if (Number.isNaN(diffHoras))
        return '';
    if (diffHoras < 1)
        return 'Hace momentos';
    if (diffHoras < 24)
        return `Hace ${diffHoras} h`;
    const diffDias = Math.round(diffHoras / 24);
    if (diffDias === 1)
        return 'Ayer';
    if (diffDias <= 7)
        return `Hace ${diffDias} días`;
    return '';
}
const ACCIONES = [
    { key: '', label: 'Toda acción' },
    { key: 'alta', label: 'Altas' },
    { key: 'cambio', label: 'Cambios' },
    { key: 'baja', label: 'Bajas' },
];
const ESTILO_ACCION = {
    alta: { bg: 'rgba(34, 197, 94, 0.15)', color: 'var(--success, #22c55e)', icono: '➕', label: 'ALTA' },
    cambio: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', icono: '✏️', label: 'CAMBIO' },
    baja: { bg: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger, #ef4444)', icono: '🗑', label: 'BAJA' },
};
function valorLegible(v, campo) {
    if (v == null || v === '')
        return '—';
    if (typeof v === 'boolean')
        return v ? 'Sí' : 'No';
    if (campo === 'columnas' && Array.isArray(v)) {
        const cols = [...v];
        cols.sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0));
        return cols
            .map((c, idx) => {
            const ord = c.orden != null ? c.orden : idx + 1;
            const nom = (c.rotulo || c.campo || '—').trim();
            const extras = [
                c.visible === false ? 'oculta' : '',
                c.ancho != null ? `${c.ancho} pt` : '',
            ].filter(Boolean);
            return `${ord}. ${nom}${extras.length ? ` (${extras.join(', ')})` : ''}`;
        })
            .join('\n') || '—';
    }
    if (Array.isArray(v)) {
        if (!v.length)
            return '—';
        return v.map((item) => (typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item))).join(', ');
    }
    if (typeof v === 'object') {
        const entries = Object.entries(v).filter(([, val]) => val != null && val !== '');
        if (!entries.length)
            return '—';
        return entries.map(([k, val]) => `${k.replace(/_/g, ' ')}: ${typeof val === 'object' ? JSON.stringify(val) : String(val)}`).join('\n');
    }
    return String(v);
}
export function AuditoriaRetenciones({ exportable = true } = {}) {
    const [disponible, setDisponible] = useState(null);
    const [filas, setFilas] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [filtroCategoria, setFiltroCategoria] = useState('');
    const [filtroAccion, setFiltroAccion] = useState('');
    const [filtroDesde, setFiltroDesde] = useState('');
    const [filtroHasta, setFiltroHasta] = useState('');
    const [filtroTexto, setFiltroTexto] = useState('');
    const [categoriasConocidas, setCategoriasConocidas] = useState([]);
    const [pag, setPag] = useState(1);
    const TAM_PAG = 25;
    const [sel, setSel] = useState(null);
    const cargar = useCallback(async () => {
        try {
            setCargando(true);
            const hay = await historialDisponible();
            setDisponible(hay);
            if (!hay) {
                setFilas([]);
                setError(null);
                return;
            }
            const tablas = filtroCategoria ? tablasDeCategoria(filtroCategoria) : undefined;
            const data = await listHistorial({
                tablas: tablas?.length ? tablas : undefined,
                desde: filtroDesde || undefined,
                hasta: filtroHasta || undefined,
            });
            setFilas(data);
            if (!filtroCategoria) {
                const vistas = Array.from(new Set(data.map((f) => f.categoria)));
                setCategoriasConocidas((prev) => Array.from(new Set([...prev, ...vistas, 'buzon', 'retenciones'])));
            }
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo leer el log de auditoría.');
        }
        finally {
            setCargando(false);
        }
    }, [filtroCategoria, filtroDesde, filtroHasta]);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_historial'], () => { void cargar(); }, { enabled: disponible === true });
    const categoriasPresentes = useMemo(() => {
        const vistas = new Map();
        for (const c of categoriasConocidas)
            vistas.set(c, 0);
        for (const f of filas ?? [])
            vistas.set(f.categoria, (vistas.get(f.categoria) ?? 0) + 1);
        return Array.from(vistas.entries()).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    }, [filas, categoriasConocidas]);
    const filtrados = useMemo(() => {
        if (!filas)
            return [];
        const txt = norm(filtroTexto);
        return filas.filter((f) => {
            if (filtroCategoria && f.categoria !== filtroCategoria)
                return false;
            if (filtroAccion && f.accion !== filtroAccion)
                return false;
            if (txt) {
                const bolsa = norm(`${f.tabla} ${f.clave ?? ''} ${f.actor ?? ''} ${f.motivo ?? ''} ${f.categoriaLabel} `
                    + `${JSON.stringify(f.antes ?? {})} ${JSON.stringify(f.despues ?? {})}`);
                if (!bolsa.includes(txt))
                    return false;
            }
            return true;
        });
    }, [filas, filtroCategoria, filtroAccion, filtroTexto]);
    const resumen = useMemo(() => resumenHistorial(filtrados), [filtrados]);
    useEffect(() => { setPag(1); }, [filtroCategoria, filtroAccion, filtroDesde, filtroHasta, filtroTexto]);
    const totalPags = Math.ceil(filtrados.length / TAM_PAG) || 1;
    const paginaActual = useMemo(() => filtrados.slice((pag - 1) * TAM_PAG, (pag - 1) * TAM_PAG + TAM_PAG), [filtrados, pag]);
    const hayFiltros = Boolean(filtroCategoria || filtroAccion || filtroDesde || filtroHasta || filtroTexto);
    function exportarCsv() {
        if (!filtrados.length)
            return;
        const cabecera = ['Fecha y Hora', 'Tipo de objeto', 'Tabla', 'Clave', 'Acción', 'Responsable', 'Motivo'];
        const lineas = filtrados.map((f) => [
            celdaCsvSegura(formatFechaHoraVE(f.at)), celdaCsvSegura(f.categoriaLabel), celdaCsvSegura(f.tabla), celdaCsvSegura(f.clave ?? ''),
            celdaCsvSegura(ESTILO_ACCION[f.accion].label), celdaCsvSegura(rotuloAutor(f.actor)), celdaCsvSegura(f.motivo ?? ''),
        ]);
        const csv = '﻿' + [cabecera.join(','), ...lineas.map((l) => l.join(','))].join('\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `auditoria-retenciones-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast('Traza de auditoría exportada en CSV', 'success');
    }
    return (_jsxs("div", { style: { paddingBottom: '2rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '.8rem', marginBottom: '1rem' }, children: [_jsxs("div", { children: [_jsxs("h3", { style: { margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { children: "\uD83D\uDEE1\uFE0F" }), " Auditor\u00EDa de Retenciones"] }), _jsx("p", { className: "muted", style: { margin: '.25rem 0 0', fontSize: '.84rem' }, children: "Traza de cada acci\u00F3n registrada en el m\u00F3dulo: qui\u00E9n, qu\u00E9, cu\u00E1ndo, antes/despu\u00E9s y motivo. Fuente \u00FAnica: el registro hist\u00F3rico." })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), disabled: cargando, children: cargando ? 'Actualizando…' : '🔄 Actualizar' }), exportable && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: exportarCsv, disabled: !filtrados.length, children: "\u2193 Exportar CSV" })] })] }), disponible === false && (_jsxs("div", { className: "card", style: { textAlign: 'center', padding: '2.5rem 1rem' }, children: [_jsx("div", { style: { fontSize: '2rem', marginBottom: '.5rem' }, children: "\uD83D\uDEE1\uFE0F" }), _jsx("strong", { children: "El registro hist\u00F3rico todav\u00EDa no est\u00E1 en la base." }), _jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: '.3rem 0 0' }, children: "Cuando est\u00E9 disponible, aqu\u00ED se ver\u00E1 la traza de cada acci\u00F3n del m\u00F3dulo." })] })), disponible && (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '.6rem', marginBottom: '1rem' }, children: [_jsx(Kpi, { titulo: "Total acciones", valor: resumen.total, color: "var(--primary, #3b82f6)", nota: "Traza registrada" }), _jsx(Kpi, { titulo: "Altas", valor: resumen.altas, color: "var(--success, #22c55e)", nota: "Registros creados" }), _jsx(Kpi, { titulo: "Cambios", valor: resumen.cambios, color: "#3b82f6", nota: "Registros modificados" }), _jsx(Kpi, { titulo: "Bajas", valor: resumen.bajas, color: "var(--danger, #ef4444)", nota: "Registros eliminados" })] }), _jsxs("div", { className: "card", style: { padding: '.75rem', marginBottom: '1rem', background: 'var(--bg-2, rgba(255,255,255,0.03))' }, children: [_jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.5rem' }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${filtroCategoria === '' ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.78rem', padding: '3px 8px' }, onClick: () => setFiltroCategoria(''), children: "Todos los objetos" }), categoriasPresentes.map((c) => (_jsx("button", { type: "button", className: `btn btn-sm ${filtroCategoria === c ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.78rem', padding: '3px 8px' }, onClick: () => setFiltroCategoria(c), children: LABEL_CATEGORIA[c] }, c)))] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsx("div", { role: "group", "aria-label": "Filtro por acci\u00F3n", style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap' }, children: ACCIONES.map((a) => (_jsx("button", { type: "button", className: `btn btn-sm ${filtroAccion === a.key ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.78rem', padding: '3px 8px' }, onClick: () => setFiltroAccion(a.key), children: a.label }, a.key || 'todas'))) }), _jsxs("div", { style: { marginLeft: 'auto', display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.3rem' }, children: [_jsx("input", { type: "date", className: "input", value: filtroDesde, onChange: (e) => setFiltroDesde(e.target.value), style: { fontSize: '.78rem', padding: '2px 6px', maxWidth: 130 }, "aria-label": "Fecha desde", title: "Fecha desde" }), _jsx("span", { className: "muted", style: { fontSize: '.75rem' }, children: "\u2013" }), _jsx("input", { type: "date", className: "input", value: filtroHasta, onChange: (e) => setFiltroHasta(e.target.value), style: { fontSize: '.78rem', padding: '2px 6px', maxWidth: 130 }, "aria-label": "Fecha hasta", title: "Fecha hasta" })] }), _jsx("input", { type: "search", className: "input", placeholder: "Buscar en tabla, clave, usuario, motivo, datos\u2026", value: filtroTexto, onChange: (e) => setFiltroTexto(e.target.value), style: { fontSize: '.8rem', padding: '3px 8px', minWidth: 220 } }), hayFiltros && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.76rem', color: 'var(--text-muted)' }, onClick: () => { setFiltroCategoria(''); setFiltroAccion(''); setFiltroDesde(''); setFiltroHasta(''); setFiltroTexto(''); }, children: "Limpiar" }))] })] })] }), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', color: 'var(--danger)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap' }, children: [_jsxs("div", { children: [_jsx("strong", { children: "Error de carga:" }), " ", error] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), cargando && !filas && (_jsx("p", { className: "muted", style: { textAlign: 'center', padding: '2rem' }, children: "Consultando el registro hist\u00F3rico\u2026" })), !cargando && filtrados.length === 0 && !error && (_jsxs("div", { className: "card", style: { textAlign: 'center', padding: '2.5rem 1rem' }, children: [_jsx("div", { style: { fontSize: '2rem', marginBottom: '.5rem' }, children: "\uD83D\uDEE1\uFE0F" }), _jsx("strong", { children: hayFiltros ? 'No hay acciones que coincidan con los filtros' : 'Todavía no hay acciones registradas' }), _jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: '.3rem 0 0' }, children: filtroCategoria === 'buzon'
                                    ? 'No hay movimientos de Buzón registrados con estos filtros. Si editaste o borraste una factura y no aparece, verifica en Supabase que esté aplicada la migración de auditoría R-LOG (2026-12-09-auditoria-buzon-y-rlog.sql).'
                                    : hayFiltros
                                        ? 'Prueba ajustando el rango de fechas o los términos de búsqueda.'
                                        : 'A medida que se registren acciones del módulo, aparecerán aquí.' })] })), filtrados.length > 0 && (_jsxs("div", { className: "card", style: { padding: 0, overflow: 'hidden' }, children: [_jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { width: '100%', fontSize: '.82rem', margin: 0 }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { minWidth: 140 }, children: "Fecha / Hora" }), _jsx("th", { style: { minWidth: 150 }, children: "Objeto" }), _jsx("th", { style: { minWidth: 100 }, children: "Acci\u00F3n" }), _jsx("th", { style: { minWidth: 160 }, children: "Responsable" }), _jsx("th", { style: { minWidth: 220 }, children: "Motivo / Cambio" }), _jsx("th", { style: { width: 60, textAlign: 'center' }, "aria-label": "Detalle" })] }) }), _jsx("tbody", { children: paginaActual.map((f) => {
                                                const rel = tiempoRelativo(f.at);
                                                return (_jsxs("tr", { style: { background: f.accion === 'baja' ? 'rgba(239, 68, 68, 0.04)' : undefined }, children: [_jsxs("td", { children: [_jsx("div", { style: { fontWeight: 600, whiteSpace: 'nowrap' }, children: formatFechaHoraVE(f.at) }), rel && _jsx("span", { className: "muted", style: { fontSize: '.7rem' }, children: rel })] }), _jsxs("td", { children: [_jsx("span", { style: { fontWeight: 600, display: 'block' }, children: f.categoriaLabel }), _jsxs("span", { className: "muted mono", style: { fontSize: '.72rem' }, children: [f.tabla, f.clave ? ` · ${f.clave}` : ''] })] }), _jsx("td", { children: _jsx(BadgeAccion, { accion: f.accion }) }), _jsx("td", { children: _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.3rem' }, children: [_jsx("span", { children: "\uD83D\uDC64" }), _jsx("span", { style: { fontWeight: 500 }, children: rotuloAutor(f.actor) })] }) }), _jsx("td", { children: (() => {
                                                                const resumenAccion = resumenCambioHistorial(f);
                                                                return (_jsxs(_Fragment, { children: [f.motivo && _jsx("div", { style: { fontSize: '.78rem', fontWeight: 500 }, children: f.motivo }), resumenAccion !== '—' && resumenAccion !== f.motivo && (_jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: resumenAccion })), !f.motivo && resumenAccion === '—' && _jsx("span", { className: "muted", style: { fontSize: '.74rem' }, children: "\u2014" })] }));
                                                            })() }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", title: "Ver el detalle de la acci\u00F3n", onClick: () => setSel(f), style: { padding: '2px 6px', fontSize: '.75rem' }, children: "\uD83D\uDC41\uFE0F" }) })] }, f.id));
                                            }) })] }) }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.6rem .9rem', borderTop: '1px solid var(--border)', fontSize: '.8rem', background: 'var(--bg-2, rgba(255,255,255,0.02))' }, children: [_jsxs("span", { className: "muted", children: ["Mostrando ", paginaActual.length, " de ", filtrados.length, " acci\u00F3n", filtrados.length === 1 ? '' : 'es'] }), _jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setPag((p) => Math.max(1, p - 1)), disabled: pag <= 1, children: "\u2039 Anterior" }), _jsxs("strong", { style: { minWidth: 60, textAlign: 'center' }, children: ["P\u00E1gina ", pag, " / ", totalPags] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setPag((p) => Math.min(totalPags, p + 1)), disabled: pag >= totalPags, children: "Siguiente \u203A" })] })] })] }))] })), sel && (_jsx(Modal, { title: `Acción · ${sel.categoriaLabel}`, size: "lg", onClose: () => setSel(null), footer: _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setSel(null), children: "Cerrar" }), children: _jsxs("div", { style: { fontSize: '.86rem', display: 'flex', flexDirection: 'column', gap: '.8rem' }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', alignItems: 'center' }, children: [_jsx(BadgeAccion, { accion: sel.accion, grande: true }), _jsx("div", { className: "muted", style: { fontSize: '.8rem' }, children: formatFechaHoraVE(sel.at) })] }), _jsxs("div", { className: "card", style: { margin: 0, background: 'var(--bg-2)' }, children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.4rem .8rem', fontSize: '.82rem' }, children: [_jsxs("div", { children: [_jsx("span", { className: "muted", children: "Tipo de objeto:" }), " ", _jsx("strong", { children: sel.categoriaLabel })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Responsable:" }), " ", _jsx("strong", { children: rotuloAutor(sel.actor) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Tabla:" }), " ", _jsx("strong", { className: "mono", children: sel.tabla })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Clave:" }), " ", _jsx("strong", { className: "mono", children: sel.clave ?? '—' })] })] }), sel.motivo && (_jsxs("p", { style: { margin: '.5rem 0 0', fontSize: '.82rem' }, children: [_jsx("span", { className: "muted", children: "Motivo:" }), " ", sel.motivo] }))] }), _jsx(DetalleCambios, { fila: sel }), _jsxs("div", { className: "muted", style: { fontSize: '.72rem', textAlign: 'right' }, children: ["Identificador de traza: ", _jsx("code", { className: "mono", children: sel.id })] })] }) }))] }));
}
function Kpi({ titulo, valor, color, nota }) {
    return (_jsxs("div", { className: "card", style: { padding: '.65rem .85rem', margin: 0, borderLeft: `4px solid ${color}` }, children: [_jsx("div", { className: "muted", style: { fontSize: '.75rem', fontWeight: 600, textTransform: 'uppercase' }, children: titulo }), _jsx("div", { style: { fontSize: '1.4rem', fontWeight: 700, marginTop: 2, color }, children: valor }), _jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: nota })] }));
}
function BadgeAccion({ accion, grande }) {
    const e = ESTILO_ACCION[accion];
    return (_jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '.3rem', padding: grande ? '3px 8px' : '1px 6px', borderRadius: 4, fontSize: grande ? '.78rem' : '.72rem', fontWeight: 700, background: e.bg, color: e.color, whiteSpace: 'nowrap' }, children: [_jsx("span", { children: e.icono }), _jsx("span", { children: e.label })] }));
}
function DetalleCambios({ fila }) {
    if (fila.accion === 'cambio') {
        const cambios = diffHistorial(fila.antes, fila.despues);
        if (!cambios.length)
            return _jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: 0 }, children: "Sin cambios de campos en el registro." });
        return (_jsx("div", { className: "card", style: { margin: 0, padding: 0, overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { width: '100%', tableLayout: 'fixed', fontSize: '.8rem', margin: 0 }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: '18%' }, children: "Campo" }), _jsx("th", { style: { width: '41%' }, children: "Antes" }), _jsx("th", { style: { width: '41%' }, children: "Despu\u00E9s" })] }) }), _jsx("tbody", { children: cambios.map((c) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", style: { fontSize: '.74rem', overflowWrap: 'anywhere', verticalAlign: 'top' }, children: c.campo }), _jsx("td", { style: { color: 'var(--danger)', whiteSpace: 'pre-line', overflowWrap: 'anywhere', verticalAlign: 'top' }, children: valorLegible(c.antes, c.campo) }), _jsx("td", { style: { color: 'var(--success)', whiteSpace: 'pre-line', overflowWrap: 'anywhere', verticalAlign: 'top' }, children: valorLegible(c.despues, c.campo) })] }, c.campo))) })] }) }));
    }
    const estado = fila.accion === 'baja' ? fila.antes : fila.despues;
    const etiqueta = fila.accion === 'baja' ? 'Registro eliminado (estado previo)' : 'Registro creado (estado)';
    const campos = estado ? Object.entries(estado) : [];
    return (_jsxs("div", { className: "card", style: { margin: 0 }, children: [_jsx("strong", { style: { display: 'block', fontSize: '.82rem', marginBottom: '.3rem' }, children: etiqueta }), campos.length ? (_jsx("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.3rem .8rem', fontSize: '.8rem' }, children: campos.map(([k, v]) => (_jsxs("div", { style: { overflowWrap: 'anywhere', whiteSpace: 'pre-line' }, children: [_jsxs("span", { className: "muted mono", style: { fontSize: '.72rem' }, children: [k, ":"] }), " ", valorLegible(v, k)] }, k))) })) : _jsx("p", { className: "muted", style: { margin: 0, fontSize: '.8rem' }, children: "Sin datos en el registro." })] }));
}
