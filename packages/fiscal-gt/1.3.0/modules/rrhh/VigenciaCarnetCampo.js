import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { UNIDADES_VIGENCIA, estadoCarnet, venceEn } from './vigenciaCarnet.js';
const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const AVISO = {
    vigente: { texto: 'Vigente', color: 'var(--success)' },
    por_vencer: { texto: 'Por vencer (30 días o menos)', color: 'var(--warning)' },
    vencido: { texto: 'Vencido', color: 'var(--danger)' },
};
export function VigenciaCarnetCampo({ value, onChange }) {
    const [cantidad, setCantidad] = useState('');
    const [unidad, setUnidad] = useState('meses');
    const estado = estadoCarnet(value);
    function aplicar() {
        const iso = venceEn(hoy(), Number(cantidad), unidad);
        if (iso)
            onChange(iso);
    }
    return (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Carnet vence" }), _jsx(FechaInput, { value: value, onChange: onChange }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', alignItems: 'center', marginTop: '.35rem', flexWrap: 'wrap' }, children: [_jsx("small", { className: "muted", children: "o vale" }), _jsx("input", { className: "input", type: "number", min: 1, step: 1, inputMode: "numeric", name: "carnet-vigencia-cantidad", value: cantidad, onChange: (e) => setCantidad(e.target.value), style: { width: '4.5rem' }, placeholder: "N" }), _jsx("select", { className: "input", name: "carnet-vigencia-unidad", value: unidad, onChange: (e) => setUnidad(e.target.value), style: { width: 'auto' }, children: UNIDADES_VIGENCIA.map((u) => _jsx("option", { value: u.valor, children: u.label }, u.valor)) }), _jsx("small", { className: "muted", children: "desde hoy" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: aplicar, disabled: !(Number(cantidad) >= 1), children: "Calcular" })] }), _jsxs("small", { className: "muted", children: [estado
                        ? _jsx("span", { style: { color: AVISO[estado].color, fontWeight: 600 }, children: AVISO[estado].texto })
                        : 'Sin fecha: el carnet sale sin vencimiento.', ' ', "\u00B7 La fecha sale impresa en el frente del carnet."] })] }));
}
