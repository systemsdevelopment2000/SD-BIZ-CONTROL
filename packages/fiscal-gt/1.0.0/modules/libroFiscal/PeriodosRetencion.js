import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { hoyVE } from './../../../../../src/services/gtAdapter.js';
import { listRetenciones, tipoAGt } from './retencionesFiscal.repository.js';
import { opcionesImpuestoEnte } from './entes.repository.js';
import { cambiarDeclara, cambiarVence, conteoDelPeriodo, declararPeriodo, estadoPeriodo, generarPeriodos, listPeriodos, nombrePeriodo, reabrirPeriodo, } from './periodosRetencion.repository.js';
import { fechaCorta, labelClave } from './parametrosR1.js';
import { rotuloAutor, rotuloMotivo } from './rotulos.js';
import { periodosAplicables } from './periodosVista.js';
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
function diasEntre(desdeIso, hastaIso) {
    const ms = 86400000;
    const d1 = new Date(desdeIso + 'T00:00:00').getTime();
    const d2 = new Date(hastaIso + 'T00:00:00').getTime();
    return Math.round((d2 - d1) / ms);
}
function textoVencimientoDias(venceIso, hoyIso) {
    const d = diasEntre(hoyIso, venceIso);
    if (d === 0)
        return 'vence hoy';
    if (d === 1)
        return 'queda 1 día para declarar';
    if (d > 1)
        return `quedan ${d} días para declarar`;
    if (d === -1)
        return 'venció ayer';
    return `venció hace ${Math.abs(d)} días`;
}
const ESTADOS = [
    { key: '', label: 'Todos' }, { key: 'abierto', label: 'Abiertos' }, { key: 'vencido', label: 'Vencidos' },
    { key: 'declarado', label: 'Declarados' }, { key: 'otro_sistema', label: 'Del otro sistema' },
];
const ROTULO = {
    declarado: { texto: '🔒 Declarado', color: 'var(--success)' },
    vencido: { texto: 'Vencido sin declarar', color: 'var(--danger)' },
    abierto: { texto: 'Abierto', color: 'var(--text-muted)' },
    otro_sistema: { texto: 'Lo declara el otro sistema', color: 'var(--text-muted)' },
};
export function PeriodosRetencion({ puedeEditar, impuestosActivos = null, practicaClaves = null, empresaId = null, empresaNombre, }) {
    const anioActual = Number(hoyVE().slice(0, 4)) || new Date().getFullYear();
    const [anio, setAnio] = useState(anioActual);
    const [tipo, setTipo] = useState('');
    const [estado, setEstado] = useState('');
    const [periodos, setPeriodos] = useState(null);
    const [conteos, setConteos] = useState([]);
    const [impuestos, setImpuestos] = useState([]);
    const [error, setError] = useState(null);
    const [trabajando, setTrabajando] = useState(false);
    const [declarar, setDeclarar] = useState(null);
    const [reabrir, setReabrir] = useState(null);
    const [quien, setQuien] = useState(null);
    const cargar = useCallback(async () => {
        try {
            const prefijoAnio = `${anio}-`;
            const [ps, rs, imps] = await Promise.all([
                listPeriodos(anio),
                listRetenciones({ direccion: 'practicada', empresaId: empresaId ?? undefined }),
                opcionesImpuestoEnte().catch(() => []),
            ]);
            setPeriodos(ps);
            setConteos(rs
                .filter((r) => !r.anulada && r.porcentaje > 0 && r.periodo.startsWith(prefijoAnio))
                .map((r) => ({ tipoGt: tipoAGt(r.tipo), periodo: r.periodo, quincena: r.quincena, declarada: r.estado === 'declarada' })));
            setImpuestos(imps);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los períodos.'));
        }
    }, [anio, empresaId]);
    useEffect(() => { setPeriodos(null); void cargar(); }, [cargar]);
    useRealtime(['retencion_periodos', 'retenciones', 'retencion_impuestos', 'retencion_agente_condiciones'], () => { void cargar(); });
    const nombre = (c) => impuestos.find((i) => i.clave === c)?.nombre ?? labelClave(c);
    const aplicables = useMemo(() => periodosAplicables(periodos ?? [], impuestosActivos, practicaClaves, anio, anioActual), [periodos, impuestosActivos, practicaClaves, anio, anioActual]);
    const visibles = useMemo(() => aplicables
        .filter((p) => !tipo || p.tipo === tipo)
        .filter((p) => !estado || estadoPeriodo(p) === estado), [aplicables, tipo, estado]);
    const tiposConPeriodos = useMemo(() => [...new Set(aplicables.map((p) => p.tipo))], [aplicables]);
    async function generar() {
        setTrabajando(true);
        try {
            const n = await generarPeriodos(anio);
            toast(n ? `Se generaron ${n} períodos de ${anio}.` : `Los períodos de ${anio} ya estaban todos.`, n ? 'success' : 'info');
            void cargar();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudieron generar los períodos.'), 'error');
        }
        finally {
            setTrabajando(false);
        }
    }
    async function guardarVence(p, vence) {
        try {
            await cambiarVence(p.id, vence || null);
            toast('Vencimiento guardado.', 'success');
            void cargar();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
        }
    }
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsxs("span", { style: { background: 'rgba(255, 138, 0, 0.12)', color: 'var(--primary)', border: '1px solid rgba(255, 138, 0, 0.25)', padding: '2px 8px', borderRadius: 4, fontWeight: 600, fontSize: '.82rem' }, children: ["\uD83C\uDFE2 ", empresaNombre || 'SD-BIZ'] }), _jsxs("div", { style: { display: 'flex', gap: '.2rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", "aria-label": "A\u00F1o anterior", onClick: () => setAnio((a) => a - 1), children: "\u2039" }), _jsx("strong", { style: { minWidth: 48, textAlign: 'center' }, children: anio }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", "aria-label": "A\u00F1o siguiente", onClick: () => setAnio((a) => a + 1), children: "\u203A" })] }), _jsxs("select", { className: "select", style: { maxWidth: 200 }, value: tipo, onChange: (e) => setTipo(e.target.value), "aria-label": "Impuesto", children: [_jsx("option", { value: "", children: "Todos los impuestos" }), tiposConPeriodos.map((c) => _jsx("option", { value: c, children: nombre(c) }, c))] }), _jsx("div", { role: "group", "aria-label": "Estado", style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap' }, children: ESTADOS.map((x) => (_jsx("button", { type: "button", className: `btn btn-sm ${estado === x.key ? 'btn-primary' : ''}`, "aria-pressed": estado === x.key, onClick: () => setEstado(x.key), children: x.label }, x.key || 'todos'))) }), puedeEditar && _jsx("button", { type: "button", className: "btn", style: { marginLeft: 'auto' }, onClick: () => void generar(), disabled: trabajando, children: trabajando ? 'Generando…' : `Generar períodos de ${anio}` })] }), _jsx("p", { className: "muted", style: { fontSize: '.8rem', marginTop: 0 }, children: "Declarar cierra el per\u00EDodo: sus retenciones pasan a \u00ABdeclarada\u00BB y no se puede registrar ni mover una retenci\u00F3n en \u00E9l hasta reabrirlo (con motivo)." }), error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !periodos && !error && _jsx("p", { className: "muted", children: "Leyendo los per\u00EDodos\u2026" }), periodos && periodos.length === 0 && _jsxs("p", { className: "muted", children: ["No hay per\u00EDodos de ", anio, ".", puedeEditar ? ' Usa «Generar períodos».' : ''] }), periodos && periodos.length > 0 && aplicables.length === 0 && (_jsxs("p", { className: "muted", children: ["Los per\u00EDodos de ", anio, " son de impuestos desactivados en Par\u00E1metros o que el r\u00E9gimen actual no practica. Siguen en la base; cambia el a\u00F1o para consultar los hist\u00F3ricos."] })), periodos && aplicables.length > 0 && visibles.length === 0 && _jsx("p", { className: "muted", children: "Ning\u00FAn per\u00EDodo con ese filtro." }), visibles.length > 0 && tiposConPeriodos.filter((t) => !tipo || t === tipo).map((t) => {
                const lista = visibles.filter((p) => p.tipo === t);
                if (!lista.length)
                    return null;
                const hoy = hoyVE();
                const enCurso = lista.find((p) => p.desde <= hoy && hoy <= p.hasta);
                const vencidos = lista.filter((p) => estadoPeriodo(p) === 'vencido').length;
                const abiertos = lista.filter((p) => !p.declaradoEn).length;
                const proximo = lista.filter((p) => !p.declaradoEn && p.vence && p.vence >= hoy).sort((a, b) => String(a.vence).localeCompare(String(b.vence)))[0];
                const masVencido = lista.filter((p) => !p.declaradoEn && p.vence && p.vence < hoy).sort((a, b) => String(b.vence).localeCompare(String(a.vence)))[0];
                return (_jsxs("details", { open: !!tipo, className: "card", style: { marginBottom: '.5rem', padding: '.5rem .75rem' }, children: [_jsxs("summary", { style: { cursor: 'pointer', display: 'flex', gap: '.8rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsx("strong", { style: { fontSize: '1rem' }, children: nombre(t) }), _jsxs("div", { style: { fontSize: '.82rem', display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }, children: [enCurso ? (_jsxs("span", { style: { background: 'rgba(34, 197, 94, 0.15)', color: 'var(--success)', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }, children: ["\uD83D\uDFE2 En curso: ", nombrePeriodo(enCurso)] })) : (_jsx("span", { style: { background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)', padding: '2px 8px', borderRadius: 4 }, children: "\u26A0\uFE0F Sin per\u00EDodo en curso configurado" })), _jsxs("span", { className: "muted", children: ["\u00B7 ", abiertos, " sin declarar"] }), vencidos > 0 && _jsxs("span", { style: { color: ROTULO.vencido.color, fontWeight: 700 }, children: ["\u00B7 ", vencidos, " vencido", vencidos === 1 ? '' : 's'] }), proximo?.vence && (_jsxs("span", { style: { background: diasEntre(hoy, proximo.vence) <= 5 ? 'rgba(234, 179, 8, 0.15)' : 'rgba(255, 255, 255, 0.05)', color: diasEntre(hoy, proximo.vence) <= 5 ? 'var(--warning)' : 'var(--text-muted)', padding: '2px 6px', borderRadius: 4, fontWeight: 600 }, children: ["\u23F0 Pr\u00F3ximo a vencer: ", nombrePeriodo(proximo), " (", textoVencimientoDias(proximo.vence, hoy), " \u00B7 vence ", fechaCorta(proximo.vence), ")"] })), !proximo && masVencido?.vence && (_jsxs("span", { style: { background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)', padding: '2px 6px', borderRadius: 4, fontWeight: 600 }, children: ["\uD83D\uDEA8 ", nombrePeriodo(masVencido), " (", textoVencimientoDias(masVencido.vence, hoy), ")"] }))] })] }), _jsx("div", { style: { overflowX: 'auto', marginTop: '.6rem' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Per\u00EDodo" }), _jsx("th", { children: "Del" }), _jsx("th", { children: "Vencimiento" }), _jsx("th", { children: "Retenciones" }), _jsx("th", { children: "Qui\u00E9n declara" }), _jsx("th", { children: "Estado" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: lista.map((p) => {
                                            const est = estadoPeriodo(p);
                                            const c = conteoDelPeriodo(p, conteos);
                                            const esEsteEnCurso = enCurso?.id === p.id;
                                            const diasRestantes = p.vence ? diasEntre(hoy, p.vence) : null;
                                            return (_jsxs("tr", { style: esEsteEnCurso ? { background: 'rgba(34, 197, 94, 0.05)' } : undefined, children: [_jsxs("td", { children: [_jsx("strong", { children: nombrePeriodo(p) }), esEsteEnCurso && (_jsx("span", { style: { background: 'rgba(34, 197, 94, 0.2)', color: 'var(--success)', padding: '1px 5px', borderRadius: 3, fontSize: '.7rem', fontWeight: 700, marginLeft: 6 }, children: "Actual en curso" }))] }), _jsxs("td", { children: [fechaCorta(p.desde), " \u2013 ", fechaCorta(p.hasta)] }), _jsx("td", { children: _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [puedeEditar && !p.declaradoEn
                                                                    ? _jsx("input", { className: "input", type: "date", defaultValue: p.vence ?? '', style: { maxWidth: 140, padding: '2px 6px', fontSize: '.8rem' }, onBlur: (e) => { if ((e.target.value || null) !== p.vence)
                                                                            void guardarVence(p, e.target.value); }, "aria-label": `Vencimiento de ${nombrePeriodo(p)}` }, p.vence ?? 'sin-vence')
                                                                    : _jsx("span", { children: fechaCorta(p.vence) }), p.vence && !p.declaradoEn && diasRestantes !== null && (_jsx("span", { style: {
                                                                        fontSize: '.72rem',
                                                                        fontWeight: diasRestantes <= 5 ? 700 : 500,
                                                                        color: diasRestantes < 0 ? 'var(--danger)' : diasRestantes <= 5 ? 'var(--warning)' : 'var(--text-muted)',
                                                                        background: diasRestantes < 0 ? 'rgba(239, 68, 68, 0.12)' : diasRestantes <= 5 ? 'rgba(234, 179, 8, 0.12)' : 'transparent',
                                                                        padding: diasRestantes <= 5 ? '1px 5px' : 0,
                                                                        borderRadius: 3,
                                                                        whiteSpace: 'nowrap',
                                                                    }, children: diasRestantes === 0 ? '¡Vence hoy!' : diasRestantes > 0 ? `Quedan ${diasRestantes} d.` : `Venció hace ${Math.abs(diasRestantes)} d.` }))] }) }), _jsxs("td", { children: [c.total, c.declaradas ? _jsxs("span", { className: "muted", children: [" \u00B7 ", c.declaradas, " declarada", c.declaradas === 1 ? '' : 's'] }) : ''] }), _jsxs("td", { children: [p.declara === 'gt' ? 'Este sistema' : 'Otro sistema', puedeEditar && !p.declaradoEn && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setQuien(p), children: "Cambiar" })] }), _jsxs("td", { children: [_jsx("span", { style: { color: ROTULO[est].color, fontWeight: est === 'vencido' ? 700 : 400 }, children: ROTULO[est].texto }), p.declaradoEn && _jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: [fechaCorta(p.declaradoEn), p.declaradoPor ? ` · ${rotuloAutor(p.declaradoPor)}` : ''] }), !p.declaradoEn && p.reabiertoEn && _jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: ["Reabierto ", fechaCorta(p.reabiertoEn), ": ", rotuloMotivo(p.reabiertoMotivo)] })] }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [puedeEditar && !p.declaradoEn && p.declara === 'gt' && _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => setDeclarar(p), children: "Declarar" }), puedeEditar && p.declaradoEn && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setReabrir(p), children: "Reabrir" })] })] }, p.id));
                                        }) })] }) })] }, t));
            }), declarar && (_jsx(DeclararModal, { periodo: declarar, nombre: `${nombre(declarar.tipo)} · ${nombrePeriodo(declarar)}`, pendientes: (() => { const c = conteoDelPeriodo(declarar, conteos); return c.total - c.declaradas; })(), onClose: () => setDeclarar(null), onHecho: () => { setDeclarar(null); void cargar(); } })), reabrir && _jsx(ReabrirModal, { periodo: reabrir, nombre: `${nombre(reabrir.tipo)} · ${nombrePeriodo(reabrir)}`, onClose: () => setReabrir(null), onHecho: () => { setReabrir(null); void cargar(); } }), quien && _jsx(DeclaraModal, { periodo: quien, nombre: `${nombre(quien.tipo)} · ${nombrePeriodo(quien)}`, onClose: () => setQuien(null), onHecho: () => { setQuien(null); void cargar(); } })] }));
}
function DeclararModal({ periodo, nombre, pendientes, onClose, onHecho }) {
    const [trabajando, setTrabajando] = useState(false);
    async function confirmar() {
        setTrabajando(true);
        try {
            const r = await declararPeriodo(periodo.id);
            toast(r.mensaje, r.enCero ? 'info' : 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo declarar.'), 'error');
            setTrabajando(false);
        }
    }
    return (_jsx(Modal, { title: `Declarar ${nombre}`, compact: true, onClose: () => !trabajando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: trabajando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void confirmar(), disabled: trabajando, children: trabajando ? 'Declarando…' : 'Declarar' })] })), children: _jsxs("p", { style: { fontSize: '.86rem' }, children: [pendientes
                    ? `${pendientes} retención${pendientes === 1 ? '' : 'es'} pasa${pendientes === 1 ? '' : 'n'} a «declarada».`
                    : 'No hay retenciones por declarar: queda como declaración en cero.', ' ', "Despu\u00E9s no se puede registrar ni mover una retenci\u00F3n en este per\u00EDodo hasta reabrirlo."] }) }));
}
function ReabrirModal({ periodo, nombre, onClose, onHecho }) {
    const [motivo, setMotivo] = useState('');
    const [trabajando, setTrabajando] = useState(false);
    async function confirmar() {
        setTrabajando(true);
        try {
            const r = await reabrirPeriodo(periodo.id, motivo);
            toast(r.mensaje, r.enCero ? 'info' : 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo reabrir.'), 'error');
            setTrabajando(false);
        }
    }
    return (_jsxs(Modal, { title: `Reabrir ${nombre}`, compact: true, onClose: () => !trabajando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: trabajando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void confirmar(), disabled: trabajando || !motivo.trim(), children: trabajando ? 'Reabriendo…' : 'Reabrir' })] })), children: [_jsx("p", { style: { fontSize: '.86rem' }, children: "Sus retenciones declaradas vuelven a \u00ABregistrada\u00BB y el per\u00EDodo admite cambios otra vez. Queda en el historial." }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), autoFocus: true })] })] }));
}
function DeclaraModal({ periodo, nombre, onClose, onHecho }) {
    const [declara, setDeclara] = useState(periodo.declara === 'gt' ? 'otro_sistema' : 'gt');
    const [motivo, setMotivo] = useState('');
    const [trabajando, setTrabajando] = useState(false);
    async function confirmar() {
        setTrabajando(true);
        try {
            await cambiarDeclara(periodo.id, declara, motivo);
            toast('Guardado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cambiar.'), 'error');
            setTrabajando(false);
        }
    }
    return (_jsxs(Modal, { title: `Quién declara ${nombre}`, compact: true, onClose: () => !trabajando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: trabajando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void confirmar(), disabled: trabajando || !motivo.trim(), children: trabajando ? 'Guardando…' : 'Guardar' })] })), children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Lo declara" }), _jsxs("select", { className: "select", value: declara, onChange: (e) => setDeclara(e.target.value), children: [_jsx("option", { value: "gt", children: "Este sistema" }), _jsx("option", { value: "otro_sistema", children: "El otro sistema" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }));
}
