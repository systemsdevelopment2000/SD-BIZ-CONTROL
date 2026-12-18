import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { toast } from './../../shared/ui/Toast.js';
import { errorMinuta, filaAcuerdoVacia, filaAvanceVacia, filaParticipanteVacia, } from './minutaModelo.js';
import { borradorDesdeMinuta, filaTieneContenido, participanteDesdePersonal } from './minutaBorrador.js';
import { actualizarMinuta, crearMinuta } from './minutas.repository.js';
import { listPersonal } from './personal.repository.js';
const agregar = (set, vacia) => () => set((prev) => [...prev, vacia()]);
const quitar = (set) => (i) => set((prev) => prev.filter((_, j) => j !== i));
const cambiar = (set, i, parche) => set((prev) => prev.map((f, j) => (j === i ? { ...f, ...parche } : f)));
function AreaCrece({ value, onChange, rows = 2 }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el)
            return;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
    }, [value]);
    return (_jsx("textarea", { ref: ref, className: "input", rows: rows, value: value, onChange: (e) => onChange(e.target.value), onInput: (e) => {
            const el = e.currentTarget;
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
        }, style: { resize: 'vertical', overflow: 'hidden' } }));
}
function Papelera({ onClick, campos }) {
    const [confirmando, setConfirmando] = useState(false);
    return (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Quitar fila", "aria-label": "Quitar fila", onClick: () => (filaTieneContenido(campos) ? setConfirmando(true) : onClick()), children: "\uD83D\uDDD1" }), confirmando && (_jsx(ConfirmDialog, { title: "Quitar fila", danger: true, confirmText: "S\u00ED, quitar", message: "Esta fila tiene datos escritos. Si la quit\u00E1s, se pierden. \u00BFSeguro que quer\u00E9s quitarla?", onConfirm: () => { setConfirmando(false); onClick(); }, onCancel: () => setConfirmando(false) }))] }));
}
function BotonAgregar({ onClick }) {
    return (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { marginTop: '.4rem' }, onClick: onClick, children: "+ Agregar fila" }));
}
function Seccion({ titulo, children }) {
    return (_jsxs("section", { style: { marginBottom: '1.2rem' }, children: [_jsx("h4", { style: { margin: '0 0 .5rem' }, children: titulo }), children] }));
}
const pctATexto = (n) => (n === null || n === undefined ? '' : String(n));
const textoAPct = (s) => (s.trim() === '' ? null : Number(s));
export function MinutaEditorModal(props) {
    return _jsx(MinutaEditorForm, { ...props }, props.minuta?.id ?? 'nueva');
}
function MinutaEditorForm({ minuta, actor, onClose, onGuardada }) {
    const [inicial] = useState(() => borradorDesdeMinuta(minuta));
    const [fecha, setFecha] = useState(inicial.fecha);
    const [lugar, setLugar] = useState(inicial.lugar);
    const [horaInicio, setHoraInicio] = useState(inicial.hora_inicio);
    const [objetivo, setObjetivo] = useState(inicial.objetivo);
    const [ordenDia, setOrdenDia] = useState(inicial.orden_dia);
    const [participantes, setParticipantes] = useState(inicial.participantes);
    const [acuerdos, setAcuerdos] = useState(inicial.acuerdos);
    const [otrosAsuntos, setOtrosAsuntos] = useState(inicial.otros_asuntos);
    const [proximaFecha, setProximaFecha] = useState(inicial.proxima_fecha);
    const [proximosPuntos, setProximosPuntos] = useState(inicial.proximos_puntos);
    const [avances, setAvances] = useState(inicial.avances);
    const [observaciones, setObservaciones] = useState(inicial.observaciones);
    const [estado, setEstado] = useState(inicial.estado);
    const [anexar, setAnexar] = useState(inicial.anexar_adjuntos_pdf);
    const [personal, setPersonal] = useState([]);
    const [ocupado, setOcupado] = useState(false);
    const [confirmaSalir, setConfirmaSalir] = useState(false);
    useEffect(() => {
        let vivo = true;
        listPersonal(true)
            .then((l) => { if (vivo)
            setPersonal(l); })
            .catch(() => {
            if (vivo)
                toast('No se pudo cargar el personal. Igual podés escribir a los participantes a mano.', 'error');
        });
        return () => { vivo = false; };
    }, []);
    function elegirPersona(i, personalId) {
        const p = personal.find((x) => x.id === personalId);
        setParticipantes((prev) => prev.map((fila, j) => (j !== i ? fila : (p ? participanteDesdePersonal(p) : { ...fila, personal_id: null }))));
    }
    const armarBorrador = () => ({
        fecha, lugar, hora_inicio: horaInicio, objetivo, orden_dia: ordenDia, participantes,
        acuerdos, otros_asuntos: otrosAsuntos, proxima_fecha: proximaFecha || null,
        proximos_puntos: proximosPuntos, avances, observaciones, estado, anexar_adjuntos_pdf: anexar,
    });
    function intentarCerrar() {
        if (ocupado)
            return;
        const cambios = JSON.stringify(armarBorrador())
            !== JSON.stringify({ ...inicial, proxima_fecha: inicial.proxima_fecha || null });
        if (cambios)
            setConfirmaSalir(true);
        else
            onClose();
    }
    async function guardar() {
        const borrador = armarBorrador();
        const error = errorMinuta(borrador);
        if (error) {
            toast(error, 'error');
            return;
        }
        setOcupado(true);
        try {
            const guardada = minuta
                ? await actualizarMinuta(minuta.id, borrador, actor)
                : await crearMinuta(borrador, actor);
            toast(minuta ? 'Minuta actualizada.' : 'Minuta guardada.', 'success');
            onGuardada(guardada);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar la minuta.', 'error');
        }
        finally {
            setOcupado(false);
        }
    }
    const titulo = minuta ? `Minuta ${minuta.numero}` : 'Nueva minuta de reunión';
    return (_jsxs(_Fragment, { children: [_jsxs(Modal, { size: "xl", title: titulo, onClose: intentarCerrar, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", disabled: ocupado, onClick: intentarCerrar, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", disabled: ocupado, onClick: () => void guardar(), children: ocupado ? 'Guardando…' : 'Guardar minuta' })] }), children: [_jsxs(Seccion, { titulo: "Datos de la reuni\u00F3n", children: [_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha *" }), _jsx(FechaInput, { value: fecha, onChange: setFecha })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hora de inicio" }), _jsx("input", { className: "input", type: "time", value: horaInicio, onChange: (e) => setHoraInicio(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Lugar" }), _jsx("input", { className: "input", value: lugar, onChange: (e) => setLugar(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Estado" }), _jsxs("select", { className: "input", value: estado, onChange: (e) => setEstado(e.target.value), children: [_jsx("option", { value: "borrador", children: "Borrador" }), _jsx("option", { value: "finalizada", children: "Finalizada" })] })] })] }), _jsxs("div", { className: "form-row", style: { marginTop: '.5rem' }, children: [_jsx("label", { children: "Objetivo de la reuni\u00F3n *" }), _jsx(AreaCrece, { value: objetivo, onChange: setObjetivo })] })] }), _jsxs(Seccion, { titulo: "Orden del d\u00EDa", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: '2.5rem' }, children: "#" }), _jsx("th", { children: "Punto" }), _jsx("th", { style: { width: '3rem' } })] }) }), _jsx("tbody", { children: ordenDia.map((t, i) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: i + 1 }), _jsx("td", { children: _jsx(AreaCrece, { value: t, rows: 1, onChange: (v) => setOrdenDia((prev) => prev.map((x, j) => (j === i ? v : x))) }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx(Papelera, { campos: [t], onClick: () => quitar(setOrdenDia)(i) }) })] }, i))) })] }) }), _jsx(BotonAgregar, { onClick: agregar(setOrdenDia, () => '') })] }), _jsxs(Seccion, { titulo: "Participantes", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { minWidth: '11rem' }, children: "Elegir del personal" }), _jsx("th", { children: "Nombre" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { width: '3rem' } })] }) }), _jsx("tbody", { children: participantes.map((p, i) => {
                                                const enLista = !p.personal_id || personal.some((x) => x.id === p.personal_id);
                                                return (_jsxs("tr", { children: [_jsx("td", { children: _jsxs("select", { className: "input", value: p.personal_id ?? '', onChange: (e) => elegirPersona(i, e.target.value), children: [_jsx("option", { value: "", children: "Invitado externo" }), !enLista && _jsx("option", { value: p.personal_id ?? '', children: p.nombre || 'Persona del personal' }), personal.map((x) => (_jsxs("option", { value: x.id, children: [`${x.nombre} ${x.apellido ?? ''}`.trim(), x.cargo ? ` · ${x.cargo}` : ''] }, x.id)))] }) }), _jsx("td", { children: _jsx("input", { className: "input", value: p.nombre, onChange: (e) => cambiar(setParticipantes, i, { nombre: e.target.value }) }) }), _jsx("td", { children: _jsx("input", { className: "input", value: p.cargo, onChange: (e) => cambiar(setParticipantes, i, { cargo: e.target.value }) }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx(Papelera, { campos: [p.nombre, p.cargo], onClick: () => quitar(setParticipantes)(i) }) })] }, i));
                                            }) })] }) }), _jsx(BotonAgregar, { onClick: agregar(setParticipantes, filaParticipanteVacia) }), _jsx("small", { className: "muted", style: { display: 'block', marginTop: '.4rem' }, children: "La firma se hace sobre el papel: esta columna sale en blanco en el PDF." })] }), _jsxs(Seccion, { titulo: "Acuerdos y compromisos", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { minWidth: '9rem' }, children: "Responsable" }), _jsx("th", { children: "Actividad" }), _jsx("th", { style: { minWidth: '10rem' }, children: "Fecha de compromiso" }), _jsx("th", { style: { width: '3rem' } })] }) }), _jsx("tbody", { children: acuerdos.map((a, i) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("input", { className: "input", value: a.responsable, onChange: (e) => cambiar(setAcuerdos, i, { responsable: e.target.value }) }) }), _jsx("td", { children: _jsx(AreaCrece, { value: a.actividad, rows: 1, onChange: (v) => cambiar(setAcuerdos, i, { actividad: v }) }) }), _jsx("td", { children: _jsx(FechaInput, { value: a.fecha_compromiso ?? '', onChange: (iso) => cambiar(setAcuerdos, i, { fecha_compromiso: iso || null }) }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx(Papelera, { campos: [a.responsable, a.actividad, a.fecha_compromiso], onClick: () => quitar(setAcuerdos)(i) }) })] }, i))) })] }) }), _jsx(BotonAgregar, { onClick: agregar(setAcuerdos, filaAcuerdoVacia) })] }), _jsx(Seccion, { titulo: "Otros asuntos", children: _jsx(AreaCrece, { value: otrosAsuntos, onChange: setOtrosAsuntos, rows: 3 }) }), _jsxs(Seccion, { titulo: "Pr\u00F3xima reuni\u00F3n", children: [_jsxs("div", { className: "form-row", style: { maxWidth: '14rem', marginBottom: '.5rem' }, children: [_jsx("label", { children: "Fecha" }), _jsx(FechaInput, { value: proximaFecha ?? '', onChange: (iso) => setProximaFecha(iso || null) })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: '2.5rem' }, children: "#" }), _jsx("th", { children: "Puntos a tratar" }), _jsx("th", { style: { width: '3rem' } })] }) }), _jsx("tbody", { children: proximosPuntos.map((t, i) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: i + 1 }), _jsx("td", { children: _jsx(AreaCrece, { value: t, rows: 1, onChange: (v) => setProximosPuntos((prev) => prev.map((x, j) => (j === i ? v : x))) }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx(Papelera, { campos: [t], onClick: () => quitar(setProximosPuntos)(i) }) })] }, i))) })] }) }), _jsx(BotonAgregar, { onClick: agregar(setProximosPuntos, () => '') })] }), _jsxs(Seccion, { titulo: "Seguimiento de avances", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { minWidth: '10rem' }, children: "Actividad" }), _jsx("th", { style: { minWidth: '8rem' }, children: "Responsable" }), _jsx("th", { style: { minWidth: '9.5rem' }, children: "Fecha programada" }), _jsx("th", { style: { minWidth: '9.5rem' }, children: "Fecha de revisi\u00F3n" }), _jsx("th", { style: { width: '5.5rem' }, children: "% inicial" }), _jsx("th", { style: { minWidth: '10rem' }, children: "Revisi\u00F3n final" }), _jsx("th", { style: { width: '5.5rem' }, children: "% avance" }), _jsx("th", { style: { width: '3rem' } })] }) }), _jsx("tbody", { children: avances.map((a, i) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx(AreaCrece, { value: a.actividad, rows: 1, onChange: (v) => cambiar(setAvances, i, { actividad: v }) }) }), _jsx("td", { children: _jsx("input", { className: "input", value: a.responsable, onChange: (e) => cambiar(setAvances, i, { responsable: e.target.value }) }) }), _jsx("td", { children: _jsx(FechaInput, { value: a.fecha_programada ?? '', onChange: (iso) => cambiar(setAvances, i, { fecha_programada: iso || null }) }) }), _jsx("td", { children: _jsx(FechaInput, { value: a.revision_fecha ?? '', onChange: (iso) => cambiar(setAvances, i, { revision_fecha: iso || null }) }) }), _jsx("td", { children: _jsx("input", { className: "input", type: "number", min: 0, max: 100, inputMode: "decimal", value: pctATexto(a.pct_inicial), onChange: (e) => cambiar(setAvances, i, { pct_inicial: textoAPct(e.target.value) }) }) }), _jsx("td", { children: _jsx(AreaCrece, { value: a.revision_final, rows: 1, onChange: (v) => cambiar(setAvances, i, { revision_final: v }) }) }), _jsx("td", { children: _jsx("input", { className: "input", type: "number", min: 0, max: 100, inputMode: "decimal", value: pctATexto(a.pct_avance), onChange: (e) => cambiar(setAvances, i, { pct_avance: textoAPct(e.target.value) }) }) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx(Papelera, { campos: [a.actividad, a.responsable, a.fecha_programada, a.revision_fecha, a.pct_inicial, a.revision_final, a.pct_avance], onClick: () => quitar(setAvances)(i) }) })] }, i))) })] }) }), _jsx(BotonAgregar, { onClick: agregar(setAvances, filaAvanceVacia) })] }), _jsx(Seccion, { titulo: "Observaciones", children: _jsx(AreaCrece, { value: observaciones, onChange: setObservaciones, rows: 3 }) }), _jsxs("label", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', fontSize: '.88rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: anexar, onChange: (e) => setAnexar(e.target.checked) }), "Anexar las fotos al final del PDF"] })] }), confirmaSalir && (_jsx(ConfirmDialog, { title: "Descartar cambios", danger: true, confirmText: "S\u00ED, descartar", message: "Hay datos escritos que no se han guardado. Si cerr\u00E1s ahora, se pierden. \u00BFSeguro que quer\u00E9s descartarlos?", onConfirm: () => { setConfirmaSalir(false); onClose(); }, onCancel: () => setConfirmaSalir(false) }))] }));
}
