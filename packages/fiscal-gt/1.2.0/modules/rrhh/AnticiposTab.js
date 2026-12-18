import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date } from './../../shared/lib/format.js';
import { RANGOS_RAPIDOS, hoyVenezuela, rangoActivo, rangoRapido } from './../../shared/lib/rangosFecha.js';
import { useRealtime } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { listAnticipos, eliminarAnticipo, registrarAnticipo, listPagosDe, cotejarYSincronizarPrestamos } from './anticipos.repository.js';
import { ALTA_VACIA, ETIQUETA_TIPO, FILTROS_VACIOS, agruparPorTrabajador, buscarTrabajadores, errorAlta, filtrarAnticipos, filtrosActivos, nombreCompleto, pagadoDe, resumenAnticipos, trabajadoresConPendiente, detectarPrestamosMultiples, unificarAnticipos, } from './anticiposResumen.js';
import { AnticipoDetalleModal } from './AnticipoDetalleModal.js';
import { descargarPrestamosPdf, nombreArchivo } from './prestamosPdf.js';
function Kpi({ label, value, sub, color, onClick }) {
    const clase = `lt-kpi${color ? ` ${color}` : ''}`;
    const cuerpo = (_jsxs(_Fragment, { children: [_jsx("span", { className: "lt-kpi-label", children: label }), _jsx("span", { className: "lt-kpi-valor", children: value }), sub && _jsx("span", { className: "lt-kpi-sub", children: sub })] }));
    return onClick
        ? _jsx("button", { type: "button", className: clase, onClick: onClick, title: "Toca para ver el detalle", children: cuerpo })
        : _jsx("div", { className: clase, children: cuerpo });
}
export function AnticiposTab({ empresa, canWrite, actor, actorName }) {
    const [personal, setPersonal] = useState([]);
    const [lista, setLista] = useState([]);
    const [loading, setLoading] = useState(true);
    const [alta, setAlta] = useState(ALTA_VACIA);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    const [porBorrar, setPorBorrar] = useState(null);
    const [detalleId, setDetalleId] = useState(null);
    const [modal, setModal] = useState(null);
    const [generandoPdf, setGenerandoPdf] = useState(false);
    const [sincronizando, setSincronizando] = useState(false);
    const [altaAbierta, setAltaAbierta] = useState(false);
    const [masFiltros, setMasFiltros] = useState(false);
    const hoy = useMemo(hoyVenezuela, []);
    const recargar = useCallback(async () => {
        setLoading(true);
        const [ps, as] = await Promise.all([
            listPersonal(false, empresa).catch((e) => { toast(e instanceof Error ? e.message : 'No se pudo cargar el personal', 'error'); return []; }),
            listAnticipos().catch(() => []),
        ]);
        setPersonal(ps);
        setLista(as);
        setLoading(false);
        if (canWrite) {
            try {
                const res = await cotejarYSincronizarPrestamos(actor, actorName);
                if (res.consolidados > 0) {
                    const actualizados = await listAnticipos().catch(() => null);
                    if (actualizados)
                        setLista(actualizados);
                }
            }
            catch {
            }
        }
    }, [empresa, canWrite, actor, actorName]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['anticipos_prestamos', 'anticipos_pagos', 'personal'], () => { void recargar(); });
    const personas = useMemo(() => new Map(personal.map((p) => [p.id, p])), [personal]);
    const departamentos = useMemo(() => [...new Set(personal.map((p) => p.departamento).filter((d) => !!d))].sort(), [personal]);
    const baseKpi = useMemo(() => filtrarAnticipos(lista, { ...filtros, estado: 'todos' }, personas), [lista, filtros, personas]);
    const visibles = useMemo(() => filtrarAnticipos(lista, filtros, personas), [lista, filtros, personas]);
    const unificados = useMemo(() => unificarAnticipos(visibles), [visibles]);
    const resumen = useMemo(() => resumenAnticipos(baseKpi), [baseKpi]);
    const resumenVisible = useMemo(() => resumenAnticipos(visibles), [visibles]);
    const pendientes = useMemo(() => baseKpi.filter((a) => (Number(a.saldo) || 0) > 0), [baseKpi]);
    const deudores = useMemo(() => trabajadoresConPendiente(baseKpi, personas), [baseKpi, personas]);
    const multiplesActivos = useMemo(() => detectarPrestamosMultiples(visibles, personas), [visibles, personas]);
    useEffect(() => {
        if (canWrite && multiplesActivos.length > 0 && !sincronizando) {
            setSincronizando(true);
            cotejarYSincronizarPrestamos(actor, actorName)
                .then((res) => {
                if (res.consolidados > 0) {
                    void listAnticipos().then((as) => setLista(as)).catch(() => { });
                }
            })
                .catch(() => { })
                .finally(() => setSincronizando(false));
        }
    }, [multiplesActivos.length, canWrite, sincronizando, actor, actorName]);
    const detalle = useMemo(() => {
        if (!detalleId)
            return null;
        return unificados.find((a) => a.id === detalleId || a.ids.includes(detalleId)) ?? lista.find((a) => a.id === detalleId) ?? null;
    }, [detalleId, unificados, lista]);
    const nFiltros = filtrosActivos(filtros);
    const setF = (k, v) => setFiltros((f) => ({ ...f, [k]: v }));
    async function guardar(e) {
        e.preventDefault();
        const err = errorAlta(alta);
        if (err) {
            setError(err);
            return;
        }
        setError(null);
        setGuardando(true);
        try {
            await registrarAnticipo(alta, actor, actorName);
            toast(alta.historico ? 'Préstamo histórico cargado' : 'Registrado exitosamente', 'success');
            setAlta({ ...ALTA_VACIA, historico: alta.historico, fecha: alta.historico ? alta.fecha : ALTA_VACIA.fecha });
            setAltaAbierta(false);
            await recargar();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar');
        }
        finally {
            setGuardando(false);
        }
    }
    async function borrar(a) {
        setPorBorrar(null);
        try {
            const idsABorrar = a.ids && a.ids.length > 0 ? a.ids : [a.id];
            await Promise.all(idsABorrar.map((id) => eliminarAnticipo(id)));
            await recargar();
            toast('Eliminado', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error');
        }
    }
    function textoFiltros() {
        const partes = [];
        if (filtros.desde || filtros.hasta)
            partes.push(`Préstamos ${filtros.desde ? `desde ${date(filtros.desde)}` : ''} ${filtros.hasta ? `hasta ${date(filtros.hasta)}` : ''}`.replace(/\s+/g, ' ').trim());
        if (filtros.estado !== 'todos')
            partes.push(filtros.estado === 'activos' ? 'Solo activos' : 'Solo saldados');
        if (filtros.tipo !== 'todos')
            partes.push(`Solo ${ETIQUETA_TIPO[filtros.tipo].toLowerCase()}s`);
        if (filtros.origen !== 'todos')
            partes.push(filtros.origen === 'historico' ? 'Solo históricos' : 'Solo cargados en el sistema');
        if (filtros.departamento)
            partes.push(`Departamento ${filtros.departamento}`);
        if (filtros.personalId)
            partes.push(nombreCompleto(personas.get(filtros.personalId)));
        if (filtros.texto.trim())
            partes.push(`Búsqueda «${filtros.texto.trim()}»`);
        if (filtros.montoMin || filtros.montoMax)
            partes.push(`Monto ${filtros.montoMin ? `≥ ${filtros.montoMin}` : ''} ${filtros.montoMax ? `≤ ${filtros.montoMax}` : ''}`.replace(/\s+/g, ' ').trim());
        return partes.join(' · ') || 'Sin filtros';
    }
    async function pdfLista(anticipos, titulo, detalleTxt, archivo) {
        setGenerandoPdf(true);
        try {
            const pagos = await listPagosDe(anticipos.map((a) => a.id));
            const grupos = agruparPorTrabajador(anticipos, personas).map((g) => ({
                persona: g.persona, anticipos: g.anticipos, pagos: pagos.filter((p) => g.anticipos.some((a) => a.id === p.anticipo_id)),
            }));
            await descargarPrestamosPdf({ titulo, empresa, detalle: detalleTxt, grupos, archivo: nombreArchivo(archivo) });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error');
        }
        finally {
            setGenerandoPdf(false);
        }
    }
    const abrirDetalle = (id) => setDetalleId(id);
    return (_jsxs("div", { children: [_jsxs("div", { className: "lt-kpis", children: [_jsx(Kpi, { color: "rojo", label: "Total pr\u00E9stamos pendientes", value: money(resumen.totalPendiente), sub: `${resumen.pendientes} préstamo(s) sin saldar · toca para ver el detalle`, onClick: () => setModal('pendientes') }), _jsx(Kpi, { color: "ambar", label: "Trabajadores con pr\u00E9stamos pendientes", value: String(resumen.trabajadoresConPendiente), sub: "personas debiendo \u00B7 toca para ver el detalle", onClick: () => setModal('trabajadores') }), _jsx(Kpi, { color: "naranja", label: "Prestado / cobrado en lo filtrado", value: money(resumen.totalPrestado), sub: `cobrado ${money(resumen.totalPagado)}` })] }), _jsxs("div", { className: "lt-filtros", children: [_jsxs("div", { className: "lt-fila", children: [_jsxs("div", { className: "lt-campo lt-ancho", children: [_jsx("label", { htmlFor: "ant-buscar", children: "Buscar" }), _jsx("input", { id: "ant-buscar", name: "anticipos-buscar", className: "input", value: filtros.texto, onChange: (e) => setF('texto', e.target.value), placeholder: "Nombre del trabajador o motivo\u2026" })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-trab", children: "Trabajador" }), _jsxs("select", { id: "ant-trab", className: "select", value: filtros.personalId, onChange: (e) => setF('personalId', e.target.value), children: [_jsx("option", { value: "", children: "\u2014 todos \u2014" }), personal.map((p) => _jsxs("option", { value: p.id, children: [nombreCompleto(p), p.ficha_nro ? ` · Ficha ${p.ficha_nro}` : ''] }, p.id))] })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-tipo", children: "Tipo" }), _jsxs("select", { id: "ant-tipo", className: "select", value: filtros.tipo, onChange: (e) => setF('tipo', e.target.value), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "prestamo", children: "Solo pr\u00E9stamos" }), _jsx("option", { value: "anticipo", children: "Solo anticipos" })] })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-estado", children: "Estado" }), _jsxs("select", { id: "ant-estado", className: "select", value: filtros.estado, onChange: (e) => setF('estado', e.target.value), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "activos", children: "Con saldo" }), _jsx("option", { value: "saldados", children: "Saldados" })] })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-desde", children: "Desde" }), _jsx("input", { id: "ant-desde", name: "anticipos-desde", className: "input", type: "date", value: filtros.desde, onChange: (e) => setF('desde', e.target.value) })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-hasta", children: "Hasta" }), _jsx("input", { id: "ant-hasta", name: "anticipos-hasta", className: "input", type: "date", value: filtros.hasta, onChange: (e) => setF('hasta', e.target.value) })] })] }), _jsxs("div", { className: "lt-pie", children: [RANGOS_RAPIDOS.map((x) => (_jsx("button", { type: "button", className: `lt-chip${rangoActivo(filtros.desde, filtros.hasta, hoy) === x.valor ? ' activo' : ''}`, onClick: () => { const r = rangoRapido(x.valor, hoy); setFiltros((v) => ({ ...v, desde: r.desde, hasta: r.hasta })); }, children: x.label }, x.valor))), _jsx("button", { type: "button", className: `lt-chip${masFiltros ? ' activo' : ''}`, onClick: () => setMasFiltros((m) => !m), children: "\u25BE M\u00E1s filtros" }), nFiltros > 0 && _jsxs("button", { type: "button", className: "lt-chip", onClick: () => setFiltros(FILTROS_VACIOS), children: ["\u2715 Limpiar (", nFiltros, ")"] }), _jsxs("span", { className: "lt-contador", children: [visibles.length, " de ", lista.length, " \u00B7 ", resumen.pendientes, " con saldo"] })] }), masFiltros && (_jsxs("div", { className: "lt-mas lt-fila", children: [_jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-origen", children: "Origen" }), _jsxs("select", { id: "ant-origen", className: "select", value: filtros.origen, onChange: (e) => setF('origen', e.target.value), children: [_jsx("option", { value: "todos", children: "Todos" }), _jsx("option", { value: "historico", children: "Hist\u00F3ricos (anteriores al sistema)" }), _jsx("option", { value: "sistema", children: "Cargados en el sistema" })] })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-depto", children: "Departamento" }), _jsxs("select", { id: "ant-depto", className: "select", value: filtros.departamento, onChange: (e) => setF('departamento', e.target.value), children: [_jsx("option", { value: "", children: "Todos" }), departamentos.map((d) => _jsx("option", { value: d, children: d }, d))] })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-min", children: "Monto m\u00EDnimo (USD)" }), _jsx("input", { id: "ant-min", name: "anticipos-monto-min", className: "input mono", type: "number", min: 0, step: "any", value: filtros.montoMin, onChange: (e) => setF('montoMin', e.target.value), placeholder: "0,00" })] }), _jsxs("div", { className: "lt-campo", children: [_jsx("label", { htmlFor: "ant-max", children: "Monto m\u00E1ximo (USD)" }), _jsx("input", { id: "ant-max", name: "anticipos-monto-max", className: "input mono", type: "number", min: 0, step: "any", value: filtros.montoMax, onChange: (e) => setF('montoMax', e.target.value), placeholder: "Sin tope" })] })] }))] }), _jsxs("div", { className: "lt-acciones", children: [canWrite && _jsx("button", { className: "btn btn-primary", onClick: () => setAltaAbierta(true), children: "+ Registrar pr\u00E9stamo o anticipo" }), _jsx("button", { className: "btn btn-ghost", disabled: generandoPdf || !unificados.length, title: "PDF de lo que se ve en la lista: total prestado, pagado y deuda por trabajador, con sus abonos", onClick: () => void pdfLista(visibles, 'Préstamos y anticipos', textoFiltros(), `prestamos-${empresa}-${new Date().toISOString().slice(0, 10)}`), children: generandoPdf ? 'Generando…' : '📄 Consolidado en PDF' })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Motivo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { style: { textAlign: 'right' }, children: "Pagado" }), _jsx("th", { style: { textAlign: 'right' }, children: "Debe" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 9, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !unificados.length && _jsx("tr", { children: _jsx("td", { colSpan: 9, children: _jsx(EmptyState, { message: nFiltros ? 'Nada coincide con los filtros' : 'Sin anticipos ni préstamos', icon: "\uD83D\uDCB5" }) }) }), !loading && unificados.map((a) => {
                                    const p = personas.get(a.personal_id);
                                    const fechaReciente = a.entregas[a.entregas.length - 1]?.fecha || a.fecha;
                                    const otrasEntregas = a.entregas.slice(0, -1);
                                    return (_jsxs("tr", { style: { opacity: a.estado === 'saldado' ? 0.65 : 1, cursor: 'pointer' }, onClick: () => abrirDetalle(a.id), title: "Ver detalle y abonos", children: [_jsxs("td", { className: "mono", style: { whiteSpace: 'nowrap' }, children: [_jsx("div", { style: { fontWeight: 600 }, children: date(fechaReciente) }), otrasEntregas.length > 0 && (_jsx("div", { className: "muted", style: { fontSize: '.72rem', marginTop: '2px', lineHeight: 1.25 }, children: otrasEntregas.map((e) => (_jsxs("div", { title: `Préstamo ${e.numero}: ${money(e.monto)} (${date(e.fecha)})`, children: ["+ ", date(e.fecha), " (", money(e.monto), ")"] }, e.numero))) }))] }), _jsxs("td", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontWeight: 500 }, children: nombreCompleto(p) }), a.entregas.length > 1 && (_jsxs("span", { className: "badge", style: { fontSize: '.7rem', padding: '1px 6px', background: 'rgba(234, 88, 12, 0.15)', color: '#ea580c', borderColor: '#ea580c' }, title: `${a.entregas.length} préstamos acumulados`, children: [a.entregas.length, " pr\u00E9stamos"] }))] }), p?.ficha_nro && _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: ["Ficha ", p.ficha_nro, p.cargo ? ` · ${p.cargo}` : ''] })] }), _jsxs("td", { children: [_jsx("span", { className: "badge", children: ETIQUETA_TIPO[a.tipo] }), a.historico && _jsx("span", { className: "badge", style: { marginLeft: '.25rem' }, title: "Cargado como hist\u00F3rico (anterior al sistema)", children: "\uD83D\uDCDC" })] }), _jsx("td", { className: "muted", style: { maxWidth: '340px', whiteSpace: 'normal' }, children: a.entregas.length > 1 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '3px' }, children: a.entregas.map((e) => (_jsxs("div", { style: { fontSize: '.78rem', lineHeight: 1.25 }, children: [_jsxs("strong", { style: { color: 'var(--text)' }, children: ["Pr\u00E9stamo ", e.numero, " (", money(e.monto), " \u00B7 ", date(e.fecha), "):"] }), " ", e.motivo || '—'] }, e.numero))) })) : (a.motivo || '—') }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(a.monto_total) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(a.pagado) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: a.saldo > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }, children: money(a.saldo) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: a.estado === 'activo' ? 'var(--warning)' : 'var(--success)' }, children: a.estado === 'activo' ? 'Activo' : 'Saldado' }) }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, onClick: (e) => e.stopPropagation(), children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => abrirDetalle(a.id), title: "Detalle y abonos", children: "\uD83D\uDD0D" }), canWrite && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setPorBorrar(a), title: "Eliminar", style: { color: 'var(--danger)' }, children: "\uD83D\uDDD1" })] })] }, a.id));
                                })] }), !loading && unificados.length > 0 && (_jsx("tfoot", { children: _jsxs("tr", { style: { fontWeight: 700 }, children: [_jsxs("td", { colSpan: 4, style: { textAlign: 'right' }, children: ["Totales (", unificados.length, ")"] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(resumenVisible.totalPrestado) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(resumenVisible.totalPagado) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: resumenVisible.totalPendiente > 0 ? 'var(--danger)' : 'var(--success)' }, children: money(resumenVisible.totalPendiente) }), _jsx("td", { colSpan: 2 })] }) }))] }) }), altaAbierta && canWrite && (_jsx(Modal, { title: alta.historico ? '📜 Cargar préstamo histórico' : '+ Registrar préstamo o anticipo', size: "md", onClose: () => { if (!guardando) {
                    setAltaAbierta(false);
                    setError(null);
                } }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => { setAltaAbierta(false); setError(null); }, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "submit", form: "alta-anticipo", className: "btn btn-primary", disabled: guardando, children: guardando ? 'Guardando…' : alta.historico ? '📜 Cargar histórico' : '+ Registrar' })] }), children: _jsxs("form", { id: "alta-anticipo", onSubmit: guardar, children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.88rem', cursor: 'pointer', marginBottom: '.7rem' }, title: "Para los pr\u00E9stamos que ya exist\u00EDan antes del sistema: se carga con lo que ya se hab\u00EDa abonado", children: [_jsx("input", { type: "checkbox", checked: alta.historico, onChange: (e) => setAlta((a) => ({ ...a, historico: e.target.checked })) }), "\uD83D\uDCDC Modo hist\u00F3rico (ya exist\u00EDa antes del sistema)"] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { htmlFor: "alta-trab", children: "Trabajador *" }), _jsx(SearchSelect, { id: "alta-trab", value: alta.personal_id, onChange: (v) => setAlta((a) => ({ ...a, personal_id: v })), placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", options: personal.filter((p) => p.activo || alta.historico).map((p) => ({ value: p.id, label: `${nombreCompleto(p)}${p.ficha_nro ? ` · Ficha ${p.ficha_nro}` : ''}${p.activo ? '' : ' · inactivo'}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-tipo", children: "Tipo" }), _jsxs("select", { id: "alta-tipo", className: "select", value: alta.tipo, onChange: (e) => setAlta((a) => ({ ...a, tipo: e.target.value })), children: [_jsx("option", { value: "prestamo", children: "Pr\u00E9stamo" }), _jsx("option", { value: "anticipo", children: "Anticipo" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-fecha", children: "Fecha del pr\u00E9stamo *" }), _jsx("input", { id: "alta-fecha", name: "anticipo-fecha", className: "input", type: "date", value: alta.fecha, onChange: (e) => setAlta((a) => ({ ...a, fecha: e.target.value })), required: true }), alta.historico && _jsx("small", { className: "muted", children: "El d\u00EDa en que se dio, aunque sea de hace meses." })] }), (() => {
                                    const prestamoActivo = (!alta.personal_id || alta.historico) ? null : lista.find((a) => a.personal_id === alta.personal_id && a.tipo === alta.tipo && a.estado === 'activo' && Number(a.saldo) > 0);
                                    if (!prestamoActivo)
                                        return null;
                                    const nuevoTotal = (Number(prestamoActivo.monto_total) || 0) + (Number(alta.monto_total) || 0);
                                    const nuevoSaldo = (Number(prestamoActivo.saldo) || 0) + (Number(alta.monto_total) || 0);
                                    return (_jsxs("div", { className: "aviso info", style: { gridColumn: '1 / -1', marginBottom: '.35rem', fontSize: '.84rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDCA1" }), _jsxs("div", { children: [_jsxs("strong", { children: ["Este trabajador ya tiene un ", ETIQUETA_TIPO[alta.tipo].toLowerCase(), " activo debiendo ", money(prestamoActivo.saldo)] }), " (Total prestado anterior: ", money(prestamoActivo.monto_total), ", ya pagado: ", money(pagadoDe(prestamoActivo)), ").", _jsxs("div", { style: { marginTop: '.25rem' }, children: ["El monto que registres abajo se ", _jsx("strong", { children: "sumar\u00E1 al pr\u00E9stamo existente" }), " y se registrar\u00E1n ambas fechas de entrega.", alta.monto_total != null && alta.monto_total > 0 && (_jsxs("span", { children: [" Nuevo total acumulado: ", _jsx("strong", { children: money(nuevoTotal) }), " \u00B7 Nuevo saldo pendiente: ", _jsx("strong", { children: money(nuevoSaldo) }), "."] }))] })] })] }));
                                })(), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-monto", children: "Monto total (USD) *" }), _jsx("input", { id: "alta-monto", name: "anticipo-monto-total", className: "input mono", type: "number", min: 0, step: "any", value: alta.monto_total ?? '', onChange: (e) => setAlta((a) => ({ ...a, monto_total: e.target.value === '' ? null : Number(e.target.value) })), placeholder: "0,00", required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-cuota", children: "Cuota sugerida por quincena" }), _jsx("input", { id: "alta-cuota", name: "anticipo-cuota-sugerida", className: "input mono", type: "number", min: 0, step: "any", value: alta.cuota_sugerida ?? '', onChange: (e) => setAlta((a) => ({ ...a, cuota_sugerida: e.target.value === '' ? null : Number(e.target.value) })), placeholder: "0,00" })] }), alta.historico && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-abonado", children: "Ya abonado hasta hoy (USD)" }), _jsx("input", { id: "alta-abonado", name: "anticipo-abonado", className: "input mono", type: "number", min: 0, step: "any", value: alta.abonado ?? '', onChange: (e) => setAlta((a) => ({ ...a, abonado: e.target.value === '' ? null : Number(e.target.value) })), placeholder: "0,00" }), _jsx("small", { className: "muted", children: alta.monto_total != null && alta.monto_total > 0
                                                        ? `Queda debiendo ${money(Math.max(0, (alta.monto_total || 0) - (alta.abonado || 0)))}`
                                                        : 'Lo que ya pagó antes de cargarlo aquí; queda como un abono «histórico».' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "alta-fabono", children: "Abonado hasta (fecha)" }), _jsx("input", { id: "alta-fabono", name: "anticipo-fecha-abono", className: "input", type: "date", value: alta.fecha_abono, onChange: (e) => setAlta((a) => ({ ...a, fecha_abono: e.target.value })) })] })] })), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { htmlFor: "alta-motivo", children: "Motivo" }), _jsx("input", { id: "alta-motivo", name: "anticipo-motivo", className: "input", value: alta.motivo, onChange: (e) => setAlta((a) => ({ ...a, motivo: e.target.value })), placeholder: "Adelanto de quincena, pr\u00E9stamo personal\u2026" })] })] }), _jsx("p", { className: "muted", style: { fontSize: '.82rem', marginTop: '.6rem', marginBottom: 0 }, children: "El saldo se descuenta autom\u00E1ticamente al pagar la n\u00F3mina, hasta saldar. Los pagos por fuera se registran como abono desde el detalle del pr\u00E9stamo." })] }) })), modal === 'pendientes' && (_jsx(PendientesModal, { pendientes: pendientes, personas: personas, total: resumen.totalPendiente, filtrosTxt: textoFiltros(), onClose: () => setModal(null), onDetalle: abrirDetalle, onPdf: () => void pdfLista(pendientes, 'Préstamos pendientes', textoFiltros(), `prestamos-pendientes-${empresa}`), generando: generandoPdf })), modal === 'trabajadores' && (_jsx(TrabajadoresModal, { deudores: deudores, lista: baseKpi, personas: personas, onClose: () => setModal(null), onDetalle: abrirDetalle, onPdf: (g) => void pdfLista(g.anticipos, 'Estado de cuenta · Préstamos y anticipos', `${nombreCompleto(g.persona)} · ${textoFiltros()}`, `prestamos-${nombreCompleto(g.persona)}`), generando: generandoPdf })), detalle && (_jsx(AnticipoDetalleModal, { anticipo: detalle, persona: personas.get(detalle.personal_id), empresa: empresa, canWrite: canWrite, actor: actor, actorName: actorName, onClose: () => setDetalleId(null), onActualizado: () => { void recargar(); } })), porBorrar && (_jsx(ConfirmDialog, { title: porBorrar.tipo === 'anticipo' ? 'Eliminar anticipo' : 'Eliminar préstamo', danger: true, confirmText: "S\u00ED, eliminar", message: Number(porBorrar.saldo) < Number(porBorrar.monto_total)
                    ? _jsxs(_Fragment, { children: ["Este registro ", _jsx("strong", { children: "ya tiene abonos" }), " (descuentos de n\u00F3mina o pagos). Al eliminarlo se borran tambi\u00E9n sus abonos y lo que falta deja de restarse en los pr\u00F3ximos pagos."] })
                    : _jsx(_Fragment, { children: "Se elimina el registro. Lo que falta por descontar deja de restarse en los pr\u00F3ximos pagos de n\u00F3mina." }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", children: [_jsx(Dato, { label: "Trabajador", children: nombreCompleto(personas.get(porBorrar.personal_id)) }), _jsxs(Dato, { label: "Tipo", children: [ETIQUETA_TIPO[porBorrar.tipo], porBorrar.historico ? ' · histórico' : ''] }), _jsx(Dato, { label: "Fecha", children: _jsx("span", { className: "mono", children: date(porBorrar.fecha) }) }), _jsx(Dato, { label: "Motivo", children: porBorrar.motivo || undefined }), _jsx(Dato, { label: "Monto total", children: _jsx("span", { className: "mono", children: money(porBorrar.monto_total) }) }), _jsx(Dato, { label: "Ya pagado", children: _jsx("span", { className: "mono", children: money(pagadoDe(porBorrar)) }) }), _jsx(Dato, { label: "Saldo pendiente", children: _jsx("strong", { className: "mono", children: money(porBorrar.saldo) }) })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) }))] }));
}
function PendientesModal({ pendientes, personas, total, filtrosTxt, onClose, onDetalle, onPdf, generando }) {
    const [q, setQ] = useState('');
    const filtrados = useMemo(() => {
        const t = q.trim().toLowerCase();
        if (!t)
            return pendientes;
        return pendientes.filter((a) => {
            const p = personas.get(a.personal_id);
            return `${nombreCompleto(p)} ${p?.cedula ?? ''} ${p?.ficha_nro ?? ''} ${a.motivo ?? ''}`.toLowerCase().includes(t);
        });
    }, [pendientes, personas, q]);
    const orden = useMemo(() => [...filtrados].sort((a, b) => (Number(b.saldo) || 0) - (Number(a.saldo) || 0)), [filtrados]);
    return (_jsxs(Modal, { title: "\uD83D\uDCB0 Pr\u00E9stamos pendientes", size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onPdf, disabled: generando || !pendientes.length, children: generando ? 'Generando…' : '↓ PDF' }), _jsx("button", { className: "btn btn-primary", onClick: onClose, children: "Cerrar" })] }), children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira danger", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Total pendiente" }), _jsx("div", { className: "tira-valor mono", children: money(total) })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Pr\u00E9stamos con saldo" }), _jsx("div", { className: "tira-valor mono", children: pendientes.length })] }), _jsxs("div", { className: "tira", style: { flex: '2 1 220px' }, children: [_jsx("div", { className: "tira-titulo", children: "Filtros aplicados" }), _jsx("div", { className: "tira-valor", style: { fontSize: '.85rem', fontWeight: 500 }, children: filtrosTxt })] })] }), _jsx("input", { className: "input", value: q, onChange: (e) => setQ(e.target.value), placeholder: "\uD83D\uDD0D Buscar por trabajador, c\u00E9dula, ficha o motivo\u2026", style: { marginBottom: '.5rem' } }), !orden.length && _jsx(EmptyState, { icon: "\u2705", message: q ? 'Nada coincide con la búsqueda' : 'Nadie debe nada con estos filtros' }), !!orden.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Fecha" }), _jsx("th", { children: "Motivo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { style: { textAlign: 'right' }, children: "Pagado" }), _jsx("th", { style: { textAlign: 'right' }, children: "Debe" }), _jsx("th", {})] }) }), _jsx("tbody", { children: orden.map((a) => {
                                const p = personas.get(a.personal_id);
                                return (_jsxs("tr", { style: { cursor: 'pointer' }, onClick: () => onDetalle(a.id), title: "Ver detalle y abonos", children: [_jsxs("td", { children: [nombreCompleto(p), p?.ficha_nro && _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: ["Ficha ", p.ficha_nro] })] }), _jsxs("td", { children: [_jsx("span", { className: "badge", children: ETIQUETA_TIPO[a.tipo] }), a.historico ? ' 📜' : ''] }), _jsx("td", { className: "mono", children: date(a.fecha) }), _jsx("td", { className: "muted", children: a.motivo || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(a.monto_total) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(pagadoDe(a)) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--danger)', fontWeight: 600 }, children: money(a.saldo) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", title: "Detalle", children: "\uD83D\uDD0D" }) })] }, a.id));
                            }) })] }) }))] }));
}
function TrabajadoresModal({ deudores, lista, personas, onClose, onDetalle, onPdf, generando }) {
    const [q, setQ] = useState('');
    const [sel, setSel] = useState(null);
    const [verSaldados, setVerSaldados] = useState(false);
    const filtrados = useMemo(() => buscarTrabajadores(deudores, q), [deudores, q]);
    const grupoSel = useMemo(() => {
        if (!sel)
            return null;
        const suyos = lista.filter((a) => a.personal_id === sel && (verSaldados || (Number(a.saldo) || 0) > 0));
        return agruparPorTrabajador(suyos, personas)[0] ?? (personas.get(sel) ? { persona: personas.get(sel), anticipos: [], totalPrestado: 0, totalPagado: 0, saldo: 0, pendientes: 0 } : null);
    }, [sel, lista, personas, verSaldados]);
    const totalDeuda = useMemo(() => deudores.reduce((s, g) => s + g.saldo, 0), [deudores]);
    if (grupoSel) {
        const p = grupoSel.persona;
        return (_jsxs(Modal, { title: `👤 ${nombreCompleto(p)}`, size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setSel(null), children: "\u2190 Volver a la lista" }), _jsx("button", { className: "btn btn-ghost", onClick: () => onPdf(grupoSel), disabled: generando || !grupoSel.anticipos.length, title: "Estado de cuenta: total de pr\u00E9stamos, total pagado y lo que debe", children: generando ? 'Generando…' : '↓ PDF estado de cuenta' }), _jsx("button", { className: "btn btn-primary", onClick: onClose, children: "Cerrar" })] }), children: [_jsx("div", { className: "muted", style: { fontSize: '.85rem', marginBottom: '.6rem' }, children: [p.ficha_nro ? `Ficha ${p.ficha_nro}` : '', p.cedula ? `C.I. ${p.cedula}` : '', p.cargo, p.departamento, p.activo ? '' : 'Inactivo'].filter(Boolean).join(' · ') }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Total pr\u00E9stamos" }), _jsx("div", { className: "tira-valor mono", children: money(grupoSel.totalPrestado) })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Total pagado" }), _jsx("div", { className: "tira-valor mono", style: { color: 'var(--success)' }, children: money(grupoSel.totalPagado) })] }), _jsxs("div", { className: `tira${grupoSel.saldo > 0 ? ' danger' : ''}`, style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Lo que debe" }), _jsx("div", { className: "tira-valor mono", children: money(grupoSel.saldo) })] })] }), _jsx("div", { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: '.4rem' }, children: _jsxs("label", { className: "muted", style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontSize: '.85rem' }, children: [_jsx("input", { type: "checkbox", checked: verSaldados, onChange: (e) => setVerSaldados(e.target.checked) }), " Mostrar saldados"] }) }), !grupoSel.anticipos.length && _jsx(EmptyState, { icon: "\uD83D\uDCB5", message: "Sin pr\u00E9stamos para mostrar" }), !!grupoSel.anticipos.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Motivo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { style: { textAlign: 'right' }, children: "Pagado" }), _jsx("th", { style: { textAlign: 'right' }, children: "Debe" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", {})] }) }), _jsx("tbody", { children: grupoSel.anticipos.map((a) => (_jsxs("tr", { style: { cursor: 'pointer', opacity: a.estado === 'saldado' ? 0.65 : 1 }, onClick: () => onDetalle(a.id), title: "Ver detalle y abonos", children: [_jsx("td", { className: "mono", children: date(a.fecha) }), _jsxs("td", { children: [_jsx("span", { className: "badge", children: ETIQUETA_TIPO[a.tipo] }), a.historico ? ' 📜' : ''] }), _jsx("td", { className: "muted", children: a.motivo || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(a.monto_total) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(pagadoDe(a)) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: Number(a.saldo) > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }, children: money(a.saldo) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: a.estado === 'activo' ? 'var(--warning)' : 'var(--success)' }, children: a.estado === 'activo' ? 'Activo' : 'Saldado' }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", title: "Detalle", children: "\uD83D\uDD0D" }) })] }, a.id))) })] }) }))] }));
    }
    return (_jsxs(Modal, { title: "\uD83D\uDC65 Trabajadores con pr\u00E9stamos pendientes", size: "lg", onClose: onClose, footer: _jsx("button", { className: "btn btn-primary", onClick: onClose, children: "Cerrar" }), children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Trabajadores que deben" }), _jsx("div", { className: "tira-valor mono", children: deudores.length })] }), _jsxs("div", { className: "tira danger", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Deuda total" }), _jsx("div", { className: "tira-valor mono", children: money(totalDeuda) })] })] }), _jsx("input", { className: "input", value: q, onChange: (e) => setQ(e.target.value), placeholder: "\uD83D\uDD0D Buscar por nombre, c\u00E9dula, ficha, cargo o departamento\u2026", style: { marginBottom: '.5rem' }, autoFocus: true }), !filtrados.length && _jsx(EmptyState, { icon: "\u2705", message: q ? 'Nadie coincide con la búsqueda' : 'Nadie debe nada con estos filtros' }), !!filtrados.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'center' }, children: "Pr\u00E9stamos" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { style: { textAlign: 'right' }, children: "Pagado" }), _jsx("th", { style: { textAlign: 'right' }, children: "Debe" }), _jsx("th", {})] }) }), _jsx("tbody", { children: filtrados.map((g) => (_jsxs("tr", { style: { cursor: 'pointer' }, onClick: () => setSel(g.persona.id), title: "Ver sus pr\u00E9stamos", children: [_jsxs("td", { children: [nombreCompleto(g.persona), _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: [g.persona.ficha_nro ? `Ficha ${g.persona.ficha_nro}` : '', g.persona.cedula ? `C.I. ${g.persona.cedula}` : ''].filter(Boolean).join(' · ') })] }), _jsxs("td", { className: "muted", children: [g.persona.cargo || '—', g.persona.departamento ? _jsx("div", { style: { fontSize: '.74rem' }, children: g.persona.departamento }) : null] }), _jsx("td", { style: { textAlign: 'center' }, children: g.pendientes }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(g.totalPrestado) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(g.totalPagado) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--danger)', fontWeight: 600 }, children: money(g.saldo) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", title: "Ver sus pr\u00E9stamos", children: "\u2192" }) })] }, g.persona.id))) })] }) }))] }));
}
