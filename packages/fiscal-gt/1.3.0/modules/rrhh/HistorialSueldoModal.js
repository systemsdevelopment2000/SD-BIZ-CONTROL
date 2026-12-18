import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Quien } from './../../shared/ui/Quien.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { MOTIVOS_SUELDO, MOTIVO_SIN_REGISTRAR, errorCambioSueldo, etiquetaVariacion, motivoFinal, variacionSueldo, } from './sueldos.js';
import { borrarRenglonSueldo, cambiarSueldo, listHistorialSueldo, registrarSueldoHistorico } from './sueldos.repository.js';
import { MOTIVO_HISTORICO, errorSueldoHistorico, topeHistorico } from './sueldosHistoricos.js';
import { descargarHistorialSueldoPdf } from './historialSueldoPdf.js';
const hoy = () => new Date().toISOString().slice(0, 10);
export function HistorialSueldoModal({ persona, canWrite, isAdmin, onClose, onCambio, }) {
    const [filas, setFilas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [modo, setModo] = useState('cambio');
    const [guardando, setGuardando] = useState(false);
    const [porBorrar, setPorBorrar] = useState(null);
    const [monto, setMonto] = useState('');
    const [motivo, setMotivo] = useState(MOTIVOS_SUELDO[0]);
    const [otro, setOtro] = useState('');
    const [desde, setDesde] = useState(hoy());
    const [nota, setNota] = useState('');
    const actual = Number(persona.sueldo_base) || 0;
    const recargar = useCallback(async () => {
        try {
            setFilas(await listHistorialSueldo(persona.id));
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar el historial');
        }
        finally {
            setCargando(false);
        }
    }, [persona.id]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal_sueldos'], () => { void recargar(); });
    const montoNum = useMemo(() => {
        const t = monto.trim().replace(',', '.');
        if (!t)
            return null;
        const n = Number(t);
        return Number.isFinite(n) ? n : NaN;
    }, [monto]);
    const motivoElegido = motivoFinal(motivo, otro);
    const tope = topeHistorico(filas);
    const errorActual = () => modo === 'historico'
        ? errorSueldoHistorico(montoNum, desde, motivoElegido, tope, hoy(), filas.map((r) => r.fecha))
        : errorCambioSueldo(actual, montoNum, motivoElegido);
    const problema = abierto ? errorActual() : null;
    const previa = modo === 'cambio' && montoNum != null && Number.isFinite(montoNum) ? variacionSueldo(actual, montoNum) : null;
    const motivos = modo === 'historico' ? [MOTIVO_HISTORICO, ...MOTIVOS_SUELDO] : MOTIVOS_SUELDO;
    const maxHistorico = (() => {
        if (!tope)
            return hoy();
        const d = new Date(`${tope}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - 1);
        return d.toISOString().slice(0, 10);
    })();
    function abrir(m) {
        limpiar();
        setModo(m);
        setAbierto(true);
        setError(null);
        if (m === 'historico') {
            setMotivo(MOTIVO_HISTORICO);
            setDesde('');
        }
    }
    function limpiar() {
        setMonto('');
        setMotivo(MOTIVOS_SUELDO[0]);
        setOtro('');
        setDesde(hoy());
        setNota('');
    }
    async function guardar() {
        const err = errorActual();
        if (err) {
            setError(err);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            if (modo === 'historico') {
                await registrarSueldoHistorico({
                    personalId: persona.id, fecha: desde, sueldo: Number(montoNum),
                    motivo: motivoElegido, nota: nota.trim() || null,
                });
                toast('Sueldo histórico agregado. El sueldo de hoy no cambió.', 'success');
                limpiar();
                setAbierto(false);
                await recargar();
                return;
            }
            await cambiarSueldo({
                personalId: persona.id,
                sueldoNuevo: Number(montoNum),
                motivo: motivoElegido,
                fecha: desde || null,
                nota: nota.trim() || null,
            });
            toast('Sueldo cambiado y registrado en el historial', 'success');
            limpiar();
            setAbierto(false);
            await recargar();
            onCambio();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cambiar el sueldo');
        }
        finally {
            setGuardando(false);
        }
    }
    async function borrar(r) {
        setPorBorrar(null);
        try {
            await borrarRenglonSueldo(r.id);
            await recargar();
            toast('Renglón borrado', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo borrar', 'error');
        }
    }
    const nombre = `${persona.nombre} ${persona.apellido ?? ''}`.trim();
    const variacionPorBorrar = porBorrar ? variacionSueldo(porBorrar.sueldo_anterior, porBorrar.sueldo_nuevo) : null;
    return (_jsxs(Modal, { title: `Historial de sueldo · ${nombre}`, size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", disabled: !filas.length, onClick: () => { void descargarHistorialSueldoPdf(persona, filas).catch((e) => toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error')); }, title: "El papel que respalda el aumento, para el expediente", children: "\u2193 PDF" }), _jsx("button", { className: "btn btn-ghost", disabled: !filas.length, onClick: () => { void import('./historialSalarialReportes.js').then((m) => m.descargarHistorialSueldoExcel(persona, filas)).catch((e) => toast(e instanceof Error ? e.message : 'No se pudo generar el Excel', 'error')); }, title: "El mismo historial en Excel", children: "\u2193 Excel" }), canWrite && !abierto && (_jsx("button", { className: "btn btn-ghost", onClick: () => abrir('historico'), title: "Cargar un sueldo viejo (de a\u00F1os anteriores) sin cambiar el sueldo de hoy", children: "\uD83D\uDCDC Agregar sueldo anterior" })), canWrite && !abierto && (_jsx("button", { className: "btn btn-primary", onClick: () => abrir('cambio'), children: "\uD83D\uDCB5 Cambiar sueldo" })), canWrite && abierto && (_jsx("button", { className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando || !!problema, children: guardando ? 'Guardando…' : modo === 'historico' ? 'Guardar sueldo anterior' : 'Guardar el cambio' }))] }), children: [error && (_jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Sueldo base mensual hoy" }), _jsx("div", { className: "tira-valor mono", children: actual > 0 ? money(actual) : '—' })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Cambios registrados" }), _jsx("div", { className: "tira-valor mono", children: filas.length })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "\u00DAltimo cambio" }), _jsx("div", { className: "tira-valor mono", style: { fontSize: '.95rem' }, children: filas.length ? date(filas[0].fecha) : '—' })] })] }), abierto && (_jsxs("div", { className: "card", style: { marginBottom: '.8rem', padding: '.8rem' }, children: [modo === 'historico' && (_jsxs("div", { className: "aviso info sm", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDCDC" }), _jsxs("div", { children: ["Sueldo ", _jsx("strong", { children: "anterior" }), ": queda en el historial con su fecha, pero ", _jsx("strong", { children: "no cambia el sueldo de hoy" }), ".", tope ? _jsxs(_Fragment, { children: [" Tiene que ser antes del ", date(tope), " (sueldo vigente)."] }) : null] })] })), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: modo === 'historico' ? 'Sueldo que ganaba (USD, mensual) *' : 'Sueldo nuevo (USD, mensual) *' }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", autoFocus: true, value: monto, onChange: (e) => setMonto(e.target.value), placeholder: "0,00" }), previa && previa.sentido !== 'igual' && (_jsxs("small", { style: { color: previa.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: [etiquetaVariacion(previa), " respecto de ", money(actual)] }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: modo === 'historico' ? 'Desde cuándo regía *' : 'Desde cuándo rige *' }), _jsx("input", { className: "input", type: "date", value: desde, max: modo === 'historico' ? maxHistorico : undefined, onChange: (e) => setDesde(e.target.value) }), _jsx("small", { className: "muted", children: modo === 'historico'
                                            ? 'Si solo sabes el año, pon el 1 de enero de ese año.'
                                            : 'Puede ser anterior a hoy: queda guardado también el día en que se cargó.' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo del cambio *" }), _jsx("select", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), children: motivos.map((m) => _jsx("option", { value: m, children: m }, m)) }), motivo === 'Otro' && (_jsx("input", { className: "input", style: { marginTop: '.35rem' }, value: otro, onChange: (e) => setOtro(e.target.value), placeholder: "Escribe el motivo" }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nota (opcional)" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value), placeholder: "Ej. acordado en reuni\u00F3n del 20/09" })] })] }), problema && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problema })] })), _jsx("button", { className: "btn btn-sm btn-ghost", style: { marginTop: '.5rem' }, onClick: () => { setAbierto(false); setError(null); }, disabled: guardando, children: "Cancelar" })] })), cargando && _jsx("p", { className: "muted", children: "Cargando\u2026" }), !cargando && !filas.length && (_jsx(EmptyState, { icon: "\uD83D\uDCB5", message: "Todav\u00EDa no hay cambios de sueldo registrados para esta persona." })), !cargando && !!filas.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Desde" }), _jsx("th", { style: { textAlign: 'right' }, children: "Antes" }), _jsx("th", { style: { textAlign: 'right' }, children: "Despu\u00E9s" }), _jsx("th", { style: { textAlign: 'right' }, children: "Variaci\u00F3n" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Cargado" }), isAdmin && _jsx("th", {})] }) }), _jsx("tbody", { children: filas.map((r) => {
                                const v = variacionSueldo(r.sueldo_anterior, r.sueldo_nuevo);
                                const primero = r.sueldo_anterior == null;
                                const sinMotivo = r.motivo === MOTIVO_SIN_REGISTRAR;
                                return (_jsxs("tr", { children: [_jsxs("td", { className: "mono", children: [date(r.fecha), r.historico && _jsx("div", { className: "muted", style: { fontSize: '.72rem' }, title: "Sueldo viejo cargado despu\u00E9s: no movi\u00F3 el sueldo de la ficha", children: "\uD83D\uDCDC hist\u00F3rico" })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: primero ? '—' : money(r.sueldo_anterior) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(r.sueldo_nuevo) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: primero ? undefined : v.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: primero ? '—' : etiquetaVariacion(v) }), _jsxs("td", { style: sinMotivo ? { color: 'var(--warning)' } : undefined, children: [sinMotivo ? '⚠ Sin motivo registrado' : r.motivo, r.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: r.nota })] }), _jsxs("td", { className: "muted", style: { fontSize: '.76rem' }, children: [dateTime(r.created_at), r.created_by && _jsx("div", { children: _jsx(Quien, { correo: r.created_by }) })] }), isAdmin && (_jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Borrar este rengl\u00F3n (no cambia el sueldo de hoy)", onClick: () => setPorBorrar(r), children: "\uD83D\uDDD1" }) }))] }, r.id));
                            }) })] }) })), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.6rem' }, children: ["Los renglones ", _jsx("strong", { children: "no se editan" }), ": si uno qued\u00F3 mal, un administrador lo borra y se vuelve a cargar. Un rengl\u00F3n ", _jsx("strong", { children: "\u26A0 sin motivo registrado" }), " significa que el sueldo se movi\u00F3 por fuera de esta pantalla; la base lo anota igual para que el cambio no desaparezca del historial."] }), porBorrar && (_jsx(ConfirmDialog, { title: "Borrar rengl\u00F3n del historial", danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: [_jsx("strong", { children: "No cambia el sueldo que la persona tiene hoy" }), " (", actual > 0 ? money(actual) : 'sin sueldo cargado', "): solo saca este rengl\u00F3n del historial. Los renglones no se editan ni se recuperan; si hac\u00EDa falta, hay que volver a cargarlo."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a borrar", children: [_jsx(Dato, { label: "Desde", children: _jsx("span", { className: "mono", children: date(porBorrar.fecha) }) }), _jsx(Dato, { label: "Sueldo", children: porBorrar.sueldo_anterior != null
                                ? _jsxs("span", { className: "mono", children: [money(porBorrar.sueldo_anterior), " \u2192 ", _jsx("strong", { children: money(porBorrar.sueldo_nuevo) })] })
                                : _jsxs("span", { className: "mono", children: [_jsx("strong", { children: money(porBorrar.sueldo_nuevo) }), " \u00B7 primer sueldo registrado"] }) }), _jsx(Dato, { label: "Variaci\u00F3n", children: porBorrar.sueldo_anterior != null && variacionPorBorrar
                                ? _jsx("span", { className: "mono", style: { color: variacionPorBorrar.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: etiquetaVariacion(variacionPorBorrar) })
                                : undefined }), _jsx(Dato, { label: "Motivo", children: porBorrar.motivo === MOTIVO_SIN_REGISTRAR ? '⚠ Sin motivo registrado' : porBorrar.motivo }), _jsx(Dato, { label: "Nota", children: porBorrar.nota || undefined }), _jsx(Dato, { label: "Cargado", children: dateTime(porBorrar.created_at) }), _jsx(Dato, { label: "Lo registr\u00F3", children: porBorrar.created_by ? _jsx(Quien, { correo: porBorrar.created_by }) : undefined })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) }))] }));
}
