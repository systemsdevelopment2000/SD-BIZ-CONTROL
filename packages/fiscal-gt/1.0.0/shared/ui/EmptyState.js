import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function EmptyState({ message, icon = '◇' }) {
    return (_jsxs("div", { className: "empty", children: [_jsx("div", { className: "empty-icon", children: icon }), _jsx("div", { children: message })] }));
}
