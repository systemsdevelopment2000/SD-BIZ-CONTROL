import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { claveRenglon, corregirValor, renglones, crearClaveParametro, faltaEnClave, faltaEnRangoValor, faltaEnValor, historialValor, leerValor, listClavesParametro, listValores, mostrarValor, nuevoValor, valorEnFecha, } from './parametros.repository.js';
import { opcionesImpuestoEnte } from './entes.repository.js';
import { desdeMinimo, fechaCorta, labelClave } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { numeroATexto } from './validarCarga.js';
import { normalizarClave, pistaClave, pistaLeido } from './parametrosNumeros.js';
import { lineaHistorial } from './parametrosR2.js';
import { rotuloAmbito, rotuloAutor, rotuloMotivo, rotuloParametro, rotuloTipoValor, rotuloUnidad } from './rotulos.js';
const nombreValor = (k) => rotuloParametro(k.clave, k.nombre);
const AMBITOS = ['impuesto', 'general'];
const TIPOS_VALOR = ['numero', 'texto', 'si_no'];
const UNIDADES = ['%', 'Bs', 'UT', 'dias'];
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosValores({ puedeEditar }) {
    const [claves, setClaves] = useState(null);
    const [valores, setValores] = useState([]);
    const [impuestos, setImpuestos] = useState([]);
    const [error, setError] = useState(null);
    const [editar, setEditar] = useState(null);
    const [altaClave, setAltaClave] = useState(false);
    const [historial, setHistorial] = useState(null);
    const cargar = useCallback(async () => {
        try {
            const [ks, vs, imps] = await Promise.all([listClavesParametro(), listValores(), opcionesImpuestoEnte().catch(() => [])]);
            setClaves(ks);
            setValores(vs);
            setImpuestos(imps);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los valores.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_parametros', 'retencion_parametro_claves'], () => { void cargar(); });
    const filas = useMemo(() => renglones(claves ?? [], valores), [claves, valores]);
    const nombreImpuesto = (c) => (c ? impuestos.find((i) => i.clave === c)?.nombre ?? labelClave(c) : 'General');
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: 0 }, children: "Cada valor vale desde su fecha. Una retenci\u00F3n se calcula con los valores de la fecha de su factura; si para esa fecha no hay UT cargada, no se registra." }), puedeEditar && (_jsxs("span", { style: { display: 'flex', gap: '.4rem' }, children: [_jsx("button", { type: "button", className: "btn", onClick: () => setEditar({ renglon: null, modo: 'alta' }), children: "Nuevo valor" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => setAltaClave(true), children: "Nueva clave" })] }))] }), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), !claves && !error && _jsx("p", { className: "muted", children: "Leyendo los valores\u2026" }), claves && filas.length === 0 && _jsx("p", { className: "muted", children: "No hay valores cargados." }), filas.length > 0 && (_jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.84rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Valor" }), _jsx("th", { children: "Impuesto" }), _jsx("th", { children: "Hoy" }), _jsx("th", { children: "Desde" }), _jsx("th", { children: "Fuente" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: filas.map((r) => {
                                const hoy = valorEnFecha(r.versiones, r.impuesto, r.clave.clave);
                                return (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("strong", { children: nombreValor(r.clave) }), r.clave.descripcion && _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: r.clave.descripcion })] }), _jsx("td", { children: nombreImpuesto(r.impuesto) }), _jsx("td", { className: "mono", style: { fontWeight: 700 }, children: hoy ? mostrarValor(hoy.valor, r.clave.unidad) : _jsx("span", { className: "muted", children: "Sin valor hoy" }) }), _jsx("td", { children: hoy ? fechaCorta(hoy.desde) : '—' }), _jsx("td", { style: { maxWidth: 260 }, children: hoy?.fuente ?? _jsx("span", { className: "muted", children: "\u2014" }) }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setEditar({ renglon: r, modo: 'nuevo' }), children: "Nuevo valor desde\u2026" }), puedeEditar && hoy && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditar({ renglon: r, modo: 'corregir' }), children: "Corregir" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setHistorial(r), children: "Historial" })] })] }, claveRenglon(r.impuesto, r.clave.clave)));
                            }) })] }) })), editar && claves && (_jsx(ValorModal, { renglon: editar.renglon, modo: editar.modo, claves: claves, filas: filas, impuestos: impuestos, onClose: () => setEditar(null), onHecho: () => { setEditar(null); void cargar(); } })), altaClave && _jsx(ClaveModal, { onClose: () => setAltaClave(false), onHecho: () => { setAltaClave(false); void cargar(); } }), historial && _jsx(HistorialModal, { renglon: historial, nombreImpuesto: nombreImpuesto(historial.impuesto), onClose: () => setHistorial(null) })] }));
}
function CampoValor({ tipo, valor, onValor }) {
    if (tipo === 'si_no') {
        const norm = valor === 'true' || valor === 'si' ? 'si' : valor === 'false' || valor === 'no' ? 'no' : '';
        return (_jsxs("select", { className: "select", value: norm, onChange: (e) => onValor(e.target.value), children: [_jsx("option", { value: "", children: "\u2014 elige \u2014" }), _jsx("option", { value: "si", children: "S\u00ED" }), _jsx("option", { value: "no", children: "No" })] }));
    }
    const pista = tipo === 'numero' ? pistaLeido(valor, 0) : null;
    return (_jsxs(_Fragment, { children: [_jsx("input", { className: `input${tipo === 'numero' ? ' mono' : ''}`, type: "text", inputMode: tipo === 'numero' ? 'decimal' : undefined, value: valor, onChange: (e) => onValor(e.target.value) }), pista && _jsx("small", { className: "hint muted", children: pista })] }));
}
function ValorModal({ renglon, modo, claves, filas, impuestos, onClose, onHecho }) {
    const [clave, setClave] = useState(renglon?.clave.clave ?? claves.find((k) => k.activo)?.clave ?? '');
    const [impuesto, setImpuesto] = useState(renglon?.impuesto ?? '');
    const k = claves.find((x) => x.clave === clave) ?? null;
    const imp = k?.ambito === 'impuesto' ? impuesto || null : null;
    const renglonEfectivo = renglon ?? filas.find((f) => f.clave.clave === clave && f.impuesto === imp) ?? null;
    const vigente = renglonEfectivo ? valorEnFecha(renglonEfectivo.versiones, renglonEfectivo.impuesto, renglonEfectivo.clave.clave) : null;
    const ultima = renglonEfectivo?.versiones[0] ?? null;
    const minimo = modo !== 'corregir' ? desdeMinimo(ultima) : null;
    const [crudo, setCrudo] = useState(vigente ? (typeof vigente.valor === 'number' ? numeroATexto(vigente.valor) : String(vigente.valor)) : '');
    const [desde, setDesde] = useState(minimo && minimo > hoyIso() ? minimo : hoyIso());
    const [fuente, setFuente] = useState(modo === 'corregir' ? vigente?.fuente ?? '' : '');
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const leido = k ? leerValor(k.tipoValor, crudo) : { error: 'Elige qué valor.' };
    const falta = 'error' in leido ? leido.error
        : !k ? 'Elige qué valor.'
            : faltaEnRangoValor(k, leido.valor) ?? (modo === 'corregir' ? (motivo.trim() ? null : 'Indica el motivo de la corrección.')
                : faltaEnValor(k, imp, desde, motivo) ?? (minimo && desde < minimo ? `El valor nuevo tiene que empezar el ${fechaCorta(minimo)} o después.` : null));
    async function guardar() {
        if (falta || !k || 'error' in leido)
            return;
        setGuardando(true);
        try {
            if (modo === 'corregir' && vigente)
                await corregirValor(vigente.id, leido.valor, fuente, motivo, k);
            else
                await nuevoValor(k, { impuestoClave: imp, clave: k.clave, valor: leido.valor, desde, fuente, motivo });
            toast(modo === 'corregir' ? 'Valor corregido.' : 'Valor guardado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar el valor.'), 'error');
            setGuardando(false);
        }
    }
    const impuestoDe = (c) => impuestos.find((i) => i.clave === c)?.nombre ?? labelClave(c);
    const titulo = modo === 'alta' ? 'Nuevo valor' : `${renglon ? nombreValor(renglon.clave) : ''}${renglon?.impuesto ? ` · ${impuestoDe(renglon.impuesto)}` : ''} · ${modo === 'corregir' ? `corregir el vigente desde ${fechaCorta(vigente?.desde)}` : 'nuevo valor'}`;
    return (_jsx(Modal, { title: titulo, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [modo === 'alta' && (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Qu\u00E9 valor" }), _jsx("select", { className: "select", value: clave, onChange: (e) => setClave(e.target.value), children: claves.filter((x) => x.activo).map((x) => _jsx("option", { value: x.clave, children: nombreValor(x) }, x.clave)) })] }), k?.ambito === 'impuesto' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Impuesto" }), _jsxs("select", { className: "select", value: impuesto, onChange: (e) => setImpuesto(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), impuestos.map((i) => _jsx("option", { value: i.clave, children: i.nombre ?? labelClave(i.clave) }, i.clave))] })] }))] })), modo === 'corregir'
                    ? _jsx("p", { className: "muted", style: { fontSize: '.82rem', marginTop: 0 }, children: "Corrige lo que se carg\u00F3 mal, sin cambiar su fecha. Para un valor que cambia desde una fecha, usa \u00ABNuevo valor desde\u2026\u00BB." })
                    : vigente && _jsxs("p", { className: "muted", style: { fontSize: '.82rem', marginTop: 0 }, children: ["Hoy vale ", mostrarValor(vigente.valor, k?.unidad ?? null), " desde el ", fechaCorta(vigente.desde), ". El nuevo lo reemplaza desde su fecha; lo anterior conserva el suyo."] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsxs("label", { children: ["Valor", k?.unidad ? ` (${rotuloUnidad(k.unidad)})` : ''] }), k && _jsx(CampoValor, { tipo: k.tipoValor, valor: crudo, onValor: setCrudo })] }), modo !== 'corregir' && (_jsxs("div", { className: "form-row", style: { flex: '0 1 170px' }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: minimo ?? undefined, onChange: (e) => setDesde(e.target.value) })] }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fuente (providencia, gaceta o acto)" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: crudo || motivo ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
function ClaveModal({ onClose, onHecho }) {
    const [escrita, setEscrita] = useState('');
    const clave = normalizarClave(escrita);
    const [nombre, setNombre] = useState('');
    const [ambito, setAmbito] = useState('impuesto');
    const [tipoValor, setTipoValor] = useState('numero');
    const [unidad, setUnidad] = useState('%');
    const [descripcion, setDescripcion] = useState('');
    const [guardando, setGuardando] = useState(false);
    const falta = faltaEnClave({ clave, nombre, ambito, tipoValor, unidad: unidad || null });
    const pista = pistaClave(escrita, clave);
    async function crear() {
        setGuardando(true);
        try {
            await crearClaveParametro({ clave, nombre, ambito, tipoValor, unidad: unidad || null, descripcion, orden: 50 });
            toast('Clave creada. Ahora cárgale su valor con «Nuevo valor».', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear la clave.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: "Nueva clave de valor", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void crear(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Clave" }), _jsx("input", { className: "input mono", value: escrita, onChange: (e) => setEscrita(e.target.value), placeholder: "Ej.: m\u00EDnimo ISAE" }), pista && _jsx("small", { className: "hint muted", children: pista })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: nombre, onChange: (e) => setNombre(e.target.value) })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "\u00C1mbito" }), _jsx("select", { className: "select", value: ambito, onChange: (e) => setAmbito(e.target.value), children: AMBITOS.map((a) => _jsx("option", { value: a, children: rotuloAmbito(a) }, a)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Tipo" }), _jsx("select", { className: "select", value: tipoValor, onChange: (e) => setTipoValor(e.target.value), children: TIPOS_VALOR.map((t) => _jsx("option", { value: t, children: rotuloTipoValor(t) }, t)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 120px' }, children: [_jsx("label", { children: "Unidad" }), _jsxs("select", { className: "select", value: unidad, onChange: (e) => setUnidad(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), UNIDADES.map((u) => _jsx("option", { value: u, children: rotuloUnidad(u) }, u))] })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Descripci\u00F3n" }), _jsx("input", { className: "input", value: descripcion, onChange: (e) => setDescripcion(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: escrita || nombre ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
function valorLegible(v, unidad) {
    if (v == null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string')
        return mostrarValor(v, unidad);
    return JSON.stringify(v);
}
function HistorialModal({ renglon, nombreImpuesto, onClose }) {
    const [cambios, setCambios] = useState(null);
    useEffect(() => {
        historialValor(renglon.impuesto, renglon.clave.clave).then(setCambios).catch((e) => { toast(mensaje(e, 'No se pudo leer el historial.'), 'error'); setCambios([]); });
    }, [renglon]);
    return (_jsxs(Modal, { title: `${nombreValor(renglon.clave)} · ${nombreImpuesto}`, size: "lg", onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsx("h4", { style: { margin: '0 0 .3rem' }, children: "Vigencias" }), _jsxs("table", { className: "table", style: { fontSize: '.8rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Desde" }), _jsx("th", { children: "Hasta" }), _jsx("th", { children: "Valor" }), _jsx("th", { children: "Fuente" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Qui\u00E9n" })] }) }), _jsx("tbody", { children: renglon.versiones.map((v) => (_jsxs("tr", { children: [_jsx("td", { children: fechaCorta(v.desde) }), _jsx("td", { children: v.hasta ? fechaCorta(v.hasta) : '—' }), _jsx("td", { className: "mono", children: mostrarValor(v.valor, renglon.clave.unidad) }), _jsx("td", { children: v.fuente ?? '—' }), _jsx("td", { children: rotuloMotivo(v.motivo) }), _jsx("td", { children: rotuloAutor(v.actualizadoPor) })] }, v.id))) })] }), _jsx("h4", { style: { margin: '.8rem 0 .3rem' }, children: "Cambios" }), !cambios && _jsx("p", { className: "muted", children: "Leyendo\u2026" }), cambios?.length === 0 && _jsx("p", { className: "muted", children: "Sin cambios registrados." }), cambios?.map((c) => {
                const l = lineaHistorial(c);
                const valor = c.despues?.valor;
                return (_jsxs("div", { style: { fontSize: '.78rem', padding: '.2rem 0', borderBottom: '1px solid var(--border)' }, children: [_jsx("strong", { children: new Date(c.at).toLocaleString('es-VE') }), " \u00B7 ", l.quien, " \u00B7 ", c.antes ? 'Cambio' : 'Alta', _jsxs("div", { className: "muted", children: [l.motivo, valor !== undefined ? ` · valor ${valorLegible(valor, renglon.clave.unidad)}` : ''] })] }, c.id));
            })] }));
}
