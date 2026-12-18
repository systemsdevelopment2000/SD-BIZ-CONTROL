import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { bs, usd } from '#fiscal-producto';
import { Modal } from './../../shared/ui/Modal.js';
import { useRealtime } from '#fiscal-producto';
import { getImagenOrdenSignedUrl } from '#fiscal-producto';
import { previewArchivo } from '#fiscal-producto';
import { CobrarReintegroRetencion } from './CobrarReintegroRetencion.js';
import { listarReintegrosRetenciones, sincronizarReintegrosRetenciones, TABLA_REINTEGROS_RETENCIONES } from './reintegrosRetenciones.repository.js';
export { leerReintegrosLocales, leerReintegrosManuales, guardarReintegrosManuales, registrarReintegroManual } from './reintegrosLocales.js';
import { toast } from './../../shared/ui/Toast.js';
export function calcularDiasEspera(fechaStr) {
    if (!fechaStr || typeof fechaStr !== 'string')
        return 0;
    const limpio = fechaStr.trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio))
        return 0;
    const anio = parseInt(limpio.slice(0, 4), 10);
    if (anio < 2020 || anio > 2050)
        return 0;
    const fechaMs = new Date(limpio + 'T12:00:00Z').getTime();
    if (isNaN(fechaMs))
        return 0;
    const hoyMs = Date.now();
    if (fechaMs > hoyMs)
        return 0;
    return Math.floor((hoyMs - fechaMs) / 86400000);
}
export async function cargarResumenReintegrosPendientes() {
    return (await listarReintegrosRetenciones()).filter((r) => r.estado === 'esperando_reintegro')
        .map((r) => ({ empresaId: r.empresaId || empresaPrincipal().id, montoBs: r.montoBs, montoUsd: r.montoUsd || 0 }));
}
export function ReintegrosPendientesView({ empresaId, empresaNombre, canWrite, tesoreria = false, todasEmpresas = false, estadoInicial = 'esperando_reintegro', }) {
    const [cargando, setCargando] = useState(true);
    const [filas, setFilas] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState(estadoInicial);
    const [desde, setDesde] = useState('');
    const [hasta, setHasta] = useState('');
    const [detalleId, setDetalleId] = useState(null);
    const detalleItem = filas.find((r) => r.id === detalleId) ?? null;
    const [modalItem, setModalItem] = useState(null);
    const [errorCarga, setErrorCarga] = useState('');
    const esGt = !empresaId || empresaId === empresaPrincipal().id || empresaId === 'sd_biz';
    const cargarDatos = useCallback(async (migrar = false) => {
        setCargando(true);
        setErrorCarga('');
        try {
            if (migrar && canWrite && !tesoreria) {
                try {
                    await sincronizarReintegrosRetenciones();
                }
                catch (e) {
                    setErrorCarga(`No se completó la migración. Los originales locales se conservan: ${e instanceof Error ? e.message : 'revisa la conexión y los permisos.'}`);
                }
            }
            const registros = await listarReintegrosRetenciones(todasEmpresas ? null : empresaId || empresaPrincipal().id);
            setFilas(registros.map((r) => ({ ...r, diasEspera: calcularDiasEspera(r.fechaEmision) })));
        }
        catch (e) {
            setErrorCarga(e instanceof Error ? e.message : 'No se pudieron leer los reintegros de la base.');
        }
        finally {
            setCargando(false);
        }
    }, [empresaId, todasEmpresas, canWrite, tesoreria]);
    useEffect(() => { void cargarDatos(true); }, [cargarDatos]);
    useRealtime([TABLA_REINTEGROS_RETENCIONES], () => { void cargarDatos(); }, { pollMs: 30000 });
    const filtradas = useMemo(() => {
        return filas.filter((f) => {
            if (!todasEmpresas && esGt) {
                if (f.empresaId && f.empresaId !== empresaPrincipal().id && f.empresaId !== 'sd_biz') {
                    return false;
                }
            }
            else if (!todasEmpresas) {
                if (f.empresaId !== empresaId) {
                    return false;
                }
            }
            if (filtroEstado !== 'todas' && f.estado !== filtroEstado) {
                return false;
            }
            if (desde && f.fechaEmision && f.fechaEmision < desde)
                return false;
            if (hasta && f.fechaEmision && f.fechaEmision > hasta)
                return false;
            if (busqueda.trim()) {
                const q = busqueda.trim().toLowerCase();
                const enOc = (f.codigoOc ?? '').toLowerCase().includes(q);
                const enComp = (f.numeroComprobante ?? '').toLowerCase().includes(q);
                const enProv = f.proveedor.toLowerCase().includes(q);
                const enRif = (f.proveedorRif ?? '').toLowerCase().includes(q);
                const enFact = f.facturas.some((x) => x.toLowerCase().includes(q));
                const enRef = (f.referencia ?? '').toLowerCase().includes(q);
                if (!enOc && !enComp && !enProv && !enRif && !enFact && !enRef)
                    return false;
            }
            return true;
        });
    }, [filas, esGt, todasEmpresas, empresaId, filtroEstado, desde, hasta, busqueda]);
    const kpis = useMemo(() => {
        const pendientes = filtradas.filter((f) => f.estado === 'esperando_reintegro');
        const reintegradas = filtradas.filter((f) => f.estado === 'reintegrado');
        const totalBsPendiente = pendientes.reduce((acc, f) => acc + (f.montoBs || 0), 0);
        const totalUsdPendiente = pendientes.reduce((acc, f) => acc + (f.montoUsd || 0), 0);
        const totalBsCobrado = reintegradas.reduce((acc, f) => acc + (f.montoBs || 0), 0);
        const totalUsdCobrado = reintegradas.reduce((acc, f) => acc + (f.montoUsd || 0), 0);
        const promedioDias = pendientes.length
            ? Math.round(pendientes.reduce((acc, f) => acc + f.diasEspera, 0) / pendientes.length)
            : 0;
        return {
            pendientesCount: pendientes.length,
            totalBsPendiente,
            totalUsdPendiente,
            reintegradasCount: reintegradas.length,
            totalBsCobrado,
            totalUsdCobrado,
            promedioDias,
        };
    }, [filtradas]);
    const copiarMensajeCobro = (item) => {
        const ordenDoc = item.codigoOc
            ? `orden *${item.codigoOc}*`
            : item.numeroComprobante
                ? `retención con comprobante *N° ${item.numeroComprobante}*`
                : `factura ${item.facturas.join(', ') || 'de compra'}`;
        const txt = [
            `*🔔 AVISO DE REINTEGRO PENDIENTE · ${empresaNombre || 'SD-BIZ'}*`,
            `Estimado proveedor *${item.proveedor}*,`,
            `Le informamos que tenemos pendiente el reembolso de la retención correspondiente a la ${ordenDoc}${item.facturas.length && item.codigoOc ? ` (Factura ${item.facturas.join(', ')})` : ''}.`,
            item.numeroComprobante && item.codigoOc ? `Comprobante de retención emitido: *N° ${item.numeroComprobante}*` : '',
            `*Monto por reintegrar:* ${bs(item.montoBs)}${item.montoUsd ? ` (${usd(item.montoUsd)})` : ''}`,
            `Días transcurridos: *${item.diasEspera} día(s)*`,
            `Favor realizar el reintegro a nuestras cuentas autorizadas y remitir el soporte correspondiente.`,
        ].filter(Boolean).join('\n');
        navigator.clipboard.writeText(txt).then(() => {
            toast('📋 Mensaje de cobranza copiado al portapapeles para WhatsApp o correo.', 'success');
        }).catch(() => {
            toast('No se pudo copiar el texto', 'error');
        });
    };
    return (_jsxs("div", { style: { display: 'grid', gap: '1rem' }, children: [errorCarga && _jsx("p", { role: "alert", className: "aviso error", children: errorCarga }), _jsx("button", { type: "button", className: "btn btn-ghost", disabled: cargando, onClick: () => void cargarDatos(true), children: cargando ? 'Consultando…' : canWrite && !tesoreria ? 'Actualizar y sincronizar registros locales' : 'Actualizar reintegros' }), _jsxs("div", { style: {
                    display: 'flex',
                    gap: '.85rem',
                    alignItems: 'flex-start',
                    padding: '1rem 1.25rem',
                    borderRadius: '10px',
                    background: 'rgba(245, 158, 11, 0.07)',
                    border: '1.5px solid rgba(245, 158, 11, 0.35)',
                }, children: [_jsx("div", { style: { fontSize: '1.4rem', lineHeight: 1 }, children: "\u26A0\uFE0F" }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.92rem', color: '#fbbf24', marginBottom: '.25rem' }, children: "Devoluciones pendientes de proveedores (Reintegros post-pago)" }), _jsx("div", { style: { fontSize: '.82rem', color: '#cbd5e1', lineHeight: 1.45 }, children: "Retenciones emitidas despu\u00E9s de haber pagado la orden de compra al 100%. El proveedor debe reembolsar el monto retenido en banco o caja. Al recibir los fondos, Tesorer\u00EDa debe confirmar el ingreso con caja, cuenta, referencia y comprobante. Los hist\u00F3ricos importados se cotejan con un ingreso existente, sin volver a acreditar dinero." })] })] }), _jsxs("div", { style: {
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '.75rem',
                }, children: [_jsxs("div", { className: "card", style: { padding: '.85rem 1rem', borderLeft: '4px solid #f59e0b' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }, children: "Por Recuperar (Pendientes)" }), _jsx("div", { style: { fontSize: '1.25rem', fontWeight: 800, color: '#f59e0b', marginTop: '.2rem' }, children: bs(kpis.totalBsPendiente) }), _jsxs("div", { style: { fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }, children: [kpis.pendientesCount, " comprobante(s) en espera ", kpis.totalUsdPendiente > 0 && `· ${usd(kpis.totalUsdPendiente)}`] })] }), _jsxs("div", { className: "card", style: { padding: '.85rem 1rem', borderLeft: '4px solid #22c55e' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }, children: "Reintegrados (Cobrados)" }), _jsx("div", { style: { fontSize: '1.25rem', fontWeight: 800, color: '#22c55e', marginTop: '.2rem' }, children: bs(kpis.totalBsCobrado) }), _jsxs("div", { style: { fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }, children: [kpis.reintegradasCount, " reembolso(s) confirmados en banco"] })] }), _jsxs("div", { className: "card", style: { padding: '.85rem 1rem', borderLeft: '4px solid #38bdf8' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', fontWeight: 600, textTransform: 'uppercase' }, children: "Tiempo Promedio en Espera" }), _jsxs("div", { style: { fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', marginTop: '.2rem' }, children: [kpis.promedioDias, " ", kpis.promedioDias === 1 ? 'día' : 'días'] }), _jsx("div", { style: { fontSize: '.74rem', color: '#94a3b8', marginTop: '.15rem' }, children: "Desde la emisi\u00F3n de la orden o comprobante" })] })] }), _jsxs("div", { className: "card", style: {
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '.75rem',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '.75rem 1rem',
                }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap', flex: '1 1 360px' }, children: [_jsxs("div", { style: { position: 'relative', flex: '1 1 240px', minWidth: '220px', maxWidth: '420px' }, children: [_jsx("input", { className: "input", style: { width: '100%', paddingRight: busqueda ? '2rem' : undefined }, value: busqueda, onChange: (e) => setBusqueda(e.target.value), placeholder: "Buscar por OC, comprobante, proveedor o factura\u2026" }), busqueda && (_jsx("button", { type: "button", onClick: () => setBusqueda(''), "aria-label": "Limpiar b\u00FAsqueda", title: "Limpiar b\u00FAsqueda", style: {
                                            position: 'absolute',
                                            right: '8px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'transparent',
                                            border: 'none',
                                            color: 'var(--text-muted)',
                                            cursor: 'pointer',
                                            fontSize: '.9rem',
                                            padding: '2px 6px',
                                        }, children: "\u2715" }))] }), _jsxs("div", { className: "view-toggle", style: { margin: 0, flexShrink: 0 }, children: [_jsxs("button", { type: "button", className: filtroEstado === 'esperando_reintegro' ? 'active' : '', onClick: () => setFiltroEstado('esperando_reintegro'), children: ["Pendientes (", kpis.pendientesCount, ")"] }), _jsxs("button", { type: "button", className: filtroEstado === 'reintegrado' ? 'active' : '', onClick: () => setFiltroEstado('reintegrado'), children: ["Reintegrados (", kpis.reintegradasCount, ")"] }), _jsxs("button", { type: "button", className: filtroEstado === 'por_verificar' ? 'active' : '', onClick: () => setFiltroEstado('por_verificar'), children: ["Hist\u00F3ricos por verificar (", filas.filter((r) => r.estado === 'por_verificar').length, ")"] }), _jsxs("button", { type: "button", className: filtroEstado === 'todas' ? 'active' : '', onClick: () => setFiltroEstado('todas'), children: ["Todos (", filas.length, ")"] })] })] }), _jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexShrink: 0 }, children: _jsxs("div", { style: {
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '.45rem',
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid var(--border)',
                                borderRadius: '8px',
                                padding: '.35rem .65rem',
                            }, children: [_jsx("span", { style: { fontSize: '.78rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }, children: "\uD83D\uDCC5 Emisi\u00F3n:" }), _jsx("input", { type: "date", className: "input sm", style: {
                                        width: '135px',
                                        padding: '.25rem .45rem',
                                        fontSize: '.8rem',
                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                        background: 'rgba(0, 0, 0, 0.35)',
                                        colorScheme: 'dark',
                                    }, value: desde, onChange: (e) => setDesde(e.target.value), title: "Fecha desde", "aria-label": "Fecha desde" }), _jsx("span", { style: { fontSize: '.78rem', color: 'var(--text-muted)' }, children: "al" }), _jsx("input", { type: "date", className: "input sm", style: {
                                        width: '135px',
                                        padding: '.25rem .45rem',
                                        fontSize: '.8rem',
                                        border: '1px solid rgba(255, 255, 255, 0.12)',
                                        background: 'rgba(0, 0, 0, 0.35)',
                                        colorScheme: 'dark',
                                    }, value: hasta, onChange: (e) => setHasta(e.target.value), title: "Fecha hasta", "aria-label": "Fecha hasta" }), (desde || hasta) && (_jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: () => { setDesde(''); setHasta(''); }, title: "Limpiar rango de fechas", style: { padding: '2px 6px', fontSize: '.72rem', color: 'var(--text-muted)', marginLeft: '.2rem' }, children: "\u2715" }))] }) })] }), cargando ? (_jsx("div", { className: "card text-center", style: { padding: '2.5rem' }, children: _jsx("p", { className: "muted", children: "Consultando reintegros de retenciones post-pago\u2026" }) })) : errorCarga && !filas.length ? null : filtradas.length === 0 ? (_jsxs("div", { className: "card text-center", style: {
                    padding: '3rem 1.5rem',
                    border: '1.5px dashed var(--border)',
                    background: 'rgba(255, 255, 255, 0.01)',
                }, children: [_jsx("div", { style: { fontSize: '2.5rem', marginBottom: '.6rem' }, children: "\u2705" }), _jsxs("div", { style: { fontWeight: 700, fontSize: '1rem', color: '#f8fafc' }, children: ["No hay reintegros ", filtroEstado === 'esperando_reintegro' ? 'pendientes de cobro' : 'para mostrar'] }), _jsx("p", { className: "muted", style: { maxWidth: '420px', margin: '.4rem auto 0', fontSize: '.82rem' }, children: filtroEstado === 'esperando_reintegro'
                            ? 'No hay pendientes registrados que coincidan con estos filtros. Revisa también los históricos por verificar.'
                            : 'No se encontraron registros con los filtros seleccionados.' })] })) : (_jsx("div", { className: "table-responsive card", style: { padding: 0, overflow: 'hidden' }, children: _jsxs("table", { className: "table", style: { margin: 0, width: '100%', fontSize: '.82rem' }, children: [_jsx("thead", { style: { background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid var(--border)' }, children: _jsxs("tr", { children: [_jsx("th", { style: { padding: '.65rem .85rem' }, children: "Comprobante / OC" }), _jsx("th", { style: { padding: '.65rem .85rem' }, children: "Proveedor / Contacto" }), _jsx("th", { style: { padding: '.65rem .85rem' }, children: "Factura" }), _jsx("th", { style: { padding: '.65rem .85rem' }, children: "Emisi\u00F3n" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "Por Reintegrar" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'center' }, children: "Espera" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'center' }, children: "Estatus" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "Acciones" })] }) }), _jsx("tbody", { children: filtradas.map((item) => {
                                const esPendiente = item.estado === 'esperando_reintegro';
                                const badgeColor = item.diasEspera >= 15 ? '#ef4444' : item.diasEspera >= 7 ? '#f59e0b' : '#22c55e';
                                const badgeBg = item.diasEspera >= 15 ? 'rgba(239, 68, 68, 0.15)' : item.diasEspera >= 7 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(34, 197, 94, 0.15)';
                                return (_jsxs("tr", { style: { borderBottom: '1px solid var(--border)', background: !esPendiente ? 'rgba(34, 197, 94, 0.02)' : 'transparent' }, children: [_jsxs("td", { style: { padding: '.65rem .85rem', verticalAlign: 'middle' }, children: [_jsx("div", { className: "mono font-semibold", style: { color: 'var(--text)' }, children: item.codigoOc || 'S/N' }), item.numeroComprobante && (_jsxs("div", { style: { fontSize: '.72rem', color: '#94a3b8' }, children: ["Comp: ", _jsx("span", { className: "mono", children: item.numeroComprobante })] }))] }), _jsxs("td", { style: { padding: '.65rem .85rem', verticalAlign: 'middle' }, children: [_jsx("div", { style: { fontWeight: 600, color: '#f8fafc' }, children: item.proveedor }), item.proveedorRif && (_jsx("div", { className: "muted mono", style: { fontSize: '.74rem' }, children: item.proveedorRif }))] }), _jsx("td", { style: { padding: '.65rem .85rem', verticalAlign: 'middle' }, children: item.facturas.length ? (item.facturas.map((fc) => (_jsx("span", { className: "mono", style: { fontSize: '.76rem', background: 'rgba(255,255,255,0.04)', padding: '2px 5px', borderRadius: '4px', marginRight: '4px' }, children: fc }, fc)))) : (_jsx("span", { className: "muted", children: "\u2014" })) }), _jsx("td", { style: { padding: '.65rem .85rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }, children: _jsx("span", { className: "muted", children: item.fechaEmision }) }), _jsxs("td", { style: { padding: '.65rem .85rem', textAlign: 'right', verticalAlign: 'middle' }, children: [_jsx("div", { style: { fontWeight: 700, color: esPendiente ? '#f59e0b' : '#22c55e', fontSize: '.9rem' }, children: bs(item.montoBs) }), item.montoUsd != null && item.montoUsd > 0 && (_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8' }, children: usd(item.montoUsd) }))] }), _jsx("td", { style: { padding: '.65rem .85rem', textAlign: 'center', verticalAlign: 'middle' }, children: esPendiente ? (_jsxs("span", { style: {
                                                    fontSize: '.72rem',
                                                    fontWeight: 700,
                                                    padding: '2px 8px',
                                                    borderRadius: '999px',
                                                    color: badgeColor,
                                                    background: badgeBg,
                                                    border: `1px solid ${badgeColor}`,
                                                }, children: [item.diasEspera, " ", item.diasEspera === 1 ? 'día' : 'días'] })) : (_jsx("span", { className: "muted", style: { fontSize: '.74rem' }, children: "\u2014" })) }), _jsx("td", { style: { padding: '.65rem .85rem', textAlign: 'center', verticalAlign: 'middle' }, children: esPendiente ? (_jsx("span", { style: { fontSize: '.74rem', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }, children: "Esperando" })) : item.estado === 'por_verificar' ? _jsx("span", { className: "badge warning", children: "Hist\u00F3rico por verificar" }) : (_jsxs("div", { children: [_jsx("span", { style: { fontSize: '.74rem', color: '#22c55e', background: 'rgba(34, 197, 94, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }, children: "Reintegrado" }), item.referencia && (_jsxs("div", { style: { fontSize: '.68rem', color: '#94a3b8', marginTop: '.2rem' }, children: ["Ref: ", _jsx("span", { className: "mono", children: item.referencia })] })), item.fechaReintegro && _jsxs("small", { className: "muted", children: ["Ingreso: ", item.fechaReintegro, item.cuenta ? ` · Cuenta: ${item.cuenta}` : ''] })] })) }), _jsx("td", { style: { padding: '.65rem .85rem', textAlign: 'right', verticalAlign: 'middle' }, children: _jsxs("div", { style: { display: 'flex', gap: '.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }, children: [tesoreria && canWrite && item.estado !== 'reintegrado' && (_jsx("button", { type: "button", className: "btn btn-xs btn-primary", onClick: () => setModalItem(item), title: "Registrar devoluci\u00F3n bancaria o en caja", children: item.estado === 'por_verificar' ? 'Cotejar ingreso' : 'Registrar ingreso' })), _jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: () => setDetalleId(item.id), children: "Ver detalle del reintegro" }), item.comprobantePath && _jsx("button", { className: "btn btn-xs btn-ghost", onClick: () => void getImagenOrdenSignedUrl(item.comprobantePath).then((u) => previewArchivo(u, 'Comprobante del ingreso.pdf')).catch(() => toast('No se pudo abrir el comprobante.', 'error')), children: "Ver comprobante" }), _jsx("button", { type: "button", className: "btn btn-xs btn-ghost", disabled: !esPendiente, onClick: () => copiarMensajeCobro(item), title: "Copiar texto de reclamo para WhatsApp / Correo", children: "\uD83D\uDCAC Cobro" })] }) })] }, item.id));
                            }) })] }) })), detalleItem && _jsxs(Modal, { title: `Reintegro · ${detalleItem.codigoOc || detalleItem.facturas.join(', ') || detalleItem.proveedor}`, onClose: () => setDetalleId(null), footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => setDetalleId(null), children: "Cerrar" }), children: [_jsxs("p", { children: [_jsx("strong", { children: detalleItem.proveedor }), " ", detalleItem.proveedorRif] }), _jsxs("dl", { style: { display: 'grid', gridTemplateColumns: 'minmax(100px, 1fr) 2fr', gap: '.65rem' }, children: [_jsx("dt", { children: "Estado" }), _jsx("dd", { children: detalleItem.estado === 'reintegrado' ? 'Ingreso confirmado por Tesorería' : detalleItem.estado === 'por_verificar' ? 'Histórico pendiente de cotejo en Tesorería' : 'Pendiente de recibir en Tesorería' }), _jsx("dt", { children: "Factura(s)" }), _jsx("dd", { children: detalleItem.facturas.join(', ') || 'Sin número' }), _jsx("dt", { children: "Comprobante fiscal" }), _jsx("dd", { children: detalleItem.numeroComprobante || 'Sin número' }), _jsx("dt", { children: "Emisi\u00F3n" }), _jsx("dd", { children: detalleItem.fechaEmision || '—' }), _jsx("dt", { children: "Importe por recuperar" }), _jsxs("dd", { children: [bs(detalleItem.montoBs), detalleItem.montoUsd ? ` · ${usd(detalleItem.montoUsd)}` : ''] }), _jsx("dt", { children: "Fecha del ingreso" }), _jsx("dd", { children: detalleItem.fechaReintegro || 'Todavía sin ingreso confirmado' }), _jsx("dt", { children: "Cuenta" }), _jsx("dd", { children: detalleItem.cuenta || detalleItem.cuentaBanco || '—' }), _jsx("dt", { children: "Referencia" }), _jsx("dd", { children: detalleItem.referencia || '—' }), _jsx("dt", { children: "Nota" }), _jsx("dd", { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }, children: detalleItem.nota || '—' })] }), _jsx("p", { className: "muted", children: "Esta consulta est\u00E1 disponible en Retenciones. Tesorer\u00EDa registra y confirma la recepci\u00F3n del dinero; consultar este detalle no registra un ingreso." })] }), modalItem && _jsx(CobrarReintegroRetencion, { item: modalItem, onClose: () => setModalItem(null), onSaved: () => cargarDatos() })] }));
}
