import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
const money = (n, moneda = 'Bs') => {
    const v = Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return moneda === 'Bs' ? `Bs ${v}` : `$ ${v}`;
};
export function FacturaEnsambladaModal({ facturaNro, facturaControl, facturaFecha, proveedorNombre, proveedorRif, moneda = 'Bs', renglones, calculoValery, archivoUrl, archivoNombre, onClose, }) {
    const [vistaModo, setVistaModo] = useState('dividida');
    const [zoom, setZoom] = useState(1);
    const calc = calculoValery ?? (() => {
        let b16 = 0;
        let b8 = 0;
        let ex = 0;
        for (const r of renglones) {
            const tot = (Number(r.cantidad) || 0) * (Number(r.precioUnitario) || 0);
            if (r.alicuota === 16)
                b16 += tot;
            else if (r.alicuota === 8)
                b8 += tot;
            else
                ex += tot;
        }
        const iv16 = Math.round(b16 * 0.16 * 100) / 100;
        const iv8 = Math.round(b8 * 0.08 * 100) / 100;
        const totIv = iv16 + iv8;
        return {
            base16: b16,
            iva16: iv16,
            base8: b8,
            iva8: iv8,
            exento: ex,
            totalIva: totIv,
            totalFactura: b16 + b8 + ex + totIv,
        };
    })();
    const esPdf = archivoNombre?.toLowerCase().endsWith('.pdf') || (archivoUrl?.includes('.pdf') ?? false);
    const imprimir = () => {
        window.print();
    };
    return (_jsx(Modal, { title: `📄 Factura Ensamblada N° ${facturaNro || 'S/N'} · Cotejo con Soporte Original`, onClose: onClose, size: "xl", children: _jsxs("div", { style: { display: 'grid', gap: '.85rem' }, children: [_jsxs("div", { style: {
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '.6rem',
                        padding: '.55rem .85rem',
                        background: 'rgba(255, 255, 255, 0.02)',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                    }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 600, color: 'var(--text-muted)' }, children: "Modo de visualizaci\u00F3n:" }), _jsxs("div", { className: "view-toggle", style: { margin: 0 }, children: [_jsx("button", { type: "button", className: vistaModo === 'dividida' ? 'active' : '', onClick: () => setVistaModo('dividida'), children: "\u2696\uFE0F Comparativa lado a lado" }), _jsx("button", { type: "button", className: vistaModo === 'ensamblada' ? 'active' : '', onClick: () => setVistaModo('ensamblada'), children: "\uD83D\uDCCB Factura Ensamblada" }), archivoUrl && (_jsx("button", { type: "button", className: vistaModo === 'soporte' ? 'active' : '', onClick: () => setVistaModo('soporte'), children: "\uD83D\uDCCE Soporte Original" }))] })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: imprimir, title: "Imprimir desglose de factura ensamblada", children: "\uD83D\uDDA8\uFE0F Imprimir" }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: onClose, children: "Listo" })] })] }), _jsxs("div", { style: {
                        display: 'grid',
                        gridTemplateColumns: vistaModo === 'dividida' ? 'minmax(0, 1.15fr) minmax(0, 1fr)' : '1fr',
                        gap: '1rem',
                        alignItems: 'start',
                    }, children: [(vistaModo === 'dividida' || vistaModo === 'ensamblada') && (_jsxs("div", { className: "card", style: {
                                padding: '1.25rem',
                                background: '#0f172a',
                                border: '1.5px solid var(--border)',
                                borderRadius: '10px',
                                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
                            }, children: [_jsxs("div", { style: {
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'flex-start',
                                        borderBottom: '2px solid rgba(255, 255, 255, 0.1)',
                                        paddingBottom: '.85rem',
                                        marginBottom: '1rem',
                                        gap: '.7rem',
                                        flexWrap: 'wrap',
                                    }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontSize: '.76rem', textTransform: 'uppercase', color: 'var(--primary, #f59e0b)', fontWeight: 700 }, children: "Factura Fiscal Ensamblada" }), _jsx("div", { style: { fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', marginTop: '.15rem' }, children: proveedorNombre || 'Proveedor sin nombre' }), proveedorRif && (_jsxs("div", { className: "mono muted", style: { fontSize: '.84rem', marginTop: '.15rem' }, children: ["RIF: ", _jsx("strong", { children: proveedorRif })] }))] }), _jsxs("div", { style: { textAlign: 'right' }, children: [_jsxs("div", { style: { fontSize: '1rem', fontWeight: 800, color: 'var(--primary, #f59e0b)' }, className: "mono", children: ["N\u00B0 FACTURA: ", facturaNro || 'S/N'] }), facturaControl && (_jsxs("div", { style: { fontSize: '.78rem', color: '#94a3b8' }, className: "mono", children: ["N\u00B0 Control: ", facturaControl] })), facturaFecha && (_jsxs("div", { style: { fontSize: '.78rem', color: '#94a3b8', marginTop: '.2rem' }, children: ["Fecha: ", facturaFecha] }))] })] }), _jsx("div", { style: { overflowX: 'auto', marginBottom: '1rem' }, children: _jsxs("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'rgba(255, 255, 255, 0.05)', borderBottom: '1px solid rgba(255,255,255,0.1)' }, children: [_jsx("th", { style: { padding: '6px 8px', textAlign: 'center', width: '30px', color: '#94a3b8' }, children: "#" }), _jsx("th", { style: { padding: '6px 8px', textAlign: 'left', color: '#94a3b8' }, children: "Descripci\u00F3n / Concepto" }), _jsx("th", { style: { padding: '6px 8px', textAlign: 'right', width: '60px', color: '#94a3b8' }, children: "Cant." }), _jsxs("th", { style: { padding: '6px 8px', textAlign: 'right', width: '100px', color: '#94a3b8' }, children: ["P.U. (", moneda, ")"] }), _jsx("th", { style: { padding: '6px 8px', textAlign: 'center', width: '75px', color: '#94a3b8' }, children: "Al\u00EDc." }), _jsxs("th", { style: { padding: '6px 8px', textAlign: 'right', width: '110px', color: '#94a3b8' }, children: ["Total (", moneda, ")"] })] }) }), _jsx("tbody", { children: renglones.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 6, style: { padding: '1.5rem', textAlign: 'center', color: '#94a3b8' }, children: "No hay renglones cargados en esta factura ensamblada." }) })) : (renglones.map((r, i) => {
                                                    const cant = Number(r.cantidad) || 0;
                                                    const pu = Number(r.precioUnitario) || 0;
                                                    const sub = cant * pu;
                                                    return (_jsxs("tr", { style: { borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }, children: [_jsx("td", { style: { padding: '6px 8px', textAlign: 'center', color: '#94a3b8' }, children: i + 1 }), _jsx("td", { style: { padding: '6px 8px', color: '#f1f5f9' }, children: r.descripcion || 'Sin descripción' }), _jsx("td", { style: { padding: '6px 8px', textAlign: 'right' }, className: "mono", children: cant }), _jsx("td", { style: { padding: '6px 8px', textAlign: 'right' }, className: "mono", children: money(pu, moneda) }), _jsx("td", { style: { padding: '6px 8px', textAlign: 'center' }, children: _jsx("span", { style: {
                                                                        fontSize: '.72rem',
                                                                        padding: '1px 6px',
                                                                        borderRadius: '4px',
                                                                        background: r.alicuota === 16 ? 'rgba(245, 158, 11, 0.15)' : r.alicuota === 8 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                                                                        color: r.alicuota === 16 ? '#fbbf24' : r.alicuota === 8 ? '#38bdf8' : '#cbd5e1',
                                                                        fontWeight: 600,
                                                                    }, children: r.alicuota === 0 ? 'Exento' : `${r.alicuota}%` }) }), _jsx("td", { style: { padding: '6px 8px', textAlign: 'right', fontWeight: 600 }, className: "mono", children: money(sub, moneda) })] }, r.id || i));
                                                })) })] }) }), _jsxs("div", { style: {
                                        background: 'rgba(255, 255, 255, 0.03)',
                                        border: '1px solid rgba(255, 255, 255, 0.08)',
                                        borderRadius: '8px',
                                        padding: '.85rem 1rem',
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                                        gap: '.6rem',
                                    }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', textTransform: 'uppercase' }, children: "Base Gravada 16%" }), _jsx("div", { className: "mono", style: { fontSize: '.9rem', fontWeight: 700, color: '#f1f5f9', marginTop: '.2rem' }, children: money(calc.base16, moneda) })] }), _jsxs("div", { children: [_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', textTransform: 'uppercase' }, children: "IVA 16% Calculado" }), _jsx("div", { className: "mono", style: { fontSize: '.9rem', fontWeight: 700, color: 'var(--primary, #f59e0b)', marginTop: '.2rem' }, children: money(calc.iva16, moneda) })] }), calc.base8 > 0 && (_jsxs("div", { children: [_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', textTransform: 'uppercase' }, children: "Base 8% / IVA 8%" }), _jsxs("div", { className: "mono", style: { fontSize: '.9rem', fontWeight: 700, color: '#38bdf8', marginTop: '.2rem' }, children: [money(calc.base8, moneda), " / ", money(calc.iva8, moneda)] })] })), _jsxs("div", { children: [_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', textTransform: 'uppercase' }, children: "Monto Exento" }), _jsx("div", { className: "mono", style: { fontSize: '.9rem', fontWeight: 700, color: '#94a3b8', marginTop: '.2rem' }, children: money(calc.exento, moneda) })] }), _jsxs("div", { style: { borderLeft: '1px solid rgba(255, 255, 255, 0.1)', paddingLeft: '.75rem' }, children: [_jsx("div", { style: { fontSize: '.72rem', color: '#22c55e', textTransform: 'uppercase', fontWeight: 800 }, children: "Total Factura" }), _jsx("div", { className: "mono", style: { fontSize: '1.1rem', fontWeight: 800, color: '#22c55e', marginTop: '.2rem' }, children: money(calc.totalFactura, moneda) })] })] })] })), (vistaModo === 'dividida' || vistaModo === 'soporte') && (_jsxs("div", { className: "card", style: {
                                padding: '1rem',
                                background: '#090d16',
                                border: '1.5px solid var(--border)',
                                borderRadius: '10px',
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                            }, children: [_jsxs("div", { style: {
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        paddingBottom: '.6rem',
                                        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                                        marginBottom: '.75rem',
                                    }, children: [_jsxs("div", { children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 700, color: '#f8fafc' }, children: "\uD83D\uDCCE Soporte F\u00EDsico Original" }), archivoNombre && (_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8' }, children: archivoNombre }))] }), !esPdf && archivoUrl && (_jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-xs", onClick: () => setZoom((z) => Math.max(0.5, z - 0.2)), children: "-" }), _jsxs("span", { style: { fontSize: '.72rem', color: '#94a3b8' }, children: [Math.round(zoom * 100), "%"] }), _jsx("button", { type: "button", className: "btn btn-xs", onClick: () => setZoom((z) => Math.min(2.5, z + 0.2)), children: "+" }), _jsx("button", { type: "button", className: "btn btn-xs", onClick: () => setZoom(1), children: "Reset" })] }))] }), archivoUrl ? (_jsx("div", { style: {
                                        flex: 1,
                                        minHeight: '480px',
                                        maxHeight: '75vh',
                                        overflow: 'auto',
                                        background: '#000',
                                        borderRadius: '6px',
                                        border: '1px solid rgba(255, 255, 255, 0.08)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }, children: esPdf ? (_jsx("iframe", { src: archivoUrl, title: "Soporte original de factura", style: { width: '100%', height: '580px', border: 'none' } })) : (_jsx("img", { src: archivoUrl, alt: "Factura original", style: {
                                            maxWidth: '100%',
                                            transform: `scale(${zoom})`,
                                            transformOrigin: 'top center',
                                            transition: 'transform 0.15s ease',
                                        } })) })) : (_jsxs("div", { style: {
                                        flex: 1,
                                        minHeight: '350px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        textAlign: 'center',
                                        color: '#94a3b8',
                                        border: '1.5px dashed rgba(255, 255, 255, 0.1)',
                                        borderRadius: '8px',
                                        padding: '2rem',
                                    }, children: [_jsx("div", { style: { fontSize: '2.5rem', marginBottom: '.6rem' }, children: "\uD83D\uDCC4" }), _jsx("div", { style: { fontWeight: 600, fontSize: '.9rem', color: '#cbd5e1' }, children: "Sin soporte digital adjunto cargado" }), _jsx("p", { style: { fontSize: '.76rem', maxWidth: '320px', margin: '.3rem auto 0' }, children: "Cuando se adjunta el PDF o imagen de la factura f\u00EDsica, se proyecta aqu\u00ED autom\u00E1ticamente para cotejarlo frente al desglose ensamblado." })] }))] }))] })] }) }));
}
export function extraerRenglonesDeTexto(textoObservacion) {
    if (!textoObservacion)
        return [];
    const lineas = textoObservacion.split('\n');
    const inicio = lineas.findIndex((l) => l.includes('--- Desglose de Renglones de Factura (Modo Avanzado) ---'));
    if (inicio === -1)
        return [];
    const renglones = [];
    for (let i = inicio + 1; i < lineas.length; i++) {
        const l = lineas[i].trim();
        if (!l || l.startsWith('Totales calculados:'))
            break;
        const partes = l.split('|').map((p) => p.trim());
        if (partes.length >= 4) {
            const descPart = partes[0].replace(/^\d+\.\s*/, '');
            const cantPart = partes[1].replace(/^Cant:\s*/i, '');
            const puPart = partes[2].replace(/^P\.U:\s*Bs\s*/i, '').replace(/^P\.U:\s*\$\s*/i, '').replace(/\./g, '').replace(',', '.');
            const alicPart = partes[3].replace(/^Alícuota:\s*/i, '').replace(/%/g, '').trim();
            const alicuota = alicPart.toLowerCase().includes('exento') ? 0 : Number(alicPart) === 8 ? 8 : 16;
            renglones.push({
                id: `renglon-${renglones.length + 1}`,
                descripcion: descPart,
                cantidad: parseFloat(cantPart) || 1,
                precioUnitario: parseFloat(puPart) || 0,
                alicuota: alicuota,
            });
        }
    }
    return renglones;
}
