import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState, Fragment } from 'react';
import { Link } from '#fiscal-producto';
import { useSession } from '#fiscal-producto';
import { usePermissions } from '#fiscal-producto';
import { RUTA_TELEFONO } from '#fiscal-producto';
import { useRealtime } from '#fiscal-producto';
import { toast } from './../../shared/ui/Toast.js';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { date, money } from './../../shared/lib/format.js';
import { buzonDisponible } from './../libroFiscal/disponibilidad.js';
import { listEmpresasReceptoras, } from './empresasReceptoras.repository.js';
import { listFacturasBuzon, eliminarFacturaBuzon, filtrarPorTexto, rotuloNumeroFactura, ultimaCreacionBuzon, } from './facturasBuzon.repository.js';
import { REGLA_BUZON, obtenerUrlAdjunto, previsualizarAdjuntoBuzon, } from './adjuntosBuzon.js';
import { isSonidoRetencionesHabilitado, toggleSonidoRetenciones, } from './soundRetenciones.js';
import { lanzarAvisoFactura, solicitarPermisoAvisos, isNotificacionesSoportadas, getEstadoPermisoNotificacion, } from './notificacionesDispositivo.js';
import { mensajeFacturaExterna } from './mensajeFacturaExterna.js';
import { EmpresaEditor } from './EmpresaEditor.js';
import { EditarFacturaBuzon } from './EditarFacturaBuzon.js';
import { FormularioFacturaBuzon } from './FormularioFacturaBuzon.js';
import { FiltroMesCarga } from './FiltroMesCarga.js';
import { diaVE } from '#fiscal-producto';
import { cumpleFiltroFechaBuzon, filtrarPorFechaBuzon, mesCargaBuzon, mesSegunCampoBuzon, nombreMesCarga } from './mesesBuzon.js';
import { estadoRetencionDeBuzon, badgeEstadoRetencion } from './estadoRetencion.js';
const ESTATUS_CONFIG = {
    recibida: { label: 'Recibida', icono: '📥', clase: 'buzon-estatus-recibida' },
    en_revision: { label: 'En revisión', icono: '⏳', clase: 'buzon-estatus-en_revision' },
    retenida: { label: 'Retención hecha', icono: '✅', clase: 'buzon-estatus-retenida' },
    descartada: { label: 'Descartada', icono: '✖', clase: 'buzon-estatus-descartada' },
};
const estatusDe = (f) => ESTATUS_CONFIG[f.estatus] ?? ESTATUS_CONFIG.recibida;
const motivoDe = (e, porDefecto) => (e instanceof Error && e.message ? e.message : porDefecto);
const fmtTasa = (t) => Number(t).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
function montosDeFactura(f) {
    if (f.moneda === 'Bs') {
        return {
            principal: money(f.montoTotal, 'Bs'),
            alterno: f.montoUsd != null && f.tasa ? `≈ ${money(f.montoUsd, 'USD')} (tasa ${fmtTasa(f.tasa)} Bs por $)` : null,
        };
    }
    if (f.tasa && f.tasa > 0) {
        return { principal: money(f.montoBs, 'Bs'), alterno: `${money(f.montoTotal, 'USD')} a ${fmtTasa(f.tasa)} Bs por $` };
    }
    return { principal: money(f.montoTotal, 'USD'), alterno: 'Sin tasa para pasarla a bolívares' };
}
export function RetencionesMovilView() {
    const { user } = useSession();
    const { can, soloTelefono, appUser } = usePermissions();
    const canCargar = can('retenciones', 'lectura');
    const canWrite = can('retenciones', 'escritura');
    const actorName = appUser?.nombre?.trim() || user?.email || 'Usuario';
    const [disponible, setDisponible] = useState(null);
    const [empresas, setEmpresas] = useState([]);
    const [empresaFiltro, setEmpresaFiltro] = useState('todas');
    const [facturas, setFacturas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState(null);
    const [paso, setPaso] = useState('lista');
    const [detalle, setDetalle] = useState(null);
    const [facturaWhatsApp, setFacturaWhatsApp] = useState(null);
    const [facturaABorrar, setFacturaABorrar] = useState(null);
    const [borrandoFactura, setBorrandoFactura] = useState(false);
    const [empresaModal, setEmpresaModal] = useState(null);
    const [empresaRecienCreada, setEmpresaRecienCreada] = useState(null);
    const [sonidoHabilitado, setSonidoHabilitado] = useState(isSonidoRetencionesHabilitado());
    const [busqueda, setBusqueda] = useState('');
    const [mesCarga, setMesCarga] = useState(() => mesCargaBuzon(new Date().toISOString()));
    const [fechaDesde, setFechaDesde] = useState('');
    const [fechaHasta, setFechaHasta] = useState('');
    const [campoFecha, setCampoFecha] = useState('carga');
    const [estatusFiltro, setEstatusFiltro] = useState('todas');
    const prevUltimaCreacionRef = useRef(null);
    useEffect(() => {
        let cancel = false;
        buzonDisponible()
            .then((ok) => { if (!cancel)
            setDisponible(ok); })
            .catch(() => { if (!cancel)
            setDisponible(false); });
        return () => { cancel = true; };
    }, []);
    const cargarDatos = useCallback(async (avisarNuevas = false) => {
        try {
            const [empr, facs] = await Promise.all([listEmpresasReceptoras(), listFacturasBuzon()]);
            setEmpresas(empr);
            const ultima = ultimaCreacionBuzon(facs);
            if (avisarNuevas && prevUltimaCreacionRef.current !== null && ultima > prevUltimaCreacionRef.current) {
                lanzarAvisoFactura(facs[0], { conSonido: true });
                toast('🔔 Llegó una factura nueva al buzón', 'info');
            }
            prevUltimaCreacionRef.current = ultima;
            setFacturas(facs);
            setDetalle((actual) => {
                if (!actual)
                    return null;
                const encontrada = facs.find((f) => f.id === actual.id);
                if (!encontrada) {
                    toast('Esta factura fue eliminada del buzón.', 'warning');
                    return null;
                }
                return encontrada;
            });
            setErrorCarga(null);
        }
        catch (e) {
            setErrorCarga(motivoDe(e, 'No se pudieron leer las facturas del buzón.'));
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        if (disponible)
            void cargarDatos(false);
    }, [disponible, cargarDatos]);
    useRealtime(['retencion_facturas_externas', 'retencion_empresas_receptoras'], () => {
        void cargarDatos(true);
    }, { enabled: disponible === true });
    const toggleSonido = async () => {
        const nuevo = toggleSonidoRetenciones();
        setSonidoHabilitado(nuevo);
        if (!nuevo) {
            toast('Sonido silenciado 🔕', 'info');
            return;
        }
        const estado = getEstadoPermisoNotificacion();
        if (isNotificacionesSoportadas() && estado === 'default') {
            const res = await solicitarPermisoAvisos();
            toast(res === 'granted'
                ? '🔔 Avisos activados: sonido y aviso en pantalla cuando entre una factura.'
                : 'Sonido activado. El navegador no dio permiso para el aviso en pantalla.', res === 'granted' ? 'success' : 'info');
        }
        else if (estado === 'denied') {
            toast('Sonido activado. Los avisos en pantalla están bloqueados: toca el candado junto a la dirección para permitirlos.', 'warning');
        }
        else {
            toast('Sonido de facturas activado 🔔', 'info');
        }
    };
    const facturasFiltradas = useMemo(() => {
        let xs = filtrarPorFechaBuzon(facturas, {
            mes: mesCarga,
            desde: fechaDesde,
            hasta: fechaHasta,
            campoFecha,
        }).filter((f) => empresaFiltro === 'todas' || f.empresaId === empresaFiltro);
        if (estatusFiltro !== 'todas')
            xs = xs.filter((f) => f.estatus === estatusFiltro);
        return filtrarPorTexto(xs, busqueda);
    }, [facturas, empresaFiltro, estatusFiltro, busqueda, mesCarga, fechaDesde, fechaHasta, campoFecha]);
    const empresaSeleccionadaNombre = useMemo(() => {
        if (empresaFiltro === 'todas')
            return 'todas las empresas';
        const e = empresas.find((x) => x.id === empresaFiltro);
        return e?.nombreCorto || e?.nombre || 'esta empresa';
    }, [empresas, empresaFiltro]);
    const rutaVolver = soloTelefono ? RUTA_TELEFONO : '/app/retenciones';
    const cabecera = (_jsxs("div", { className: "buzon-head", children: [_jsxs("div", { children: [_jsx("h1", { children: "\uD83E\uDDFE Buz\u00F3n de Facturas" }), _jsx("small", { className: "muted", style: { fontSize: '0.8rem' }, children: "Recepci\u00F3n externa y soportes fiscales" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.5rem' }, children: [disponible && (_jsx("button", { type: "button", className: `buzon-audio-toggle ${sonidoHabilitado ? 'activo' : ''}`, onClick: () => void toggleSonido(), title: sonidoHabilitado ? 'Sonido de avisos activo' : 'Sonido desactivado', children: sonidoHabilitado ? '🔔 Con sonido' : '🔕 Silencio' })), !soloTelefono && (_jsx(Link, { to: "/app/retenciones", className: "btn btn-ghost", style: { textDecoration: 'none' }, children: "\uD83D\uDCBB Vista PC" }))] })] }));
    if (disponible === null) {
        return (_jsxs("div", { className: "buzon-movil", children: [cabecera, _jsx("div", { className: "p-8 muted text-center", children: "Cargando\u2026" })] }));
    }
    if (!disponible) {
        return (_jsxs("div", { className: "buzon-movil", children: [cabecera, _jsxs("div", { style: {
                        textAlign: 'center',
                        padding: '2.5rem 1rem',
                        background: 'var(--bg-1)',
                        borderRadius: 'var(--r-lg)',
                        border: '1px dashed var(--border)',
                    }, children: [_jsx("div", { style: { fontSize: '2.2rem', marginBottom: '0.5rem' }, children: "\uD83E\uDDFE" }), _jsx("p", { style: { fontWeight: 700, margin: '0 0 0.3rem' }, children: "El buz\u00F3n de facturas todav\u00EDa no est\u00E1 activo en la base." }), _jsx("p", { className: "muted", style: { fontSize: '0.85rem', margin: '0 0 1rem' }, children: "Cuando est\u00E9 listo, aqu\u00ED podr\u00E1s cargar las facturas desde el tel\u00E9fono." }), _jsx(Link, { to: rutaVolver, className: "btn primario", style: { minHeight: '48px', padding: '0 1.25rem', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }, children: "\u2190 Volver" })] })] }));
    }
    const sinEmpresas = !loading && !errorCarga && empresas.length === 0;
    return (_jsxs("div", { className: "buzon-movil", children: [cabecera, _jsxs("div", { className: "buzon-tabs-top", children: [_jsxs("button", { type: "button", className: `buzon-tab-btn ${paso === 'lista' ? 'activo' : ''}`, onClick: () => setPaso('lista'), children: ["\uD83D\uDCCB Facturas (", facturasFiltradas.length, ")"] }), canCargar && (_jsx("button", { type: "button", className: `buzon-tab-btn ${paso === 'cargar' ? 'activo' : ''}`, onClick: () => setPaso('cargar'), children: "\u2795 Cargar Factura" }))] }), paso === 'cargar' && canCargar && (empresas.some((e) => e.activo) ? (_jsx(FormularioFacturaBuzon, { modo: "crear", empresas: empresas, empresaRecienCreada: empresaRecienCreada, canWrite: canWrite, actorName: actorName, onCancelar: () => setPaso('lista'), onGuardada: (nuevaFac) => {
                    setPaso('lista');
                    void cargarDatos();
                    setFacturaWhatsApp(nuevaFac);
                }, onAbrirNuevaEmpresa: () => setEmpresaModal({}) })) : (_jsx(AvisoSinEmpresas, { canWrite: canWrite, onAgregar: () => setEmpresaModal({}), onCancelar: () => setPaso('lista') }))), paso === 'lista' && (_jsxs(_Fragment, { children: [errorCarga && (_jsxs("div", { style: {
                            padding: '0.75rem 1rem',
                            marginBottom: '0.75rem',
                            background: 'var(--bg-1)',
                            borderRadius: 'var(--r-md)',
                            border: '1px solid var(--danger)',
                            color: 'var(--danger)',
                            fontSize: '0.88rem',
                        }, children: [errorCarga, _jsx("div", { style: { marginTop: '0.5rem' }, children: _jsx("button", { type: "button", className: "btn", onClick: () => { setLoading(true); void cargarDatos(); }, children: "Volver a intentar" }) })] })), sinEmpresas ? (_jsx(AvisoSinEmpresas, { canWrite: canWrite, onAgregar: () => setEmpresaModal({}) })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "buzon-empresas-scroll", children: [_jsxs("button", { type: "button", className: `buzon-empresa-chip ${empresaFiltro === 'todas' ? 'sel' : ''}`, onClick: () => setEmpresaFiltro('todas'), children: ["\uD83C\uDFE2 Todas (", facturas.length, ")"] }), empresas.map((emp) => {
                                        const cant = facturas.filter((f) => f.empresaId === emp.id).length;
                                        return (_jsxs("button", { type: "button", className: `buzon-empresa-chip ${empresaFiltro === emp.id ? 'sel' : ''}`, onClick: () => setEmpresaFiltro(emp.id), children: [_jsx("span", { style: { color: emp.colorBadge }, children: "\u25CF" }), " ", emp.nombreCorto || emp.nombre, " (", cant, ")"] }, emp.id));
                                    })] }), canWrite && empresaFiltro !== 'todas' && (() => {
                                const emp = empresas.find((e) => e.id === empresaFiltro);
                                return emp ? (_jsx("div", { style: { margin: '.35rem 0' }, children: _jsxs("button", { type: "button", className: "btn btn-ghost btn-sm", onClick: () => setEmpresaModal({ empresa: emp }), title: `Editar los datos de ${emp.nombreCorto || emp.nombre}`, children: ["\u270F Editar ", emp.nombreCorto || emp.nombre] }) })) : null;
                            })(), _jsx(FiltroMesCarga, { mes: mesCarga, onChange: setMesCarga, desde: fechaDesde, hasta: fechaHasta, onDesdeChange: setFechaDesde, onHastaChange: setFechaHasta, campoFecha: campoFecha, onCampoFechaChange: setCampoFecha }), _jsxs("div", { className: "buzon-movil-filtros", style: { display: 'flex', flexDirection: 'column', gap: '.5rem', margin: '.5rem 0' }, children: [_jsx("input", { type: "search", className: "input surt-input", placeholder: "\uD83D\uDD0E Buscar por proveedor, RIF, N\u00B0, empresa o descripci\u00F3n\u2026", value: busqueda, onChange: (e) => setBusqueda(e.target.value), "aria-label": "Buscar facturas del buz\u00F3n" }), _jsxs("div", { className: "buzon-empresas-scroll", role: "group", "aria-label": "Filtrar por estado", children: [_jsx("button", { type: "button", className: `buzon-empresa-chip ${estatusFiltro === 'todas' ? 'sel' : ''}`, onClick: () => setEstatusFiltro('todas'), children: "Todos los estados" }), Object.keys(ESTATUS_CONFIG).map((k) => (_jsxs("button", { type: "button", className: `buzon-empresa-chip ${estatusFiltro === k ? 'sel' : ''}`, onClick: () => setEstatusFiltro(k), children: [ESTATUS_CONFIG[k].icono, " ", ESTATUS_CONFIG[k].label] }, k)))] })] }), loading ? (_jsx("div", { className: "p-8 muted text-center", children: "Cargando facturas\u2026" })) : errorCarga ? null : facturasFiltradas.length === 0 ? (() => {
                                const ocultasEnEmpresa = facturas.filter((f) => empresaFiltro === 'todas' || f.empresaId === empresaFiltro).length;
                                return (_jsxs("div", { style: {
                                        textAlign: 'center',
                                        padding: '2.5rem 1rem',
                                        background: 'var(--bg-1)',
                                        borderRadius: 'var(--r-lg)',
                                        border: '1px dashed var(--border)',
                                    }, children: [_jsx("div", { style: { fontSize: '2.2rem', marginBottom: '0.5rem' }, children: "\uD83D\uDCED" }), _jsx("p", { style: { fontWeight: 700, margin: '0 0 0.3rem' }, children: ocultasEnEmpresa > 0
                                                ? `No hay facturas en el filtro actual para ${empresaSeleccionadaNombre}`
                                                : `No hay facturas cargadas para ${empresaSeleccionadaNombre}` }), _jsx("p", { className: "muted", style: { fontSize: '0.85rem', margin: '0 0 1rem' }, children: ocultasEnEmpresa > 0
                                                ? `Hay ${ocultasEnEmpresa} factura${ocultasEnEmpresa === 1 ? '' : 's'} en otros meses, estados o criterios de fecha.`
                                                : 'Las facturas cargadas desde el teléfono o la PC aparecerán aquí al instante.' }), _jsxs("div", { style: { display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }, children: [ocultasEnEmpresa > 0 && (_jsxs("button", { type: "button", className: "btn primario", style: { minHeight: '48px', padding: '0 1.25rem' }, onClick: () => {
                                                        setMesCarga('');
                                                        setFechaDesde('');
                                                        setFechaHasta('');
                                                        setEstatusFiltro('todas');
                                                        setBusqueda('');
                                                    }, children: ["Ver todas (", ocultasEnEmpresa, ")"] })), canCargar && (_jsx("button", { type: "button", className: ocultasEnEmpresa > 0 ? 'btn btn-ghost' : 'btn primario', style: { minHeight: '48px', padding: '0 1.25rem' }, onClick: () => setPaso('cargar'), children: "\u2795 Cargar factura" }))] })] }));
                            })() : (_jsx("div", { children: facturasFiltradas.map((fac, indice) => {
                                    const estConfig = estatusDe(fac);
                                    const fotosCount = fac.adjuntos.filter((a) => a.tipo === 'imagen').length;
                                    const pdfsCount = fac.adjuntos.filter((a) => a.tipo === 'pdf').length;
                                    const montos = montosDeFactura(fac);
                                    return (_jsxs(Fragment, { children: [(indice === 0 || mesSegunCampoBuzon(fac, campoFecha) !== mesSegunCampoBuzon(facturasFiltradas[indice - 1], campoFecha)) && (_jsxs("h3", { children: [nombreMesCarga(mesSegunCampoBuzon(fac, campoFecha)), " \u00B7 ", campoFecha === 'factura' ? 'mes de factura' : 'mes de carga'] })), _jsxs("div", { className: "buzon-card", children: [_jsxs("div", { className: "buzon-card-header", children: [_jsxs("span", { className: "buzon-card-empresa", children: ["\uD83C\uDFE2 ", fac.empresaNombre || 'Empresa'] }), _jsxs("span", { className: `buzon-estatus-pill ${estConfig.clase}`, children: [estConfig.icono, " ", estConfig.label] })] }), (() => {
                                                        const b = badgeEstadoRetencion(estadoRetencionDeBuzon(fac.estatus));
                                                        return _jsx("div", { children: _jsx("span", { className: b.className, title: b.tooltip, style: { fontSize: '.7rem', padding: '1px 6px' }, children: b.label }) });
                                                    })(), _jsxs("div", { children: [_jsx("div", { className: "buzon-card-prov", children: fac.proveedorNombre }), _jsxs("div", { className: "buzon-card-rif", children: [fac.proveedorRif ? `RIF: ${fac.proveedorRif}` : 'Sin RIF', " \u00B7 Factura ", rotuloNumeroFactura(fac.facturaNumero)] })] }), fac.descripcion && (_jsx("p", { style: { margin: '0', fontSize: '0.88rem', color: 'var(--text)' }, children: fac.descripcion })), _jsxs("div", { className: "buzon-card-montos", children: [_jsxs("div", { children: [_jsx("div", { className: "buzon-card-monto-principal", children: montos.principal }), montos.alterno && _jsx("div", { className: "buzon-card-monto-alt", children: montos.alterno })] }), _jsxs("div", { style: { textAlign: 'right', fontSize: '0.8rem', color: 'var(--text-muted)' }, children: [_jsxs("div", { children: ["\uD83D\uDCC5 Fac: ", date(fac.facturaFecha)] }), _jsxs("div", { style: { fontSize: '0.72rem' }, children: ["\uD83D\uDCE5 Carga: ", date(diaVE(fac.createdAt))] }), _jsxs("div", { className: "buzon-card-adjuntos-info", style: { justifyContent: 'flex-end', marginTop: '0.2rem' }, children: [fotosCount > 0 && _jsxs("span", { children: ["\uD83D\uDDBC ", fotosCount] }), pdfsCount > 0 && _jsxs("span", { children: ["\uD83D\uDCC4 ", pdfsCount] }), fotosCount === 0 && pdfsCount === 0 && _jsx("span", { children: "\uD83D\uDCCE Sin soportes" })] })] })] }), _jsxs("div", { className: "buzon-card-acciones", children: [_jsx("button", { type: "button", className: "btn btn-wsp", onClick: () => setFacturaWhatsApp(fac), children: "\uD83D\uDCAC WhatsApp" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => setDetalle(fac), children: "\uD83D\uDC41 Detalle" }), canWrite && (_jsx("button", { type: "button", className: "btn btn-danger", onClick: () => setFacturaABorrar(fac), title: "Eliminar factura y soportes", children: "\uD83D\uDDD1" }))] })] })] }, fac.id));
                                }) }))] }))] })), detalle && (_jsx(DetalleFactura, { factura: detalle, canWrite: canWrite, onClose: () => setDetalle(null), onGuardada: (fac) => {
                    setDetalle(fac);
                    setFacturas((xs) => (xs.some((f) => f.id === fac.id) ? xs.map((f) => (f.id === fac.id ? fac : f)) : [fac, ...xs]));
                    if (!cumpleFiltroFechaBuzon(fac, { mes: mesCarga, desde: fechaDesde, hasta: fechaHasta, campoFecha })) {
                        setMesCarga('');
                        setFechaDesde('');
                        setFechaHasta('');
                        toast('Se mostró «Todos los meses» para que la factura corregida siga visible.', 'info');
                    }
                    if (estatusFiltro !== 'todas' && fac.estatus !== estatusFiltro)
                        setEstatusFiltro('todas');
                    void cargarDatos(false);
                } }, detalle.id)), facturaWhatsApp && (_jsx(Modal, { title: "Factura enviada al buz\u00F3n", onClose: () => setFacturaWhatsApp(null), size: "md", children: _jsxs("div", { className: "buzon-modal-whatsapp", children: [_jsxs("div", { className: "buzon-aviso-exito", children: [_jsx("span", { style: { fontSize: '1.4rem' }, children: "\u2705" }), _jsxs("div", { children: [_jsx("div", { children: "\u00A1Factura registrada!" }), _jsx("small", { style: { fontWeight: 400 }, children: "Ya est\u00E1 disponible en el buz\u00F3n de Retenciones." })] })] }), _jsx("p", { style: { margin: '0 0 0.75rem', fontSize: '0.9rem' }, children: "Puedes pasar el resumen por WhatsApp a los grupos o al personal de contabilidad:" }), _jsx(CompartirWhatsapp, { texto: mensajeFacturaExterna(facturaWhatsApp) }), _jsx("div", { style: { marginTop: '1.25rem', textAlign: 'right' }, children: _jsx("button", { type: "button", className: "btn primario", style: { width: '100%', minHeight: '48px' }, onClick: () => setFacturaWhatsApp(null), children: "Listo / Volver a la lista" }) })] }) })), facturaABorrar && canWrite && (_jsx(ConfirmDialog, { title: "\u00BFEliminar esta factura?", message: `Se eliminará permanentemente la factura ${rotuloNumeroFactura(facturaABorrar.facturaNumero)} de ${facturaABorrar.proveedorNombre} y sus soportes adjuntos.`, confirmText: borrandoFactura ? 'Eliminando...' : 'Sí, eliminar factura', danger: true, onCancel: () => { if (!borrandoFactura)
                    setFacturaABorrar(null); }, onConfirm: async () => {
                    if (borrandoFactura)
                        return;
                    setBorrandoFactura(true);
                    try {
                        await eliminarFacturaBuzon(facturaABorrar);
                        toast('Factura eliminada del buzón', 'info');
                        if (detalle?.id === facturaABorrar.id)
                            setDetalle(null);
                        setFacturaABorrar(null);
                    }
                    catch (e) {
                        toast(motivoDe(e, 'No se pudo borrar la factura.'), 'error');
                    }
                    finally {
                        setBorrandoFactura(false);
                        void cargarDatos();
                    }
                } })), empresaModal && canWrite && (_jsxs(Modal, { title: empresaModal.empresa ? '✏️ Editar empresa' : '✏️ Agregar empresa que recibe facturas', onClose: () => setEmpresaModal(null), size: "md", children: [_jsx("p", { className: "muted", style: { margin: '0 0 .6rem', fontSize: '.85rem' }, children: "Indica a qu\u00E9 empresa corresponde la compra. Lo fiscal (r\u00E9gimen, %, al\u00EDcuotas, licencia) se completa desde la PC en Par\u00E1metros." }), _jsx(EmpresaEditor, { modo: "rapido", empresa: empresaModal.empresa, onClose: () => setEmpresaModal(null), onGuardada: (emp) => {
                            const eraEdicion = Boolean(empresaModal.empresa);
                            setEmpresas((prev) => (prev.some((x) => x.id === emp.id) ? prev.map((x) => (x.id === emp.id ? emp : x)) : [...prev, emp]));
                            if (!eraEdicion) {
                                setEmpresaFiltro(emp.id);
                                setEmpresaRecienCreada(emp.id);
                            }
                            setEmpresaModal(null);
                            toast(eraEdicion ? `Empresa ${emp.nombreCorto || emp.nombre} actualizada` : `Empresa ${emp.nombreCorto || emp.nombre} lista para usar`, 'success');
                        } })] }))] }));
}
function AvisoSinEmpresas({ canWrite, onAgregar, onCancelar }) {
    return (_jsxs("div", { style: {
            textAlign: 'center',
            padding: '2.5rem 1rem',
            background: 'var(--bg-1)',
            borderRadius: 'var(--r-lg)',
            border: '1px dashed var(--border)',
            marginTop: '0.5rem',
        }, children: [_jsx("div", { style: { fontSize: '2.2rem', marginBottom: '0.5rem' }, children: "\uD83C\uDFE2" }), _jsx("p", { style: { fontWeight: 700, margin: '0 0 0.3rem' }, children: "Todav\u00EDa no hay empresas que reciban facturas" }), _jsxs("p", { className: "muted", style: { fontSize: '0.85rem', margin: '0 0 1rem' }, children: ["Primero hay que cargar las empresas que reciben facturas; despu\u00E9s podr\u00E1s cargar las facturas de cada una.", !canWrite && ' Pídele a quien administra Retenciones que las cargue.'] }), _jsxs("div", { style: { display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }, children: [onCancelar && (_jsx("button", { type: "button", className: "btn", style: { minHeight: '48px', padding: '0 1.25rem' }, onClick: onCancelar, children: "Volver a la lista" })), canWrite && (_jsx("button", { type: "button", className: "btn primario", style: { minHeight: '48px', padding: '0 1.25rem' }, onClick: onAgregar, children: "\u2795 Agregar empresa" }))] })] }));
}
function DetalleFactura({ factura, onClose, canWrite, onGuardada }) {
    const [editando, setEditando] = useState(false);
    const [urls, setUrls] = useState({});
    const estConfig = estatusDe(factura);
    const montos = montosDeFactura(factura);
    useEffect(() => {
        let cancel = false;
        const paths = factura.adjuntos.map((a) => a.path).filter(Boolean);
        setUrls({});
        if (!paths.length)
            return;
        void Promise.all(paths.map(async (path) => {
            try {
                return { path, url: await obtenerUrlAdjunto(path), error: null };
            }
            catch (e) {
                return { path, url: null, error: motivoDe(e, 'No se pudo abrir el archivo.') };
            }
        })).then((resultados) => {
            if (cancel)
                return;
            const mapa = {};
            for (const r of resultados)
                if (r.url)
                    mapa[r.path] = r.url;
            setUrls(mapa);
            const fallo = resultados.find((r) => r.error);
            if (fallo?.error)
                toast(fallo.error, 'error');
        });
        return () => { cancel = true; };
    }, [factura]);
    const abrirSoporte = async (adj) => {
        try {
            await previsualizarAdjuntoBuzon(adj);
        }
        catch (e) {
            toast(motivoDe(e, 'No se pudo abrir el soporte.'), 'error');
        }
    };
    if (editando)
        return _jsx(EditarFacturaBuzon, { factura: factura, onClose: () => setEditando(false), onGuardada: (fac) => { setEditando(false); onGuardada(fac); } });
    return (_jsx(Modal, { title: `Factura ${rotuloNumeroFactura(factura.facturaNumero)} · ${factura.proveedorNombre}`, onClose: onClose, size: "lg", footer: canWrite && ['recibida', 'en_revision'].includes(factura.estatus) ? _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditando(true), children: "Editar datos de la factura" }) : undefined, children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '0.75rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsxs("span", { className: "buzon-card-empresa", children: ["\uD83C\uDFE2 ", factura.empresaNombre || 'Empresa receptora'] }), _jsxs("span", { className: `buzon-estatus-pill ${estConfig.clase}`, children: [estConfig.icono, " ", estConfig.label] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: 'var(--surface-2)', padding: '0.75rem', borderRadius: 'var(--r-md)' }, children: [_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "PROVEEDOR" }), _jsx("strong", { children: factura.proveedorNombre }), _jsx("div", { style: { fontSize: '0.85rem', color: 'var(--text-muted)' }, children: factura.proveedorRif || 'Sin RIF' })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "N\u00DAMERO / CONTROL" }), _jsxs("strong", { children: ["Factura ", rotuloNumeroFactura(factura.facturaNumero)] }), factura.facturaControl && (_jsxs("div", { style: { fontSize: '0.85rem', color: 'var(--text-muted)' }, children: ["Control: ", factura.facturaControl] }))] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "FECHA FACTURA" }), _jsx("strong", { children: date(factura.facturaFecha) })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "MONTO TOTAL" }), _jsx("strong", { style: { fontSize: '1.1rem' }, children: montos.principal }), montos.alterno && (_jsx("div", { style: { fontSize: '0.8rem', color: 'var(--text-muted)' }, children: montos.alterno }))] })] }), factura.descripcion && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontWeight: 700 }, children: "DESCRIPCI\u00D3N / CONCEPTO" }), _jsx("p", { style: { margin: '0.2rem 0', background: 'var(--bg-1)', padding: '0.5rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: factura.descripcion })] })), factura.observaciones && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontWeight: 700 }, children: "NOTAS" }), _jsx("p", { style: { margin: '0.2rem 0', background: 'var(--bg-1)', padding: '0.5rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: factura.observaciones })] })), _jsxs("div", { children: [_jsxs("small", { className: "muted", style: { display: 'block', fontWeight: 700, marginBottom: '0.4rem' }, children: ["SOPORTES ADJUNTOS (", factura.adjuntos.length, " de ", REGLA_BUZON.maxTotal, ")"] }), factura.adjuntos.length === 0 ? (_jsx("p", { className: "muted", style: { fontStyle: 'italic', fontSize: '0.85rem' }, children: "No se subieron soportes adjuntos." })) : (_jsx("div", { className: "buzon-thumbs-grid", children: factura.adjuntos.map((adj) => {
                                const url = urls[adj.path];
                                const nombre = adj.nombreOriginal || adj.nombre || 'Soporte';
                                const esImg = adj.tipo === 'imagen';
                                const contenido = esImg && url ? (_jsx("img", { src: url, alt: nombre })) : (_jsxs("div", { className: "buzon-thumb-pdf", children: [_jsx("span", { "aria-hidden": true, children: esImg ? '🖼' : '📄' }), _jsx("small", { children: nombre })] }));
                                return (_jsx("button", { type: "button", className: "buzon-thumb-item", title: nombre, style: { border: 'none', padding: 0, cursor: 'pointer', background: 'none' }, onClick: () => void abrirSoporte(adj), children: contenido }, adj.id));
                            }) }))] }), _jsxs("div", { style: { marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem' }, children: "\uD83D\uDCF1 Resumen para WhatsApp:" }), _jsx(CompartirWhatsapp, { texto: mensajeFacturaExterna(factura) })] })] }) }));
}
