import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { previewArchivo } from '#fiscal-producto';
import { money } from './../../shared/lib/format.js';
import { norm } from './../../shared/lib/texto.js';
import { IMPUESTOS_PENDIENTES } from './colaPorHacer.js';
import { soporteDeItem, urlSoporteCola } from './soporteCola.js';
import { tipoAGt } from './../libroFiscal/retencionesFiscal.repository.js';
export function ColaPorHacerView({ items, empresaNombre, loading, canWrite, onCambiarSoporteFisico, onRegistrarBuzon, onRegistrarArchivo, onRegistrarOrden, onVerDetalle, onNoAplica, onVerEnLibro, }) {
    const [q, setQ] = useState('');
    const [fImp, setFImp] = useState('');
    const [fOrigen, setFOrigen] = useState('');
    const [fFisico, setFFisico] = useState('');
    const [ord, setOrd] = useState('reciente');
    const [tempEntregado, setTempEntregado] = useState({});
    const [pag, setPag] = useState(1);
    const tam = 25;
    const filtradas = useMemo(() => {
        const txt = norm(q);
        return items.filter((it) => {
            if (txt) {
                const hay = norm(`${it.codigo} ${it.proveedorNombre} ${it.proveedorRif ?? ''} ${it.archivoNombre} ${it.empresaNombre ?? ''} ${it.soporteFisico?.entregadoPor ?? ''}`);
                if (!hay.includes(txt))
                    return false;
            }
            if (fImp) {
                if (!it.impuestosPendientes.includes(fImp))
                    return false;
            }
            if (fOrigen) {
                if (fOrigen === 'buzon' && it.origen !== 'buzon')
                    return false;
                if (fOrigen === 'compras' && it.origen === 'buzon')
                    return false;
            }
            if (fFisico) {
                if (fFisico === 'con_fisico' && !it.soporteFisico?.recibido)
                    return false;
                if (fFisico === 'original' && (!it.soporteFisico?.recibido || it.soporteFisico?.tipo === 'copia'))
                    return false;
                if (fFisico === 'copia' && (!it.soporteFisico?.recibido || it.soporteFisico?.tipo !== 'copia'))
                    return false;
                if (fFisico === 'sin_fisico' && it.soporteFisico?.recibido)
                    return false;
            }
            return true;
        });
    }, [items, q, fImp, fOrigen, fFisico]);
    const ordenadas = useMemo(() => {
        const xs = [...filtradas];
        xs.sort((a, b) => {
            if (ord === 'reciente')
                return String(b.fecha ?? '').localeCompare(String(a.fecha ?? ''));
            if (ord === 'antiguo')
                return String(a.fecha ?? '').localeCompare(String(b.fecha ?? ''));
            if (ord === 'proveedor')
                return a.proveedorNombre.localeCompare(b.proveedorNombre);
            return 0;
        });
        return xs;
    }, [filtradas, ord]);
    const totalPags = Math.max(1, Math.ceil(ordenadas.length / tam));
    const pagActual = Math.min(pag, totalPags);
    const visible = ordenadas.slice((pagActual - 1) * tam, pagActual * tam);
    const conteoImp = useMemo(() => {
        const c = { iva: 0, islr: 0, municipal: 0 };
        for (const it of items) {
            for (const k of it.impuestosPendientes)
                c[k] = (c[k] || 0) + 1;
        }
        return c;
    }, [items]);
    async function abrirArchivo(it) {
        try {
            const url = await urlSoporteCola(soporteDeItem(it));
            previewArchivo(url, it.archivoNombre);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir el archivo', 'error');
        }
    }
    return (_jsxs(_Fragment, { children: [empresaNombre && (_jsxs("div", { style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '.4rem',
                    padding: '.45rem .75rem',
                    marginBottom: '.65rem',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border)',
                    fontSize: '.82rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { children: "\uD83C\uDFE2" }), _jsxs("span", { children: ["Facturas pendientes por retener para: ", _jsx("strong", { style: { color: 'var(--primary)' }, children: empresaNombre })] })] }), _jsxs("span", { style: { color: 'var(--text-muted)', fontSize: '.75rem' }, children: ["Total en cola: ", _jsx("strong", { children: items.length })] })] })), _jsxs("div", { className: "lfv8-barra", children: [_jsxs("div", { className: "lfv8-buscar", children: [_jsx("input", { type: "search", className: "input lfv8-buscar-q", value: q, onChange: (e) => { setQ(e.target.value); setPag(1); }, placeholder: "Buscar por factura, proveedor, RIF o soporte", "aria-label": "Buscar en facturas pendientes" }), _jsxs("span", { className: "lfv8-barra-res", role: "status", children: [filtradas.length, " factura(s)"] })] }), _jsxs("div", { className: "lfv8-barra-filtros", children: [_jsxs("label", { className: "lfv8-campo", children: [_jsx("span", { children: "Impuesto" }), _jsxs("select", { className: "lfv8-select", value: fImp, onChange: (e) => { setFImp(e.target.value); setPag(1); }, children: [_jsx("option", { value: "", children: "Todos" }), IMPUESTOS_PENDIENTES.map((t) => (_jsxs("option", { value: t.key, children: [t.label, " (", conteoImp[t.key] || 0, ")"] }, t.key)))] })] }), _jsxs("label", { className: "lfv8-campo", children: [_jsx("span", { children: "V\u00EDa" }), _jsxs("select", { className: "lfv8-select", value: fOrigen, onChange: (e) => { setFOrigen(e.target.value); setPag(1); }, children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "buzon", children: "\uD83D\uDCF1 Buz\u00F3n M\u00F3vil" }), _jsx("option", { value: "compras", children: "\uD83D\uDED2 Compras" })] })] }), _jsxs("label", { className: "lfv8-campo", children: [_jsx("span", { children: "Soporte f\u00EDsico" }), _jsxs("select", { className: "lfv8-select", value: fFisico, onChange: (e) => { setFFisico(e.target.value); setPag(1); }, children: [_jsx("option", { value: "", children: "Todos" }), _jsx("option", { value: "con_fisico", children: "\u2713 Con f\u00EDsico (todos)" }), _jsx("option", { value: "original", children: "\u2713 Original" }), _jsx("option", { value: "copia", children: "\u2713 Copia (foto/imp.)" }), _jsx("option", { value: "sin_fisico", children: "Sin f\u00EDsico" })] })] }), _jsxs("label", { className: "lfv8-campo", children: [_jsx("span", { children: "Ordenar" }), _jsxs("select", { className: "lfv8-select", value: ord, onChange: (e) => setOrd(e.target.value), children: [_jsx("option", { value: "reciente", children: "M\u00E1s reciente primero" }), _jsx("option", { value: "antiguo", children: "M\u00E1s antiguo primero" }), _jsx("option", { value: "proveedor", children: "Proveedor (A\u2013Z)" })] })] })] })] }), _jsx("p", { className: "lfv8-huella", children: "Cola unificada de facturas con archivo adjunto listas para retener. Cada factura cuenta con su soporte verificado." }), _jsxs("div", { className: "lfv8-sis", style: { '--cols': '1.2fr 1.4fr 1fr 1.3fr .8fr .9fr 2.5fr' }, children: [_jsxs("div", { className: "lfv8-sis-cab", children: [_jsx("span", { children: "Documento" }), _jsx("span", { children: "Proveedor" }), _jsx("span", { children: "Soporte digital" }), _jsx("span", { children: "Soporte f\u00EDsico" }), _jsx("span", { style: { textAlign: 'right' }, children: "Total" }), _jsx("span", { children: "Pendiente" }), _jsx("span", {})] }), loading && _jsx("div", { className: "lfv8-sis-vacio", children: "Cargando facturas pendientes\u2026" }), !loading && !ordenadas.length && (_jsx("div", { className: "lfv8-sis-vacio", children: items.length === 0 ? (_jsxs(_Fragment, { children: [_jsxs("p", { style: { margin: '0 0 .3rem', fontWeight: 600 }, children: ["No hay facturas pendientes con archivo para ", empresaNombre || 'esta empresa', "."] }), _jsx("small", { className: "muted", children: "Solo aparecen documentos con factura adjunta (subidos desde el Buz\u00F3n M\u00F3vil o desde Compras), listos para retener." })] })) : ('Sin facturas para los filtros aplicados.') })), !loading && visible.map((it) => {
                        const pends = it.impuestosPendientes;
                        const esBuzon = it.origen === 'buzon';
                        const esComprasArchivo = it.origen === 'compras_archivo';
                        const esComprasOrden = it.origen === 'compras_orden';
                        return (_jsxs("div", { className: "lfv8-sis-fila", children: [_jsxs("span", { "data-l": "Documento", children: [_jsx("span", { className: "mono", style: { fontWeight: 600 }, children: it.codigo }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.3rem', flexWrap: 'wrap', marginTop: '.2rem' }, children: [_jsx("span", { className: "lfv8-pill", style: { fontSize: '.68rem', padding: '1px 5px' }, children: it.tipoDocumento }), _jsx("span", { className: "badge", style: {
                                                        fontSize: '.68rem',
                                                        padding: '1px 5px',
                                                        background: esBuzon ? 'rgba(56, 189, 248, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                                                        color: esBuzon ? 'var(--info, #0284c7)' : 'var(--success, #16a34a)',
                                                    }, children: esBuzon ? '📱 Buzón' : '🛒 Compras' }), it.fecha && _jsx("small", { className: "muted", children: it.fecha })] })] }), _jsxs("span", { "data-l": "Proveedor", children: [_jsx("strong", { children: it.proveedorNombre }), it.proveedorRif && _jsx("small", { className: "mono", children: it.proveedorRif })] }), _jsx("span", { "data-l": "Soporte digital", children: _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left', padding: '2px 6px' }, onClick: () => void abrirArchivo(it), title: `Ver archivo adjunto: ${it.archivoNombre}`, children: ["\uD83D\uDCCE ", it.adjuntosCount > 1 ? `${it.adjuntosCount} archivos` : it.archivoNombre] }) }), _jsx("span", { "data-l": "Soporte f\u00EDsico", children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.3rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.65rem', flexWrap: 'wrap' }, children: [_jsxs("label", { style: {
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '.25rem',
                                                            cursor: canWrite ? 'pointer' : 'default',
                                                            userSelect: 'none',
                                                        }, title: "Factura original en f\u00EDsico", children: [_jsx("input", { type: "checkbox", checked: Boolean(it.soporteFisico?.recibido && it.soporteFisico?.tipo !== 'copia'), disabled: !canWrite, onChange: (e) => {
                                                                    const checked = e.target.checked;
                                                                    const actualTexto = tempEntregado[it.id] !== undefined ? tempEntregado[it.id] : (it.soporteFisico?.entregadoPor ?? '');
                                                                    void onCambiarSoporteFisico?.(it, checked, actualTexto, checked ? 'original' : null);
                                                                }, style: {
                                                                    width: '14px',
                                                                    height: '14px',
                                                                    accentColor: 'var(--success, #16a34a)',
                                                                    cursor: canWrite ? 'pointer' : 'default',
                                                                } }), _jsx("span", { style: {
                                                                    fontSize: '.74rem',
                                                                    fontWeight: (it.soporteFisico?.recibido && it.soporteFisico?.tipo !== 'copia') ? 700 : 500,
                                                                    color: (it.soporteFisico?.recibido && it.soporteFisico?.tipo !== 'copia') ? 'var(--success, #16a34a)' : 'var(--text-muted)',
                                                                }, children: "Original" })] }), _jsxs("label", { style: {
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '.25rem',
                                                            cursor: canWrite ? 'pointer' : 'default',
                                                            userSelect: 'none',
                                                        }, title: "Copia de factura (foto o impresi\u00F3n)", children: [_jsx("input", { type: "checkbox", checked: Boolean(it.soporteFisico?.recibido && it.soporteFisico?.tipo === 'copia'), disabled: !canWrite, onChange: (e) => {
                                                                    const checked = e.target.checked;
                                                                    const actualTexto = tempEntregado[it.id] !== undefined ? tempEntregado[it.id] : (it.soporteFisico?.entregadoPor ?? '');
                                                                    void onCambiarSoporteFisico?.(it, checked, actualTexto, checked ? 'copia' : null);
                                                                }, style: {
                                                                    width: '14px',
                                                                    height: '14px',
                                                                    accentColor: 'var(--info, #0284c7)',
                                                                    cursor: canWrite ? 'pointer' : 'default',
                                                                } }), _jsx("span", { style: {
                                                                    fontSize: '.74rem',
                                                                    fontWeight: (it.soporteFisico?.recibido && it.soporteFisico?.tipo === 'copia') ? 700 : 500,
                                                                    color: (it.soporteFisico?.recibido && it.soporteFisico?.tipo === 'copia') ? 'var(--info, #0284c7)' : 'var(--text-muted)',
                                                                }, children: "Copia" })] })] }), _jsx("input", { type: "text", className: "input input-sm", placeholder: "\u00BFQui\u00E9n entreg\u00F3?", value: tempEntregado[it.id] !== undefined ? tempEntregado[it.id] : (it.soporteFisico?.entregadoPor ?? ''), disabled: !canWrite, autoComplete: "off", onChange: (e) => {
                                                    const v = e.target.value;
                                                    setTempEntregado((prev) => ({ ...prev, [it.id]: v }));
                                                }, onBlur: (e) => {
                                                    const v = e.target.value;
                                                    if (v !== (it.soporteFisico?.entregadoPor ?? '')) {
                                                        const rec = it.soporteFisico?.recibido ?? (v.trim().length > 0);
                                                        const tipo = it.soporteFisico?.tipo ?? (rec ? 'original' : null);
                                                        void onCambiarSoporteFisico?.(it, rec, v, tipo);
                                                    }
                                                }, onKeyDown: (e) => {
                                                    if (e.key === 'Enter') {
                                                        const v = e.target.value;
                                                        const rec = it.soporteFisico?.recibido ?? (v.trim().length > 0);
                                                        const tipo = it.soporteFisico?.tipo ?? (rec ? 'original' : null);
                                                        void onCambiarSoporteFisico?.(it, rec, v, tipo);
                                                    }
                                                }, style: {
                                                    fontSize: '.74rem',
                                                    padding: '2px 6px',
                                                    width: '100%',
                                                    maxWidth: '180px',
                                                    borderColor: it.soporteFisico?.recibido
                                                        ? (it.soporteFisico?.tipo === 'copia' ? 'rgba(2, 132, 199, 0.4)' : 'rgba(34, 197, 94, 0.4)')
                                                        : undefined,
                                                    background: it.soporteFisico?.recibido
                                                        ? (it.soporteFisico?.tipo === 'copia' ? 'rgba(2, 132, 199, 0.05)' : 'rgba(34, 197, 94, 0.05)')
                                                        : undefined,
                                                }, title: it.soporteFisico?.recibidoEn
                                                    ? `Soporte: ${it.soporteFisico?.tipo === 'copia' ? 'Copia (foto o impresión)' : 'Original'} · Recibido: ${it.soporteFisico.recibidoEn.slice(0, 10)}${it.soporteFisico.recibidoPor ? ` por ${it.soporteFisico.recibidoPor}` : ''}`
                                                    : 'Escribe quién entregó el documento físico o copia' })] }) }), _jsxs("span", { className: "n", "data-l": "Total", children: [_jsx("strong", { children: money(it.total, it.moneda) }), it.ivaMonto != null && it.ivaMonto > 0 && (_jsxs("small", { style: { color: 'var(--text-muted)' }, children: ["IVA: ", money(it.ivaMonto, it.moneda)] }))] }), _jsx("span", { "data-l": "Pendiente", children: pends.length === 0 ? (_jsx("span", { className: "lfv8-pill ok", children: "Completa" })) : (_jsxs("span", { className: "muted", title: `Por registrar: ${pends.map((k) => IMPUESTOS_PENDIENTES.find((t) => t.key === k)?.label ?? k).join(', ')}`, children: [pends.length, " por registrar"] })) }), _jsxs("span", { className: "lfv8-sis-acc", children: [canWrite && pends.length > 0 && (_jsxs(_Fragment, { children: [esBuzon && it.rawBuzon && (_jsx("button", { type: "button", className: "btn btn-sm lfv8-btn-reg", onClick: () => onRegistrarBuzon(it.rawBuzon), title: "Cargar y retener esta factura del buz\u00F3n", children: "Cargar en Retenciones" })), esComprasArchivo && it.rawFacturaOrigen && (_jsx("button", { type: "button", className: "btn btn-sm lfv8-btn-reg", onClick: () => onRegistrarArchivo(it.rawFacturaOrigen), title: "Cargar y registrar factura de Compras", children: "Cargar en Retenciones" })), esComprasOrden && it.rawOrdenItem && (_jsx("button", { type: "button", className: "btn btn-sm lfv8-btn-reg", onClick: () => onRegistrarOrden(it.rawOrdenItem), title: "Registrar retenci\u00F3n de la orden", children: "Registrar Impuesto" }))] })), onNoAplica && canWrite && pends.length > 0 && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.3)' }, onClick: () => onNoAplica({
                                                ordenId: it.rawBuzon?.id ?? it.rawOrdenItem?.orden.id ?? it.rawFacturaOrigen?.origen.id ?? '',
                                                origenTipo: it.rawFacturaOrigen?.origen.tipo ?? 'oc',
                                                codigo: it.codigo, proveedorId: it.rawOrdenItem?.orden.proveedor_id ?? null,
                                                proveedorNombre: it.proveedorNombre, moneda: it.moneda, total: it.total,
                                                impuestoClave: tipoAGt(pends[0]), impuestoNombre: IMPUESTOS_PENDIENTES.find((t) => t.key === pends[0])?.label ?? pends[0],
                                                impuestos: pends.map((k) => ({ clave: tipoAGt(k), nombre: IMPUESTOS_PENDIENTES.find((t) => t.key === k)?.label ?? k })),
                                                fechaDocumento: it.fecha, buzon: it.rawBuzon, empresaId: it.empresaId,
                                            }), children: "\uD83D\uDEAB No aplica" })), it.rawOrdenItem && (_jsxs(_Fragment, { children: [it.rawOrdenItem.orden.oc_codigo && (_jsx("a", { className: "btn btn-sm btn-ghost", href: `#/app/pedidos?detalle=${encodeURIComponent(it.rawOrdenItem.orden.id)}`, children: "Ver OC" })), onVerDetalle && (_jsx("button", { type: "button", className: `btn btn-sm ${pends.length === 0 ? 'btn-primary' : 'btn-ghost'}`, onClick: () => onVerDetalle(it.rawOrdenItem, soporteDeItem(it)), children: pends.length === 0 ? '✓ Finalizar retención' : 'Ver detalle' }))] })), onVerEnLibro && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => onVerEnLibro(it), title: `Abrir Control de Retenciones para ${it.codigo}${it.proveedorRif ? ` · ${it.proveedorRif}` : ''}`, children: "Ver en Control de Retenciones" }))] })] }, it.id));
                    }), !loading && ordenadas.length > tam && (_jsxs("div", { className: "lfv8-sis-pag", children: [_jsxs("span", { children: [_jsx("b", { children: ordenadas.length }), " factura(s) \u00B7 p\u00E1gina ", pagActual, " de ", totalPags] }), _jsxs("span", { className: "lfv8-sis-pag-btns", children: [_jsx("button", { type: "button", className: "btn btn-ghost", disabled: pagActual <= 1, onClick: () => setPag(pagActual - 1), children: "\u2039 Anterior" }), _jsx("button", { type: "button", className: "btn btn-ghost", disabled: pagActual >= totalPags, onClick: () => setPag(pagActual + 1), children: "Siguiente \u203A" })] })] }))] })] }));
}
