import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { textoLeido } from './validarCarga.js';
export function SeLeyo({ texto, decimales = 2 }) {
    if (!/[.,]/.test(texto ?? ''))
        return null;
    const leido = textoLeido(texto, decimales);
    return leido == null
        ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: "No se entiende: escribe 1.234,56 o 1234,56." })
        : _jsxs("small", { className: "hint muted", children: ["Se ley\u00F3 ", leido] });
}
