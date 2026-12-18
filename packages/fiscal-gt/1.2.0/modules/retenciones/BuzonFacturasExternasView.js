import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { EditarFacturaBuzon } from './EditarFacturaBuzon.js';
import { FiltroMesCarga } from './FiltroMesCarga.js';
import { totalizarFacturasBuzon as totalizar } from './facturasCargadasReporte.js';
import { diaVE } from '#fiscal-producto';
import { cumpleFiltroFechaBuzon, filtrarPorFechaBuzon, mesCargaBuzon, mesSegunCampoBuzon, nombreMesCarga } from './mesesBuzon.js';
import { Fragment } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '#fiscal-producto';
import { usePermissions } from '#fiscal-producto';
import { useRealtime } from '#fiscal-producto';
import { toast } from './../../shared/ui/Toast.js';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { num, date, money } from './../../shared/lib/format.js';
import { listEmpresasReceptoras, eliminarEmpresaReceptora, } from './empresasReceptoras.repository.js';
import { listFacturasBuzon, actualizarEstatusFacturaBuzon, eliminarFacturaBuzon, numeralFactura, ultimaCreacionBuzon, } from './facturasBuzon.repository.js';
import { obtenerUrlAdjunto, previsualizarAdjuntoBuzon } from './adjuntosBuzon.js';
import { reproducirSonidoEstatusFactura, isSonidoRetencionesHabilitado, toggleSonidoRetenciones, } from './soundRetenciones.js';
import { isNotificacionesSoportadas, getEstadoPermisoNotificacion, isAvisosPantallaHabilitados, setAvisosPantallaHabilitados, solicitarPermisoAvisos, lanzarAvisoFactura, } from './notificacionesDispositivo.js';
import { mensajeFacturaExterna } from './mensajeFacturaExterna.js';
import { EmpresaEditor } from './EmpresaEditor.js';
import { estadoRetencionDeBuzon, badgeEstadoRetencion } from './estadoRetencion.js';
import { esEmpresaGt } from './empresaActual.js';
const ROTULO_ESTADO_BUZON = {
    recibida: 'Recibida',
    en_revision: 'En revisión',
    retenida: 'Retención hecha',
    descartada: 'Descartada',
};
const ESTATUS_OPCIONES = [
    { key: 'recibida', label: ROTULO_ESTADO_BUZON.recibida, icono: '📥', color: '#2563eb' },
    { key: 'en_revision', label: ROTULO_ESTADO_BUZON.en_revision, icono: '⏳', color: '#d97706' },
    { key: 'retenida', label: ROTULO_ESTADO_BUZON.retenida, icono: '✅', color: '#059669' },
    { key: 'descartada', label: ROTULO_ESTADO_BUZON.descartada, icono: '✖', color: '#6b7280' },
];
const rotuloEstadoBuzon = (e) => ROTULO_ESTADO_BUZON[e] ?? 'Sin estado';
const motivoDeError = (e, porDefecto = 'No se pudo completar la operación. Vuelve a intentarlo.') => (e instanceof Error && e.message.trim() ? e.message : porDefecto);
export function BuzonFacturasExternasView({ empresaId, onEmpresaChange, onRegistrar, } = {}) {
    const { can } = usePermissions();
    const canWrite = can('retenciones', 'escritura');
    const [empresas, setEmpresas] = useState([]);
    const [facturas, setFacturas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState(null);
    const [empresaFiltro, setEmpresaFiltro] = useState(empresaId || 'todas');
    const [estatusFiltro, setEstatusFiltro] = useState('todas');
    const [busqueda, setBusqueda] = useState('');
    const [mesCarga, setMesCarga] = useState(() => mesCargaBuzon(new Date().toISOString()));
    const [fechaDesde, setFechaDesde] = useState('');
    const [fechaHasta, setFechaHasta] = useState('');
    const [campoFecha, setCampoFecha] = useState('carga');
    useEffect(() => {
        if (empresaId) {
            setEmpresaFiltro(empresaId);
        }
    }, [empresaId]);
    const [detalle, setDetalle] = useState(null);
    const [whatsappFac, setWhatsappFac] = useState(null);
    const [facturaABorrar, setFacturaABorrar] = useState(null);
    const [borrandoFactura, setBorrandoFactura] = useState(false);
    const [modalEmpresas, setModalEmpresas] = useState(false);
    const [empresaFichaEditar, setEmpresaFichaEditar] = useState(null);
    const [sonidoActivo, setSonidoActivo] = useState(isSonidoRetencionesHabilitado());
    const [avisosActivos, setAvisosActivos] = useState(isAvisosPantallaHabilitados());
    const [permisoNotif, setPermisoNotif] = useState(getEstadoPermisoNotificacion());
    const prevUltimaCreacionRef = useRef(null);
    const cargarDatos = useCallback(async (reproducirSonido = false) => {
        try {
            const [empr, facs] = await Promise.all([
                listEmpresasReceptoras(),
                listFacturasBuzon(),
            ]);
            setEmpresas(empr);
            const ultima = ultimaCreacionBuzon(facs);
            if (reproducirSonido && prevUltimaCreacionRef.current !== null && ultima > prevUltimaCreacionRef.current) {
                const facMasReciente = facs[0];
                lanzarAvisoFactura(facMasReciente, { conSonido: true });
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
            setErrorCarga(motivoDeError(e, 'No se pudo leer el buzón. Vuelve a intentarlo.'));
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        void cargarDatos(false);
    }, [cargarDatos]);
    useRealtime(['retencion_facturas_externas', 'retencion_empresas_receptoras'], () => {
        void cargarDatos(true);
    });
    const handleToggleSonido = () => {
        const nuevo = toggleSonidoRetenciones();
        setSonidoActivo(nuevo);
        toast(nuevo ? 'Sonido de facturas activado 🔔' : 'Sonido silenciado 🔕', 'info');
    };
    const handleToggleAvisosPantalla = async () => {
        if (!isNotificacionesSoportadas()) {
            toast('Este navegador no muestra avisos en pantalla.', 'info');
            return;
        }
        const estado = getEstadoPermisoNotificacion();
        if (estado === 'denied') {
            toast('Los avisos están bloqueados en este navegador. Toca el candado junto a la dirección de la página para permitirlos.', 'warning');
            setPermisoNotif('denied');
            return;
        }
        if (estado !== 'granted') {
            const res = await solicitarPermisoAvisos();
            setPermisoNotif(res);
            if (res === 'granted') {
                setAvisosActivos(true);
                toast('✅ Avisos en pantalla activados. Te llegará un aviso con vibración cuando entre una factura.', 'success');
                lanzarAvisoFactura({ empresaNombre: 'Retenciones', proveedorNombre: 'Avisos activados', moneda: 'Bs', montoTotal: 0 }, { conSonido: false });
            }
            else if (res === 'denied') {
                toast('El navegador no dio permiso para los avisos.', 'warning');
            }
            return;
        }
        const nuevo = !avisosActivos;
        setAvisosPantallaHabilitados(nuevo);
        setAvisosActivos(nuevo);
        toast(nuevo ? 'Avisos en pantalla activados 📲' : 'Avisos en pantalla desactivados 📴', 'info');
    };
    const handleCambiarEstatus = async (facId, nuevoEstatus) => {
        if (!canWrite)
            return;
        try {
            await actualizarEstatusFacturaBuzon(facId, nuevoEstatus);
            reproducirSonidoEstatusFactura();
            toast(`Estado cambiado a «${rotuloEstadoBuzon(nuevoEstatus)}»`, 'success');
            void cargarDatos(false);
            if (detalle && detalle.id === facId) {
                setDetalle((prev) => prev ? { ...prev, estatus: nuevoEstatus } : null);
            }
        }
        catch (e) {
            toast(motivoDeError(e), 'error');
        }
    };
    const facturasPorFecha = useMemo(() => {
        return filtrarPorFechaBuzon(facturas, {
            mes: mesCarga,
            desde: fechaDesde,
            hasta: fechaHasta,
            campoFecha,
        });
    }, [facturas, mesCarga, fechaDesde, fechaHasta, campoFecha]);
    const facturasFiltradas = useMemo(() => {
        return facturasPorFecha.filter((f) => {
            if (empresaFiltro !== 'todas') {
                const empSel = empresas.find((e) => e.id === empresaFiltro);
                const esGtFiltro = empresaFiltro === empresaPrincipal().id ||
                    empresaFiltro === 'gt-default' ||
                    empresaFiltro === 'sd_biz' ||
                    empresaFiltro === 'GT' ||
                    (empSel && esEmpresaGt(empSel));
                if (esGtFiltro) {
                    const esGtFac = !f.empresaId ||
                        f.empresaId === empresaPrincipal().id ||
                        f.empresaId === 'gt-default' ||
                        f.empresaId === 'sd_biz' ||
                        f.empresaId === 'GT' ||
                        (f.empresaNombre && f.empresaNombre.toLowerCase().includes('SD-BIZ'));
                    if (!esGtFac)
                        return false;
                }
                else {
                    const match = f.empresaId === empresaFiltro ||
                        (empSel?.clave && f.empresaId === empSel.clave) ||
                        (empSel?.nombre && f.empresaNombre && f.empresaNombre.trim().toLowerCase() === empSel.nombre.trim().toLowerCase());
                    if (!match)
                        return false;
                }
            }
            if (estatusFiltro !== 'todas' && f.estatus !== estatusFiltro)
                return false;
            if (busqueda.trim()) {
                const q = busqueda.toLowerCase().trim();
                const texto = `${f.proveedorNombre} ${f.proveedorRif || ''} ${f.facturaNumero} ${f.facturaControl || ''} ${f.empresaNombre || ''} ${f.descripcion || ''}`.toLowerCase();
                if (!texto.includes(q))
                    return false;
            }
            return true;
        });
    }, [facturasPorFecha, empresas, empresaFiltro, estatusFiltro, busqueda]);
    const facturasEmpresaBase = useMemo(() => {
        const delMes = facturasPorFecha;
        if (empresaFiltro === 'todas')
            return delMes;
        const empSel = empresas.find((e) => e.id === empresaFiltro);
        const esGtFiltro = empresaFiltro === empresaPrincipal().id ||
            empresaFiltro === 'gt-default' ||
            empresaFiltro === 'sd_biz' ||
            empresaFiltro === 'GT' ||
            (empSel && esEmpresaGt(empSel));
        return delMes.filter((f) => {
            if (esGtFiltro) {
                return (!f.empresaId ||
                    f.empresaId === empresaPrincipal().id ||
                    f.empresaId === 'gt-default' ||
                    f.empresaId === 'sd_biz' ||
                    f.empresaId === 'GT' ||
                    (f.empresaNombre && f.empresaNombre.toLowerCase().includes('SD-BIZ')));
            }
            return (f.empresaId === empresaFiltro ||
                (empSel?.clave && f.empresaId === empSel.clave) ||
                (empSel?.nombre && f.empresaNombre && f.empresaNombre.trim().toLowerCase() === empSel.nombre.trim().toLowerCase()));
        });
    }, [facturasPorFecha, empresas, empresaFiltro]);
    const totales = useMemo(() => {
        const montos = totalizar(facturasEmpresaBase);
        return {
            ...montos,
            recibidasCount: facturasEmpresaBase.filter((f) => f.estatus === 'recibida').length,
            enRevisionCount: facturasEmpresaBase.filter((f) => f.estatus === 'en_revision').length,
            retenidasCount: facturasEmpresaBase.filter((f) => f.estatus === 'retenida').length,
            totalCount: facturasEmpresaBase.length,
        };
    }, [facturasEmpresaBase]);
    const porEmpresa = useMemo(() => {
        return empresas
            .map((emp) => {
            const suyas = facturasPorFecha.filter((f) => f.empresaId === emp.id);
            return { emp, cantidad: suyas.length, bs: totalizar(suyas).bs };
        })
            .filter((x) => x.cantidad > 0);
    }, [empresas, facturasPorFecha]);
    const recibidasTodas = useMemo(() => facturas.filter((f) => f.estatus === 'recibida').length, [facturas]);
    const empresaSeleccionadaActual = useMemo(() => {
        if (empresaFiltro === 'todas')
            return null;
        return empresas.find((e) => e.id === empresaFiltro) || null;
    }, [empresas, empresaFiltro]);
    const sinEmpresas = !loading && !errorCarga && empresas.length === 0;
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '1rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }, children: [_jsxs("div", { children: [_jsxs("h2", { style: { margin: 0, fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }, children: [_jsx("span", { children: "\uD83D\uDCE5 Buz\u00F3n de facturas por empresa" }), recibidasTodas > 0 && (_jsxs("span", { className: "buzon-badge-alerta", title: `${recibidasTodas} facturas recibidas sin revisar`, children: [recibidasTodas, " nuevas"] }))] }), _jsx("p", { className: "muted", style: { margin: '0.2rem 0 0', fontSize: '0.85rem' }, children: "Facturas cargadas desde el tel\u00E9fono fuera de la oficina, separadas por la empresa que las recibe. Cada empresa tiene su ficha fiscal." })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: `buzon-audio-toggle ${sonidoActivo ? 'activo' : ''}`, onClick: handleToggleSonido, title: sonidoActivo ? 'Suena una campana cuando llega una factura' : 'Sonido silenciado', children: sonidoActivo ? '🔔 Sonido: activo' : '🔕 Sonido: silenciado' }), _jsx("button", { type: "button", className: `buzon-audio-toggle ${avisosActivos && permisoNotif === 'granted' ? 'activo' : ''}`, onClick: handleToggleAvisosPantalla, title: permisoNotif === 'denied'
                                    ? 'Avisos bloqueados en la configuración de este navegador (revisa el candado junto a la dirección)'
                                    : avisosActivos && permisoNotif === 'granted'
                                        ? 'Avisos en pantalla y vibración del teléfono activados'
                                        : 'Activar avisos en pantalla y vibración del teléfono', children: permisoNotif === 'denied'
                                    ? '⚠️ Avisos: bloqueados'
                                    : avisosActivos && permisoNotif === 'granted'
                                        ? '📲 Avisos en pantalla: activados'
                                        : '📴 Avisos en pantalla: apagados' }), _jsxs("button", { type: "button", className: "btn btn-sm", onClick: () => setModalEmpresas(true), title: canWrite ? 'Ver, agregar y editar las empresas que reciben facturas y su ficha fiscal' : 'Ver las empresas que reciben facturas', children: ["\uD83C\uDFE2 Empresas (", empresas.length, ")"] }), _jsx(Link, { to: "/app/retenciones/telefono", className: "btn btn-sm btn-primary", style: { textDecoration: 'none' }, children: "\uD83D\uDCF1 Abrir vista tel\u00E9fono" })] })] }), errorCarga && (_jsxs("div", { className: "aviso danger", style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }, children: [_jsx("span", { children: errorCarga }), _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => { setLoading(true); void cargarDatos(false); }, children: "Volver a intentar" })] })), sinEmpresas ? (_jsxs("div", { style: { textAlign: 'center', padding: '3rem 1rem', background: 'var(--surface-1)', borderRadius: 'var(--r-lg)', border: '1px dashed var(--border)' }, children: [_jsx("div", { style: { fontSize: '2.5rem', marginBottom: '0.5rem' }, children: "\uD83C\uDFE2" }), _jsx("p", { style: { fontWeight: 700, margin: '0 0 0.4rem' }, children: "Todav\u00EDa no hay empresas que reciban facturas" }), _jsx("p", { className: "muted", style: { fontSize: '0.85rem', margin: '0 0 0.9rem' }, children: canWrite
                            ? 'Primero carga las empresas que reciben facturas (nombre y RIF). Después el buzón se puede usar desde el teléfono.'
                            : 'Primero hay que cargar las empresas que reciben facturas. Pídeselo a quien administra Retenciones.' }), canWrite && (_jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setModalEmpresas(true), children: "\u2795 Cargar las empresas" }))] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }, children: [_jsxs("div", { style: { background: 'var(--surface-2)', padding: '0.85rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }, children: [_jsxs("small", { className: "muted", style: { fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem' }, children: ["\uD83E\uDDFE ", empresaSeleccionadaActual ? `Total de ${empresaSeleccionadaActual.nombreCorto || empresaSeleccionadaActual.nombre}` : 'Total del buzón'] }), _jsx("div", { style: { fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-2)', marginTop: '0.2rem' }, children: money(totales.bs, 'Bs') }), _jsxs("small", { className: "muted", style: { fontSize: '0.8rem' }, children: [totales.vigentes, " facturas, sin las descartadas", totales.usd != null && totales.vigentes > 0 && ` · ≈ ${money(totales.usd, 'USD')}`] })] }), empresaFiltro === 'todas' && porEmpresa.length > 0 && (_jsxs("div", { style: { background: 'var(--surface-2)', padding: '0.85rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }, children: [_jsx("small", { className: "muted", style: { fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem' }, children: "\uD83C\uDFE2 Por empresa" }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '0.2rem', marginTop: '0.35rem' }, children: porEmpresa.map(({ emp, cantidad, bs }) => (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.85rem' }, children: [_jsxs("span", { children: [_jsx("span", { style: { color: emp.colorBadge }, children: "\u25CF" }), " ", emp.nombreCorto || emp.nombre, _jsxs("small", { className: "muted", children: [" (", cantidad, ")"] })] }), _jsx("strong", { style: { fontFamily: 'var(--font-mono)' }, children: money(bs, 'Bs') })] }, emp.id))) })] })), _jsxs("div", { style: { background: 'var(--surface-2)', padding: '0.85rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }, children: [_jsx("small", { className: "muted", style: { fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem' }, children: "\uD83D\uDCCA Estado de las facturas" }), _jsxs("div", { style: { display: 'flex', gap: '1rem', marginTop: '0.35rem', flexWrap: 'wrap' }, children: [_jsxs("div", { children: [_jsx("span", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#2563eb' }, children: totales.recibidasCount }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "Por revisar" })] }), _jsxs("div", { children: [_jsx("span", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#d97706' }, children: totales.enRevisionCount }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "En revisi\u00F3n" })] }), _jsxs("div", { children: [_jsx("span", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#059669' }, children: totales.retenidasCount }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "Retenci\u00F3n hecha" })] }), _jsxs("div", { children: [_jsx("span", { style: { fontSize: '1.2rem', fontWeight: 800 }, children: totales.totalCount }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "En el buz\u00F3n" })] })] })] })] }), _jsx(FiltroMesCarga, { mes: mesCarga, onChange: setMesCarga, desde: fechaDesde, hasta: fechaHasta, onDesdeChange: setFechaDesde, onHastaChange: setFechaHasta, campoFecha: campoFecha, onCampoFechaChange: setCampoFecha }), _jsxs("div", { className: "buzon-desktop-filtros", children: [_jsxs("div", { style: { display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap', flex: 1 }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.4rem' }, children: [_jsx("span", { style: { fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }, children: "EMPRESA:" }), _jsxs("select", { className: "select sm", value: empresaFiltro, onChange: (e) => {
                                                    const val = e.target.value;
                                                    setEmpresaFiltro(val);
                                                    if (val !== 'todas' && onEmpresaChange) {
                                                        onEmpresaChange(val);
                                                    }
                                                }, children: [_jsxs("option", { value: "todas", children: ["Todas las empresas (", facturas.length, ")"] }), empresas.map((emp) => (_jsxs("option", { value: emp.id, children: [emp.nombreCorto || emp.nombre, emp.activo ? '' : ' (desactivada)', " (", facturas.filter((f) => f.empresaId === emp.id).length, ")"] }, emp.id)))] })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.4rem' }, children: [_jsx("span", { style: { fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }, children: "ESTADO:" }), _jsxs("select", { className: "select sm", value: estatusFiltro, onChange: (e) => setEstatusFiltro(e.target.value), children: [_jsx("option", { value: "todas", children: "Todos los estados" }), ESTATUS_OPCIONES.map((op) => (_jsxs("option", { value: op.key, children: [op.icono, " ", op.label] }, op.key)))] })] })] }), _jsx("div", { style: { minWidth: '220px' }, children: _jsx("input", { type: "search", className: "input sm", style: { width: '100%' }, placeholder: "\uD83D\uDD0D Buscar proveedor, RIF, factura...", value: busqueda, onChange: (e) => setBusqueda(e.target.value) }) })] }), loading ? (_jsx("div", { className: "p-8 muted text-center", children: "Cargando buz\u00F3n..." })) : facturasFiltradas.length === 0 ? (_jsxs("div", { style: { textAlign: 'center', padding: '3rem 1rem', background: 'var(--surface-1)', borderRadius: 'var(--r-lg)', border: '1px dashed var(--border)' }, children: [_jsx("div", { style: { fontSize: '2.5rem', marginBottom: '0.5rem' }, children: "\uD83D\uDCED" }), _jsx("p", { style: { fontWeight: 700, margin: '0 0 0.4rem' }, children: facturas.length === 0 ? 'Todavía no hay facturas en el buzón' : 'No hay facturas con los filtros elegidos' }), _jsx("p", { className: "muted", style: { fontSize: '0.85rem', margin: '0 0 0.85rem' }, children: facturas.length === 0
                                    ? 'Las facturas se cargan desde la vista teléfono, con sus fotos o PDF de soporte.'
                                    : 'Puede haber facturas cargadas en otros meses, estados o bajo el otro criterio de fecha.' }), facturas.length > 0 && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => {
                                    setMesCarga('');
                                    setFechaDesde('');
                                    setFechaHasta('');
                                    setEstatusFiltro('todas');
                                    setBusqueda('');
                                }, children: "Ver todos los meses y estados" }))] })) : (_jsx("div", { className: "tabla-responsive", style: { background: 'var(--surface-1)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', overflow: 'hidden' }, children: _jsxs("table", { className: "tabla", style: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)' }, children: [_jsx("th", { style: { padding: '0.65rem 0.8rem' }, children: "EMPRESA" }), _jsx("th", { style: { padding: '0.65rem 0.8rem' }, children: "PROVEEDOR / RIF" }), _jsx("th", { style: { padding: '0.65rem 0.8rem' }, children: "N\u00B0 FACTURA" }), _jsx("th", { style: { padding: '0.65rem 0.8rem' }, children: "FECHA" }), _jsx("th", { style: { padding: '0.65rem 0.8rem', textAlign: 'right' }, children: "MONTO (BS)" }), _jsx("th", { style: { padding: '0.65rem 0.8rem', textAlign: 'center' }, children: "SOPORTES" }), _jsx("th", { style: { padding: '0.65rem 0.8rem' }, children: "ESTADO" }), _jsx("th", { style: { padding: '0.65rem 0.8rem', textAlign: 'center' }, children: "ACCIONES" })] }) }), _jsx("tbody", { children: facturasFiltradas.map((fac, indice) => {
                                        const fotosCount = fac.adjuntos.filter((a) => a.tipo === 'imagen').length;
                                        const pdfsCount = fac.adjuntos.filter((a) => a.tipo === 'pdf').length;
                                        return (_jsxs(Fragment, { children: [(indice === 0 || mesSegunCampoBuzon(fac, campoFecha) !== mesSegunCampoBuzon(facturasFiltradas[indice - 1], campoFecha)) && (_jsx("tr", { children: _jsxs("th", { colSpan: 8, style: { padding: '.7rem', background: 'var(--surface-2)' }, children: [nombreMesCarga(mesSegunCampoBuzon(fac, campoFecha)), " \u00B7 ", campoFecha === 'factura' ? 'mes de factura' : 'mes de carga'] }) })), _jsxs("tr", { style: { borderBottom: '1px solid var(--border)' }, children: [_jsx("td", { style: { padding: '0.65rem 0.8rem' }, children: _jsxs("span", { className: "buzon-card-empresa", children: ["\uD83C\uDFE2 ", fac.empresaNombre || 'Empresa'] }) }), _jsxs("td", { style: { padding: '0.65rem 0.8rem' }, children: [_jsx("strong", { style: { display: 'block', fontSize: '0.92rem' }, children: fac.proveedorNombre }), _jsx("small", { className: "muted", style: { fontFamily: 'var(--font-mono)' }, children: fac.proveedorRif || 'Sin RIF' })] }), _jsxs("td", { style: { padding: '0.65rem 0.8rem' }, children: [_jsx("strong", { style: { fontFamily: 'var(--font-mono)' }, children: numeralFactura(fac.facturaNumero) }), fac.facturaControl && (_jsxs("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: ["N\u00B0 de control: ", fac.facturaControl] }))] }), _jsxs("td", { style: { padding: '0.65rem 0.8rem', fontSize: '0.85rem' }, children: [_jsx("div", { children: date(fac.facturaFecha) }), _jsxs("small", { className: "muted", style: { display: 'block', fontSize: '0.72rem' }, children: ["Cargada: ", date(diaVE(fac.createdAt))] })] }), _jsxs("td", { style: { padding: '0.65rem 0.8rem', textAlign: 'right' }, children: [_jsx("strong", { style: { fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }, children: money(fac.montoBs, 'Bs') }), fac.moneda === 'USD' && (_jsxs("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: ["Factura en ", money(fac.montoTotal, 'USD'), fac.tasa ? ` · tasa ${num(fac.tasa)}` : ''] })), fac.moneda === 'Bs' && fac.montoUsd != null && (_jsxs("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: ["\u2248 ", money(fac.montoUsd, 'USD')] }))] }), _jsx("td", { style: { padding: '0.65rem 0.8rem', textAlign: 'center' }, children: _jsxs("button", { type: "button", className: "btn btn-sm", style: { border: '1px solid var(--border)' }, onClick: () => setDetalle(fac), title: "Ver los soportes", children: [fotosCount > 0 && _jsxs("span", { children: ["\uD83D\uDDBC ", fotosCount, " "] }), pdfsCount > 0 && _jsxs("span", { children: ["\uD83D\uDCC4 ", pdfsCount] }), fotosCount === 0 && pdfsCount === 0 && _jsx("span", { className: "muted", children: "Sin soportes" })] }) }), _jsxs("td", { style: { padding: '0.65rem 0.8rem' }, children: [canWrite ? (_jsx("select", { className: "select xs", value: fac.estatus, onChange: (e) => handleCambiarEstatus(fac.id, e.target.value), title: "Cambiar el estado de la factura", children: ESTATUS_OPCIONES.map((op) => (_jsxs("option", { value: op.key, children: [op.icono, " ", op.label] }, op.key))) })) : (_jsx("span", { className: `buzon-estatus-pill buzon-estatus-${fac.estatus}`, children: rotuloEstadoBuzon(fac.estatus) })), (() => {
                                                                    const b = badgeEstadoRetencion(estadoRetencionDeBuzon(fac.estatus));
                                                                    return _jsx("div", { style: { marginTop: '0.3rem' }, children: _jsx("span", { className: b.className, title: b.tooltip, style: { fontSize: '.68rem', padding: '1px 5px' }, children: b.label }) });
                                                                })()] }), _jsx("td", { style: { padding: '0.65rem 0.8rem', textAlign: 'center' }, children: _jsxs("div", { style: { display: 'flex', gap: '0.35rem', justifyContent: 'center' }, children: [onRegistrar && canWrite && fac.estatus !== 'retenida' && fac.estatus !== 'descartada' && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => onRegistrar(fac), title: "Registrar la retenci\u00F3n de esta factura en el Libro Fiscal de su empresa", children: "\u270D Retener desde buz\u00F3n" })), _jsx("button", { type: "button", className: "btn btn-sm", style: { background: '#25D366', color: '#fff', border: 'none', fontWeight: 700 }, onClick: () => setWhatsappFac(fac), title: "Enviar el resumen por WhatsApp", children: "\uD83D\uDCAC WhatsApp" }), _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setDetalle(fac), title: "Ver el detalle completo", children: "\uD83D\uDC41" }), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-danger", onClick: () => setFacturaABorrar(fac), title: "Borrar la factura", children: "\uD83D\uDDD1" }))] }) })] })] }, fac.id));
                                    }) })] }) }))] })), detalle && (_jsx(ModalDetalleFactura, { factura: detalle, canWrite: canWrite, onClose: () => setDetalle(null), onCambiarEstatus: (nuevo) => handleCambiarEstatus(detalle.id, nuevo), onGuardada: (fac) => {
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
                } }, detalle.id)), whatsappFac && (_jsx(Modal, { title: `WhatsApp · Factura ${numeralFactura(whatsappFac.facturaNumero)}`, onClose: () => setWhatsappFac(null), size: "md", children: _jsxs("div", { style: { padding: '0.5rem' }, children: [_jsx("p", { style: { margin: '0 0 0.75rem', fontSize: '0.9rem' }, children: "Resumen de la factura, con su estado, para enviar al grupo o al proveedor:" }), _jsx(CompartirWhatsapp, { texto: mensajeFacturaExterna(whatsappFac) })] }) })), facturaABorrar && canWrite && (_jsx(ConfirmDialog, { title: "\u00BFBorrar esta factura del buz\u00F3n?", message: `Se borrará la factura ${numeralFactura(facturaABorrar.facturaNumero)} de ${facturaABorrar.proveedorNombre} con todos sus soportes.`, confirmText: borrandoFactura ? 'Borrando...' : 'Sí, borrar la factura', danger: true, onCancel: () => { if (!borrandoFactura)
                    setFacturaABorrar(null); }, onConfirm: async () => {
                    if (borrandoFactura)
                        return;
                    setBorrandoFactura(true);
                    try {
                        await eliminarFacturaBuzon(facturaABorrar);
                        toast('Factura borrada', 'info');
                        if (detalle?.id === facturaABorrar.id)
                            setDetalle(null);
                        setFacturaABorrar(null);
                        void cargarDatos(false);
                    }
                    catch (e) {
                        toast(motivoDeError(e), 'error');
                        void cargarDatos(false);
                    }
                    finally {
                        setBorrandoFactura(false);
                    }
                } })), modalEmpresas && (_jsx(ModalGestionEmpresas, { empresas: empresas, facturas: facturas, canWrite: canWrite, onClose: () => setModalEmpresas(false), onActualizado: () => void cargarDatos(false), onEditarFichaFiscal: (emp) => {
                    setModalEmpresas(false);
                    setEmpresaFichaEditar(emp);
                } })), empresaFichaEditar && canWrite && (_jsx(Modal, { title: `Empresa · ${empresaFichaEditar.nombreCorto || empresaFichaEditar.nombre}`, onClose: () => setEmpresaFichaEditar(null), size: "md", children: _jsx(EmpresaEditor, { modo: "identidad", empresa: empresaFichaEditar, onClose: () => setEmpresaFichaEditar(null), onGuardada: (actualizada) => {
                        setEmpresaFichaEditar(null);
                        void cargarDatos(false);
                        toast(`Datos de ${actualizada.nombreCorto || actualizada.nombre} guardados`, 'success');
                    } }) }))] }));
}
function ModalDetalleFactura({ factura, canWrite, onClose, onCambiarEstatus, onGuardada, }) {
    const [editando, setEditando] = useState(false);
    const [urls, setUrls] = useState({});
    useEffect(() => {
        let vigente = true;
        setUrls({});
        void Promise.all(factura.adjuntos.map(async (a) => {
            try {
                return [a.path, await obtenerUrlAdjunto(a.path)];
            }
            catch {
                return [a.path, null];
            }
        })).then((pares) => {
            if (vigente)
                setUrls(Object.fromEntries(pares));
        });
        return () => { vigente = false; };
    }, [factura.id, factura.adjuntos]);
    const abrirAdjunto = async (adj) => {
        try {
            await previsualizarAdjuntoBuzon(adj);
        }
        catch (e) {
            toast(motivoDeError(e, 'No se pudo abrir el soporte.'), 'error');
        }
    };
    const nombreAdjunto = (adj) => adj.nombreOriginal || adj.nombre || 'Soporte';
    if (editando)
        return _jsx(EditarFacturaBuzon, { factura: factura, onClose: () => setEditando(false), onGuardada: (fac) => { setEditando(false); onGuardada(fac); } });
    return (_jsx(Modal, { title: `Factura ${numeralFactura(factura.facturaNumero)} · ${factura.proveedorNombre}`, onClose: onClose, size: "lg", footer: canWrite && ['recibida', 'en_revision'].includes(factura.estatus) ? _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditando(true), children: "Editar datos de la factura" }) : undefined, children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '0.85rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }, children: [_jsxs("span", { className: "buzon-card-empresa", children: ["\uD83C\uDFE2 ", factura.empresaNombre || 'Empresa'] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.5rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '0.85rem' }, children: "Estado:" }), canWrite ? (_jsx("select", { className: "select sm", value: factura.estatus, onChange: (e) => onCambiarEstatus(e.target.value), children: ESTATUS_OPCIONES.map((op) => (_jsxs("option", { value: op.key, children: [op.icono, " ", op.label] }, op.key))) })) : (_jsx("span", { className: `buzon-estatus-pill buzon-estatus-${factura.estatus}`, children: rotuloEstadoBuzon(factura.estatus) }))] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem', background: 'var(--surface-2)', padding: '0.85rem', borderRadius: 'var(--r-md)' }, children: [_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "PROVEEDOR" }), _jsx("strong", { children: factura.proveedorNombre }), _jsx("div", { style: { fontSize: '0.82rem', color: 'var(--text-muted)' }, children: factura.proveedorRif || 'Sin RIF' })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "N\u00DAMERO / CONTROL" }), _jsxs("strong", { children: ["Factura ", numeralFactura(factura.facturaNumero)] }), factura.facturaControl && (_jsxs("div", { style: { fontSize: '0.82rem', color: 'var(--text-muted)' }, children: ["N\u00B0 de control: ", factura.facturaControl] }))] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "FECHA DE LA FACTURA" }), _jsx("strong", { children: date(factura.facturaFecha) })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "MONTO TOTAL (BS)" }), _jsx("strong", { style: { fontSize: '1.1rem' }, children: money(factura.montoBs, 'Bs') }), factura.moneda === 'USD' && (_jsxs("div", { style: { fontSize: '0.8rem', color: 'var(--text-muted)' }, children: ["Factura en ", money(factura.montoTotal, 'USD'), factura.tasa ? ` · tasa ${num(factura.tasa)} Bs/$` : ''] })), factura.moneda === 'Bs' && factura.montoUsd != null && (_jsxs("div", { style: { fontSize: '0.8rem', color: 'var(--text-muted)' }, children: ["\u2248 ", money(factura.montoUsd, 'USD')] }))] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block' }, children: "CARGADA" }), _jsx("strong", { children: date(factura.createdAt) }), factura.createdByName && (_jsxs("div", { style: { fontSize: '0.82rem', color: 'var(--text-muted)' }, children: ["Por ", factura.createdByName] }))] })] }), factura.descripcion && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontWeight: 700 }, children: "QU\u00C9 SE COMPR\u00D3" }), _jsx("p", { style: { margin: '0.2rem 0', background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: factura.descripcion })] })), factura.observaciones && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontWeight: 700 }, children: "OBSERVACIONES" }), _jsx("p", { style: { margin: '0.2rem 0', background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: factura.observaciones })] })), _jsxs("div", { children: [_jsxs("small", { className: "muted", style: { display: 'block', fontWeight: 700, marginBottom: '0.4rem' }, children: ["SOPORTES (", factura.adjuntos.length, ")"] }), factura.adjuntos.length === 0 ? (_jsx("p", { className: "muted", style: { fontStyle: 'italic', fontSize: '0.85rem' }, children: "No se adjuntaron fotos ni documentos." })) : (_jsx("div", { className: "buzon-thumbs-grid", children: factura.adjuntos.map((adj) => {
                                const esImg = adj.tipo === 'imagen';
                                const url = urls[adj.path];
                                const nombre = nombreAdjunto(adj);
                                return (_jsx("button", { type: "button", className: "buzon-thumb-item", onClick: () => void abrirAdjunto(adj), title: `${nombre} (toca para abrirlo)`, style: { padding: 0, cursor: 'pointer' }, children: esImg && url ? (_jsx("img", { src: url, alt: nombre })) : (_jsxs("div", { className: "buzon-thumb-pdf", children: [_jsx("span", { "aria-hidden": true, children: esImg ? '🖼' : '📄' }), _jsx("small", { children: esImg && url === undefined ? 'Cargando vista previa…' : esImg && url === null ? 'Sin vista previa: tócala para abrirla' : nombre })] })) }, adj.id));
                            }) }))] }), _jsxs("div", { style: { marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem' }, children: "\uD83D\uDCAC Compartir el resumen por WhatsApp:" }), _jsx(CompartirWhatsapp, { texto: mensajeFacturaExterna(factura) })] })] }) }));
}
function ModalGestionEmpresas({ empresas, facturas, canWrite, onClose, onActualizado, onEditarFichaFiscal, }) {
    const [empresaABorrar, setEmpresaABorrar] = useState(null);
    const [borrando, setBorrando] = useState(false);
    const confirmarBorrado = async () => {
        if (!empresaABorrar || borrando)
            return;
        setBorrando(true);
        try {
            await eliminarEmpresaReceptora(empresaABorrar.id);
            toast('Empresa borrada', 'info');
            setEmpresaABorrar(null);
            onActualizado();
        }
        catch (err) {
            toast(motivoDeError(err), 'error');
            setEmpresaABorrar(null);
        }
        finally {
            setBorrando(false);
        }
    };
    return (_jsxs(Modal, { title: "Empresas que reciben facturas y su ficha fiscal", onClose: onClose, size: "lg", children: [_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '1rem' }, children: [_jsx("p", { className: "muted", style: { margin: 0, fontSize: '0.85rem' }, children: "Cada empresa que recibe facturas tiene su ficha fiscal (RIF, domicilio, licencia y condici\u00F3n de agente de retenci\u00F3n) y su propio reporte." }), empresas.length === 0 ? (_jsx("p", { className: "muted", style: { margin: 0, fontStyle: 'italic', fontSize: '0.85rem' }, children: canWrite
                            ? 'Todavía no hay empresas cargadas. Agrega la primera abajo con su nombre y RIF.'
                            : 'Todavía no hay empresas cargadas.' })) : (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '0.5rem' }, children: empresas.map((emp) => {
                            const tieneFichaCompleta = Boolean(emp.rif && emp.direccionFiscal);
                            const cantidad = facturas.filter((f) => f.empresaId === emp.id).length;
                            return (_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '0.75rem 0.9rem',
                                    borderRadius: 'var(--r-md)',
                                    background: 'var(--surface-2)',
                                    border: '1px solid var(--border)',
                                    flexWrap: 'wrap',
                                    gap: '0.5rem',
                                    opacity: emp.activo ? 1 : 0.7,
                                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.65rem' }, children: [_jsx("span", { style: { color: emp.colorBadge, fontSize: '1.4rem' }, children: "\u25CF" }), _jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { style: { fontSize: '0.95rem' }, children: emp.nombre }), emp.nombreCorto && emp.nombreCorto !== emp.nombre && (_jsxs("span", { className: "muted", style: { fontSize: '0.82rem' }, children: ["(", emp.nombreCorto, ")"] })), _jsx("span", { className: tieneFichaCompleta ? 'buzon-ficha-tag-completa' : 'buzon-ficha-tag-incompleta', children: tieneFichaCompleta ? '✅ Ficha completa' : '⚠️ Falta el domicilio fiscal' }), !emp.activo && (_jsx("span", { className: "buzon-ficha-tag-incompleta", children: "Desactivada: no aparece al cargar" }))] }), _jsxs("div", { style: { fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }, children: ["RIF: ", _jsx("strong", { children: emp.rif || 'Sin RIF' }), emp.municipio && ` · ${emp.municipio}${emp.estado ? `, ${emp.estado}` : ''}`, ` · ${cantidad} ${cantidad === 1 ? 'factura' : 'facturas'}`] })] })] }), _jsxs("div", { style: { display: 'flex', gap: '0.4rem', alignItems: 'center' }, children: [canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => onEditarFichaFiscal(emp), title: "Editar la ficha fiscal: domicilio, r\u00E9gimen y condici\u00F3n de agente", children: "\u270F\uFE0F Ficha fiscal" })), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-danger", onClick: () => setEmpresaABorrar(emp), title: "Borrar la empresa", children: "\u2715" }))] })] }, emp.id));
                        }) })), canWrite && (_jsxs("div", { style: { background: 'var(--surface-1)', padding: '0.85rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }, children: [_jsx("strong", { style: { display: 'block', fontSize: '0.9rem', marginBottom: '0.4rem' }, children: "\u2795 Agregar una empresa" }), _jsx(EmpresaEditor, { modo: "rapido", onGuardada: (emp) => { toast(`Empresa ${emp.nombreCorto || emp.nombre} agregada`, 'success'); onActualizado(); } }), _jsx("small", { className: "muted", style: { display: 'block', marginTop: '0.35rem', fontSize: '0.78rem' }, children: "El RIF se puede escribir con o sin guiones: se guarda completo. Despu\u00E9s toca \u00AB\u270F\uFE0F Ficha fiscal\u00BB para el domicilio y contacto, y en Par\u00E1metros \u2192 Config fiscal por empresa la al\u00EDcuota municipal, la licencia y la emisi\u00F3n." })] }))] }), empresaABorrar && (_jsx(ConfirmDialog, { title: "\u00BFBorrar esta empresa?", message: `Se borrará «${empresaABorrar.nombre}». Si ya tiene facturas cargadas no se puede borrar: desactívala desde su ficha fiscal.`, confirmText: borrando ? 'Borrando...' : 'Sí, borrar la empresa', danger: true, onCancel: () => { if (!borrando)
                    setEmpresaABorrar(null); }, onConfirm: () => void confirmarBorrado() }))] }));
}
