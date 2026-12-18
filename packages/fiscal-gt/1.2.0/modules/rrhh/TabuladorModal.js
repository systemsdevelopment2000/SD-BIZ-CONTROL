import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Quien } from './../../shared/ui/Quien.js';
import { empresasRrhh } from '#fiscal-producto';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { CargarSueldosHistoricosModal } from './CargarSueldosHistoricosModal.js';
import { TabuladorLoteModal } from './TabuladorLoteModal.js';
import { ETIQUETA_ACCION, cargosFaltantes, claveCargo, conteoPorCargo, errorTabulador, filasReporteTabulador, filtrarHistorialSalarial, nombreCompleto, normalizarCargo, planAplicarTabulador, } from './tabulador.js';
import { aplicarTabulador, borrarTabulador, guardarTabulador, listHistorialSalarial, listHistorialTabulador, listTabulador, } from './tabulador.repository.js';
import { etiquetaVariacion, variacionSueldo } from './sueldos.js';
const hoy = () => new Date().toISOString().slice(0, 10);
const errMsg = (e, d) => (e instanceof Error ? e.message : d);
export function TabuladorBoton({ empresa, canWrite }) {
    const [abierto, setAbierto] = useState(false);
    return (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setAbierto(true), title: "Sueldo mensual por cargo, aplicarlo al personal activo e hist\u00F3ricos salariales", children: "\uD83D\uDCCA Tabulador por cargo" }), abierto && _jsx(TabuladorModal, { empresa: empresa, canWrite: canWrite, onClose: () => setAbierto(false) })] }));
}
export function TabuladorModal({ empresa, canWrite, onClose }) {
    const [tab, setTab] = useState([]);
    const [hist, setHist] = useState([]);
    const [personal, setPersonal] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [vista, setVista] = useState('tabulador');
    const [editando, setEditando] = useState(null);
    const [porBorrar, setPorBorrar] = useState(null);
    const [motivoBorrar, setMotivoBorrar] = useState('');
    const [aplicando, setAplicando] = useState(false);
    const [historicos, setHistoricos] = useState(false);
    const [lote, setLote] = useState(false);
    const [ocupado, setOcupado] = useState(null);
    const recargar = useCallback(async () => {
        try {
            const [t, h, p] = await Promise.all([listTabulador(empresa), listHistorialTabulador(empresa), listPersonal(false, empresa)]);
            setTab(t);
            setHist(h);
            setPersonal(p);
            setError(null);
        }
        catch (e) {
            setError(errMsg(e, 'No se pudo cargar el tabulador'));
        }
        finally {
            setCargando(false);
        }
    }, [empresa]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['rrhh_tabulador', 'rrhh_tabulador_historial', 'personal'], () => { void recargar(); });
    const conteo = useMemo(() => conteoPorCargo(personal, empresa), [personal, empresa]);
    const plan = useMemo(() => planAplicarTabulador(personal, tab, empresa), [personal, tab, empresa]);
    const faltantes = useMemo(() => cargosFaltantes(personal, tab, empresa), [personal, tab, empresa]);
    async function borrar(t) {
        try {
            await borrarTabulador(t.id, motivoBorrar);
            toast('Cargo sacado del tabulador', 'success');
            setPorBorrar(null);
            setMotivoBorrar('');
            await recargar();
        }
        catch (e) {
            toast(errMsg(e, 'No se pudo borrar'), 'error');
        }
    }
    async function bajar(formato) {
        setOcupado(formato);
        try {
            const rep = await import('./tabuladorReportes.js');
            const filas = filasReporteTabulador(tab, hist, personal, empresa);
            const o = { empresa, tipo: 'vigente' };
            if (formato === 'pdf')
                await rep.descargarTabuladorPdf(filas, o);
            else
                await rep.descargarTabuladorExcel(filas, o);
        }
        catch (e) {
            toast(errMsg(e, 'No se pudo generar el archivo'), 'error');
        }
        finally {
            setOcupado(null);
        }
    }
    const porBorrarConteo = porBorrar ? conteo.get(claveCargo(porBorrar.cargo)) : undefined;
    return (_jsxs(Modal, { title: `Tabulador de sueldos por cargo · Nómina ${empresa}`, size: "xl", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", onClick: () => setHistoricos(true), title: "Hist\u00F3ricos salariales en PDF o Excel: general o de una persona", children: "\uD83D\uDCC4 Hist\u00F3ricos salariales" }), _jsx("button", { className: "btn btn-ghost", disabled: !tab.length || !!ocupado, onClick: () => void bajar('xlsx'), title: "El tabulador en Excel: sueldo anterior y nuevo de cada cargo", children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { className: "btn btn-ghost", disabled: !tab.length || !!ocupado, onClick: () => void bajar('pdf'), title: "El tabulador en PDF: sueldo anterior y nuevo de cada cargo", children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF' }), canWrite && _jsx("button", { className: "btn btn-ghost", onClick: () => setLote(true), title: "Armar el tabulador con los cargos del personal y ponerle el sueldo nuevo a cada uno", children: "\uD83D\uDCCB Desde los cargos" }), canWrite && _jsx("button", { className: "btn btn-ghost", onClick: () => setEditando('nuevo'), children: "+ Agregar cargo" }), canWrite && (_jsxs("button", { className: "btn btn-primary", onClick: () => setAplicando(true), disabled: !plan.cambios.length, title: plan.cambios.length ? 'Igualar el sueldo de los activos al de su cargo' : 'Todos los activos con cargo en el tabulador ya ganan lo que dice', children: ["\u2696 Aplicar tabulador", plan.cambios.length ? ` (${plan.cambios.length})` : ''] }))] }), children: [error && (_jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 150px' }, children: [_jsx("div", { className: "tira-titulo", children: "Cargos en el tabulador" }), _jsx("div", { className: "tira-valor mono", children: tab.length })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 150px' }, children: [_jsx("div", { className: "tira-titulo", children: "Activos que cambiar\u00EDan" }), _jsx("div", { className: "tira-valor mono", style: { color: plan.cambios.length ? 'var(--warning)' : undefined }, children: plan.cambios.length })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 150px' }, children: [_jsx("div", { className: "tira-titulo", children: "Activos con cargo sin tabulador" }), _jsx("div", { className: "tira-valor mono", children: plan.sinTabulador.length })] })] }), _jsxs("div", { className: "tabs", style: { display: 'flex', gap: '.3rem', marginBottom: '.6rem' }, children: [_jsx("button", { className: `btn btn-sm ${vista === 'tabulador' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setVista('tabulador'), children: "Tabulador" }), _jsxs("button", { className: `btn btn-sm ${vista === 'historial' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setVista('historial'), children: ["Historial del tabulador (", hist.length, ")"] })] }), cargando && _jsx("p", { className: "muted", children: "Cargando\u2026" }), !cargando && vista === 'tabulador' && (_jsxs(_Fragment, { children: [!tab.length && (_jsx(EmptyState, { icon: "\uD83D\uDCCA", message: canWrite
                            ? 'Todavía no hay cargos en el tabulador de esta nómina. Con «📋 Desde los cargos» se arma de una vez con los cargos del personal.'
                            : 'Todavía no hay cargos en el tabulador de esta nómina.' })), !!tab.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo mensual (USD)" }), _jsx("th", { style: { textAlign: 'center' }, children: "Activos" }), _jsx("th", { children: "Sueldos actuales" }), _jsx("th", { children: "\u00DAltimo cambio" }), canWrite && _jsx("th", { style: { textAlign: 'center' }, children: "Acciones" })] }) }), _jsx("tbody", { children: tab.map((t) => {
                                        const c = conteo.get(claveCargo(t.cargo));
                                        const distintos = c ? c.sueldos.filter((s) => s !== Number(t.monto)).length : 0;
                                        const rango = c && c.sueldos.length
                                            ? (Math.min(...c.sueldos) === Math.max(...c.sueldos) ? money(c.sueldos[0]) : `${money(Math.min(...c.sueldos))} – ${money(Math.max(...c.sueldos))}`)
                                            : '—';
                                        return (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("strong", { children: t.cargo }), t.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: t.nota })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(t.monto) }), _jsx("td", { className: "mono", style: { textAlign: 'center' }, children: c?.activos ?? 0 }), _jsxs("td", { className: "mono", children: [rango, distintos > 0 && _jsxs("span", { className: "badge", style: { marginLeft: '.4rem', color: 'var(--warning)' }, children: [distintos, " distinto(s)"] })] }), _jsxs("td", { className: "muted", style: { fontSize: '.76rem' }, children: [dateTime(t.updated_at), t.updated_by && _jsx("div", { children: _jsx(Quien, { correo: t.updated_by }) })] }), canWrite && (_jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [_jsx("button", { className: "btn btn-sm btn-ghost", title: "Cambiar monto o cargo", onClick: () => setEditando(t), children: "\u270F\uFE0F" }), _jsx("button", { className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Sacar del tabulador", onClick: () => { setMotivoBorrar(''); setPorBorrar(t); }, children: "\uD83D\uDDD1" })] }))] }, t.id));
                                    }) })] }) })), !!faltantes.length && (_jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.6rem' }, children: ["Cargos de personal activo que ", _jsx("strong", { children: "no" }), " est\u00E1n en el tabulador (no se tocan al aplicar): ", faltantes.join(', '), "."] }))] })), !cargando && vista === 'historial' && (hist.length ? (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Cu\u00E1ndo" }), _jsx("th", { children: "Qu\u00E9" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Antes" }), _jsx("th", { style: { textAlign: 'right' }, children: "Despu\u00E9s" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Qui\u00E9n" })] }) }), _jsx("tbody", { children: hist.map((h) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", style: { fontSize: '.78rem' }, children: dateTime(h.created_at) }), _jsx("td", { children: ETIQUETA_ACCION[h.accion] }), _jsxs("td", { children: [h.cargo, h.cargo_anterior && _jsxs("div", { className: "muted", style: { fontSize: '.76rem' }, children: ["antes: ", h.cargo_anterior] })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: h.monto_anterior == null ? '—' : money(h.monto_anterior) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: h.monto_nuevo == null ? '—' : money(h.monto_nuevo) }), _jsx("td", { children: h.motivo || _jsx("span", { className: "muted", children: "\u2014" }) }), _jsx("td", { className: "muted", style: { fontSize: '.78rem' }, children: _jsx(Quien, { correo: h.created_by, vacio: "\u2014" }) })] }, h.id))) })] }) })) : _jsx(EmptyState, { icon: "\uD83D\uDD58", message: "Sin cambios registrados en el tabulador." })), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.6rem' }, children: ["El monto es el ", _jsx("strong", { children: "sueldo mensual total acordado" }), " en d\u00F3lares (el mismo n\u00FAmero que el \u00ABsueldo base\u00BB de la ficha; la n\u00F3mina lo reparte despu\u00E9s en sueldo y bono). Cambiar el tabulador ", _jsx("strong", { children: "no" }), " cambia el sueldo de nadie hasta que se usa ", _jsx("strong", { children: "Aplicar tabulador" }), "."] }), editando && (_jsx(EditorCargo, { empresa: empresa, cargo: editando === 'nuevo' ? null : editando, existentes: tab, sugerencias: faltantes, activos: (c) => conteo.get(claveCargo(c))?.activos ?? 0, onClose: () => setEditando(null), onGuardado: () => { setEditando(null); void recargar(); } })), porBorrar && (_jsx(ConfirmDialog, { title: "Sacar cargo del tabulador", danger: true, confirmText: "S\u00ED, sacar", message: _jsxs(_Fragment, { children: ["El cargo deja de estar en el tabulador. ", _jsx("strong", { children: "No cambia el sueldo de nadie" }), ": solo que al aplicar el tabulador, las personas con este cargo ya no se tocan. Queda anotado en el historial del tabulador."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a sacar", children: [_jsx(Dato, { label: "Cargo", children: _jsx("strong", { children: porBorrar.cargo }) }), _jsx(Dato, { label: "Sueldo mensual", children: _jsx("span", { className: "mono", children: money(porBorrar.monto) }) }), _jsx(Dato, { label: "Activos con este cargo", children: _jsx("span", { className: "mono", children: porBorrarConteo?.activos ?? 0 }) }), _jsx(Dato, { label: "Nota", children: porBorrar.nota || undefined }), _jsx(Dato, { label: "Motivo", children: _jsx("input", { className: "input", value: motivoBorrar, onChange: (e) => setMotivoBorrar(e.target.value), placeholder: "Opcional: por qu\u00E9 se saca" }) })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) })), aplicando && (_jsx(AplicarTabuladorModal, { empresa: empresa, personal: personal, tabulador: tab, onClose: () => setAplicando(false), onAplicado: () => { setAplicando(false); void recargar(); } })), lote && (_jsx(TabuladorLoteModal, { empresa: empresa, personal: personal, tabulador: tab, onClose: () => setLote(false), onGuardado: () => { setLote(false); void recargar(); } })), historicos && _jsx(HistoricosSalarialesModal, { empresaInicial: empresa, canWrite: canWrite, onClose: () => setHistoricos(false) })] }));
}
function EditorCargo({ empresa, cargo, existentes, sugerencias, activos, onClose, onGuardado, }) {
    const [nombre, setNombre] = useState(cargo?.cargo ?? '');
    const [monto, setMonto] = useState(cargo ? String(cargo.monto) : '');
    const [motivo, setMotivo] = useState('');
    const [nota, setNota] = useState(cargo?.nota ?? '');
    const [guardando, setGuardando] = useState(false);
    const [confirmar, setConfirmar] = useState(false);
    const [error, setError] = useState(null);
    const montoNum = useMemo(() => {
        const t = monto.trim().replace(',', '.');
        if (!t)
            return null;
        const n = Number(t);
        return Number.isFinite(n) ? n : NaN;
    }, [monto]);
    const problema = errorTabulador(nombre, montoNum, existentes, cargo?.id ?? null);
    const sinCambios = !!cargo && normalizarCargo(nombre) === cargo.cargo && Number(montoNum) === Number(cargo.monto)
        && (nota.trim() || null) === (cargo.nota ?? null);
    const v = cargo && montoNum != null && Number.isFinite(montoNum) ? variacionSueldo(cargo.monto, montoNum) : null;
    async function guardar() {
        setConfirmar(false);
        if (problema) {
            setError(problema);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await guardarTabulador({ id: cargo?.id ?? null, empresa, cargo: nombre, monto: Number(montoNum), motivo, nota });
            toast(cargo ? 'Tabulador actualizado' : 'Cargo agregado al tabulador', 'success');
            onGuardado();
        }
        catch (e) {
            setError(errMsg(e, 'No se pudo guardar'));
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: cargo ? `Cambiar cargo del tabulador · ${cargo.cargo}` : `Agregar cargo al tabulador · Nómina ${empresa}`, compact: true, onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", disabled: guardando || !!problema || sinCambios, onClick: () => setConfirmar(true), children: guardando ? 'Guardando…' : 'Guardar' })] }), children: [error && _jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cargo *" }), _jsx("input", { className: "input", list: "tabulador-cargos-sugeridos", value: nombre, autoFocus: true, onChange: (e) => setNombre(e.target.value), placeholder: "Ej. MOLINERO" }), _jsx("datalist", { id: "tabulador-cargos-sugeridos", children: sugerencias.map((s) => _jsx("option", { value: s }, s)) }), _jsx("small", { className: "muted", children: "Se compara sin tildes ni may\u00FAsculas con el cargo de la ficha del personal." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Sueldo mensual total (USD) *" }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", value: monto, onChange: (e) => setMonto(e.target.value), placeholder: "0,00" }), v && v.sentido !== 'igual' && (_jsxs("small", { style: { color: v.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: [etiquetaVariacion(v), " respecto de ", money(cargo?.monto)] }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo del cambio" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: "Opcional \u00B7 queda en el historial" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nota" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value), placeholder: "Opcional" })] })] }), problema && nombre.trim() && monto.trim() && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problema })] })), confirmar && (_jsx(ConfirmDialog, { title: cargo ? 'Guardar cambio del tabulador' : 'Agregar cargo al tabulador', confirmText: "S\u00ED, guardar", message: _jsxs(_Fragment, { children: ["Queda en el historial del tabulador. ", _jsx("strong", { children: "No cambia el sueldo de nadie" }), " hasta usar \u00ABAplicar tabulador\u00BB."] }), preview: _jsxs(VistaPrevia, { titulo: cargo ? 'Se va a cambiar' : 'Se va a agregar', children: [_jsx(Dato, { label: "Cargo", children: cargo && cargo.cargo !== normalizarCargo(nombre)
                                ? _jsxs(_Fragment, { children: [cargo.cargo, " \u2192 ", _jsx("strong", { children: normalizarCargo(nombre) })] })
                                : _jsx("strong", { children: normalizarCargo(nombre) }) }), _jsx(Dato, { label: "Sueldo mensual", children: _jsxs("span", { className: "mono", children: [cargo && Number(cargo.monto) !== Number(montoNum) ? _jsxs(_Fragment, { children: [money(cargo.monto), " \u2192 "] }) : null, _jsx("strong", { children: money(Number(montoNum)) })] }) }), _jsx(Dato, { label: "Activos con este cargo", children: _jsx("span", { className: "mono", children: activos(nombre) }) }), _jsx(Dato, { label: "Motivo", children: motivo.trim() || undefined }), _jsx(Dato, { label: "Nota", children: nota.trim() || undefined })] }), onConfirm: () => { void guardar(); }, onCancel: () => setConfirmar(false) }))] }));
}
function AplicarTabuladorModal({ empresa, personal, tabulador, onClose, onAplicado, }) {
    const plan = useMemo(() => planAplicarTabulador(personal, tabulador, empresa), [personal, tabulador, empresa]);
    const [excluidos, setExcluidos] = useState(new Set());
    const [desde, setDesde] = useState(hoy());
    const [motivo, setMotivo] = useState('Tabulador por cargo');
    const [confirmar, setConfirmar] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const elegidos = plan.cambios.filter((c) => !excluidos.has(c.persona.id));
    const totalAntes = elegidos.reduce((a, c) => a + c.antes, 0);
    const totalDespues = elegidos.reduce((a, c) => a + c.despues, 0);
    const suben = elegidos.filter((c) => c.despues > c.antes).length;
    function alternar(id) {
        setExcluidos((s) => { const n = new Set(s); if (n.has(id))
            n.delete(id);
        else
            n.add(id); return n; });
    }
    async function aplicar() {
        setConfirmar(false);
        setGuardando(true);
        setError(null);
        try {
            const r = await aplicarTabulador(empresa, elegidos.map((c) => c.persona.id), desde || null, motivo);
            const saltados = elegidos.length - r.length;
            toast(`Tabulador aplicado: ${r.length} sueldo(s) cambiado(s) y registrado(s) en el histórico`
                + (saltados > 0 ? ` · ${saltados} ya no hacía(n) falta` : ''), 'success');
            onAplicado();
        }
        catch (e) {
            setError(errMsg(e, 'No se pudo aplicar el tabulador'));
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: `Aplicar tabulador · Nómina ${empresa}`, size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: () => setConfirmar(true), disabled: guardando || !elegidos.length || !motivo.trim(), children: guardando ? 'Aplicando…' : `Aplicar a ${elegidos.length} persona(s)` })] }), children: [error && _jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("p", { className: "muted", style: { marginTop: 0, fontSize: '.86rem' }, children: ["Solo personal ", _jsx("strong", { children: "activo" }), " cuyo cargo est\u00E1 en el tabulador y cuyo sueldo es distinto. Desmarca a quien no deba cambiar. Cada cambio entra al ", _jsx("strong", { children: "hist\u00F3rico salarial" }), " de la persona."] }), _jsxs("div", { className: "form-grid", style: { marginBottom: '.6rem' }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desde cu\u00E1ndo rige *" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo (va al hist\u00F3rico) *" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), !plan.cambios.length ? (_jsx(EmptyState, { icon: "\u2705", message: "Todos los activos con cargo en el tabulador ya ganan lo que dice." })) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 30 }, children: _jsx("input", { type: "checkbox", checked: !excluidos.size, onChange: () => setExcluidos(excluidos.size ? new Set() : new Set(plan.cambios.map((c) => c.persona.id))) }) }), _jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo actual" }), _jsx("th", { style: { textAlign: 'right' }, children: "Tabulador" }), _jsx("th", { style: { textAlign: 'right' }, children: "Variaci\u00F3n" })] }) }), _jsx("tbody", { children: plan.cambios.map((c) => {
                                const v = variacionSueldo(c.antes, c.despues);
                                const fuera = excluidos.has(c.persona.id);
                                return (_jsxs("tr", { style: fuera ? { opacity: .5 } : undefined, children: [_jsx("td", { children: _jsx("input", { type: "checkbox", checked: !fuera, onChange: () => alternar(c.persona.id) }) }), _jsxs("td", { children: [nombreCompleto(c.persona), c.persona.cedula && _jsxs("div", { className: "muted", style: { fontSize: '.76rem' }, children: ["C.I. ", c.persona.cedula] })] }), _jsx("td", { children: c.cargo }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(c.antes) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: _jsx("strong", { children: money(c.despues) }) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: v.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: etiquetaVariacion(v) })] }, c.persona.id));
                            }) })] }) })), !!plan.sinTabulador.length && (_jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.5rem' }, children: [plan.sinTabulador.length, " activo(s) con un cargo que no est\u00E1 en el tabulador no se tocan."] })), confirmar && (_jsx(ConfirmDialog, { title: "Aplicar tabulador", confirmText: `Sí, cambiar ${elegidos.length} sueldo(s)`, message: _jsxs(_Fragment, { children: ["Se cambia el ", _jsx("strong", { children: "sueldo base" }), " de estas personas y cada cambio queda en su hist\u00F3rico salarial. Las n\u00F3minas ya cargadas no se tocan; la pr\u00F3xima que se cargue usa el sueldo nuevo."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a aplicar", children: [_jsxs(Dato, { label: "Personas", children: [_jsx("span", { className: "mono", children: elegidos.length }), " (", suben, " suben \u00B7 ", elegidos.length - suben, " bajan)"] }), _jsx(Dato, { label: "Total mensual", children: _jsxs("span", { className: "mono", children: [money(totalAntes), " \u2192 ", _jsx("strong", { children: money(totalDespues) })] }) }), _jsx(Dato, { label: "Rige desde", children: _jsx("span", { className: "mono", children: date(desde || hoy()) }) }), _jsx(Dato, { label: "Motivo", children: motivo.trim() }), _jsx(Dato, { label: "Qui\u00E9nes", children: _jsx("div", { style: { maxHeight: 140, overflow: 'auto', fontSize: '.8rem' }, children: elegidos.map((c) => (_jsxs("div", { children: [nombreCompleto(c.persona), ": ", _jsxs("span", { className: "mono", children: [money(c.antes), " \u2192 ", money(c.despues)] })] }, c.persona.id))) }) })] }), onConfirm: () => { void aplicar(); }, onCancel: () => setConfirmar(false) }))] }));
}
export function HistoricosSalarialesModal({ empresaInicial, canWrite = false, onClose }) {
    const [cargarExcel, setCargarExcel] = useState(false);
    const [empresa, setEmpresa] = useState(empresaInicial);
    const [desde, setDesde] = useState('');
    const [hasta, setHasta] = useState('');
    const [personaId, setPersonaId] = useState('');
    const [personal, setPersonal] = useState([]);
    const [filas, setFilas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [ocupado, setOcupado] = useState(null);
    const [error, setError] = useState(null);
    const recargar = useCallback(async () => {
        try {
            const emp = empresa === 'todas' ? undefined : empresa;
            const [p, f] = await Promise.all([listPersonal(false, emp), listHistorialSalarial({ empresa, desde, hasta })]);
            setPersonal(p);
            setFilas(f);
            setError(null);
        }
        catch (e) {
            setError(errMsg(e, 'No se pudo cargar el histórico'));
        }
        finally {
            setCargando(false);
        }
    }, [empresa, desde, hasta]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal_sueldos', 'personal'], () => { void recargar(); });
    const persona = personal.find((p) => p.id === personaId) ?? null;
    const visibles = useMemo(() => filtrarHistorialSalarial(filas, { empresa, desde, hasta, personalId: personaId || null }), [filas, empresa, desde, hasta, personaId]);
    const personas = new Set(visibles.map((r) => r.personal_id)).size;
    async function bajar(formato) {
        setOcupado(formato);
        try {
            const rep = await import('./historialSalarialReportes.js');
            if (persona) {
                if (!visibles.length)
                    throw new Error('Esta persona no tiene cambios de sueldo en ese rango.');
                if (formato === 'pdf') {
                    const { descargarHistorialSueldoPdf } = await import('./historialSueldoPdf.js');
                    await descargarHistorialSueldoPdf(persona, visibles);
                }
                else {
                    await rep.descargarHistorialSueldoExcel(persona, visibles);
                }
            }
            else if (formato === 'pdf') {
                await rep.descargarHistorialSalarialGeneralPdf(visibles, { empresa, desde, hasta });
            }
            else {
                await rep.descargarHistorialSalarialGeneralExcel(visibles, { empresa, desde, hasta });
            }
        }
        catch (e) {
            toast(errMsg(e, 'No se pudo generar el archivo'), 'error');
        }
        finally {
            setOcupado(null);
        }
    }
    return (_jsxs(Modal, { title: "Hist\u00F3ricos salariales", size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), canWrite && (_jsx("button", { className: "btn btn-ghost", onClick: () => setCargarExcel(true), title: "Pasar al sistema los sueldos viejos que se llevaban en Excel (no cambia el sueldo de hoy)", children: "\uD83D\uDCE5 Cargar hist\u00F3ricos (Excel)" })), _jsx("button", { className: "btn btn-ghost", disabled: !visibles.length || !!ocupado, onClick: () => void bajar('xlsx'), children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { className: "btn btn-primary", disabled: !visibles.length || !!ocupado, onClick: () => void bajar('pdf'), children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF' })] }), children: [error && _jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "N\u00F3mina" }), _jsxs("select", { className: "input", value: empresa, onChange: (e) => { setEmpresa(e.target.value); setPersonaId(''); }, children: [empresasRrhh().map((e) => _jsxs("option", { value: e.clave, children: ["N\u00F3mina ", e.clave] }, e.clave)), _jsx("option", { value: "todas", children: "Todas las n\u00F3minas" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { value: personaId, onChange: setPersonaId, placeholder: "Todos (hist\u00F3rico general)", options: [{ value: '', label: 'Todos (histórico general)' },
                                    ...personal.map((p) => ({ value: p.id, label: `${nombreCompleto(p)}${p.cedula ? ` · ${p.cedula}` : ''}${p.activo ? '' : ' (inactivo)'}` }))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desde (rige)" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hasta (rige)" }), _jsx("input", { className: "input", type: "date", value: hasta, onChange: (e) => setHasta(e.target.value) })] })] }), _jsx("div", { className: "muted", style: { margin: '.6rem 0', fontSize: '.86rem' }, children: cargando ? 'Cargando…' : _jsxs(_Fragment, { children: [persona ? _jsxs(_Fragment, { children: ["Hist\u00F3rico ", _jsx("strong", { children: "individual" }), " de ", nombreCompleto(persona)] }) : _jsxs(_Fragment, { children: ["Hist\u00F3rico ", _jsx("strong", { children: "general" })] }), ": ", visibles.length, " cambio(s) de ", personas, " persona(s)."] }) }), !cargando && !visibles.length && _jsx(EmptyState, { icon: "\uD83D\uDCB5", message: "No hay cambios de sueldo con esos filtros." }), !cargando && !!visibles.length && (_jsx("div", { className: "table-wrap", style: { maxHeight: 360, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), empresa === 'todas' && _jsx("th", { children: "N\u00F3mina" }), _jsx("th", { children: "Desde" }), _jsx("th", { style: { textAlign: 'right' }, children: "Antes" }), _jsx("th", { style: { textAlign: 'right' }, children: "Despu\u00E9s" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Nota" })] }) }), _jsx("tbody", { children: visibles.map((r) => (_jsxs("tr", { children: [_jsx("td", { children: nombreCompleto(r.persona) }), empresa === 'todas' && _jsx("td", { children: r.persona.empresa }), _jsx("td", { className: "mono", children: date(r.fecha) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: r.sueldo_anterior == null ? '—' : money(r.sueldo_anterior) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(r.sueldo_nuevo) }), _jsxs("td", { children: [r.motivo, r.nota && _jsxs("div", { className: "muted", style: { fontSize: '.76rem' }, children: ["Nota: ", r.nota] })] }), _jsx("td", { children: r.nota || _jsx("span", { className: "muted", children: "\u2014" }) })] }, r.id))) })] }) })), cargarExcel && _jsx(CargarSueldosHistoricosModal, { onClose: () => setCargarExcel(false), onCargado: () => void recargar() })] }));
}
