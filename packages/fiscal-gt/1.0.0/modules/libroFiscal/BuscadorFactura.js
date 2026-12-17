import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { buscarFacturasRetenibles, r10Disponible } from './facturasResumen.repository.js';
import { rotuloImpuesto } from './rotulos.js';
import { fechaCorta } from './parametrosR1.js';
export function BuscadorFactura({ valor, onTexto, proveedorId, empresaId, onElegir, elegida, onSoltar, deshabilitado = false, placeholder }) {
    const [conR10, setConR10] = useState(false);
    const [opciones, setOpciones] = useState([]);
    const [abierto, setAbierto] = useState(false);
    const pedido = useRef(0);
    useEffect(() => { let vivo = true; void r10Disponible().then((v) => { if (vivo)
        setConR10(v); }); return () => { vivo = false; }; }, []);
    useEffect(() => {
        if (!conR10 || elegida || deshabilitado || (!valor.trim() && !proveedorId)) {
            setOpciones([]);
            return;
        }
        const n = ++pedido.current;
        const t = setTimeout(() => {
            void buscarFacturasRetenibles(valor, proveedorId, empresaId).then((xs) => { if (n === pedido.current)
                setOpciones(xs); }).catch(() => { if (n === pedido.current)
                setOpciones([]); });
        }, 250);
        return () => clearTimeout(t);
    }, [conR10, valor, proveedorId, empresaId, elegida, deshabilitado]);
    if (elegida) {
        return (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("span", { className: "input mono", style: { display: 'inline-flex', alignItems: 'center', flex: '1 1 auto' }, children: elegida.facturaNro ?? '—' }), onSoltar && !deshabilitado && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onSoltar, children: "Cambiar" })] }));
    }
    return (_jsxs("div", { style: { position: 'relative' }, children: [_jsx("input", { className: "input mono", value: valor, disabled: deshabilitado, maxLength: 30, placeholder: placeholder ?? 'Número fiscal (no el código de la OC)', onChange: (e) => { onTexto(e.target.value); setAbierto(true); }, onFocus: () => setAbierto(true), onBlur: () => setTimeout(() => setAbierto(false), 150) }), conR10 && abierto && opciones.length > 0 && (_jsxs("div", { className: "card", role: "listbox", style: { position: 'absolute', zIndex: 20, left: 0, right: 0, top: '100%', margin: 0, padding: '.2rem', maxHeight: 260, overflowY: 'auto' }, children: [_jsx("small", { className: "muted", style: { display: 'block', padding: '.2rem .4rem' }, children: "Facturas ya registradas con algo por retener:" }), opciones.map((f) => (_jsxs("button", { type: "button", className: "btn btn-ghost btn-sm", role: "option", "aria-selected": false, style: { display: 'block', width: '100%', textAlign: 'left', whiteSpace: 'normal' }, onMouseDown: (e) => e.preventDefault(), onClick: () => { setAbierto(false); onElegir(f); }, children: [_jsx("strong", { className: "mono", children: f.facturaNro ?? 'Sin número' }), f.facturaControl && _jsxs("span", { className: "mono muted", children: [" \u00B7 control ", f.facturaControl] }), ' · ', f.razonSocial ?? 'Sin proveedor', f.facturaFecha ? ` · ${fechaCorta(f.facturaFecha)}` : '', _jsxs("span", { className: "muted", children: [" \u00B7 por retener: ", f.pendientes.map(rotuloImpuesto).join(', ')] })] }, f.documentoId)))] }))] }));
}
