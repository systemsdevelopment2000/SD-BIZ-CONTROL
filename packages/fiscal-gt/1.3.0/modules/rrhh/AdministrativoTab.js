import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { duracionGuardada, ResumenControlPermisos } from './ControlPermisos.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { ConfirmDialog } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { listEventos, crearEvento, eliminarEvento } from './eventos.repository.js';
import { SolicitudPermisoModal } from './SolicitudPermisoModal.js';
import { inicialSolicitudPermiso } from './permisoLaboral.js';
import { verSolicitudPermisoPdf } from './solicitudPermisoPdf.js';
const TIPOS = [
    { key: 'vacacion', label: 'Vacaciones', conDias: true },
    { key: 'permiso', label: 'Permiso', conDias: true },
    { key: 'utilidad', label: 'Utilidad / Aguinaldo', conMonto: true },
    { key: 'nota', label: 'Nota / Historial' },
];
const labelTipo = (t) => TIPOS.find((x) => x.key === t)?.label ?? t;
const VACIO = { personal_id: '', tipo: 'vacacion', fecha_desde: '', fecha_hasta: '', dias: null, monto: null, descripcion: '' };
function diasInclusive(desde, hasta) {
    if (!desde || !hasta)
        return 0;
    const [ay, am, ad] = desde.split('-').map(Number);
    const [by, bm, bd] = hasta.split('-').map(Number);
    if (!ay || !by)
        return 0;
    const a = new Date(ay, am - 1, ad), b = new Date(by, bm - 1, bd);
    const d = Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
    return d > 0 ? d : 0;
}
export function AdministrativoTab({ empresa, canWrite, actor, actorName }) {
    const [personal, setPersonal] = useState([]);
    const [lista, setLista] = useState([]);
    const [errorPersonal, setErrorPersonal] = useState(false);
    const [errorResumen, setErrorResumen] = useState(false);
    const [errorHistorial, setErrorHistorial] = useState(false);
    const [permisos, setPermisos] = useState([]);
    const [empresaPersonal, setEmpresaPersonal] = useState(null);
    const [empresaPermisos, setEmpresaPermisos] = useState(null);
    const [empresaHistorial, setEmpresaHistorial] = useState(null);
    const revisionPersonal = useRef(0);
    const revisionEventos = useRef(0);
    const [form, setForm] = useState(VACIO);
    const [formKey, setFormKey] = useState(0);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [filtroTipo, setFiltroTipo] = useState('');
    const [porBorrar, setPorBorrar] = useState(null);
    const [fDesde, setFDesde] = useState('');
    const [fHasta, setFHasta] = useState('');
    const [modalPermiso, setModalPermiso] = useState(null);
    const verPdfPermiso = (e) => {
        const formPerm = inicialSolicitudPermiso(personal, '', empresa, e);
        void verSolicitudPermisoPdf(formPerm, formPerm.empresa);
    };
    const cargarPersonal = useCallback(async () => {
        const revision = ++revisionPersonal.current;
        try {
            const filas = await listPersonal(false, empresa, true);
            if (revision !== revisionPersonal.current)
                return;
            setPersonal(filas);
            setErrorPersonal(false);
        }
        catch {
            if (revision === revisionPersonal.current) {
                setPersonal([]);
                setErrorPersonal(true);
            }
        }
        finally {
            if (revision === revisionPersonal.current)
                setEmpresaPersonal(empresa);
        }
    }, [empresa]);
    const recargar = useCallback(async () => {
        const revision = ++revisionEventos.current;
        await Promise.all([
            listEventos(undefined, 'permiso', true).then((filas) => {
                if (revision !== revisionEventos.current)
                    return;
                setPermisos(filas);
                setErrorResumen(false);
            }).catch(() => {
                if (revision === revisionEventos.current)
                    setErrorResumen(true);
            }).finally(() => {
                if (revision === revisionEventos.current)
                    setEmpresaPermisos(empresa);
            }),
            listEventos().then((filas) => {
                if (revision !== revisionEventos.current)
                    return;
                setLista(filas);
                setErrorHistorial(false);
            }).catch(() => {
                if (revision === revisionEventos.current)
                    setErrorHistorial(true);
            }).finally(() => {
                if (revision === revisionEventos.current)
                    setEmpresaHistorial(empresa);
            }),
        ]);
    }, [empresa]);
    useEffect(() => {
        void cargarPersonal();
        void recargar();
        return () => { revisionPersonal.current += 1; revisionEventos.current += 1; };
    }, [cargarPersonal, recargar]);
    useRealtime(['rrhh_eventos'], () => { void recargar(); });
    useRealtime(['personal'], () => { void cargarPersonal(); });
    const loading = empresaHistorial !== empresa || empresaPersonal !== empresa;
    const nombre = (id) => {
        const p = personal.find((x) => x.id === id);
        return p ? `${p.nombre} ${p.apellido}`.trim() : '—';
    };
    const tipoCfg = TIPOS.find((t) => t.key === form.tipo);
    async function guardar(e) {
        e.preventDefault();
        setError(null);
        if (!form.personal_id) {
            setError('Elige el trabajador.');
            return;
        }
        setGuardando(true);
        try {
            await crearEvento(form, actor, actorName);
            toast('Registrado', 'success');
            setForm({ ...VACIO, tipo: form.tipo });
            setFormKey((k) => k + 1);
            await recargar();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar');
        }
        finally {
            setGuardando(false);
        }
    }
    async function borrar(ev) {
        setPorBorrar(null);
        try {
            await eliminarEvento(ev.id);
            await recargar();
            toast('Eliminado', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error');
        }
    }
    function enRango(e) {
        if (!fDesde && !fHasta)
            return true;
        const ed = e.fecha_desde || e.fecha_hasta;
        if (!ed)
            return false;
        const eh = e.fecha_hasta || e.fecha_desde || ed;
        if (fDesde && eh < fDesde)
            return false;
        if (fHasta && ed > fHasta)
            return false;
        return true;
    }
    const visibles = lista.filter((e) => (!filtroTipo || e.tipo === filtroTipo) && enRango(e));
    function rangoMesActual() {
        const n = new Date();
        const p = (x) => String(x).padStart(2, '0');
        const y = n.getFullYear(), m = n.getMonth();
        const ultimo = new Date(y, m + 1, 0).getDate();
        setFDesde(`${y}-${p(m + 1)}-01`);
        setFHasta(`${y}-${p(m + 1)}-${p(ultimo)}`);
    }
    function rangoHoy() {
        const n = new Date();
        const iso = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
        setFDesde(iso);
        setFHasta(iso);
    }
    const hayFiltroFecha = !!(fDesde || fHasta);
    function cambiarFecha(campo, valor) {
        setForm((f) => {
            const next = { ...f, [campo]: valor };
            const usaDias = TIPOS.find((t) => t.key === next.tipo)?.conDias;
            const d = diasInclusive(next.fecha_desde, next.fecha_hasta);
            if (usaDias && d > 0)
                next.dias = d;
            return next;
        });
    }
    const diasRango = diasInclusive(form.fecha_desde, form.fecha_hasta);
    return (_jsxs("div", { children: [canWrite && (_jsxs("form", { onSubmit: guardar, style: { marginBottom: '1rem' }, children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsxs("div", { className: "card", style: { padding: '.85rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "Registrar (vacaciones \u00B7 permisos \u00B7 utilidades \u00B7 notas)" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { value: form.personal_id, onChange: (v) => setForm((f) => ({ ...f, personal_id: v })), placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", options: personal.filter((p) => p.activo).map((p) => ({ value: p.id, label: `${p.nombre} ${p.apellido}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tipo" }), _jsx("select", { className: "select", value: form.tipo, onChange: (e) => {
                                                    const tipo = e.target.value;
                                                    const cfg = TIPOS.find((t) => t.key === tipo);
                                                    setForm((f) => ({
                                                        ...f,
                                                        tipo,
                                                        dias: cfg?.conDias ? f.dias : null,
                                                        monto: cfg?.conMonto ? f.monto : null,
                                                    }));
                                                }, children: TIPOS.map((t) => _jsx("option", { value: t.key, children: t.label }, t.key)) })] }), form.tipo !== 'permiso' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: form.fecha_desde ?? '', max: form.fecha_hasta || undefined, onChange: (e) => cambiarFecha('fecha_desde', e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: form.fecha_hasta ?? '', min: form.fecha_desde || undefined, onChange: (e) => cambiarFecha('fecha_hasta', e.target.value) })] }), tipoCfg?.conDias && _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "D\u00EDas" }), _jsx("input", { className: "input mono", type: "number", name: "ev-dias", min: 0, step: "any", value: form.dias ?? '', onChange: (e) => setForm((f) => ({ ...f, dias: e.target.value === '' ? null : Number(e.target.value) })) })] }), tipoCfg?.conMonto && _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Monto (USD)" }), _jsx("input", { className: "input mono", type: "number", name: "ev-monto", min: 0, step: "any", defaultValue: form.monto ?? '', onChange: (e) => setForm((f) => ({ ...f, monto: e.target.value === '' ? null : Number(e.target.value) })) })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Descripci\u00F3n" }), _jsx("input", { className: "input", name: "ev-descripcion", defaultValue: form.descripcion ?? '', onChange: (e) => setForm((f) => ({ ...f, descripcion: e.target.value })), placeholder: "Detalle del registro" })] })] }))] }, formKey), form.tipo !== 'permiso' && diasRango > 0 && (_jsxs("div", { className: "muted", style: { marginTop: '.4rem', fontSize: '.84rem' }, children: ["\uD83D\uDCC5 ", _jsx("strong", { children: diasRango }), " d\u00EDa(s) seleccionados en el rango."] })), _jsx("div", { style: { marginTop: '.5rem' }, children: form.tipo === 'permiso' ? (_jsx("button", { type: "button", className: "btn btn-primary", style: { minHeight: 44 }, onClick: () => {
                                        if (!form.personal_id) {
                                            setError('Elige el trabajador.');
                                            return;
                                        }
                                        setError(null);
                                        setModalPermiso('nuevo');
                                    }, children: "Continuar \u2192 Permiso" })) : (_jsx("button", { type: "submit", className: "btn btn-primary", disabled: guardando, children: guardando ? 'Guardando…' : '+ Registrar' })) })] })] })), _jsx(ResumenControlPermisos, { eventos: permisos, personal: personal, loading: empresaPermisos !== empresa || empresaPersonal !== empresa, error: errorResumen || errorPersonal }, empresa), _jsxs("div", { style: { display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.5rem' }, children: [_jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { style: { fontSize: '.7rem' }, children: "Desde" }), _jsx("input", { className: "input", type: "date", value: fDesde, max: fHasta || undefined, onChange: (e) => setFDesde(e.target.value), style: { width: 'auto' } })] }), _jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { style: { fontSize: '.7rem' }, children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: fHasta, min: fDesde || undefined, onChange: (e) => setFHasta(e.target.value), style: { width: 'auto' } })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: rangoHoy, title: "Solo hoy", children: "Hoy" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: rangoMesActual, title: "Mes en curso", children: "Este mes" }), hayFiltroFecha && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { setFDesde(''); setFHasta(''); }, title: "Quitar filtro de fecha", children: "\u2715 fecha" }), _jsxs("select", { className: "select", value: filtroTipo, onChange: (e) => setFiltroTipo(e.target.value), style: { width: 'auto' }, children: [_jsx("option", { value: "", children: "Todos los tipos" }), TIPOS.map((t) => _jsx("option", { value: t.key, children: t.label }, t.key))] })] }), hayFiltroFecha && (_jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginBottom: '.4rem' }, children: ["Mostrando registros que caen en ", fDesde ? _jsx("strong", { children: date(fDesde) }) : '…', " \u2192 ", fHasta ? _jsx("strong", { children: date(fHasta) }) : '…', " \u00B7 ", visibles.length, " resultado(s)."] })), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Per\u00EDodo" }), _jsx("th", { style: { textAlign: 'right' }, children: "D\u00EDas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Monto" }), _jsx("th", { children: "Descripci\u00F3n" }), canWrite && _jsx("th", {})] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 7, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && errorHistorial && _jsx("tr", { children: _jsx("td", { colSpan: 7, role: "alert", children: "No se pudo cargar el historial administrativo." }) }), !loading && !errorHistorial && !visibles.length && _jsx("tr", { children: _jsx("td", { colSpan: 7, children: _jsx(EmptyState, { message: "Sin registros administrativos", icon: "\uD83D\uDDC2" }) }) }), !loading && !errorHistorial && visibles.map((e) => (_jsxs("tr", { children: [_jsx("td", { children: nombre(e.personal_id) }), _jsx("td", { children: _jsx("span", { className: "badge", children: labelTipo(e.tipo) }) }), _jsx("td", { className: "muted", children: e.fecha_desde ? `${date(e.fecha_desde)}${e.fecha_hasta ? ` → ${date(e.fecha_hasta)}` : ''}` : '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: e.tipo === 'permiso' && duracionGuardada(e)?.unidad === 'horas' ? '—' : e.dias ?? '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: e.monto != null ? money(e.monto) : '—' }), _jsx("td", { className: "muted", children: e.descripcion || '—' }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [e.tipo === 'permiso' && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => verPdfPermiso(e), title: "Ver constancia de permiso (PDF)", children: "\uD83D\uDCC4" })), canWrite && e.tipo === 'permiso' && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setModalPermiso(e), title: "Editar permiso", children: "\u270F" })), canWrite && (_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setPorBorrar(e), title: "Eliminar", style: { color: 'var(--danger)' }, children: "\uD83D\uDDD1" }))] })] }, e.id)))] })] }) }), porBorrar && (_jsx(ConfirmDialog, { title: `Eliminar ${labelTipo(porBorrar.tipo).toLowerCase()}`, danger: true, confirmText: "S\u00ED, eliminar", message: _jsxs(_Fragment, { children: ["Se borra este registro del historial de la persona. ", porBorrar.tipo === 'utilidad'
                            ? _jsxs(_Fragment, { children: ["El monto ", _jsx("strong", { children: "deja de contar en los reportes" }), "."] })
                            : _jsx(_Fragment, { children: "No toca la n\u00F3mina ya pagada." })] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", children: [_jsx(Dato, { label: "Trabajador", children: nombre(porBorrar.personal_id) }), _jsx(Dato, { label: "Tipo", children: labelTipo(porBorrar.tipo) }), _jsx(Dato, { label: "Per\u00EDodo", children: porBorrar.fecha_desde
                                ? `${date(porBorrar.fecha_desde)}${porBorrar.fecha_hasta ? ` → ${date(porBorrar.fecha_hasta)}` : ''}`
                                : undefined }), _jsx(Dato, { label: "D\u00EDas", children: porBorrar.dias != null ? _jsx("span", { className: "mono", children: porBorrar.dias }) : undefined }), _jsx(Dato, { label: "Monto", children: porBorrar.monto != null ? _jsx("strong", { className: "mono", children: money(porBorrar.monto) }) : undefined }), _jsx(Dato, { label: "Descripci\u00F3n", children: porBorrar.descripcion || undefined })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) })), modalPermiso && (_jsx(SolicitudPermisoModal, { personal: personal, personalId: modalPermiso === 'nuevo' ? form.personal_id : modalPermiso.personal_id, empresa: empresa, evento: modalPermiso === 'nuevo' ? null : modalPermiso, actor: actor, actorName: actorName, onClose: () => setModalPermiso(null), onGuardado: () => {
                    setModalPermiso(null);
                    setForm((f) => ({ ...VACIO, tipo: f.tipo }));
                    setFormKey((k) => k + 1);
                    void recargar();
                } }))] }));
}
