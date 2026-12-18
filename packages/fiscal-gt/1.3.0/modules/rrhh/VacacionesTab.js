import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { notify } from '#fiscal-producto';
import { money, date as fmtDate } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { listEventos, crearEvento, eliminarEvento, marcarVacacionProcesada } from './eventos.repository.js';
import { procesarVacacion, montoVacacion } from './nomina.repository.js';
import { AusenciasReporteModal } from './AusenciasReporteModal.js';
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function parseDate(s) {
    if (!s)
        return null;
    const [y, m, d] = s.split('-').map(Number);
    if (!y || !m || !d)
        return null;
    return new Date(y, m - 1, d);
}
function diasInclusive(desde, hasta) {
    const a = parseDate(desde), b = parseDate(hasta);
    if (!a || !b)
        return 0;
    return Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
}
function solapan(aDesde, aHasta, bDesde, bHasta) {
    const a1 = parseDate(aDesde), a2 = parseDate(aHasta), b1 = parseDate(bDesde), b2 = parseDate(bHasta);
    if (!a1 || !a2 || !b1 || !b2)
        return false;
    return a1 <= b2 && b1 <= a2;
}
export function VacacionesTab({ empresa, canWrite, actor, actorName }) {
    const now = useMemo(() => new Date(), []);
    const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
    const [personal, setPersonal] = useState([]);
    const [eventos, setEventos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [detalle, setDetalle] = useState(null);
    const [addOpen, setAddOpen] = useState(false);
    const [reporte, setReporte] = useState(false);
    const recargar = useCallback(async () => {
        setLoading(true);
        const [ps, ev] = await Promise.all([
            listPersonal(false, empresa).catch((e) => { toast(e instanceof Error ? e.message : 'No se pudo cargar el personal', 'error'); return []; }),
            listEventos(undefined, 'vacacion').catch(() => []),
        ]);
        setPersonal(ps);
        setEventos(ev);
        setLoading(false);
    }, [empresa]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['rrhh_eventos', 'personal'], () => { void recargar(); });
    const persById = useMemo(() => new Map(personal.map((p) => [p.id, p])), [personal]);
    const deptOf = (e) => persById.get(e.personal_id)?.departamento || '';
    const conflictoIds = useMemo(() => {
        const ids = new Set();
        const conFechas = eventos.filter((e) => e.fecha_desde && e.fecha_hasta);
        for (let i = 0; i < conFechas.length; i++) {
            for (let j = i + 1; j < conFechas.length; j++) {
                const a = conFechas[i], b = conFechas[j];
                const da = deptOf(a), db = deptOf(b);
                if (da && db && da.toLowerCase() === db.toLowerCase() && a.personal_id !== b.personal_id &&
                    solapan(a.fecha_desde, a.fecha_hasta, b.fecha_desde, b.fecha_hasta)) {
                    ids.add(a.id);
                    ids.add(b.id);
                }
            }
        }
        return ids;
    }, [eventos, persById]);
    const D = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const mesIni = new Date(cursor.y, cursor.m, 1);
    const mesFin = new Date(cursor.y, cursor.m, D);
    const esMesActual = cursor.y === now.getFullYear() && cursor.m === now.getMonth();
    const delMes = eventos.filter((e) => {
        const a = parseDate(e.fecha_desde), b = parseDate(e.fecha_hasta);
        return a && b && a <= mesFin && b >= mesIni;
    });
    const filas = useMemo(() => {
        const byPers = new Map();
        for (const e of delMes) {
            const arr = byPers.get(e.personal_id) ?? [];
            arr.push(e);
            byPers.set(e.personal_id, arr);
        }
        return [...byPers.entries()].map(([pid, evs]) => ({ persona: persById.get(pid), pid, evs }))
            .sort((a, b) => (a.persona?.nombre || '').localeCompare(b.persona?.nombre || ''));
    }, [delMes, persById]);
    function mover(delta) {
        setCursor((c) => {
            const d = new Date(c.y, c.m + delta, 1);
            return { y: d.getFullYear(), m: d.getMonth() };
        });
    }
    const itemsReporte = useMemo(() => eventos
        .filter((e) => e.fecha_desde && e.fecha_hasta && persById.has(e.personal_id))
        .map((e) => {
        const dias = Number(e.dias) || diasInclusive(e.fecha_desde, e.fecha_hasta);
        return {
            id: e.id, personal_id: e.personal_id, desde: e.fecha_desde, hasta: e.fecha_hasta, dias,
            estado: e.procesada ? 'Procesada' : 'Pendiente',
            monto: Number(e.monto) || montoVacacion(Number(persById.get(e.personal_id)?.sueldo_base) || 0, dias),
            cruce: conflictoIds.has(e.id), nota: e.descripcion ?? null,
        };
    }), [eventos, persById, conflictoIds]);
    const hayConflictos = filas.some((f) => f.evs.some((e) => conflictoIds.has(e.id)));
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.75rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => mover(-1), children: "\u2190" }), _jsxs("strong", { style: { minWidth: 150, textAlign: 'center' }, children: [MESES[cursor.m], " ", cursor.y] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => mover(1), children: "\u2192" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setCursor({ y: now.getFullYear(), m: now.getMonth() }), children: "Hoy" })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setReporte(true), disabled: loading, title: "Vacaciones en PDF o Excel, por rango de fechas y trabajador", children: "\uD83D\uDCC4 PDF / \uD83D\uDCCA Excel" }), canWrite && _jsx("button", { className: "btn btn-primary", onClick: () => setAddOpen(true), children: "+ Programar vacaciones" })] })] }), hayConflictos && (_jsxs("div", { className: "aviso warning", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: [_jsx("strong", { children: "Cruce de vacaciones en un mismo departamento." }), " Las barras marcadas en naranja se solapan con otra persona del mismo departamento."] })] })), loading ? _jsx("div", { className: "muted", style: { textAlign: 'center', padding: '1rem' }, children: "Cargando\u2026" })
                : !filas.length ? _jsx(EmptyState, { message: "Sin vacaciones programadas este mes", icon: "\uD83C\uDFD6" })
                    : (_jsx("div", { className: "card", style: { overflowX: 'auto', padding: 0 }, children: _jsxs("div", { style: {
                                display: 'grid',
                                gridTemplateColumns: `160px repeat(${D}, minmax(26px, 1fr))`,
                                gridAutoRows: '36px',
                                minWidth: 160 + D * 26,
                            }, children: [_jsx("div", { style: { gridColumn: 1, gridRow: 1, position: 'sticky', left: 0, zIndex: 2, background: 'var(--card, #15181d)', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 .5rem', fontSize: '.78rem', fontWeight: 700 }, children: "Trabajador" }), Array.from({ length: D }, (_, i) => i + 1).map((d) => (_jsx("div", { style: { gridColumn: d + 1, gridRow: 1, borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.7rem', color: esMesActual && d === now.getDate() ? '#fff' : 'var(--muted)', background: esMesActual && d === now.getDate() ? 'var(--danger, #e5484d)' : 'transparent', fontWeight: esMesActual && d === now.getDate() ? 700 : 400 }, children: d }, `h${d}`))), filas.map((f, i) => {
                                    const row = i + 2;
                                    return (_jsx(FilaCalendario, { row: row, D: D, persona: f.persona, evs: f.evs, cursorY: cursor.y, cursorM: cursor.m, conflictoIds: conflictoIds, onClick: setDetalle }, f.pid));
                                })] }) })), detalle && (_jsx(VacacionDetalleModal, { evento: detalle, persona: persById.get(detalle.personal_id) ?? null, enConflicto: conflictoIds.has(detalle.id), canWrite: canWrite, actor: actor, actorName: actorName, onClose: () => setDetalle(null), onChanged: async () => { setDetalle(null); await recargar(); } })), reporte && (_jsx(AusenciasReporteModal, { tipo: "vacaciones", empresa: empresa, items: itemsReporte, personas: personal, mes: cursor, onClose: () => setReporte(false) })), addOpen && (_jsx(ProgramarVacacionModal, { personal: personal, eventos: eventos, actor: actor, actorName: actorName, onClose: () => setAddOpen(false), onSaved: async () => { setAddOpen(false); await recargar(); } }))] }));
}
function FilaCalendario({ row, D, persona, evs, cursorY, cursorM, conflictoIds, onClick }) {
    const mesIni = new Date(cursorY, cursorM, 1);
    const mesFin = new Date(cursorY, cursorM, D);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { style: { gridColumn: 1, gridRow: row, position: 'sticky', left: 0, zIndex: 1, background: 'var(--card, #15181d)', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 .5rem', fontSize: '.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, children: [persona ? `${persona.nombre} ${persona.apellido}` : '—', persona?.departamento && _jsxs("span", { className: "muted", style: { fontSize: '.68rem', marginLeft: '.3rem' }, children: ["\u00B7 ", persona.departamento] })] }), Array.from({ length: D }, (_, i) => i + 1).map((d) => (_jsx("div", { style: { gridColumn: d + 1, gridRow: row, borderBottom: '1px solid var(--border)', borderRight: '1px solid rgba(255,255,255,.05)' } }, `c${row}-${d}`))), evs.map((e) => {
                const a = parseDate(e.fecha_desde), b = parseDate(e.fecha_hasta);
                if (!a || !b)
                    return null;
                const ini = a < mesIni ? mesIni : a;
                const fin = b > mesFin ? mesFin : b;
                const startDay = ini.getDate();
                const endDay = fin.getDate();
                const conflicto = conflictoIds.has(e.id);
                const procesada = !!e.procesada;
                return (_jsxs("div", { role: "button", title: "Ver detalle", onClick: () => onClick(e), style: {
                        gridColumn: `${startDay + 1} / ${endDay + 2}`, gridRow: row,
                        alignSelf: 'center', margin: '0 2px', height: 24, borderRadius: 6, cursor: 'pointer',
                        background: procesada ? 'var(--success, #16a05a)' : 'var(--danger, #e5484d)',
                        border: conflicto ? '2px solid var(--warning, #ffae00)' : '2px solid transparent',
                        color: '#fff', fontSize: '.7rem', display: 'flex', alignItems: 'center', padding: '0 .4rem', overflow: 'hidden', whiteSpace: 'nowrap',
                    }, children: [procesada ? '✓ ' : '', "Vacaciones", e.dias ? ` · ${e.dias}d` : ''] }, e.id));
            })] }));
}
function VacacionDetalleModal({ evento, persona, enConflicto, canWrite, actor, actorName, onClose, onChanged }) {
    const [saving, setSaving] = useState(false);
    const [confirmarBorrado, setConfirmarBorrado] = useState(false);
    const dias = Number(evento.dias) || (evento.fecha_desde && evento.fecha_hasta ? diasInclusive(evento.fecha_desde, evento.fecha_hasta) : 0);
    const sueldo = Number(persona?.sueldo_base) || 0;
    const monto = montoVacacion(sueldo, dias);
    async function procesar() {
        if (!persona) {
            toast('Sin trabajador asociado', 'error');
            return;
        }
        if (sueldo <= 0) {
            toast('El trabajador no tiene sueldo base cargado', 'error');
            return;
        }
        setSaving(true);
        try {
            const { renglonId, neto } = await procesarVacacion({ persona, dias, desde: evento.fecha_desde, hasta: evento.fecha_hasta, actorEmail: actor, actorName });
            await marcarVacacionProcesada(evento.id, renglonId);
            notify(`Vacaciones de ${persona.nombre} enviadas a Tesorería · ${money(neto)}`, 'success', { link: '#pagos-rrhh' });
            onChanged();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo procesar', 'error');
            setSaving(false);
        }
    }
    async function borrar() {
        setConfirmarBorrado(false);
        try {
            await eliminarEvento(evento.id);
            onChanged();
            toast('Eliminada', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error');
        }
    }
    return (_jsxs(Modal, { title: "Detalle de vacaciones", size: "md", onClose: onClose, footer: _jsxs(_Fragment, { children: [canWrite && !evento.procesada && _jsx("button", { className: "btn btn-ghost", onClick: () => setConfirmarBorrado(true), style: { color: 'var(--danger)' }, children: "\uD83D\uDDD1 Eliminar" }), canWrite && !evento.procesada && _jsx("button", { className: "btn btn-primary", onClick: procesar, disabled: saving || sueldo <= 0, children: saving ? 'Procesando…' : '💸 Procesar Vacación' }), _jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" })] }), children: [enConflicto && (_jsxs("div", { className: "aviso warning", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: ["Se solapa con otra persona del ", _jsx("strong", { children: "mismo departamento" }), "."] })] })), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '.4rem .9rem', fontSize: '.86rem' }, children: [_jsxs("div", { children: [_jsx("span", { className: "muted", children: "Trabajador:" }), " ", _jsx("strong", { children: persona ? `${persona.nombre} ${persona.apellido}` : '—' })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Departamento:" }), " ", _jsx("strong", { children: persona?.departamento || '—' })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Desde:" }), " ", _jsx("strong", { children: fmtDate(evento.fecha_desde) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Hasta:" }), " ", _jsx("strong", { children: fmtDate(evento.fecha_hasta) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "D\u00EDas:" }), " ", _jsx("strong", { children: dias })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Sueldo mensual:" }), " ", _jsx("strong", { className: "mono", children: sueldo > 0 ? money(sueldo) : '—' })] })] }), evento.descripcion && _jsxs("div", { style: { marginTop: '.5rem', fontSize: '.84rem' }, children: [_jsx("span", { className: "muted", children: "Nota:" }), " ", evento.descripcion] }), _jsxs("div", { className: "card", style: { marginTop: '.7rem', padding: '.7rem', borderColor: 'var(--brand, #ff8a00)' }, children: [_jsxs("div", { style: { fontSize: '.86rem' }, children: ["Pago de vacaciones = sueldo diario (mensual \u00F7 30) \u00D7 ", dias, " d\u00EDa(s) =", ' ', _jsx("strong", { className: "mono", style: { fontSize: '1.1rem', color: 'var(--success)' }, children: money(monto) })] }), sueldo <= 0 && _jsx("small", { style: { color: 'var(--danger)' }, children: "Carga el sueldo base del trabajador en la pesta\u00F1a Personal para poder procesar." })] }), evento.procesada ? (_jsx("div", { className: "muted", style: { marginTop: '.6rem', fontSize: '.84rem' }, children: "\u2713 Ya procesada \u2014 est\u00E1 en la cola de pago de Tesorer\u00EDa (o ya pagada)." })) : (_jsxs("div", { className: "muted", style: { marginTop: '.6rem', fontSize: '.84rem' }, children: ["Al ", _jsx("strong", { children: "Procesar Vacaci\u00F3n" }), " se genera un rengl\u00F3n en Tesorer\u00EDa (motivo ", _jsx("strong", { children: "Vacaciones" }), ") para pagarlo."] })), confirmarBorrado && (_jsx(ConfirmDialog, { title: "Eliminar vacaci\u00F3n", danger: true, confirmText: "S\u00ED, eliminar", message: _jsxs(_Fragment, { children: ["Se borra del calendario y del historial de la persona. Todav\u00EDa ", _jsx("strong", { children: "no se proces\u00F3" }), ", as\u00ED que no hay nada que revertir en Tesorer\u00EDa."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", children: [_jsx(Dato, { label: "Trabajador", children: persona ? `${persona.nombre} ${persona.apellido}` : undefined }), _jsx(Dato, { label: "Departamento", children: persona?.departamento || undefined }), _jsx(Dato, { label: "Desde", children: fmtDate(evento.fecha_desde) }), _jsx(Dato, { label: "Hasta", children: fmtDate(evento.fecha_hasta) }), _jsx(Dato, { label: "D\u00EDas", children: _jsx("span", { className: "mono", children: dias }) }), _jsx(Dato, { label: "Monto que se iba a pagar", children: sueldo > 0 ? _jsx("strong", { className: "mono", children: money(monto) }) : undefined }), _jsx(Dato, { label: "Nota", children: evento.descripcion || undefined })] }), onConfirm: () => { void borrar(); }, onCancel: () => setConfirmarBorrado(false) }))] }));
}
function ProgramarVacacionModal({ personal, eventos, actor, actorName, onClose, onSaved }) {
    const [personaId, setPersonaId] = useState('');
    const [desde, setDesde] = useState('');
    const [hasta, setHasta] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const persona = personal.find((p) => p.id === personaId) ?? null;
    const dias = desde && hasta ? diasInclusive(desde, hasta) : 0;
    const conflicto = useMemo(() => {
        if (!persona?.departamento || !desde || !hasta)
            return null;
        const dep = persona.departamento.toLowerCase();
        for (const e of eventos) {
            if (e.personal_id === personaId || !e.fecha_desde || !e.fecha_hasta)
                continue;
            const otra = personal.find((p) => p.id === e.personal_id);
            if ((otra?.departamento || '').toLowerCase() !== dep)
                continue;
            if (solapan(desde, hasta, e.fecha_desde, e.fecha_hasta))
                return otra ? `${otra.nombre} ${otra.apellido}` : 'otro trabajador';
        }
        return null;
    }, [persona, desde, hasta, eventos, personal, personaId]);
    async function guardar(e) {
        e.preventDefault();
        setError(null);
        if (!persona) {
            setError('Elige el trabajador.');
            return;
        }
        if (!desde || !hasta) {
            setError('Indica las fechas.');
            return;
        }
        if (dias <= 0) {
            setError('La fecha "hasta" debe ser posterior o igual a "desde".');
            return;
        }
        if (conflicto) {
            setError(`Cruce de vacaciones: ${conflicto} (mismo departamento) ya está de vacaciones en esas fechas.`);
            return;
        }
        setSaving(true);
        try {
            await crearEvento({ personal_id: persona.id, tipo: 'vacacion', fecha_desde: desde, fecha_hasta: hasta, dias, descripcion }, actor, actorName);
            toast('Vacaciones programadas', 'success');
            onSaved();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar');
            setSaving(false);
        }
    }
    return (_jsx(Modal, { title: "Programar vacaciones", size: "md", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsx("button", { type: "submit", form: "prog-vac", className: "btn btn-primary", disabled: saving || !!conflicto, children: saving ? 'Guardando…' : 'Programar' })] }), children: _jsxs("form", { id: "prog-vac", onSubmit: guardar, children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { value: personaId, onChange: setPersonaId, placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", options: personal.filter((p) => p.activo).map((p) => ({ value: p.id, label: `${p.nombre} ${p.apellido}${p.departamento ? ` · ${p.departamento}` : ''}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: desde, max: hasta || undefined, onChange: (e) => setDesde(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: hasta, min: desde || undefined, onChange: (e) => setHasta(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Nota (opcional)" }), _jsx("input", { className: "input", name: "vac-nota", defaultValue: descripcion, onChange: (e) => setDescripcion(e.target.value), placeholder: "Detalle" })] })] }), dias > 0 && _jsxs("div", { className: "muted", style: { marginTop: '.4rem', fontSize: '.84rem' }, children: [dias, " d\u00EDa(s)", persona && Number(persona.sueldo_base) > 0 ? ` · pago estimado ${money(montoVacacion(Number(persona.sueldo_base), dias))}` : ''] }), conflicto && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: [_jsx("strong", { children: conflicto }), " (mismo departamento) ya tiene vacaciones que se cruzan con esas fechas. Ajusta las fechas."] })] }))] }) }));
}
