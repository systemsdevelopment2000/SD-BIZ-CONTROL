import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { listFacturasResumen } from './facturasResumen.repository.js';
import { rotuloImpuesto } from './rotulos.js';
import { fechaCorta } from './parametrosR1.js';
const monto = (n, moneda) => n == null ? '—' : `${moneda === 'Bs' ? 'Bs' : '$'} ${Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function retenidoEnTexto(f) {
    const xs = Object.entries(f.retenido).map(([k, r]) => `${rotuloImpuesto(k)}: ${monto(r.montoBs ?? r.monto, r.montoBs != null ? 'Bs' : f.moneda)}${r.lineas > 1 ? ` (${r.lineas} líneas)` : ''}`);
    return xs.length ? xs.join(' · ') : 'Nada todavía';
}
export function FacturasRegistradas({ puedeRetener, config, empresaId, onRetener, onClose }) {
    const [texto, setTexto] = useState('');
    const [soloPendientes, setSoloPendientes] = useState(false);
    const [lista, setLista] = useState(null);
    const [error, setError] = useState(null);
    const cargar = useCallback(async () => {
        try {
            setLista(await listFacturasResumen({ texto, empresaId, soloRetenibles: soloPendientes, limite: 100 }));
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudieron leer las facturas.');
        }
    }, [texto, empresaId, soloPendientes]);
    useEffect(() => { const t = setTimeout(() => { void cargar(); }, 250); return () => clearTimeout(t); }, [cargar]);
    useRealtime(['retencion_documentos', 'retenciones', 'retencion_decisiones'], () => { void cargar(); });
    return (_jsxs(Modal, { title: "Facturas registradas \u00B7 Auditor\u00EDa de retenciones", size: "xl", onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsxs("div", { style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '.6rem',
                    padding: '.55rem .85rem',
                    borderRadius: '8px',
                    background: 'rgba(59, 130, 246, 0.08)',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    marginBottom: '.85rem',
                    fontSize: '.82rem',
                    color: 'var(--text-normal, #f1f5f9)',
                }, children: [_jsx("span", { style: { fontSize: '1.1rem' }, children: "\uD83D\uDCCB" }), _jsxs("span", { children: [_jsx("strong", { children: "Consolidado por documento:" }), " Esta lista agrupa cada factura con sus retenciones practicadas (ISLR, IVA, ISAE). Permite auditar montos y completar retenciones pendientes sobre la misma factura."] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.65rem' }, children: [_jsx("input", { className: "input", style: { flex: '1 1 280px' }, value: texto, onChange: (e) => setTexto(e.target.value), placeholder: "Buscar por N\u00B0 de factura, control, RIF o proveedor\u2026", "aria-label": "Buscar factura" }), _jsxs("label", { style: { display: 'inline-flex', gap: '.4rem', alignItems: 'center', fontSize: '.84rem', cursor: 'pointer', padding: '.4rem .6rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)' }, children: [_jsx("input", { type: "checkbox", checked: soloPendientes, onChange: (e) => setSoloPendientes(e.target.checked) }), _jsx("span", { style: { fontWeight: 600 }, children: "Solo facturas con retenciones pendientes" })] })] }), error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !lista && !error && _jsx("p", { className: "muted", style: { padding: '1rem 0' }, children: "Leyendo las facturas\u2026" }), lista?.length === 0 && _jsx("p", { className: "muted", style: { padding: '1rem 0' }, children: texto.trim() || soloPendientes ? 'Ninguna factura coincide con los filtros.' : 'Todavía no hay facturas registradas.' }), lista && lista.length > 0 && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.82rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Factura" }), _jsx("th", { children: "Proveedor" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total Factura" }), _jsx("th", { children: "Retenido practicado" }), _jsx("th", { children: "Por retener" }), _jsx("th", { children: "No aplica" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: lista.map((f) => {
                                const noAplica = Object.entries(f.decisiones).filter(([, d]) => d === 'no_aplica').map(([k]) => rotuloImpuesto(k));
                                const pendientesReales = f.pendientes.filter((k) => {
                                    if (k.toUpperCase() === 'IVA') {
                                        if (!config?.esAgenteRetencionIva || !config?.esContribuyenteEspecial)
                                            return false;
                                    }
                                    return true;
                                });
                                return (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("strong", { className: "mono", style: { color: 'var(--primary, #f59e0b)' }, children: f.facturaNro ?? 'Sin número' }), _jsxs("div", { className: "muted", style: { fontSize: '.74rem', marginTop: '2px' }, children: [f.facturaControl ? `Control ${f.facturaControl} · ` : '', f.facturaFecha ? fechaCorta(f.facturaFecha) : 'Sin fecha', f.direccion === 'recibida' ? ' · nos la practicaron' : ''] })] }), _jsxs("td", { children: [_jsx("div", { style: { fontWeight: 600 }, children: f.razonSocial ?? '—' }), f.rif && _jsx("div", { className: "muted mono", style: { fontSize: '.74rem' }, children: f.rif })] }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 700, fontSize: '.86rem' }, children: monto(f.facturaTotal, f.moneda) }), _jsx("td", { children: _jsx("span", { style: { fontWeight: 600, color: 'var(--text-normal)' }, children: retenidoEnTexto(f) }) }), _jsx("td", { children: pendientesReales.length ? (pendientesReales.map((k) => (_jsxs("span", { className: "badge", style: { marginRight: '.25rem', background: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fef08a' }, children: ["\u23F3 ", rotuloImpuesto(k)] }, k)))) : (_jsx("span", { style: { color: 'var(--success, #22c55e)', fontWeight: 600, fontSize: '.8rem' }, children: "\u2713 Al d\u00EDa" })) }), _jsx("td", { children: noAplica.length ? noAplica.join(', ') : _jsx("span", { className: "muted", children: "\u2014" }) }), _jsx("td", { style: { textAlign: 'right' }, children: puedeRetener && f.retenible && pendientesReales.length > 0 && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", title: "Agregar impuestos a esta factura ya registrada", onClick: () => onRetener(f), children: "+ Retener aqu\u00ED" })) })] }, f.documentoId));
                            }) })] }) })), _jsx("p", { className: "hint muted", style: { fontSize: '.76rem', marginTop: '.75rem' }, children: "\u00ABPor retener\u00BB cuenta solo los impuestos que la empresa practica a la fecha de la factura (seg\u00FAn su r\u00E9gimen en Par\u00E1metros)." })] }));
}
