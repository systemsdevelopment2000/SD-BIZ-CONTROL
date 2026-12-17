import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
export function useDescartar(onClose, bloqueado = false) {
    const [sucio, setSucio] = useState(false);
    const [preguntando, setPreguntando] = useState(false);
    const pedirCierre = () => {
        if (bloqueado)
            return;
        if (sucio)
            setPreguntando(true);
        else
            onClose();
    };
    const dialogo = preguntando ? (_jsx(Modal, { title: "Cambios sin guardar", compact: true, onClose: () => setPreguntando(false), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => setPreguntando(false), children: "Seguir editando" }), _jsx("button", { type: "button", className: "btn btn-danger", onClick: () => { setPreguntando(false); onClose(); }, children: "Descartar" })] })), children: _jsx("p", { style: { margin: 0 }, children: "Hay cambios sin guardar. \u00BFDescartarlos?" }) })) : null;
    return { marcarSucio: () => setSucio(true), pedirCierre, dialogo };
}
