import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Quien } from './../../shared/ui/Quien.js';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { date, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { MOTIVOS_CARGO, MOTIVO_CARGO_SIN_REGISTRAR, errorCambioCargo, motivoCargoFinal, } from './cargos.js';
import { borrarRenglonCargo, cambiarCargo, listHistorialCargo } from './cargos.repository.js';
import { verHistorialCargoPdf } from './historialCargoPdf.js';
export function HistorialCargoModal({ persona, canWrite, isAdmin, cargos, departamentos, actorName, onClose, onCambio, }) {
    const hoy = hoyVenezuela();
    const [filas, setFilas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [abierto, setAbierto] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [abriendoPdf, setAbriendoPdf] = useState(false);
    const [porBorrar, setPorBorrar] = useState(null);
    const [cargoHoy, setCargoHoy] = useState(persona.cargo ?? '');
    const [deptoHoy, setDeptoHoy] = useState(persona.departamento ?? '');
    const [cargoNuevo, setCargoNuevo] = useState('');
    const [deptoNuevo, setDeptoNuevo] = useState('');
    const [motivo, setMotivo] = useState(MOTIVOS_CARGO[0]);
    const [otro, setOtro] = useState('');
    const [fecha, setFecha] = useState(hoy);
    const [nota, setNota] = useState('');
    const recargar = useCallback(async () => {
        try {
            setFilas(await listHistorialCargo(persona.id));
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
    useRealtime(['personal_cargos'], () => { void recargar(); });
    const motivoElegido = motivoCargoFinal(motivo, otro);
    const problema = abierto
        ? errorCambioCargo({ cargoActual: cargoHoy, deptoActual: deptoHoy, cargoNuevo, deptoNuevo, motivo: motivoElegido, fecha, hoy })
        : null;
    function limpiar() {
        setCargoNuevo('');
        setDeptoNuevo('');
        setMotivo(MOTIVOS_CARGO[0]);
        setOtro('');
        setFecha(hoy);
        setNota('');
    }
    async function guardar() {
        if (problema) {
            setError(problema);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            const r = await cambiarCargo({
                personalId: persona.id, cargoNuevo, motivo: motivoElegido, fecha,
                departamentoNuevo: deptoNuevo || null, nota: nota || null, actorName,
            });
            setCargoHoy(r.cargo_nuevo ?? cargoNuevo.toUpperCase());
            setDeptoHoy(r.departamento_nuevo ?? deptoHoy);
            toast('Cargo cambiado y registrado en el historial', 'success');
            limpiar();
            setAbierto(false);
            await recargar();
            onCambio();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cambiar el cargo');
        }
        finally {
            setGuardando(false);
        }
    }
    async function verPdf() {
        setAbriendoPdf(true);
        try {
            await verHistorialCargoPdf({ ...persona, cargo: cargoHoy, departamento: deptoHoy }, filas);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error');
        }
        finally {
            setAbriendoPdf(false);
        }
    }
    async function borrar(r) {
        setPorBorrar(null);
        try {
            await borrarRenglonCargo(r.id);
            await recargar();
            toast('Renglón borrado', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo borrar', 'error');
        }
    }
    const nombre = `${persona.nombre} ${persona.apellido ?? ''}`.trim();
    return (_jsxs(Modal, { title: `Histórico de cargos · ${nombre}`, size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", onClick: () => void verPdf(), disabled: abriendoPdf, title: "El reporte para el expediente, en vista previa", children: abriendoPdf ? 'Armando…' : '📄 PDF' }), canWrite && !abierto && (_jsx("button", { className: "btn btn-primary", onClick: () => { limpiar(); setAbierto(true); setError(null); }, children: "\uD83E\uDDED Cambiar cargo" })), canWrite && abierto && (_jsx("button", { className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando || !!problema, children: guardando ? 'Guardando…' : 'Guardar el cambio' }))] }), children: [error && (_jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 180px' }, children: [_jsx("div", { className: "tira-titulo", children: "Cargo actual" }), _jsx("div", { className: "tira-valor", style: { fontSize: '.95rem' }, children: cargoHoy || '—' })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 160px' }, children: [_jsx("div", { className: "tira-titulo", children: "Departamento" }), _jsx("div", { className: "tira-valor", style: { fontSize: '.95rem' }, children: deptoHoy || '—' })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 120px' }, children: [_jsx("div", { className: "tira-titulo", children: "Cambios registrados" }), _jsx("div", { className: "tira-valor mono", children: filas.length })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 120px' }, children: [_jsx("div", { className: "tira-titulo", children: "\u00DAltimo cambio" }), _jsx("div", { className: "tira-valor mono", style: { fontSize: '.95rem' }, children: filas.length ? date(filas[0].fecha) : '—' })] })] }), abierto && (_jsxs("div", { className: "card", style: { marginBottom: '.8rem', padding: '.8rem' }, children: [_jsx("datalist", { id: "hc-cargos", children: cargos.map((c) => _jsx("option", { value: c }, c)) }), _jsx("datalist", { id: "hc-deptos", children: departamentos.map((d) => _jsx("option", { value: d }, d)) }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cargo nuevo *" }), _jsx("input", { className: "input", list: "hc-cargos", value: cargoNuevo, autoFocus: true, onChange: (e) => setCargoNuevo(e.target.value.toUpperCase()), placeholder: "Elige o escribe el cargo" }), _jsxs("small", { className: "muted", children: ["Antes: ", cargoHoy || '—'] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Departamento (si cambia)" }), _jsx("input", { className: "input", list: "hc-deptos", value: deptoNuevo, onChange: (e) => setDeptoNuevo(e.target.value.toUpperCase()), placeholder: deptoHoy || 'Sin cambio' })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha del cambio *" }), _jsx("input", { className: "input", type: "date", value: fecha, onChange: (e) => setFecha(e.target.value) }), _jsx("small", { className: "muted", children: "Desde cu\u00E1ndo rige. Puede ser anterior a hoy." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo del cambio *" }), _jsx("select", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), children: MOTIVOS_CARGO.map((m) => _jsx("option", { value: m, children: m }, m)) }), motivo === 'Otro' && (_jsx("input", { className: "input", style: { marginTop: '.35rem' }, value: otro, onChange: (e) => setOtro(e.target.value), placeholder: "Escribe el motivo" }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nota (opcional)" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value), placeholder: "Ej. aprobado por la gerencia el 01/11" })] })] }), problema && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problema })] })), _jsx("button", { className: "btn btn-sm btn-ghost", style: { marginTop: '.5rem' }, onClick: () => { setAbierto(false); setError(null); }, disabled: guardando, children: "Cancelar" })] })), cargando && _jsx("p", { className: "muted", children: "Cargando\u2026" }), !cargando && !filas.length && (_jsx(EmptyState, { icon: "\uD83E\uDDED", message: "Todav\u00EDa no hay cambios de cargo registrados para esta persona." })), !cargando && !!filas.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha del cambio" }), _jsx("th", { children: "Cargo anterior" }), _jsx("th", { children: "Cargo nuevo" }), _jsx("th", { children: "Departamento" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Cargado" }), isAdmin && _jsx("th", {})] }) }), _jsx("tbody", { children: filas.map((r) => {
                                const sinMotivo = r.motivo === MOTIVO_CARGO_SIN_REGISTRAR;
                                const deptoCambio = (r.departamento_anterior || '') !== (r.departamento_nuevo || '');
                                return (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: date(r.fecha) }), _jsx("td", { className: "muted", children: r.cargo_anterior || '—' }), _jsx("td", { children: _jsx("strong", { children: r.cargo_nuevo || '—' }) }), _jsx("td", { children: deptoCambio ? `${r.departamento_anterior || '—'} → ${r.departamento_nuevo || '—'}` : (r.departamento_nuevo || '—') }), _jsxs("td", { style: sinMotivo ? { color: 'var(--warning)' } : undefined, children: [sinMotivo ? '⚠ Sin motivo registrado' : r.motivo, r.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: r.nota })] }), _jsxs("td", { className: "muted", style: { fontSize: '.76rem' }, children: [dateTime(r.created_at), r.created_by && _jsx("div", { children: _jsx(Quien, { correo: r.created_by }) })] }), isAdmin && (_jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Borrar este rengl\u00F3n (no cambia el cargo de hoy)", onClick: () => setPorBorrar(r), children: "\uD83D\uDDD1" }) }))] }, r.id));
                            }) })] }) })), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.6rem' }, children: ["Los renglones ", _jsx("strong", { children: "no se editan" }), ": si uno qued\u00F3 mal, un administrador lo borra y se vuelve a cargar. Un rengl\u00F3n ", _jsx("strong", { children: "\u26A0 sin motivo registrado" }), " significa que el cargo se movi\u00F3 por fuera de esta pantalla; la base lo anota igual para que el cambio no desaparezca del historial."] }), porBorrar && (_jsx(ConfirmDialog, { title: "Borrar rengl\u00F3n del historial", danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: ["Sale del historial el cambio ", _jsxs("strong", { children: [porBorrar.cargo_anterior || '—', " \u2192 ", porBorrar.cargo_nuevo || '—'] }), " del ", date(porBorrar.fecha), ".", _jsx("strong", { children: " No cambia el cargo que la persona tiene hoy" }), " (", cargoHoy || '—', ")."] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) }))] }));
}
