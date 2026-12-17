import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { activarSupuesto, faltaEnSupuesto, guardarSupuesto, listSupuestos, supuestoRepetido, vigenteEn, } from './motivosSupuestos.repository.js';
import { opcionesImpuestoEnte } from './entes.repository.js';
import { fechaCorta, labelClave } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { numeroATexto } from './validarCarga.js';
import { AYUDA_ORDEN, ROTULO_ORDEN } from './rotulos.js';
import { leerSupuestoNumeros, normalizarCodigoSupuesto, pistaClave, pistaLeido } from './parametrosNumeros.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosSupuestos({ puedeEditar }) {
    const [supuestos, setSupuestos] = useState(null);
    const [impuestos, setImpuestos] = useState([]);
    const [error, setError] = useState(null);
    const [editar, setEditar] = useState(null);
    const cargar = useCallback(async () => {
        try {
            const [ss, imps] = await Promise.all([listSupuestos(), opcionesImpuestoEnte().catch(() => [])]);
            setSupuestos(ss);
            setImpuestos(imps);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los supuestos.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_supuestos'], () => { void cargar(); });
    const nombre = (c) => impuestos.find((i) => i.clave === c)?.nombre ?? labelClave(c);
    async function alternar(s) {
        const nota = window.prompt(s.activo ? '¿Por qué se desactiva este supuesto?' : '¿Por qué se reactiva este supuesto?');
        if (!nota?.trim())
            return;
        try {
            await activarSupuesto(s.id, !s.activo, nota);
            toast(s.activo ? 'Supuesto desactivado.' : 'Supuesto activado.', 'success');
            void cargar();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cambiar.'), 'error');
        }
    }
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: 0 }, children: "Los supuestos que imponen un % de retenci\u00F3n. Al registrar se ofrecen los vigentes a la fecha de la factura; si se marca m\u00E1s de uno, manda el % mayor." }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditar('nuevo'), children: "Nuevo supuesto" })] }), error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !supuestos && !error && _jsx("p", { className: "muted", children: "Leyendo los supuestos\u2026" }), supuestos?.length === 0 && _jsx("p", { className: "muted", children: "No hay supuestos cargados." }), supuestos && supuestos.length > 0 && (_jsxs("table", { className: "table", style: { fontSize: '.84rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Supuesto" }), _jsx("th", { children: "Impuesto" }), _jsx("th", { children: "%" }), _jsx("th", { children: "Vigencia" }), _jsx("th", { children: "Estado" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: supuestos.map((s) => (_jsxs("tr", { style: vigenteEn(s) ? undefined : { opacity: 0.6 }, children: [_jsxs("td", { children: [s.texto, s.fuente && _jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: s.fuente })] }), _jsx("td", { children: nombre(s.impuestoClave) }), _jsxs("td", { className: "mono", children: [s.pct, " %"] }), _jsxs("td", { children: [fechaCorta(s.desde), " \u2013 ", s.hasta ? fechaCorta(s.hasta) : 'sin fin'] }), _jsx("td", { children: !s.activo ? 'Inactivo' : vigenteEn(s) ? 'Vigente' : 'Fuera de vigencia' }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setEditar(s), children: "Editar" }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void alternar(s), children: s.activo ? 'Desactivar' : 'Activar' })] })] }, s.id))) })] })), editar && _jsx(SupuestoModal, { supuesto: editar === 'nuevo' ? null : editar, supuestos: supuestos ?? [], impuestos: impuestos, onClose: () => setEditar(null), onHecho: () => { setEditar(null); void cargar(); } })] }));
}
function SupuestoModal({ supuesto, supuestos, impuestos, onClose, onHecho }) {
    const [s, setS] = useState(supuesto
        ? { impuestoClave: supuesto.impuestoClave, codigo: supuesto.codigo, texto: supuesto.texto, pct: supuesto.pct, orden: supuesto.orden, desde: supuesto.desde, hasta: supuesto.hasta, fuente: supuesto.fuente, activo: supuesto.activo }
        : { impuestoClave: 'IVA', codigo: '', texto: '', pct: 100, orden: 10, desde: hoyIso(), hasta: null, fuente: null, activo: true });
    const [pctTexto, setPctTexto] = useState(numeroATexto(s.pct));
    const [ordenTexto, setOrdenTexto] = useState(numeroATexto(s.orden));
    const [codigoEscrito, setCodigoEscrito] = useState(s.codigo);
    const pistaCodigo = supuesto ? null : pistaClave(codigoEscrito, s.codigo);
    const [nota, setNota] = useState(supuesto ? '' : 'Alta del supuesto');
    const [guardando, setGuardando] = useState(false);
    const numeros = leerSupuestoNumeros(pctTexto, ordenTexto);
    const datos = { ...s, ...('error' in numeros ? {} : numeros.valor) };
    const falta = 'error' in numeros ? numeros.error
        : faltaEnSupuesto(datos, nota) ?? (supuesto ? null : supuestoRepetido(datos, supuestos));
    const set = (p) => setS((x) => ({ ...x, ...p }));
    async function guardar() {
        if (falta) {
            toast(falta, 'error');
            return;
        }
        setGuardando(true);
        try {
            await guardarSupuesto(datos, nota, supuesto?.id);
            toast('Supuesto guardado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: supuesto ? 'Editar supuesto' : 'Nuevo supuesto', onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Supuesto" }), _jsx("input", { className: "input", value: s.texto, onChange: (e) => set({ texto: e.target.value }) })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Impuesto" }), _jsx("select", { className: "select", value: s.impuestoClave, onChange: (e) => set({ impuestoClave: e.target.value }), disabled: !!supuesto, children: impuestos.map((i) => _jsx("option", { value: i.clave, children: i.nombre ?? labelClave(i.clave) }, i.clave)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "C\u00F3digo" }), _jsx("input", { className: "input mono", value: codigoEscrito, disabled: !!supuesto, onChange: (e) => { setCodigoEscrito(e.target.value); set({ codigo: normalizarCodigoSupuesto(e.target.value) }); } }), pistaCodigo && _jsx("small", { className: "hint muted", children: pistaCodigo })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 100px' }, children: [_jsx("label", { children: "%" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: pctTexto, onChange: (e) => setPctTexto(e.target.value) }), pistaLeido(pctTexto, 0) && _jsx("small", { className: "hint muted", children: pistaLeido(pctTexto, 0) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: ROTULO_ORDEN }), _jsx("input", { className: "input mono", type: "text", inputMode: "numeric", value: ordenTexto, onChange: (e) => setOrdenTexto(e.target.value) }), _jsxs("small", { className: "hint muted", children: [AYUDA_ORDEN, " Vac\u00EDo = 10."] })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: s.desde, onChange: (e) => set({ desde: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: s.hasta ?? '', onChange: (e) => set({ hasta: e.target.value || null }) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px' }, children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: s.fuente ?? '', onChange: (e) => set({ fuente: e.target.value }), placeholder: "Providencia y art\u00EDculo" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo del cambio" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: s.texto || s.codigo || nota || 'error' in numeros ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
