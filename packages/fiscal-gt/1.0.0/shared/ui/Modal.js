import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { createContext, useContext, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from './Toast.js';
import { MAX_MINIMIZADAS, minimizar, minimizarUltimaAbierta, moduloActual, quitarMinimizada, registrarVentana, } from './../lib/minimizadas.js';
const VentanasContext = createContext(false);
export function ModalesEnVentana({ children }) {
    return _jsx(VentanasContext.Provider, { value: true, children: children });
}
export function Modal({ title, size = 'md', compact = false, fullscreen = false, className, style, onClose, onMinimizar, minimizable, children, footer }) {
    useContext(VentanasContext);
    const propia = onMinimizar === undefined && (minimizable ?? !compact);
    const uid = useId();
    const id = `ventana:${uid}`;
    const [oculto, setOculto] = useState(false);
    const [expandida, setExpandida] = useState(null);
    const esFull = expandida ?? fullscreen;
    const titulo = (title ?? '').trim() || 'Ventana';
    const tituloAlOcultar = useRef(titulo);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const mostrar = useCallback(() => {
        quitarMinimizada(id);
        minimizarUltimaAbierta(id);
        setOculto(false);
    }, [id]);
    const minimizarme = useCallback((avisar) => {
        const { nombre, ruta } = moduloActual();
        tituloAlOcultar.current = titulo;
        const r = minimizar(nombre, ruta, { id, titulo, restaurar: mostrar, descartar: () => onCloseRef.current() });
        if (r === 'lleno') {
            if (avisar)
                toast(`Ya tienes ${MAX_MINIMIZADAS} pestañas minimizadas (el máximo). Restaura o descarta una para minimizar esta.`, 'warning');
            return;
        }
        setOculto(true);
    }, [id, titulo, mostrar]);
    useEffect(() => {
        if (!propia || oculto)
            return;
        return registrarVentana(id, () => minimizarme(false));
    }, [propia, oculto, id, minimizarme]);
    useEffect(() => () => { quitarMinimizada(id); }, [id]);
    useEffect(() => {
        if (oculto && titulo !== tituloAlOcultar.current) {
            quitarMinimizada(id);
            setOculto(false);
        }
    }, [oculto, titulo, id]);
    const alMinimizar = onMinimizar ?? (propia ? () => minimizarme(true) : undefined);
    return createPortal(_jsx("div", { className: `modal-backdrop ${className ? `${className}-backdrop` : ''}`.trim(), style: oculto ? { display: 'none' } : undefined, children: _jsxs("div", { className: `modal ${esFull ? 'modal-fullscreen' : compact ? 'modal-compact' : 'modal-en-ventana'} ${size === 'lg' ? 'modal-lg' : size === 'xl' ? 'modal-xl' : ''} ${className ?? ''}`.trim(), style: esFull ? undefined : style, children: [_jsxs("div", { className: "modal-header", children: [_jsx("h3", { style: { margin: 0 }, children: title ?? '' }), _jsxs("div", { style: { display: 'flex', gap: '.35rem' }, children: [alMinimizar && (_jsx("button", { type: "button", className: "btn btn-icon btn-ghost", onClick: alMinimizar, title: "Minimizar (queda en la barra de abajo)", "aria-label": "Minimizar", children: "\u2014" })), _jsx("button", { type: "button", className: "btn btn-icon btn-ghost", onClick: () => setExpandida(!esFull), title: esFull ? 'Restaurar tamaño de ventana' : 'Ampliar a pantalla completa', "aria-label": esFull ? 'Restaurar tamaño de ventana' : 'Pantalla completa', children: esFull ? '❐' : '⛶' }), _jsx("button", { className: "btn btn-icon btn-ghost", onClick: onClose, title: "Cerrar", "aria-label": "Cerrar", children: "\u2715" })] })] }), _jsx("div", { className: "modal-body", children: children }), footer && _jsx("div", { className: "modal-footer", children: footer })] }) }), (document.getElementById('gt-portales') || document.body));
}
export function ConfirmDialog({ title = 'Confirmar', message, preview, confirmText = 'Confirmar', danger, success, requireText, requireLabel, onConfirm, onCancel }) {
    const [typed, setTyped] = useState('');
    const matches = requireText == null || typed.trim().toLowerCase() === requireText.trim().toLowerCase();
    return (_jsxs(Modal, { title: title, compact: true, onClose: onCancel, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onCancel, children: "Cancelar" }), _jsx("button", { type: "button", className: `btn ${danger ? 'btn-danger' : success ? 'btn-success' : 'btn-primary'}`, disabled: !matches, style: matches && requireText != null ? { boxShadow: '0 0 0 2px var(--success, #22c55e)' } : undefined, onClick: () => { if (matches)
                        onConfirm(); }, children: confirmText })] }), children: [_jsx("div", { style: { margin: 0 }, children: message }), preview, requireText != null && (_jsxs("div", { className: "form-row", style: { marginTop: '0.9rem' }, children: [_jsx("label", { children: requireLabel ?? _jsxs(_Fragment, { children: ["Escribe ", _jsx("strong", { children: requireText }), " para confirmar"] }) }), _jsx("input", { className: "input", value: typed, onChange: (e) => setTyped(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter' && matches) {
                            e.preventDefault();
                            onConfirm();
                        } }, placeholder: `Escribe "${requireText}" aquí…`, autoFocus: true }), !matches && typed.trim().length > 0 && (_jsxs("small", { className: "muted", children: ["Escribe exactamente ", _jsx("strong", { children: requireText }), " para habilitar el bot\u00F3n."] })), matches && (_jsxs("small", { style: { color: 'var(--success, #22c55e)', fontWeight: 600 }, children: ["\u2713 Listo \u2014 toca \u00AB", confirmText, "\u00BB para confirmar."] }))] }))] }));
}
