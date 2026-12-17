import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { leerMonto, numeroATexto } from './validarCarga.js';
import { SeLeyo } from './SeLeyo.js';
export function CampoMonto({ valor, onValor, decimales = 2, placeholder }) {
    const [texto, setTexto] = useState(() => numeroATexto(valor));
    useEffect(() => {
        setTexto((t) => (t.trim() && leerMonto(t) === valor ? t : numeroATexto(valor)));
    }, [valor]);
    return (_jsxs(_Fragment, { children: [_jsx("input", { className: "input mono", value: texto, inputMode: "decimal", placeholder: placeholder, onChange: (e) => { const t = e.target.value; setTexto(t); onValor(t.trim() ? leerMonto(t) : null); } }), _jsx(SeLeyo, { texto: texto, decimales: decimales })] }));
}
