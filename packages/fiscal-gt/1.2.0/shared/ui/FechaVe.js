import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { FechaInput } from './FechaInput.js';
export function FechaVe({ value, onChange, disabled, id, placeholder, ayuda }) {
    return (_jsxs(_Fragment, { children: [_jsx(FechaInput, { id: id, value: value, onChange: onChange, disabled: disabled, placeholder: placeholder, className: "input" }), ayuda && _jsx("small", { className: "muted", style: { display: 'block', marginTop: '.2rem' }, children: ayuda })] }));
}
