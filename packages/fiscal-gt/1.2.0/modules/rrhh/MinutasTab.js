import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { date } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { listMinutas } from './minutas.repository.js';
import { generarMinutaPdf } from './minutaPdf.js';
import { tieneAcuerdosVencidos } from './minutaModelo.js';
import { FILTROS_VACIOS, contarMinutas, filtrarMinutas, recortar } from './minutaFiltros.js';
import { MinutaEditorModal } from './MinutaEditorModal.js';
import { MinutaDetalleModal } from './MinutaDetalleModal.js';
import { CargarMinutaModal } from './CargarMinutaModal.js';
import { listAdjuntos, urlAdjunto } from './minutaAdjuntos.repository.js';
import { previewArchivo } from '#fiscal-producto';
export function MinutasTab({ canWrite, actor }) {
    const [lista, setLista] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtros, setFiltros] = useState(FILTROS_VACIOS);
    const [editando, setEditando] = useState(undefined);
    const [viendoId, setViendoId] = useState(null);
    const [cargando, setCargando] = useState(false);
    const [abriendoPdf, setAbriendoPdf] = useState(null);
    async function verPdf(m) {
        setAbriendoPdf(m.id);
        try {
            if (m.origen === 'cargada') {
                const adj = (await listAdjuntos(m.id))[0];
                if (!adj) {
                    toast('Esta minuta no tiene documento cargado', 'error');
                    return;
                }
                previewArchivo(await urlAdjunto(adj.path), adj.nombre || `${m.numero}.pdf`);
            }
            else {
                await generarMinutaPdf(m);
            }
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir la vista previa', 'error');
        }
        finally {
            setAbriendoPdf(null);
        }
    }
    const recargar = useCallback(async () => {
        try {
            setLista(await listMinutas());
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron cargar las minutas', 'error');
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['minutas', 'minuta_adjuntos'], () => { void recargar(); });
    const idsPrevios = useRef(new Set());
    useEffect(() => {
        const ahora = new Set(lista.map((m) => m.id));
        const borrada = [...idsPrevios.current].some((id) => !ahora.has(id) && (id === viendoId || id === editando?.id));
        idsPrevios.current = ahora;
        if (borrada) {
            toast('Otra persona borró esta minuta', 'error');
            setViendoId(null);
            setEditando(undefined);
        }
    }, [lista]);
    const conteos = useMemo(() => contarMinutas(lista), [lista]);
    const visibles = useMemo(() => filtrarMinutas(lista, filtros), [lista, filtros]);
    const viendo = viendoId ? lista.find((m) => m.id === viendoId) ?? null : null;
    const hayFiltros = JSON.stringify(filtros) !== JSON.stringify(FILTROS_VACIOS);
    const set = (k, v) => setFiltros((f) => ({ ...f, [k]: v }));
    return (_jsxs("div", { children: [_jsx("p", { className: "muted", style: { margin: '0 0 .75rem', fontSize: '.85rem' }, children: "Las minutas son de toda la organizaci\u00F3n: no dependen del interruptor N\u00F3mina por empresa." }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '1rem' }, children: [canWrite && _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditando(null), children: "+ Nueva minuta" }), canWrite && _jsx("button", { type: "button", className: "btn", onClick: () => setCargando(true), title: "Subir una minuta que ya existe (papel u otro sistema) con su documento", children: "\uD83D\uDCE4 Cargar minuta ya hecha" }), _jsx("button", { type: "button", className: "btn", onClick: () => { generarMinutaPdf(null).catch((e) => toast(e instanceof Error ? e.message : 'No se pudo generar el formato', 'error')); }, children: "\uD83D\uDDA8 Imprimir formato en blanco" })] }), _jsxs("div", { className: "kpi-grid", style: { marginBottom: '1rem' }, children: [_jsxs("div", { className: "kpi", children: [_jsx("div", { className: "icon", children: "\uD83D\uDCDD" }), _jsx("div", { className: "label", children: "Minutas del a\u00F1o" }), _jsx("div", { className: "value", children: conteos.delAnio })] }), _jsxs("div", { className: "kpi", children: [_jsx("div", { className: "icon", children: "\u270F\uFE0F" }), _jsx("div", { className: "label", children: "En borrador" }), _jsx("div", { className: "value", children: conteos.borradores })] }), _jsxs("div", { className: "kpi", children: [_jsx("div", { className: "icon", children: "\u23F3" }), _jsx("div", { className: "label", children: "Con acuerdos pendientes" }), _jsx("div", { className: "value", children: conteos.pendientes })] })] }), _jsxs("div", { className: "card", style: { padding: '.85rem', marginBottom: '1rem' }, children: [_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: filtros.desde, onChange: (e) => set('desde', e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: filtros.hasta, onChange: (e) => set('hasta', e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Estado" }), _jsxs("select", { className: "select", value: filtros.estado, onChange: (e) => set('estado', e.target.value), children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "borrador", children: "Borrador" }), _jsx("option", { value: "finalizada", children: "Finalizada" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "N.\u00BA de minuta" }), _jsx("input", { className: "input mono", value: filtros.numero, onChange: (e) => set('numero', e.target.value), placeholder: "Ej.: MIN-2026-0003" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tema / objetivo" }), _jsx("input", { className: "input", value: filtros.tema, onChange: (e) => set('tema', e.target.value), placeholder: "Ej.: seguridad" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Lugar" }), _jsx("input", { className: "input", value: filtros.lugar, onChange: (e) => set('lugar', e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Origen" }), _jsxs("select", { className: "select", value: filtros.origen, onChange: (e) => set('origen', e.target.value), children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "sistema", children: "Hechas en el sistema" }), _jsx("option", { value: "cargada", children: "Cargadas (ya hechas)" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Participante o responsable" }), _jsx("input", { className: "input", value: filtros.persona, onChange: (e) => set('persona', e.target.value), placeholder: "Nombre\u2026" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Buscar por palabra" }), _jsx("input", { className: "input", value: filtros.palabra, onChange: (e) => set('palabra', e.target.value), placeholder: "\uD83D\uDD0D Objetivo, acuerdos, avances\u2026" })] })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '.5rem', flexWrap: 'wrap' }, children: [_jsxs("label", { className: "muted", style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontSize: '.85rem' }, children: [_jsx("input", { type: "checkbox", checked: filtros.soloPendientes, onChange: (e) => set('soloPendientes', e.target.checked) }), " Solo con acuerdos pendientes"] }), _jsxs("label", { className: "muted", style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontSize: '.85rem' }, children: [_jsx("input", { type: "checkbox", checked: filtros.conAdjuntos, onChange: (e) => set('conAdjuntos', e.target.checked) }), " Solo con documentos adjuntos"] }), _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: [visibles.length, " de ", lista.length] }), hayFiltros && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setFiltros(FILTROS_VACIOS), children: "Limpiar filtros" })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N.\u00BA" }), _jsx("th", { children: "Fecha" }), _jsx("th", { children: "Objetivo" }), _jsx("th", { style: { textAlign: 'center' }, children: "Participantes" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 6, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !visibles.length && _jsx("tr", { children: _jsx("td", { colSpan: 6, children: _jsx(EmptyState, { message: hayFiltros ? 'Ninguna minuta coincide con los filtros' : 'Todavía no hay minutas', icon: "\uD83D\uDCDD" }) }) }), !loading && visibles.map((m) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: m.numero }), _jsx("td", { children: date(m.fecha) }), _jsxs("td", { children: [m.origen === 'cargada' && _jsx("span", { className: "badge", title: "Minuta ya hecha, cargada con su documento", style: { marginRight: '.35rem', fontSize: '.65rem' }, children: "\uD83D\uDCE4 Cargada" }), recortar(m.objetivo) || _jsx("span", { className: "muted", children: "\u2014" }), m.tiene_adjuntos && _jsx("span", { title: "Tiene adjuntos", style: { marginLeft: '.4rem' }, children: "\uD83D\uDCCE" }), tieneAcuerdosVencidos(m) && _jsx("span", { title: "Tiene acuerdos con fecha de compromiso vencida", "aria-label": "Acuerdos vencidos", style: { marginLeft: '.4rem', color: 'var(--warning)' }, children: "\u26A0" })] }), _jsx("td", { style: { textAlign: 'center' }, children: (m.participantes ?? []).length }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: m.estado === 'borrador' ? 'var(--warning)' : 'var(--success)' }, children: m.estado === 'borrador' ? 'Borrador' : 'Finalizada' }) }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: abriendoPdf === m.id, onClick: () => void verPdf(m), title: "Vista previa del PDF", children: abriendoPdf === m.id ? '…' : '👁 PDF' }), ' ', _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setViendoId(m.id), children: "Ver" })] })] }, m.id)))] })] }) }), viendo && editando === undefined && (_jsx(MinutaDetalleModal, { minuta: viendo, canWrite: canWrite, actor: actor, onClose: () => setViendoId(null), onEditar: () => setEditando(viendo), onBorrada: () => { setViendoId(null); void recargar(); } })), cargando && (_jsx(CargarMinutaModal, { actor: actor, onClose: () => setCargando(false), onCargada: () => { setCargando(false); void recargar(); } })), editando !== undefined && (_jsx(MinutaEditorModal, { minuta: editando, actor: actor, onClose: () => setEditando(undefined), onGuardada: (m) => { setEditando(undefined); setViendoId(m.id); void recargar(); } }))] }));
}
