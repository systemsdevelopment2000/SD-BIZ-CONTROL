import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { supabase } from './../../../../../src/services/gtAdapter.js';
import { cubrirOrigen } from './documentosOrigen.repository.js';
export function AsignarOrdenModal({ retencionId, documentoId, comprobanteNro, facturaNro, proveedorNombre, proveedorRif, proveedorId, montoRetenido, moneda = 'Bs', onAsignada, onClose, }) {
    const [cargando, setCargando] = useState(true);
    const [ordenes, setOrdenes] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [ordenSeleccionadaId, setOrdenSeleccionadaId] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const cargarOrdenes = useCallback(async () => {
        setCargando(true);
        try {
            let q = supabase
                .from('ordenes')
                .select('id, oc_codigo, codigo, total, total_moneda, estado, created_at, notas, proveedor_id')
                .gte('created_at', '2026-09-01T00:00:00Z')
                .order('created_at', { ascending: false })
                .limit(100);
            if (proveedorId) {
                q = q.eq('proveedor_id', proveedorId);
            }
            const { data, error } = await q;
            if (error)
                throw error;
            const items = (data ?? []).map((r) => ({
                id: String(r.id),
                codigo: String(r.codigo || ''),
                ocCodigo: r.oc_codigo ? String(r.oc_codigo) : null,
                total: Number(r.total) || 0,
                totalMoneda: r.total_moneda === 'Bs' ? 'Bs' : 'USD',
                estado: String(r.estado || ''),
                createdAt: String(r.created_at || '').slice(0, 10),
                notas: r.notas ? String(r.notas) : null,
            }));
            setOrdenes(items);
        }
        catch (e) {
            console.error('Error al cargar órdenes:', e);
            toast('No se pudieron leer las órdenes de compra disponibles', 'error');
        }
        finally {
            setCargando(false);
        }
    }, [proveedorId]);
    useEffect(() => {
        void cargarOrdenes();
    }, [cargarOrdenes]);
    const ordenesFiltradas = useMemo(() => {
        if (!busqueda.trim())
            return ordenes;
        const q = busqueda.trim().toLowerCase();
        return ordenes.filter((o) => {
            const oc = (o.ocCodigo ?? '').toLowerCase();
            const cod = o.codigo.toLowerCase();
            const notas = (o.notas ?? '').toLowerCase();
            return oc.includes(q) || cod.includes(q) || notas.includes(q);
        });
    }, [ordenes, busqueda]);
    const ordenSeleccionada = useMemo(() => ordenes.find((o) => o.id === ordenSeleccionadaId) ?? null, [ordenes, ordenSeleccionadaId]);
    const handleConfirmarAsignacion = async () => {
        if (!ordenSeleccionada)
            return;
        setGuardando(true);
        try {
            const codigoVisible = ordenSeleccionada.ocCodigo || ordenSeleccionada.codigo;
            const updateRet = {
                orden_id: ordenSeleccionada.id,
                doc_kind: 'oc',
                doc_id: ordenSeleccionada.id,
            };
            if (documentoId) {
                await supabase
                    .from('retenciones')
                    .update(updateRet)
                    .eq('documento_id', documentoId);
                await supabase
                    .from('retencion_documentos')
                    .update({
                    orden_id: ordenSeleccionada.id,
                    doc_id: ordenSeleccionada.id,
                    doc_kind: 'oc',
                })
                    .eq('id', documentoId);
                try {
                    await cubrirOrigen(documentoId, { tipo: 'oc', id: ordenSeleccionada.id });
                }
                catch {
                }
            }
            else {
                await supabase
                    .from('retenciones')
                    .update(updateRet)
                    .eq('id', retencionId);
            }
            await supabase
                .from('ordenes')
                .update({
                retencion_finalizada: true,
                retencion_finalizada_en: new Date().toISOString(),
            })
                .eq('id', ordenSeleccionada.id);
            toast(`✅ Retención asociada exitosamente a la orden ${codigoVisible}`, 'success');
            onAsignada(ordenSeleccionada.id, codigoVisible);
            onClose();
        }
        catch (e) {
            console.error('Error al asociar retención a orden:', e);
            toast(e instanceof Error ? e.message : 'No se pudo asociar la orden de compra', 'error');
        }
        finally {
            setGuardando(false);
        }
    };
    return (_jsx(Modal, { title: "\uD83D\uDD17 Asignar Retenci\u00F3n a Orden de Compra", onClose: onClose, size: "lg", children: _jsxs("div", { style: { display: 'grid', gap: '.85rem' }, children: [_jsxs("div", { style: {
                        background: 'rgba(245, 158, 11, 0.08)',
                        border: '1.5px solid rgba(245, 158, 11, 0.35)',
                        padding: '.85rem 1rem',
                        borderRadius: '8px',
                    }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.88rem', color: '#fbbf24', marginBottom: '.3rem' }, children: "Retenci\u00F3n sin Orden de Compra asociada" }), _jsx("div", { style: { fontSize: '.82rem', color: '#cbd5e1', lineHeight: 1.45 }, children: "Esta retenci\u00F3n fue emitida de manera manual o externa sin orden vinculada. Selecciona la Orden de Compra correspondiente para enlazar los libros contables, compras y conciliaci\u00F3n." }), _jsxs("div", { style: {
                                display: 'flex',
                                gap: '1rem',
                                marginTop: '.6rem',
                                paddingTop: '.5rem',
                                borderTop: '1px solid rgba(245, 158, 11, 0.2)',
                                fontSize: '.78rem',
                                flexWrap: 'wrap',
                            }, children: [comprobanteNro && _jsxs("div", { children: ["Comp: ", _jsx("strong", { className: "mono", children: comprobanteNro })] }), facturaNro && _jsxs("div", { children: ["Factura: ", _jsx("strong", { className: "mono", children: facturaNro })] }), proveedorNombre && (_jsxs("div", { children: ["Proveedor: ", _jsx("strong", { children: proveedorNombre }), proveedorRif && _jsxs("span", { className: "muted", children: [" (", proveedorRif, ")"] })] })), montoRetenido != null && (_jsxs("div", { children: ["Retenido: ", _jsxs("strong", { className: "mono", style: { color: '#22c55e' }, children: [moneda, " ", montoRetenido.toLocaleString('es-VE', { minimumFractionDigits: 2 })] })] }))] })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '.8rem', fontWeight: 600, marginBottom: '.3rem' }, children: "Buscar Orden de Compra" }), _jsx("input", { className: "input", style: { width: '100%' }, value: busqueda, onChange: (e) => setBusqueda(e.target.value), placeholder: "Buscar por c\u00F3digo de OC (ej. OC-2026-0183) o notas\u2026", autoFocus: true })] }), _jsx("div", { style: { maxHeight: '280px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '8px' }, children: cargando ? (_jsx("p", { className: "muted", style: { padding: '1.5rem', textAlign: 'center' }, children: "Cargando \u00F3rdenes disponibles\u2026" })) : ordenesFiltradas.length === 0 ? (_jsxs("p", { className: "muted", style: { padding: '1.5rem', textAlign: 'center' }, children: ["No se encontraron \u00F3rdenes de compra ", busqueda ? 'con ese código' : 'para este proveedor', "."] })) : (_jsx("div", { style: { display: 'grid' }, children: ordenesFiltradas.map((o) => {
                            const seleccionada = o.id === ordenSeleccionadaId;
                            const codigo = o.ocCodigo || o.codigo;
                            return (_jsxs("div", { onClick: () => setOrdenSeleccionadaId(o.id), style: {
                                    padding: '.65rem .85rem',
                                    cursor: 'pointer',
                                    background: seleccionada ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                                    borderLeft: seleccionada ? '4px solid var(--primary, #f59e0b)' : '4px solid transparent',
                                    borderBottom: '1px solid var(--border)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '.6rem',
                                }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.86rem', color: '#f8fafc' }, className: "mono", children: codigo }), _jsxs("div", { style: { fontSize: '.74rem', color: '#94a3b8', marginTop: '2px' }, children: ["Fecha: ", o.createdAt, " \u00B7 Estado: ", _jsx("span", { style: { textTransform: 'capitalize' }, children: o.estado }), o.notas && _jsxs("span", { children: [" \u00B7 ", o.notas.slice(0, 45), "\u2026"] })] })] }), _jsxs("div", { style: { textAlign: 'right' }, children: [_jsxs("div", { style: { fontWeight: 700, fontSize: '.86rem', color: '#22c55e' }, className: "mono", children: [o.totalMoneda, " ", o.total.toLocaleString('es-VE', { minimumFractionDigits: 2 })] }), seleccionada && (_jsx("span", { style: { fontSize: '.72rem', color: 'var(--primary, #f59e0b)', fontWeight: 700 }, children: "\u2713 Seleccionada" }))] })] }, o.id));
                        }) })) }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', justifyContent: 'flex-end', marginTop: '.4rem' }, children: [_jsx("button", { type: "button", className: "btn", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: handleConfirmarAsignacion, disabled: !ordenSeleccionadaId || guardando, children: guardando ? 'Asignando orden…' : 'Confirmar y Asignar OC' })] })] }) }));
}
