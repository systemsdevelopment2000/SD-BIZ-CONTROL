import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { obtenerInfoAvisoIva } from './avisoRetencionIva.js';
export const MOTIVOS_IVA_CIEN_LISTA = [
    ['proveedorNoInscrito', 'El proveedor está sujeto a retención del 100% según el Portal Fiscal, o no está inscrito en el RIF'],
    ['facturaNoCumple', 'La factura no cumple los requisitos de facturación legal'],
    ['ivaNoDiscriminado', 'El IVA no está discriminado en la factura'],
    ['proveedorNoDomiciliado', 'El proveedor no está domiciliado en el país'],
    ['metalesPreciosos', 'Compra de metales o piedras preciosas'],
];
export function SupuestosIvaAcordeon({ motivos, supuestosIva, pctGeneral, pctActual, ivaFactura = 0, moneda = 'Bs', onChange, onLimpiarMotivos, }) {
    const marcados = Object.entries(motivos).filter(([_, v]) => !!v);
    const esCien = marcados.length > 0;
    const supuestoActivo = supuestosIva?.find((s) => marcados.some(([k]) => k === s.codigo));
    const infoAviso = obtenerInfoAvisoIva({
        ivaFactura,
        pctGeneral,
        pctEspecial: 100,
        motivos,
        supuestoTexto: supuestoActivo?.texto,
        supuestoPct: supuestoActivo?.pct,
        moneda,
    });
    const opciones = supuestosIva && supuestosIva.length > 0
        ? supuestosIva.map((x) => [x.codigo, `${x.texto}${x.pct !== 100 ? ` (${x.pct} %)` : ''}`])
        : MOTIVOS_IVA_CIEN_LISTA;
    const handleToggleCien = (activar) => {
        if (activar) {
            if (marcados.length === 0) {
                onChange('proveedorNoInscrito', true);
            }
        }
        else {
            if (onLimpiarMotivos) {
                onLimpiarMotivos();
            }
            else {
                for (const [k] of marcados) {
                    onChange(k, false);
                }
            }
        }
    };
    return (_jsxs("div", { className: "lf-iva-retencion-control", style: {
            margin: '.45rem 0 .35rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '.35rem',
        }, children: [_jsxs("div", { style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '.55rem .75rem',
                    background: esCien ? 'rgba(255, 138, 0, 0.12)' : 'var(--surface-sunken, rgba(0,0,0,0.15))',
                    border: esCien ? '1px solid var(--brand, #ff8a00)' : '1px solid var(--border)',
                    borderRadius: '6px',
                    transition: 'all .15s ease',
                }, children: [_jsxs("label", { style: {
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '.55rem',
                            cursor: 'pointer',
                            margin: 0,
                            fontWeight: 700,
                            fontSize: '.85rem',
                            color: esCien ? 'var(--brand, #ff8a00)' : 'var(--text)',
                        }, children: [_jsx("input", { type: "checkbox", checked: esCien, onChange: (e) => handleToggleCien(e.target.checked), style: { width: '1.15rem', height: '1.15rem', accentColor: 'var(--brand, #ff8a00)', cursor: 'pointer' } }), _jsx("span", { children: "Retener el 100 % del IVA (Art\u00EDculo 5 de la Providencia)" })] }), _jsx("span", { className: "badge", style: {
                            fontSize: '.72rem',
                            background: esCien ? 'var(--brand, #ff8a00)' : 'rgba(255,255,255,0.08)',
                            color: esCien ? '#000' : 'var(--text-muted)',
                            fontWeight: 700,
                        }, children: esCien ? (pctActual ? `${pctActual}% ACTIVO` : '100% ACTIVO') : `General ${pctGeneral}%` })] }), _jsxs("div", { style: {
                    margin: 0,
                    padding: '.45rem .65rem',
                    borderRadius: '6px',
                    fontSize: '.81rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '.5rem',
                    background: esCien ? 'rgba(255, 138, 0, 0.08)' : 'rgba(59, 130, 246, 0.08)',
                    borderLeft: esCien ? '3px solid var(--brand, #ff8a00)' : '3px solid #3b82f6',
                }, children: [_jsx("span", { style: { fontSize: '1rem', lineHeight: 1 }, children: esCien ? '⚠️' : 'ℹ️' }), _jsx("div", { style: { flex: 1, lineHeight: 1.4 }, children: infoAviso.mensajeDetallado })] }), esCien && (_jsxs("div", { style: {
                    padding: '.6rem .75rem',
                    background: 'var(--surface-sunken, rgba(0,0,0,0.18))',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '.35rem',
                }, children: [_jsx("div", { style: { fontSize: '.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--brand, #ff8a00)' }, children: "Causal jur\u00EDdica del Art\u00EDculo 5 (se registrar\u00E1 e imprimir\u00E1 en el comprobante oficial):" }), _jsx("div", { style: { display: 'grid', gap: '.3rem' }, children: opciones.map(([k, label]) => {
                            const activo = !!motivos[k];
                            return (_jsxs("label", { style: {
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '.45rem',
                                    fontSize: '.82rem',
                                    cursor: 'pointer',
                                    padding: '.3rem .45rem',
                                    borderRadius: '4px',
                                    background: activo ? 'rgba(255,138,0,0.1)' : 'transparent',
                                    border: activo ? '1px solid rgba(255,138,0,0.3)' : '1px solid transparent',
                                }, children: [_jsx("input", { type: "checkbox", checked: activo, style: { marginTop: '.2rem', accentColor: 'var(--brand, #ff8a00)', cursor: 'pointer' }, onChange: (e) => {
                                            onChange(k, e.target.checked);
                                        } }), _jsx("span", { style: { color: activo ? 'var(--brand, #ff8a00)' : 'inherit', fontWeight: activo ? 600 : 400 }, children: label })] }, k));
                        }) }), _jsx("small", { className: "hint muted", style: { fontSize: '.72rem', marginTop: '.2rem' }, children: "Puedes marcar una o m\u00E1s causales si aplican simult\u00E1neamente al documento." })] }))] }));
}
export function ListaChecksAcordeon({ titulo, conteoMarcados = 0, conteoTotal, resumen, inicialAbierto = false, children, }) {
    const [abierto, setAbierto] = useState(() => inicialAbierto || conteoMarcados > 0);
    return (_jsxs("div", { className: "lf-checks-acordeon", style: {
            margin: '.35rem 0 .25rem',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            background: 'var(--surface-sunken, rgba(0,0,0,0.15))',
            overflow: 'hidden',
            width: '100%',
        }, children: [_jsxs("button", { type: "button", onClick: () => setAbierto((v) => !v), style: {
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '.5rem',
                    padding: '.45rem .65rem',
                    background: abierto ? 'rgba(255,255,255,0.03)' : 'transparent',
                    border: 0,
                    color: 'var(--text)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: '.82rem',
                    userSelect: 'none',
                }, "aria-expanded": abierto, children: [_jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '.4rem', fontWeight: 600 }, children: [_jsx("span", { style: {
                                    fontSize: '.72rem',
                                    transform: abierto ? 'rotate(90deg)' : 'none',
                                    transition: 'transform .15s ease',
                                    display: 'inline-block',
                                }, children: "\u25B6" }), _jsx("span", { children: titulo })] }), _jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '.45rem' }, children: [conteoMarcados > 0 ? (_jsxs("span", { style: {
                                    fontSize: '.72rem',
                                    fontWeight: 700,
                                    padding: '.15rem .45rem',
                                    borderRadius: '4px',
                                    background: 'var(--brand, #ff8a00)',
                                    color: '#000',
                                }, children: [conteoMarcados, conteoTotal != null ? ` / ${conteoTotal}` : '', " seleccionados"] })) : resumen ? (_jsx("span", { className: "muted", style: { fontSize: '.76rem', fontWeight: 400 }, children: resumen })) : null, _jsx("span", { className: "muted", style: { fontSize: '.74rem', textDecoration: 'underline' }, children: abierto ? 'Ocultar' : 'Desplegar' })] })] }), abierto && (_jsx("div", { style: { padding: '.5rem .75rem .6rem', borderTop: '1px solid var(--border)' }, children: children }))] }));
}
