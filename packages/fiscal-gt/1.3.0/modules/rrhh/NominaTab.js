import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { SIN_PAGAR, agruparRecibosPorFecha, alternarGrupo, alternarRenglon, grupoAMedias, grupoCompleto, renglonesAImprimir, } from './recibosLote.js';
import { DIAS_QUINCENA, SUELDO_PCT_DEFECTO, avisosQuincena, diasDelPeriodo, diasSegunIngreso, quincenaDe, } from './nominaCalculo.js';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { notify } from '#fiscal-producto';
import { money, date, dateTime, redondearArriba5 } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { aReal, getTasaBrl, getTasaHoy, refrescarBrl, round2 } from '#fiscal-producto';
import { identidadEmpresa } from '#fiscal-producto';
import { ConversorReal } from './ConversorReal.js';
import { listPersonal, cambiarEstadoPersonal } from './personal.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { listAnticiposActivos } from './anticipos.repository.js';
import { descargarNominaReciboPdf, reales, tasaRealTexto } from './nominaReciboPdf.js';
const CUALES_RECIBOS = [
    { id: 'ambos', label: 'Los dos recibos' },
    { id: 'sueldo', label: '1 · Pago en Bs' },
    { id: 'bono', label: '2 · Beneficio social' },
];
const tiposDe = (c) => (c === 'ambos' ? ['sueldo', 'bono'] : [c]);
import { cargarNomina, listNominas, listRenglones, eliminarNomina, calcularRenglon, recuperarNomina, vaciarPapeleraNomina, quincenaAbiertaDe, } from './nomina.repository.js';
import { aplicarA, coincideTrabajador, nominaCerrada, quincenaAbierta } from './nominaReglas.js';
import { usePermissions } from '#fiscal-producto';
import { TabuladorBoton } from './TabuladorModal.js';
import { ResumenNominaModal } from './ResumenNominaModal.js';
const bs = (n) => 'Bs ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function NominaTab({ empresa, canWrite, actor, actorName }) {
    const [nominas, setNominas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cargarOpen, setCargarOpen] = useState(false);
    const [liqOpen, setLiqOpen] = useState(false);
    const [verPeriodo, setVerPeriodo] = useState(null);
    const [porBorrar, setPorBorrar] = useState(null);
    const [abierta, setAbierta] = useState(null);
    const [renglonesAbiertos, setRenglonesAbiertos] = useState([]);
    const [cargandoRenglones, setCargandoRenglones] = useState(false);
    const [imprimirDe, setImprimirDe] = useState(null);
    const [resumenOpen, setResumenOpen] = useState(false);
    const { can, permisos } = usePermissions();
    const puedeVaciar = canWrite && permisos?.rrhh?.vaciarPapelera === true;
    const isAdmin = can('rrhh', 'full');
    const [vista, setVista] = useState('activas');
    const [papelera, setPapelera] = useState([]);
    const [motivoBorrar, setMotivoBorrar] = useState('');
    const [errorBorrar, setErrorBorrar] = useState(null);
    const [porRecuperar, setPorRecuperar] = useState(null);
    const [porVaciar, setPorVaciar] = useState(null);
    const recargar = useCallback(async () => {
        setLoading(true);
        try {
            const [act, pap] = await Promise.all([listNominas(empresa), listNominas(empresa, { papelera: true })]);
            setNominas(act);
            setPapelera(pap);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar', 'error');
        }
        finally {
            setLoading(false);
        }
    }, [empresa]);
    const abiertaPendiente = quincenaAbierta(nominas, empresa);
    function abrirCargar() {
        if (abiertaPendiente) {
            toast(`No se puede cargar otra nómina: la ${abiertaPendiente.codigo}${abiertaPendiente.nombre ? ` (${abiertaPendiente.nombre})` : ''} todavía no está cerrada.`, 'error');
            return;
        }
        setCargarOpen(true);
    }
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['nomina_periodos', 'nomina_renglones'], () => { void recargar(); });
    useEffect(() => {
        if (!abierta) {
            setRenglonesAbiertos([]);
            return;
        }
        let vigente = true;
        setCargandoRenglones(true);
        listRenglones(abierta)
            .then((rs) => { if (vigente)
            setRenglonesAbiertos(rs); })
            .catch((e) => { if (vigente)
            toast(e instanceof Error ? e.message : 'No se pudo abrir la nómina', 'error'); })
            .finally(() => { if (vigente)
            setCargandoRenglones(false); });
        return () => { vigente = false; };
    }, [abierta, nominas]);
    function pedirBorrar(p) {
        setMotivoBorrar('');
        setErrorBorrar(null);
        setPorBorrar(p);
    }
    async function borrar(p) {
        if (!motivoBorrar.trim()) {
            setErrorBorrar('Escribe el motivo: queda guardado en la papelera.');
            return;
        }
        try {
            await eliminarNomina(p.id, motivoBorrar, actor, actorName);
            setPorBorrar(null);
            if (abierta === p.id)
                setAbierta(null);
            await recargar();
            toast('Nómina enviada a la papelera', 'success');
        }
        catch (e) {
            setErrorBorrar(e instanceof Error ? e.message : 'No se pudo eliminar');
        }
    }
    async function recuperar(p) {
        setPorRecuperar(null);
        try {
            await recuperarNomina(p.id);
            await recargar();
            toast(`Nómina ${p.codigo} recuperada`, 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo recuperar', 'error');
        }
    }
    async function vaciar(lista) {
        setPorVaciar(null);
        try {
            const n = await vaciarPapeleraNomina(lista.map((p) => p.id));
            await recargar();
            if (n !== lista.length) {
                toast(n ? `${n} nómina(s) retirada(s). La lista cambió desde que la abriste.` : 'Las nóminas seleccionadas ya no están en la papelera.', 'warning');
                return;
            }
            toast(`${n} nómina(s) retirada(s) de la papelera con respaldo`, 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo vaciar la papelera', 'error');
        }
    }
    function estadoBadge(p) {
        if (nominaCerrada(p) || (p.pendientes === 0 && p.total_renglones > 0))
            return _jsx("span", { className: "badge", style: { color: 'var(--success)' }, title: "Cerrada: ya no se modifica", children: "\u2713 Pagada \u00B7 cerrada" });
        if (p.pagados > 0)
            return _jsxs("span", { className: "badge", style: { color: 'var(--warning)' }, children: ["Faltan ", p.pendientes, " por pagar"] });
        return _jsxs("span", { className: "badge", style: { color: 'var(--primary)' }, children: ["Cargada \u00B7 ", p.pendientes, " por pagar"] });
    }
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', marginBottom: '1rem' }, children: [_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("button", { className: `btn btn-sm ${vista === 'activas' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setVista('activas'), children: "\uD83D\uDCCB N\u00F3minas" }), _jsxs("button", { className: `btn btn-sm ${vista === 'papelera' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setVista('papelera'), title: "N\u00F3minas eliminadas, con su motivo. El vaciado requiere permiso de RRHH.", children: ["\uD83D\uDDD1 Papelera", papelera.length ? ` (${papelera.length})` : ''] }), _jsx("span", { className: "muted", style: { fontSize: '.88rem' }, children: "N\u00F3mina quincenal \u00B7 se paga desde Registrar pagos de nómina." }), _jsx(TabuladorBoton, { empresa: empresa, canWrite: canWrite }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setResumenOpen(true), title: "Resumen por per\u00EDodo o de todas las n\u00F3minas: eliges las columnas y sale en PDF o Excel", children: "\uD83D\uDCD1 Resumen de n\u00F3mina" })] }), canWrite && vista === 'activas' && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setLiqOpen(true), children: "\uD83E\uDDFE Liquidaci\u00F3n / pago extraordinario" }), _jsx("button", { className: "btn btn-primary", onClick: abrirCargar, title: abiertaPendiente ? `La ${abiertaPendiente.codigo} todavía no está cerrada` : undefined, children: "+ Cargar n\u00F3mina" })] })), puedeVaciar && vista === 'papelera' && papelera.length > 0 && (_jsx("button", { className: "btn btn-danger", onClick: () => setPorVaciar(papelera), children: "Vaciar papelera" }))] }), vista === 'activas' && abiertaPendiente && (_jsxs("div", { className: "aviso info sm", style: { marginBottom: '.7rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDD13" }), _jsxs("div", { children: ["La n\u00F3mina ", _jsx("strong", { className: "mono", children: abiertaPendiente.codigo }), abiertaPendiente.nombre ? ` (${abiertaPendiente.nombre})` : '', " est\u00E1 ", _jsx("strong", { children: "abierta" }), ": faltan ", abiertaPendiente.pendientes, " pago(s). Hasta que Tesorer\u00EDa la pague completa (o se elimine) ", _jsx("strong", { children: "no se puede cargar otra n\u00F3mina" }), ". Las vacaciones y liquidaciones s\u00ED se cargan."] })] })), vista === 'papelera' && (_jsx(PapeleraNomina, { lista: papelera, loading: loading, isAdmin: isAdmin, puedeVaciar: puedeVaciar, onRecuperar: setPorRecuperar, onBorrar: (p) => setPorVaciar([p]) })), vista === 'activas' && _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 28 } }), _jsx("th", { children: "N\u00F3mina" }), _jsx("th", { children: "Fecha" }), _jsx("th", { style: { textAlign: 'center' }, children: "Personas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", { children: "Cargada" }), _jsx("th", { style: { textAlign: 'center' }, children: "Acciones" })] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 8, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !nominas.length && _jsx("tr", { children: _jsx("td", { colSpan: 8, children: _jsx(EmptyState, { message: "Sin n\u00F3minas cargadas", icon: "\uD83D\uDCCB" }) }) }), !loading && nominas.map((p) => (_jsxs(Fragment, { children: [_jsxs("tr", { onClick: () => setAbierta((x) => (x === p.id ? null : p.id)), style: { cursor: 'pointer', background: abierta === p.id ? 'var(--surface-3)' : undefined }, children: [_jsx("td", { style: { textAlign: 'center', color: 'var(--text-muted)' }, "aria-hidden": "true", children: abierta === p.id ? '▾' : '▸' }), _jsxs("td", { children: [_jsx("div", { style: { fontWeight: 600 }, children: p.nombre || 'Sin nombre' }), _jsx("div", { className: "mono muted", style: { fontSize: '.76rem' }, children: p.codigo })] }), _jsx("td", { className: "muted", children: p.periodo_desde ? (p.periodo_hasta && p.periodo_hasta !== p.periodo_desde ? `${date(p.periodo_desde)} → ${date(p.periodo_hasta)}` : date(p.periodo_desde)) : '—' }), _jsxs("td", { style: { textAlign: 'center' }, children: [p.pagados, "/", p.total_renglones] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(p.total_usd) }), _jsx("td", { style: { textAlign: 'center' }, children: estadoBadge(p) }), _jsx("td", { className: "muted", children: dateTime(p.created_at) }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, onClick: (e) => e.stopPropagation(), children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setVerPeriodo(p), title: "Ver detalle", children: "\uD83D\uDC41" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setImprimirDe(p), title: "Imprimir los recibos por lote: se agrupan por fecha de pago y se elige cu\u00E1les entran", children: "\uD83D\uDDA8 Recibos" }), canWrite && p.pagados === 0 && !nominaCerrada(p) && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => pedirBorrar(p), title: "Eliminar (va a la papelera, con motivo)", style: { color: 'var(--danger)' }, children: "\uD83D\uDDD1" }), nominaCerrada(p) && _jsx("span", { className: "muted", title: "N\u00F3mina cerrada: todos sus renglones est\u00E1n pagados y ya no se puede modificar ni eliminar", style: { marginLeft: '.3rem' }, children: "\uD83D\uDD12" })] })] }), abierta === p.id && (_jsx("tr", { children: _jsx("td", { colSpan: 8, style: { padding: 0, background: 'var(--surface-2)' }, children: _jsx(NominaDesplegada, { renglones: renglonesAbiertos, cargando: cargandoRenglones, onImprimir: () => setImprimirDe(p) }) }) }))] }, p.id)))] })] }) }), cargarOpen && _jsx(CargarNominaModal, { empresa: empresa, actor: actor, actorName: actorName, onClose: () => setCargarOpen(false), onSaved: async () => { setCargarOpen(false); await recargar(); } }), liqOpen && _jsx(LiquidacionModal, { empresa: empresa, actor: actor, actorName: actorName, onClose: () => setLiqOpen(false), onSaved: async () => { setLiqOpen(false); await recargar(); } }), verPeriodo && _jsx(NominaDetalleModal, { periodo: verPeriodo, onClose: () => setVerPeriodo(null) }), imprimirDe && _jsx(ImprimirRecibosModal, { periodo: imprimirDe, empresa: empresa, onClose: () => setImprimirDe(null) }), resumenOpen && _jsx(ResumenNominaModal, { empresa: empresa, nominas: nominas, onClose: () => setResumenOpen(false) }), porBorrar && (_jsx(ConfirmDialog, { title: "Eliminar n\u00F3mina", danger: true, confirmText: "S\u00ED, enviar a la papelera", message: _jsxs(_Fragment, { children: [_jsxs("div", { children: ["La n\u00F3mina pasa a la ", _jsx("strong", { children: "\uD83D\uDDD1 Papelera" }), " con ", _jsxs("strong", { children: ["sus ", porBorrar.total_renglones, " rengl\u00F3n(es)"] }), ": deja de verse aqu\u00ED y Tesorer\u00EDa ya no la puede pagar. Solo se puede porque todav\u00EDa ", _jsx("strong", { children: "no tiene ning\u00FAn pago hecho" }), ". Un administrador la puede recuperar."] }), _jsxs("div", { className: "form-row", style: { marginTop: '.7rem' }, children: [_jsx("label", { htmlFor: "nom-motivo-borrar", children: "Motivo (obligatorio)" }), _jsx("textarea", { id: "nom-motivo-borrar", className: "input", rows: 2, maxLength: 300, value: motivoBorrar, autoFocus: true, onChange: (e) => { setMotivoBorrar(e.target.value); setErrorBorrar(null); }, placeholder: "Ej.: se carg\u00F3 con la tasa equivocada; se vuelve a cargar" })] }), errorBorrar && _jsxs("div", { className: "aviso danger sm", style: { marginTop: '.4rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: errorBorrar })] })] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", children: [_jsx(Dato, { label: "N\u00F3mina", children: _jsx("strong", { className: "mono", children: porBorrar.codigo }) }), _jsx(Dato, { label: "Nombre", children: porBorrar.nombre || undefined }), _jsx(Dato, { label: "Per\u00EDodo", children: porBorrar.periodo_desde
                                ? (porBorrar.periodo_hasta && porBorrar.periodo_hasta !== porBorrar.periodo_desde
                                    ? `${date(porBorrar.periodo_desde)} → ${date(porBorrar.periodo_hasta)}`
                                    : date(porBorrar.periodo_desde))
                                : undefined }), _jsx(Dato, { label: "Trabajadores", children: _jsx("span", { className: "mono", children: porBorrar.total_renglones }) }), _jsx(Dato, { label: "Pagados", children: _jsxs("span", { className: "mono", children: [porBorrar.pagados, " de ", porBorrar.total_renglones] }) }), _jsx(Dato, { label: "Total", children: _jsx("strong", { className: "mono", children: money(porBorrar.total_usd) }) }), _jsx(Dato, { label: "Cargada", children: dateTime(porBorrar.created_at) })] }), onConfirm: () => { void borrar(porBorrar); }, onCancel: () => setPorBorrar(null) })), porRecuperar && (_jsx(ConfirmDialog, { title: "Recuperar n\u00F3mina", confirmText: "S\u00ED, recuperar", message: _jsxs(_Fragment, { children: ["La n\u00F3mina vuelve a la lista y Tesorer\u00EDa la puede pagar otra vez. Si es una quincena y ya hay otra abierta de ", empresa, ", no se deja recuperar hasta cerrar esa."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a recuperar", children: [_jsx(Dato, { label: "N\u00F3mina", children: _jsx("strong", { className: "mono", children: porRecuperar.codigo }) }), _jsx(Dato, { label: "Nombre", children: porRecuperar.nombre || undefined }), _jsx(Dato, { label: "Per\u00EDodo", children: textoPeriodo(porRecuperar) }), _jsx(Dato, { label: "Trabajadores", children: _jsx("span", { className: "mono", children: porRecuperar.total_renglones }) }), _jsx(Dato, { label: "Total", children: _jsx("strong", { className: "mono", children: money(porRecuperar.total_usd) }) }), _jsx(Dato, { label: "Motivo de eliminaci\u00F3n", children: porRecuperar.eliminado_motivo || undefined })] }), onConfirm: () => { void recuperar(porRecuperar); }, onCancel: () => setPorRecuperar(null) })), porVaciar && (_jsx(ConfirmDialog, { title: porVaciar.length === 1 ? 'Borrar definitivamente' : 'Vaciar papelera', danger: true, confirmText: "S\u00ED, borrar para siempre", requireText: "BORRAR", requireLabel: "Escribe BORRAR para confirmar", message: _jsxs(_Fragment, { children: ["Se ", porVaciar.length === 1 ? 'borra' : 'borran', " ", _jsx("strong", { children: "para siempre" }), " ", porVaciar.length === 1 ? 'esta nómina' : `las ${porVaciar.length} nóminas de la papelera`, " con todos sus renglones. El sistema guarda un respaldo antes de retirar los registros."] }), preview: _jsx(VistaPrevia, { titulo: "Se va a borrar definitivamente", children: porVaciar.length === 1 ? (_jsxs(_Fragment, { children: [_jsx(Dato, { label: "N\u00F3mina", children: _jsx("strong", { className: "mono", children: porVaciar[0].codigo }) }), _jsx(Dato, { label: "Nombre", children: porVaciar[0].nombre || undefined }), _jsx(Dato, { label: "Per\u00EDodo", children: textoPeriodo(porVaciar[0]) }), _jsx(Dato, { label: "Trabajadores", children: _jsx("span", { className: "mono", children: porVaciar[0].total_renglones }) }), _jsx(Dato, { label: "Total", children: _jsx("strong", { className: "mono", children: money(porVaciar[0].total_usd) }) }), _jsx(Dato, { label: "Motivo", children: porVaciar[0].eliminado_motivo || undefined })] })) : (_jsxs(_Fragment, { children: [_jsx(Dato, { label: "N\u00F3minas", children: _jsx("span", { className: "mono", children: porVaciar.map((p) => p.codigo).join(', ') }) }), _jsx(Dato, { label: "Trabajadores", children: _jsx("span", { className: "mono", children: porVaciar.reduce((a, p) => a + p.total_renglones, 0) }) }), _jsx(Dato, { label: "Total", children: _jsx("strong", { className: "mono", children: money(round2(porVaciar.reduce((a, p) => a + (Number(p.total_usd) || 0), 0))) }) })] })) }), onConfirm: () => { void vaciar(porVaciar); }, onCancel: () => setPorVaciar(null) }))] }));
}
function textoPeriodo(p) {
    if (!p.periodo_desde)
        return undefined;
    return p.periodo_hasta && p.periodo_hasta !== p.periodo_desde
        ? `${date(p.periodo_desde)} → ${date(p.periodo_hasta)}`
        : date(p.periodo_desde);
}
function PapeleraNomina({ lista, loading, isAdmin, puedeVaciar, onRecuperar, onBorrar }) {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "aviso info sm", style: { marginBottom: '.7rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDDD1" }), _jsx("div", { children: "N\u00F3minas eliminadas. No se ven en la lista ni se pueden pagar. Para vaciar hace falta el permiso Vaciar papelera de RRHH." })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.85rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N\u00F3mina" }), _jsx("th", { children: "Per\u00EDodo" }), _jsx("th", { style: { textAlign: 'center' }, children: "Personas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total" }), _jsx("th", { children: "Eliminada" }), _jsx("th", { children: "Motivo" }), (isAdmin || puedeVaciar) && _jsx("th", { style: { textAlign: 'center' }, children: "Acciones" })] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 7, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !lista.length && _jsx("tr", { children: _jsx("td", { colSpan: 7, children: _jsx(EmptyState, { message: "La papelera est\u00E1 vac\u00EDa", icon: "\uD83D\uDDD1" }) }) }), !loading && lista.map((p) => (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("div", { style: { fontWeight: 600 }, children: p.nombre || 'Sin nombre' }), _jsx("div", { className: "mono muted", style: { fontSize: '.76rem' }, children: p.codigo })] }), _jsx("td", { className: "muted", children: textoPeriodo(p) ?? '—' }), _jsx("td", { style: { textAlign: 'center' }, children: p.total_renglones }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(p.total_usd) }), _jsxs("td", { className: "muted", children: [p.eliminado_en ? dateTime(p.eliminado_en) : '—', _jsx("div", { style: { fontSize: '.74rem' }, children: p.eliminado_por_nombre || p.eliminado_por || '' })] }), _jsx("td", { style: { maxWidth: 320, whiteSpace: 'pre-wrap' }, children: p.eliminado_motivo || '—' }), (isAdmin || puedeVaciar) && (_jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [isAdmin && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => onRecuperar(p), title: "Devolver a la lista de n\u00F3minas", children: "\u267B Recuperar" }), puedeVaciar && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => onBorrar(p), title: "Borrar con respaldo", style: { color: 'var(--danger)' }, children: "\u2716 Borrar" })] }))] }, p.id)))] })] }) })] }));
}
function NominaDesplegada({ renglones, cargando, onImprimir }) {
    if (cargando)
        return _jsx("div", { className: "muted", style: { padding: '.8rem' }, children: "Cargando la n\u00F3mina\u2026" });
    if (!renglones.length)
        return _jsx("div", { className: "muted", style: { padding: '.8rem' }, children: "Esta n\u00F3mina no tiene renglones." });
    const pagados = renglones.filter((r) => r.estado === 'pagada').length;
    return (_jsxs("div", { style: { padding: '.7rem .9rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.5rem' }, children: [_jsxs("div", { className: "muted", style: { fontSize: '.8rem' }, children: [renglones.length, " persona(s) \u00B7 ", pagados, " pagada(s) \u00B7 ", renglones.length - pagados, " por pagar"] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: onImprimir, children: "\uD83D\uDDA8 Imprimir recibos\u2026" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.8rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'right' }, children: "D\u00EDas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Bruto" }), _jsx("th", { style: { textAlign: 'right' }, children: "Deducciones" }), _jsx("th", { style: { textAlign: 'right' }, children: "Neto" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", { children: "Pagada" })] }) }), _jsx("tbody", { children: renglones.map((r) => {
                                const deduc = Math.max(0, round2((Number(r.salario_bruto) || 0) + (Number(r.asignaciones) || 0) - (Number(r.neto_usd) || 0)));
                                return (_jsxs("tr", { children: [_jsx("td", { children: r.nombre }), _jsx("td", { className: "muted", children: r.cargo || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: r.dias_trabajados }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(r.salario_bruto) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: deduc > 0 ? 'var(--danger)' : undefined }, children: deduc > 0 ? `− ${money(deduc)}` : '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 600 }, children: money(r.neto_usd) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: r.estado === 'pagada' ? 'var(--success)' : 'var(--warning)' }, children: r.estado === 'pagada' ? '✓ Pagada' : 'Por pagar' }) }), _jsx("td", { className: "muted", children: r.pagada_en ? date(r.pagada_en) : '—' })] }, r.id));
                            }) })] }) })] }));
}
function ImprimirRecibosModal({ periodo, empresa, onClose }) {
    const [renglones, setRenglones] = useState([]);
    const [cedulas, setCedulas] = useState({});
    const [excluidos, setExcluidos] = useState(new Set());
    const [cargando, setCargando] = useState(true);
    const [generando, setGenerando] = useState(false);
    const [error, setError] = useState(null);
    const [cuales, setCuales] = useState('ambos');
    useEffect(() => {
        let vigente = true;
        Promise.all([listRenglones(periodo.id), listPersonal(false, empresa)])
            .then(([rs, ps]) => {
            if (!vigente)
                return;
            setRenglones(rs);
            setCedulas(Object.fromEntries(ps.map((x) => [x.id, x.cedula])));
        })
            .catch((e) => { if (vigente)
            setError(e instanceof Error ? e.message : 'No se pudo cargar la nómina'); })
            .finally(() => { if (vigente)
            setCargando(false); });
        return () => { vigente = false; };
    }, [periodo.id, empresa]);
    const grupos = useMemo(() => agruparRecibosPorFecha(renglones), [renglones]);
    const aImprimir = renglonesAImprimir(renglones, excluidos);
    async function imprimir() {
        setError(null);
        if (!aImprimir.length) {
            setError('No queda ningún recibo marcado para imprimir.');
            return;
        }
        setGenerando(true);
        try {
            await descargarNominaReciboPdf(aImprimir, { periodo, cedulas, tipos: tiposDe(cuales) });
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo generar el PDF');
            setGenerando(false);
        }
    }
    return (_jsxs(Modal, { title: `Imprimir recibos · ${periodo.nombre || periodo.codigo}`, size: "lg", onClose: () => !generando && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: generando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: imprimir, disabled: generando || cargando || !aImprimir.length, children: generando ? 'Armando el PDF…' : `🖨 Imprimir ${aImprimir.length * tiposDe(cuales).length} recibo(s) · ${aImprimir.length} persona(s)` })] }), children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsxs("div", { className: "aviso info sm", style: { marginBottom: '.7rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDDA8" }), _jsxs("div", { children: ["Cada trabajador tiene ", _jsx("strong", { children: "dos recibos" }), ", cada uno en su hoja y con sus firmas: ", _jsx("strong", { children: "1 \u00B7 el pago en bol\u00EDvares" }), " (el sueldo) y ", _jsx("strong", { children: "2 \u00B7 la bonificaci\u00F3n" }), " en divisas, con los pr\u00E9stamos y anticipos descontados. Se agrupan por la fecha en que cobraron. Destilda a quien no quieras imprimir \u2014por ejemplo, a los que ya firmaron su recibo la semana pasada\u2014."] })] }), _jsx("div", { role: "group", "aria-label": "Qu\u00E9 recibos imprimir", style: { display: 'flex', flexWrap: 'wrap', gap: '.4rem', marginBottom: '.7rem' }, children: CUALES_RECIBOS.map((c) => (_jsx("button", { type: "button", className: `btn btn-sm ${cuales === c.id ? 'btn-primary' : 'btn-ghost'}`, "aria-pressed": cuales === c.id, onClick: () => setCuales(c.id), children: c.label }, c.id))) }), cargando && _jsx("div", { className: "muted", children: "Cargando los renglones\u2026" }), !cargando && !renglones.length && _jsx("div", { className: "muted", children: "Esta n\u00F3mina no tiene renglones." }), !cargando && grupos.map((g) => {
                const completo = grupoCompleto(g, excluidos);
                const aMedias = grupoAMedias(g, excluidos);
                const marcados = g.renglones.filter((r) => !excluidos.has(r.id)).length;
                return (_jsxs("div", { className: "card", style: { padding: '.6rem .75rem', marginBottom: '.6rem' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', cursor: 'pointer', marginBottom: '.45rem' }, children: [_jsx("input", { type: "checkbox", checked: completo, ref: (el) => { if (el)
                                        el.indeterminate = aMedias; }, onChange: (e) => setExcluidos((x) => alternarGrupo(g, x, e.target.checked)) }), _jsx("strong", { children: g.clave === SIN_PAGAR ? 'Todavía sin pagar' : `Pagados el ${date(g.fecha)}` }), _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: ["\u00B7 ", marcados, " de ", g.renglones.length, " para imprimir"] })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '.15rem .8rem' }, children: g.renglones.map((r) => (_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', cursor: 'pointer', fontSize: '.84rem' }, children: [_jsx("input", { type: "checkbox", checked: !excluidos.has(r.id), onChange: (e) => setExcluidos((x) => alternarRenglon(r.id, x, e.target.checked)) }), _jsx("span", { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: r.nombre }), _jsx("span", { className: "mono muted", style: { fontSize: '.78rem' }, children: money(r.neto_usd) })] }, r.id))) })] }, g.clave));
            })] }));
}
function CargarNominaModal({ empresa, actor, actorName, onClose, onSaved }) {
    const ahora = new Date();
    const hoyIso = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
    const mesLabel = ahora.toLocaleDateString('es-VE', { month: 'long', year: 'numeric', timeZone: 'America/Caracas' });
    const quincena = ahora.getDate() <= 15 ? '1ra' : '2da';
    const [nombre, setNombre] = useState(`${quincena} quincena de ${mesLabel}`);
    const quincenaHoy = quincenaDe(hoyIso);
    const [periodoDesde, setPeriodoDesde] = useState(quincenaHoy.desde);
    const [periodoHasta, setPeriodoHasta] = useState(quincenaHoy.hasta);
    const diasPeriodo = diasDelPeriodo(periodoDesde, periodoHasta);
    const [diasBase, setDiasBase] = useState(11);
    const [descansoBase, setDescansoBase] = useState(4);
    const [sueldoPct, setSueldoPct] = useState(SUELDO_PCT_DEFECTO);
    const [tasa, setTasa] = useState(0);
    const [tasaFecha, setTasaFecha] = useState(null);
    const esBrl = identidadEmpresa(empresa).monedaPago === 'BRL';
    const [tasaBrl, setTasaBrl] = useState(0);
    const [tasaBrlFecha, setTasaBrlFecha] = useState(null);
    const [actualizandoBrl, setActualizandoBrl] = useState(false);
    const [notas, setNotas] = useState('');
    const [anticipos, setAnticipos] = useState([]);
    const [filas, setFilas] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!esBrl)
            return;
        getTasaBrl().then((t) => { if (t.tasa != null)
            setTasaBrl(t.tasa); setTasaBrlFecha(t.fecha); }).catch(() => { });
    }, [esBrl]);
    async function actualizarTasaBrl() {
        setActualizandoBrl(true);
        try {
            const t = await refrescarBrl();
            setTasaBrl(t.tasa);
            setTasaBrlFecha(t.fecha);
            toast(`Tasa del Real actualizada: 1 $ = R$ ${tasaRealTexto(t.tasa)}`, 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo traer la tasa del Real', 'error');
        }
        finally {
            setActualizandoBrl(false);
        }
    }
    useEffect(() => {
        getTasaHoy().then((t) => { if (t.usd != null)
            setTasa(t.usd); setTasaFecha(t.fecha); }).catch(() => { });
        Promise.all([listPersonal(true, empresa), listAnticiposActivos()]).then(([ps, as]) => {
            setAnticipos(as);
            setFilas(ps.map((p) => {
                const d = diasSegunIngreso(p.fecha_ingreso, periodoDesde, periodoHasta, diasBase, descansoBase);
                return {
                    persona: p,
                    incluido: d.dias + d.descanso > 0,
                    dias: String(d.dias),
                    diasDescanso: String(d.descanso),
                    diasTocado: false,
                    descansoTocado: false,
                    desdeIngreso: d.desdeIngreso,
                    deduc: as.filter((a) => a.personal_id === p.id).reduce((acc, a) => {
                        const sug = a.cuota_sugerida != null ? Math.min(Number(a.cuota_sugerida), Number(a.saldo)) : 0;
                        acc[a.id] = sug > 0 ? String(round2(sug)) : '';
                        return acc;
                    }, {}),
                };
            }));
        }).catch(() => { });
    }, [empresa]);
    function resincronizar(dBase, descBase, desde, hasta) {
        setFilas((fs) => fs.map((f) => {
            const d = diasSegunIngreso(f.persona.fecha_ingreso, desde, hasta, dBase, descBase);
            return {
                ...f,
                dias: f.diasTocado ? f.dias : String(d.dias),
                diasDescanso: f.descansoTocado ? f.diasDescanso : String(d.descanso),
                desdeIngreso: d.desdeIngreso,
            };
        }));
    }
    function aplicarDiasBase(n) {
        setDiasBase(n);
        resincronizar(n, descansoBase, periodoDesde, periodoHasta);
    }
    function aplicarDescansoBase(n) {
        setDescansoBase(n);
        resincronizar(diasBase, n, periodoDesde, periodoHasta);
    }
    const [buscar, setBuscar] = useState('');
    const visibles = filas.filter((f) => coincideTrabajador(f.persona, buscar));
    const idsVisibles = new Set(visibles.map((f) => f.persona.id));
    const idDe = (f) => f.persona.id;
    const cambiarFila = (id, cambio) => setFilas((fs) => aplicarA(fs, new Set([id]), idDe, cambio));
    function incluirVisibles(incluido) {
        setFilas((fs) => aplicarA(fs, idsVisibles, idDe, (f) => ({ ...f, incluido })));
    }
    function descansoVisibles(marcar) {
        setFilas((fs) => aplicarA(fs, idsVisibles, idDe, (f) => (marcar
            ? { ...f, diasDescanso: String(diasSegunIngreso(f.persona.fecha_ingreso, periodoDesde, periodoHasta, diasBase, descansoBase).descanso), descansoTocado: false }
            : { ...f, diasDescanso: '0', descansoTocado: true })));
    }
    const visiblesIncluidos = visibles.filter((f) => f.incluido).length;
    const [pendiente, setPendiente] = useState(null);
    useEffect(() => {
        let vigente = true;
        quincenaAbiertaDe(empresa).then((p) => { if (vigente)
            setPendiente(p); }).catch(() => { });
        return () => { vigente = false; };
    }, [empresa]);
    const anticiposDe = (pid) => anticipos.filter((a) => a.personal_id === pid);
    function calcFila(f) {
        const deducciones = anticiposDe(f.persona.id)
            .map((a) => ({ id: a.id, tipo: a.tipo, monto: round2(Math.min(Number(f.deduc[a.id]) || 0, Number(a.saldo))) }))
            .filter((d) => d.monto > 0);
        const c = calcularRenglon({
            sueldo_base_mensual: Number(f.persona.sueldo_base) || 0,
            dias_trabajados: Number(f.dias) || 0,
            dias_descanso: Number(f.diasDescanso) || 0,
            sueldo_pct: sueldoPct,
            tasa_bs: tasa,
            deducciones,
        });
        return { deducciones, ...c };
    }
    const incluidas = filas.filter((f) => f.incluido);
    const totalNeto = useMemo(() => round2(incluidas.reduce((a, f) => a + calcFila(f).neto_usd, 0)), [filas, anticipos]);
    const avisos = avisosQuincena({
        totalMesUsd: 0, tasaBs: tasa, diasTrabajados: diasBase, diasDescanso: descansoBase,
    });
    const totalSueldoBs = round2(incluidas.reduce((a, f) => a + calcFila(f).sueldo_quincena_bs, 0));
    async function guardar() {
        setError(null);
        if (pendiente) {
            setError(`No se puede cargar otra nómina: la ${pendiente.codigo} todavía no está cerrada.`);
            return;
        }
        if (!incluidas.length) {
            setError('Incluye al menos un trabajador.');
            return;
        }
        if (!periodoDesde || !periodoHasta) {
            setError('Indica el período que cubre la nómina (desde y hasta).');
            return;
        }
        if (diasPeriodo <= 0) {
            setError('El «hasta» del período es anterior al «desde».');
            return;
        }
        if (esBrl && !(tasaBrl > 0)) {
            setError('Indica la tasa del Real brasileño (R$ por $): los recibos de esta empresa salen en $ y en R$.');
            return;
        }
        setSaving(true);
        try {
            const renglones = incluidas.map((f) => {
                const { deducciones } = calcFila(f);
                return {
                    personal_id: f.persona.id,
                    nombre: `${f.persona.nombre} ${f.persona.apellido}`.trim(),
                    cargo: f.persona.cargo ?? null,
                    departamento: f.persona.departamento ?? null,
                    sueldo_base_mensual: Number(f.persona.sueldo_base) || 0,
                    dias_trabajados: Number(f.dias) || 0,
                    dias_descanso: Number(f.diasDescanso) || 0,
                    sueldo_pct: sueldoPct,
                    tasa_bs: tasa,
                    deducciones,
                };
            });
            const per = await cargarNomina({
                empresa,
                nombre,
                sueldo_pct: sueldoPct,
                periodo_desde: periodoDesde, periodo_hasta: periodoHasta, dias_base: diasBase,
                tasa_bcv: tasa || null, tasa_brl: esBrl ? tasaBrl : null, tasa_brl_fecha: esBrl ? tasaBrlFecha : null,
                notas: notas || null, renglones, actorEmail: actor, actorName,
            });
            notify(`${per.nombre || 'Nómina'} (${per.codigo}) cargada · ${renglones.length} persona(s) · ${money(per.total_usd)}`, 'success', { link: '#pagos-rrhh' });
            onSaved();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar la nómina');
            setSaving(false);
        }
    }
    return (_jsxs(Modal, { title: "Marcar n\u00F3mina", size: "xl", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsxs("span", { className: "muted mono", style: { fontSize: '.8rem', marginRight: 'auto' }, children: ["Recibos: ", bs(totalSueldoBs), " \u00B7 quincena de ", diasBase + descansoBase, " de ", DIAS_QUINCENA, " d\u00EDas"] }), _jsx("button", { className: "btn btn-primary", onClick: guardar, disabled: saving || !!pendiente, children: saving ? 'Cargando…' : `Cargar nómina · ${money(totalNeto)}` })] }), children: [pendiente && (_jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDD13" }), _jsxs("div", { children: [_jsx("strong", { children: "No se puede cargar otra n\u00F3mina:" }), " la ", _jsx("strong", { className: "mono", children: pendiente.codigo }), pendiente.nombre ? ` (${pendiente.nombre})` : '', " todav\u00EDa no est\u00E1 cerrada. Tesorer\u00EDa tiene que terminar de pagarla, o se elimina (va a la papelera) si estaba mal cargada."] })] })), error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), avisos.map((a) => (_jsxs("div", { className: "aviso warning sm", style: { marginBottom: '.4rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: a })] }, a))), _jsxs("div", { className: "card", style: { padding: '.75rem', marginBottom: '.75rem' }, children: [_jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '1.2rem', alignItems: 'flex-end' }, children: [_jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Mes" }), _jsx("strong", { style: { textTransform: 'capitalize' }, children: mesLabel })] }), _jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Cargada el" }), _jsx("strong", { className: "mono", children: date(hoyIso) })] }), _jsxs("div", { className: "form-row", style: { minWidth: 150 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "Per\u00EDodo desde" }), _jsx(FechaInput, { value: periodoDesde, onChange: (v) => { setPeriodoDesde(v); resincronizar(diasBase, descansoBase, v, periodoHasta); }, max: periodoHasta || undefined })] }), _jsxs("div", { className: "form-row", style: { minWidth: 150 }, children: [_jsxs("label", { style: { fontSize: '.72rem' }, children: ["Per\u00EDodo hasta", ' ', _jsx("span", { className: "muted", style: { textTransform: 'none' }, children: diasPeriodo > 0 ? `(${diasPeriodo} días)` : '(revisa las fechas)' })] }), _jsx(FechaInput, { value: periodoHasta, onChange: (v) => { setPeriodoHasta(v); resincronizar(diasBase, descansoBase, periodoDesde, v); }, min: periodoDesde || undefined })] }), _jsxs("div", { className: "form-row", style: { flex: 1, minWidth: 230 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "Nombre de la n\u00F3mina" }), _jsx("input", { className: "input", name: "cn-nombre", value: nombre, onChange: (e) => setNombre(e.target.value), placeholder: "2da quincena de septiembre de 2026", maxLength: 120 })] }), _jsxs("div", { className: "form-row", style: { minWidth: 115 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "D\u00EDas trabajados" }), _jsx("input", { className: "input mono", name: "cn-dias-base", type: "number", min: 0, max: 31, value: diasBase, onChange: (e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 31)
                                            aplicarDiasBase(n); } })] }), _jsxs("div", { className: "form-row", style: { minWidth: 115 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "D\u00EDas de descanso" }), _jsx("input", { className: "input mono", name: "cn-dias-descanso", type: "number", min: 0, max: 31, value: descansoBase, onChange: (e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 31)
                                            aplicarDescansoBase(n); } })] }), _jsxs("div", { className: "form-row", style: { minWidth: 120 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "% Sueldo (resto: bono)" }), _jsx("input", { className: "input mono", name: "cn-sueldo-pct", type: "number", min: 0, max: 100, value: sueldoPct, onChange: (e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 100)
                                            setSueldoPct(n); } })] }), _jsxs("div", { className: "form-row", style: { minWidth: 190 }, children: [_jsxs("label", { style: { fontSize: '.72rem' }, children: ["Tasa BCV (Bs/$)", tasaFecha ? ` · ${date(tasaFecha)}` : ''] }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", value: tasa || '', onChange: (e) => setTasa(Number(e.target.value) || 0), placeholder: "tasa del d\u00EDa" }), _jsxs("small", { className: "muted", style: { fontSize: '.68rem' }, children: [tasaFecha ? 'Es la del BCV; puedes ajustarla.' : 'No se pudo traer la del BCV: escribila.', " Se aplica a todos."] })] }), esBrl && (_jsxs("div", { className: "form-row", style: { minWidth: 190 }, children: [_jsxs("label", { style: { fontSize: '.72rem' }, children: ["Tasa Real (R$/$)", tasaBrlFecha ? ` · ${date(tasaBrlFecha)}` : ''] }), _jsx("input", { className: "input mono", name: "cn-tasa-brl", type: "number", min: 0, step: "any", value: tasaBrl || '', onChange: (e) => setTasaBrl(Number(e.target.value) || 0), placeholder: "R$ por 1 $" }), _jsxs("small", { className: "muted", style: { fontSize: '.68rem' }, children: [tasaBrl > 0 ? 'Del día; puedes ajustarla.' : 'No se pudo traer: escríbela.', " Queda en la n\u00F3mina y en los recibos."] })] })), _jsxs("div", { className: "form-row", style: { flex: 1, minWidth: 180 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "Notas (opcional)" }), _jsx("input", { className: "input", name: "cn-notas", defaultValue: notas, onChange: (e) => setNotas(e.target.value), placeholder: "Comentario de la n\u00F3mina" })] })] }), esBrl && (_jsx(ConversorReal, { tasa: tasaBrl, tasaFecha: tasaBrlFecha, onTasa: setTasaBrl, onActualizar: () => void actualizarTasaBrl(), actualizando: actualizandoBrl })), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.5rem' }, children: ["Marca los trabajadores a pagar. Sueldo diario = sueldo mensual \u00F7 30. Bruto = diario \u00D7 d\u00EDas. Neto = bruto \u2212 (anticipos + pr\u00E9stamos). ", _jsx("strong", { children: "Los pr\u00E9stamos y anticipos se descuentan del bono en $" }), ", no del sueldo del recibo; si el bono no alcanza, se descuenta hasta donde llega y el resto queda en el saldo. No se descuenta seguro social (IVSS/FAOV)."] })] }), _jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.4rem', alignItems: 'center', marginBottom: '.5rem' }, children: [_jsx("input", { className: "input", name: "cn-buscar", type: "search", value: buscar, onChange: (e) => setBuscar(e.target.value), placeholder: "\uD83D\uDD0D Buscar por nombre, apellido, c\u00E9dula, cargo o departamento\u2026", style: { flex: 1, minWidth: 240 } }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => incluirVisibles(true), disabled: !visibles.length, title: "Marca para pagar a todos los que se ven con el filtro", children: "\u2611 Seleccionar todos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => incluirVisibles(false), disabled: !visibles.length, title: "Quita de la n\u00F3mina a todos los que se ven con el filtro", children: "\u2610 Desmarcar todos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => descansoVisibles(true), disabled: !visibles.length, title: `Pone ${descansoBase} día(s) de descanso a todos los que se ven`, children: "\uD83D\uDECC Marcar descansos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => descansoVisibles(false), disabled: !visibles.length, title: "Deja en 0 los d\u00EDas de descanso de todos los que se ven", children: "\u2716 Quitar descansos" }), _jsxs("span", { className: "muted", style: { fontSize: '.78rem' }, children: [buscar.trim() ? `${visibles.length} de ${filas.length} visibles · ` : '', visiblesIncluidos, " marcado(s)", buscar.trim() ? ' en el filtro' : '', " \u00B7 ", incluidas.length, " en total"] })] }), _jsx("div", { className: "table-wrap", style: { maxHeight: 420, overflowY: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 28 }, children: _jsx("input", { type: "checkbox", "aria-label": "Seleccionar todos los visibles", checked: visibles.length > 0 && visiblesIncluidos === visibles.length, ref: (el) => { if (el)
                                                el.indeterminate = visiblesIncluidos > 0 && visiblesIncluidos < visibles.length; }, onChange: (e) => incluirVisibles(e.target.checked) }) }), _jsx("th", { children: "Trabajador" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo mes" }), _jsx("th", { style: { textAlign: 'center', width: 70 }, title: "D\u00EDas trabajados", children: "D\u00EDas" }), _jsx("th", { style: { textAlign: 'center', width: 96 }, title: "D\u00EDas de descanso: tilda/destilda o escribe la cantidad", children: "Descanso" }), _jsx("th", { style: { textAlign: 'right' }, children: "Bruto" }), _jsx("th", { children: "Deducciones (anticipos/pr\u00E9stamos)" }), _jsx("th", { style: { textAlign: 'right' }, children: "Neto USD" }), _jsx("th", { style: { textAlign: 'right' }, children: "\u2248 Bs" }), esBrl && _jsx("th", { style: { textAlign: 'right' }, children: "\u2248 R$" })] }) }), _jsxs("tbody", { children: [!filas.length && _jsx("tr", { children: _jsx("td", { colSpan: esBrl ? 10 : 9, className: "muted", style: { textAlign: 'center' }, children: "Sin personal activo. Agrega trabajadores en la pesta\u00F1a Personal." }) }), filas.length > 0 && !visibles.length && _jsx("tr", { children: _jsxs("td", { colSpan: esBrl ? 10 : 9, className: "muted", style: { textAlign: 'center' }, children: ["Nadie coincide con \u00AB", buscar, "\u00BB."] }) }), visibles.map((f) => {
                                    const { deducciones, salario_bruto, neto_usd, deduc_anticipos, deduc_prestamos, bono_quincena_usd, bono_neto_usd, deduccion_sin_cubrir } = calcFila(f);
                                    const ants = anticiposDe(f.persona.id);
                                    const pid = f.persona.id;
                                    const conDescanso = (Number(f.diasDescanso) || 0) > 0;
                                    return (_jsxs("tr", { style: { opacity: f.incluido ? 1 : 0.45 }, children: [_jsx("td", { children: _jsx("input", { type: "checkbox", checked: f.incluido, onChange: (e) => { const v = e.target.checked; cambiarFila(pid, (x) => ({ ...x, incluido: v })); } }) }), _jsxs("td", { children: [f.persona.nombre, " ", f.persona.apellido, f.desdeIngreso && (_jsxs("span", { className: "badge", style: { marginLeft: '.35rem', fontSize: '.68rem', color: 'var(--warning)' }, title: "Ingres\u00F3 dentro del per\u00EDodo: los d\u00EDas se cuentan desde su fecha de ingreso", children: ["ingres\u00F3 ", String(f.persona.fecha_ingreso ?? '').slice(8, 10), "/", String(f.persona.fecha_ingreso ?? '').slice(5, 7)] })), _jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: [f.persona.cedula ? `${f.persona.cedula} · ` : '', f.persona.departamento || '', f.persona.cargo ? ` · ${f.persona.cargo}` : ''] })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(f.persona.sueldo_base) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("input", { className: "input mono", type: "number", min: 0, max: 31, value: f.dias, disabled: !f.incluido, onChange: (e) => { const v = e.target.value; cambiarFila(pid, (x) => ({ ...x, dias: v, diasTocado: true })); }, title: f.diasTocado ? 'Ajustado a mano: el «días base» ya no lo pisa' : undefined, style: { width: 56, textAlign: 'center' } }) }), _jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [_jsx("input", { type: "checkbox", checked: conDescanso, disabled: !f.incluido, "aria-label": "Con d\u00EDas de descanso", title: conDescanso ? 'Quitar los días de descanso' : `Poner ${descansoBase} día(s) de descanso`, onChange: (e) => {
                                                            const v = e.target.checked;
                                                            cambiarFila(pid, (x) => (v
                                                                ? { ...x, diasDescanso: String(descansoBase || 1), descansoTocado: !descansoBase }
                                                                : { ...x, diasDescanso: '0', descansoTocado: true }));
                                                        } }), _jsx("input", { className: "input mono", type: "number", min: 0, max: 31, value: f.diasDescanso, disabled: !f.incluido, onChange: (e) => { const v = e.target.value; cambiarFila(pid, (x) => ({ ...x, diasDescanso: v, descansoTocado: true })); }, title: f.descansoTocado ? 'Ajustado a mano: el «días de descanso» del encabezado ya no lo pisa' : undefined, style: { width: 48, textAlign: 'center', marginLeft: '.25rem' } })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(salario_bruto) }), _jsxs("td", { children: [!ants.length ? _jsx("span", { className: "muted", children: "\u2014" }) : ants.map((a) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.35rem', marginBottom: '.2rem' }, children: [_jsx("span", { className: "badge", style: { fontSize: '.68rem' }, children: a.tipo === 'anticipo' ? 'Ant.' : 'Prést.' }), _jsx("input", { className: "input mono", type: "number", min: 0, max: Number(a.saldo), step: "any", value: f.deduc[a.id] ?? '', disabled: !f.incluido, onChange: (e) => { const v = e.target.value; cambiarFila(pid, (x) => ({ ...x, deduc: { ...x.deduc, [a.id]: v } })); }, style: { width: 90, textAlign: 'right' }, placeholder: "0,00" }), _jsxs("span", { className: "muted", style: { fontSize: '.7rem' }, children: ["de ", money(a.saldo)] })] }, a.id))), deducciones.length > 0 && (_jsxs("div", { className: "muted", style: { fontSize: '.7rem' }, children: ["\u2212 ", money(round2(deduc_anticipos + deduc_prestamos)), " del bono (", money(bono_quincena_usd), " \u2192 ", money(bono_neto_usd), ")"] })), deduccion_sin_cubrir > 0 && (_jsxs("div", { style: { fontSize: '.7rem', color: 'var(--warning)' }, title: "El bono en d\u00F3lares no alcanza: se descuenta hasta donde llega y el resto queda en el saldo del pr\u00E9stamo/anticipo", children: ["\u26A0 El bono no alcanza: ", money(deduccion_sin_cubrir), " quedan para la pr\u00F3xima quincena"] }))] }), _jsxs("td", { className: "mono", style: { textAlign: 'right', fontWeight: 700 }, children: [money(neto_usd), redondearArriba5(neto_usd) > neto_usd && (_jsxs("div", { className: "muted", style: { fontSize: '.66rem', fontWeight: 400 }, title: "Sugerido para pago en efectivo (redondeado al m\u00FAltiplo de $5)", children: ["\uD83D\uDCB5 efectivo \u2248 ", money(redondearArriba5(neto_usd))] }))] }), _jsx("td", { className: "mono muted", style: { textAlign: 'right' }, children: tasa > 0 ? bs(round2(neto_usd * tasa)) : '—' }), esBrl && _jsx("td", { className: "mono muted", style: { textAlign: 'right' }, children: tasaBrl > 0 ? reales(aReal(neto_usd, tasaBrl)) : '—' })] }, pid));
                                })] }), _jsx("tfoot", { children: _jsxs("tr", { children: [_jsxs("td", { colSpan: 7, style: { textAlign: 'right', fontWeight: 700 }, children: ["TOTAL NETO (", incluidas.length, " persona/s", buscar.trim() ? ' · incluye a quienes no se ven con el filtro' : '', ")"] }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 800 }, children: money(totalNeto) }), _jsx("td", { className: "mono muted", style: { textAlign: 'right' }, children: tasa > 0 ? bs(round2(totalNeto * tasa)) : '—' }), esBrl && _jsx("td", { className: "mono muted", style: { textAlign: 'right' }, children: tasaBrl > 0 ? reales(aReal(totalNeto, tasaBrl)) : '—' })] }) })] }) })] }));
}
function LiquidacionModal({ empresa, actor, actorName, onClose, onSaved }) {
    const [personal, setPersonal] = useState([]);
    const [anticipos, setAnticipos] = useState([]);
    const [personaId, setPersonaId] = useState('');
    const [montoStr, setMontoStr] = useState('');
    const [concepto, setConcepto] = useState('');
    const [tasa, setTasa] = useState(0);
    const [deduc, setDeduc] = useState({});
    const [darBaja, setDarBaja] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        getTasaHoy().then((t) => { if (t.usd != null)
            setTasa(t.usd); }).catch(() => { });
        Promise.all([listPersonal(true, empresa), listAnticiposActivos()]).then(([ps, as]) => { setPersonal(ps); setAnticipos(as); }).catch(() => { });
    }, [empresa]);
    const persona = personal.find((p) => p.id === personaId) ?? null;
    const ants = anticipos.filter((a) => a.personal_id === personaId);
    const monto = round2(Number(montoStr) || 0);
    const deducciones = ants
        .map((a) => ({ id: a.id, tipo: a.tipo, monto: round2(Math.min(Number(deduc[a.id]) || 0, Number(a.saldo))) }))
        .filter((d) => d.monto > 0);
    const deducTotal = round2(deducciones.reduce((s, d) => s + d.monto, 0));
    const neto = round2(monto - deducTotal);
    async function guardar() {
        setError(null);
        if (!persona) {
            setError('Elige el trabajador.');
            return;
        }
        if (monto <= 0) {
            setError('Indica el monto del pago.');
            return;
        }
        if (neto < 0) {
            setError('Las deducciones no pueden superar el monto.');
            return;
        }
        setSaving(true);
        try {
            const per = await cargarNomina({
                empresa, tipo: 'liquidacion', dias_base: 0, tasa_bcv: tasa || null,
                notas: concepto.trim() ? `Liquidación: ${concepto.trim()}` : 'Liquidación / pago extraordinario',
                renglones: [{
                        personal_id: persona.id,
                        nombre: `${persona.nombre} ${persona.apellido}`.trim(),
                        cargo: persona.cargo ?? null, departamento: persona.departamento ?? null,
                        sueldo_base_mensual: 0, dias_trabajados: 0, asignaciones: monto, deducciones,
                    }],
                actorEmail: actor, actorName,
            });
            if (darBaja)
                await cambiarEstadoPersonal(persona, { activo: false, fecha: hoyVenezuela(), motivo: `Liquidación ${per.codigo}` }, actor, actorName).catch(() => { });
            notify(`Liquidación ${per.codigo} cargada · ${persona.nombre} · ${money(per.total_usd)}${darBaja ? ' · trabajador dado de baja' : ''}`, 'success', { link: '#pagos-rrhh' });
            onSaved();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar la liquidación');
            setSaving(false);
        }
    }
    return (_jsxs(Modal, { title: "Liquidaci\u00F3n / pago extraordinario", size: "lg", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: guardar, disabled: saving, children: saving ? 'Cargando…' : `Cargar · ${money(neto)}` })] }), children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] }), _jsxs("p", { className: "muted", style: { marginTop: 0, fontSize: '.86rem' }, children: ["Pago \u00FAnico (renuncia, despido, bono especial). Se carga como n\u00F3mina de una persona y ", _jsx("strong", { children: "Tesorer\u00EDa lo paga" }), " igual que el resto."] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { value: personaId, onChange: setPersonaId, placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", options: personal.map((p) => ({ value: p.id, label: `${p.nombre} ${p.apellido}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Monto del pago (USD)" }), _jsx("input", { className: "input mono", name: "liq-monto", type: "number", min: 0, step: "any", defaultValue: montoStr, onChange: (e) => setMontoStr(e.target.value), placeholder: "0,00" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Concepto" }), _jsx("input", { className: "input", name: "liq-concepto", defaultValue: concepto, onChange: (e) => setConcepto(e.target.value), placeholder: "Liquidaci\u00F3n por renuncia, vacaciones pendientes, etc." })] })] }), persona && ants.length > 0 && (_jsxs("div", { className: "card", style: { marginTop: '.6rem', padding: '.6rem' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.78rem', marginBottom: '.3rem' }, children: "Saldar anticipos / pr\u00E9stamos pendientes (opcional)" }), ants.map((a) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.25rem' }, children: [_jsx("span", { className: "badge", style: { fontSize: '.7rem' }, children: a.tipo === 'anticipo' ? 'Anticipo' : 'Préstamo' }), _jsx("input", { className: "input mono", name: `liq-deduc-${a.id}`, type: "number", min: 0, max: Number(a.saldo), step: "any", defaultValue: deduc[a.id] ?? '', onChange: (e) => setDeduc((m) => ({ ...m, [a.id]: e.target.value })), placeholder: "0,00", style: { width: 110, textAlign: 'right' } }), _jsxs("span", { className: "muted", style: { fontSize: '.78rem' }, children: ["de ", money(a.saldo), " pendiente", a.motivo ? ` · ${a.motivo}` : ''] })] }, a.id)))] })), _jsx("div", { className: "card", style: { marginTop: '.6rem', padding: '.6rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.5rem' }, children: _jsxs("div", { style: { fontSize: '.86rem' }, children: ["Monto ", _jsx("strong", { className: "mono", children: money(monto) }), " \u2212 deducciones ", _jsx("strong", { className: "mono", children: money(deducTotal) }), " = ", _jsxs("strong", { className: "mono", style: { color: 'var(--success)' }, children: ["Neto ", money(neto)] }), tasa > 0 && _jsxs("span", { className: "muted", children: [" \u00B7 \u2248 ", bs(round2(neto * tasa))] })] }) }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', marginTop: '.6rem', fontSize: '.88rem' }, children: [_jsx("input", { type: "checkbox", checked: darBaja, onChange: (e) => setDarBaja(e.target.checked) }), "Dar de baja al trabajador (renuncia / desincorporaci\u00F3n) \u2014 deja de aparecer en la n\u00F3mina."] })] }));
}
function NominaDetalleModal({ periodo, onClose }) {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cedulas, setCedulas] = useState({});
    useEffect(() => { listRenglones(periodo.id).then(setRows).catch(() => setRows([])).finally(() => setLoading(false)); }, [periodo.id]);
    useEffect(() => { listPersonal(false).then((ps) => setCedulas(Object.fromEntries(ps.map((x) => [x.id, x.cedula])))).catch(() => { }); }, []);
    async function reciboDe(r) {
        try {
            await descargarNominaReciboPdf([r], { periodo, cedulas });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error');
        }
    }
    return (_jsxs(Modal, { title: `Nómina ${periodo.codigo}`, size: "xl", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => descargarNominaReciboPdf(rows, { periodo, cedulas }).catch((e) => toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error')), disabled: !rows.length, title: "Recibos de TODA la n\u00F3mina: dos por persona (1 \u00B7 pago en Bs y 2 \u00B7 bonificaci\u00F3n con pr\u00E9stamos y anticipos), cada uno con fecha y la l\u00EDnea de firma de la persona", children: "\uD83D\uDCC4 Recibos de pago (todos \u00B7 2 por persona)" }), _jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" })] }), children: [_jsxs("div", { className: "muted", style: { marginBottom: '.5rem', fontSize: '.85rem' }, children: [periodo.periodo_desde ? `${periodo.periodo_hasta && periodo.periodo_hasta !== periodo.periodo_desde ? `${date(periodo.periodo_desde)} → ${date(periodo.periodo_hasta)}` : date(periodo.periodo_desde)} · ` : '', periodo.pagados, "/", periodo.total_renglones, " pagados \u00B7 Total ", _jsx("strong", { className: "mono", children: money(periodo.total_usd) }), periodo.tasa_bcv ? ` · BCV ${bs(periodo.tasa_bcv)}` : '', periodo.tasa_brl ? ` · Real: 1 $ = R$ ${tasaRealTexto(periodo.tasa_brl)}` : ''] }), _jsx("div", { className: "table-wrap", style: { maxHeight: 420, overflowY: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.8rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { style: { textAlign: 'right' }, children: "D\u00EDas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Bruto" }), _jsx("th", { style: { textAlign: 'right' }, children: "Deduc." }), _jsx("th", { style: { textAlign: 'right' }, children: "Neto" }), _jsx("th", { style: { textAlign: 'center' }, children: "Estado" }), _jsx("th", { children: "Pago" }), _jsx("th", { style: { textAlign: 'center' }, children: "Recibo" })] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 8, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && rows.map((r) => (_jsxs("tr", { children: [_jsxs("td", { children: [r.nombre, _jsx("div", { className: "muted", style: { fontSize: '.7rem' }, children: r.departamento || '' })] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: r.dias_trabajados }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(r.salario_bruto) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(round2((Number(r.deduc_anticipos) || 0) + (Number(r.deduc_prestamos) || 0))) }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 700 }, children: money(r.neto_usd) }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("span", { className: "badge", style: { color: r.estado === 'pagada' ? 'var(--success)' : 'var(--warning)' }, children: r.estado === 'pagada' ? 'Pagada' : 'Por pagar' }) }), _jsx("td", { className: "muted", children: r.pagada_en ? `${dateTime(r.pagada_en)}${r.moneda_pago ? ` · ${r.moneda_pago}` : ''}` : '—' }), _jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => reciboDe(r), title: "Sus dos recibos: 1 \u00B7 pago en Bs y 2 \u00B7 bonificaci\u00F3n con pr\u00E9stamos y anticipos (con fecha y la l\u00EDnea de firma de la persona)", children: "\uD83D\uDCC4" }) })] }, r.id)))] })] }) })] }));
}
