import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { activarMotivo, faltaEnMotivo, guardarMotivo, listMotivos, vigenteEn } from './motivosSupuestos.repository.js';
import { opcionesImpuestoEnte } from './entes.repository.js';
import { fechaCorta, labelClave } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { AYUDA_ORDEN, ROTULO_ORDEN } from './rotulos.js';
import { leerEntero } from './parametrosNumeros.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosMotivos({ puedeEditar }) {
    const [motivos, setMotivos] = useState(null);
    const [impuestos, setImpuestos] = useState([]);
    const [error, setError] = useState(null);
    const [editar, setEditar] = useState(null);
    const cargar = useCallback(async () => {
        try {
            const [ms, imps] = await Promise.all([listMotivos(), opcionesImpuestoEnte().catch(() => [])]);
            setMotivos(ms);
            setImpuestos(imps);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los motivos.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_motivos_no_aplica'], () => { void cargar(); });
    const nombre = (c) => (c ? impuestos.find((i) => i.clave === c)?.nombre ?? labelClave(c) : 'Todos');
    async function alternar(m) {
        const nota = window.prompt(m.activo ? '¿Por qué se desactiva este motivo?' : '¿Por qué se reactiva este motivo?');
        if (!nota?.trim())
            return;
        try {
            await activarMotivo(m.id, !m.activo, nota);
            toast(m.activo ? 'Motivo desactivado.' : 'Motivo activado.', 'success');
            void cargar();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cambiar.'), 'error');
        }
    }
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: 0 }, children: "Los motivos que se eligen al marcar que una factura no lleva retenci\u00F3n. La retenci\u00F3n guarda el texto elegido tal como estaba ese d\u00EDa." }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditar('nuevo'), children: "Nuevo motivo" })] }), error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !motivos && !error && _jsx("p", { className: "muted", children: "Leyendo los motivos\u2026" }), motivos?.length === 0 && _jsx("p", { className: "muted", children: "No hay motivos cargados." }), motivos && motivos.length > 0 && (_jsxs("table", { className: "table", style: { fontSize: '.84rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Motivo" }), _jsx("th", { children: "Impuesto" }), _jsx("th", { children: "Vigencia" }), _jsx("th", { children: "Estado" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: motivos.map((m) => (_jsxs("tr", { style: vigenteEn(m) ? undefined : { opacity: 0.6 }, children: [_jsxs("td", { children: [m.texto, m.requiereTexto && _jsx("span", { className: "muted", children: " \u00B7 pide detalle" }), m.fuente && _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: m.fuente })] }), _jsx("td", { children: nombre(m.impuestoClave) }), _jsxs("td", { children: [fechaCorta(m.desde), " \u2013 ", m.hasta ? fechaCorta(m.hasta) : 'sin fin'] }), _jsx("td", { children: !m.activo ? 'Inactivo' : vigenteEn(m) ? 'Vigente' : 'Fuera de vigencia' }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setEditar(m), children: "Editar" }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void alternar(m), children: m.activo ? 'Desactivar' : 'Activar' })] })] }, m.id))) })] })), editar && _jsx(MotivoModal, { motivo: editar === 'nuevo' ? null : editar, impuestos: impuestos, onClose: () => setEditar(null), onHecho: () => { setEditar(null); void cargar(); } })] }));
}
function MotivoModal({ motivo, impuestos, onClose, onHecho }) {
    const [m, setM] = useState(motivo
        ? { impuestoClave: motivo.impuestoClave, texto: motivo.texto, requiereTexto: motivo.requiereTexto, orden: motivo.orden, desde: motivo.desde, hasta: motivo.hasta, fuente: motivo.fuente, activo: motivo.activo }
        : { impuestoClave: null, texto: '', requiereTexto: false, orden: 10, desde: hoyIso(), hasta: null, fuente: null, activo: true });
    const [nota, setNota] = useState(motivo ? '' : 'Alta del motivo');
    const [guardando, setGuardando] = useState(false);
    const falta = faltaEnMotivo(m, nota);
    const set = (p) => setM((x) => ({ ...x, ...p }));
    async function guardar() {
        setGuardando(true);
        try {
            await guardarMotivo(m, nota, motivo?.id);
            toast('Motivo guardado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: motivo ? 'Editar motivo' : 'Nuevo motivo', onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: m.texto, onChange: (e) => set({ texto: e.target.value }), placeholder: "Ej.: el pago no supera el m\u00EDnimo exento" })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Impuesto" }), _jsxs("select", { className: "select", value: m.impuestoClave ?? '', onChange: (e) => set({ impuestoClave: e.target.value || null }), children: [_jsx("option", { value: "", children: "Todos" }), impuestos.map((i) => _jsx("option", { value: i.clave, children: i.nombre ?? labelClave(i.clave) }, i.clave))] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: ROTULO_ORDEN }), _jsx("input", { className: "input mono", inputMode: "numeric", value: String(m.orden), onChange: (e) => { const l = leerEntero(e.target.value, ROTULO_ORDEN, 0); if ('valor' in l)
                                        set({ orden: l.valor }); } }), _jsx("small", { className: "hint muted", children: AYUDA_ORDEN })] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.86rem' }, children: [_jsx("input", { type: "checkbox", checked: m.requiereTexto, onChange: (e) => set({ requiereTexto: e.target.checked }) }), " Pide un detalle escrito"] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: m.desde, onChange: (e) => set({ desde: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: m.hasta ?? '', onChange: (e) => set({ hasta: e.target.value || null }) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px' }, children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: m.fuente ?? '', onChange: (e) => set({ fuente: e.target.value }) })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo del cambio" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: m.texto || nota ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
