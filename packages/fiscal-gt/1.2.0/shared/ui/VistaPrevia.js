import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
export function VistaPrevia({ titulo = 'Lo que se va a borrar', foto, children, pie, }) {
    return (_jsxs("div", { className: "confirm-preview", children: [_jsx("div", { className: "confirm-preview-titulo", children: titulo }), _jsxs("div", { className: "confirm-preview-cuerpo", children: [foto, _jsx("dl", { className: "confirm-datos", children: children })] }), pie] }));
}
export function Dato({ label, children }) {
    if (children === null || children === undefined || children === '' || children === false)
        return null;
    return (_jsxs(_Fragment, { children: [_jsx("dt", { children: label }), _jsx("dd", { children: children })] }));
}
