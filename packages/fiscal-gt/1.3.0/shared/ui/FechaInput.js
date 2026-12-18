import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { errorFechaVe, formatearMientrasEscribe, isoAVe, veAIso } from './../lib/fechaVE.js';
export function FechaInput({ value, onChange, name, id, placeholder, disabled, autoFocus, className, style, max, min, }) {
    const [texto, setTexto] = useState(() => isoAVe(value));
    const [tocado, setTocado] = useState(false);
    const calendario = useRef(null);
    useEffect(() => {
        const iso = veAIso(texto);
        if ((value ?? '') !== (iso ?? ''))
            setTexto(isoAVe(value));
    }, [value]);
    function escribir(v) {
        const formateado = formatearMientrasEscribe(v);
        setTexto(formateado);
        const iso = veAIso(formateado);
        if (iso)
            onChange(iso);
        else if (!formateado.trim())
            onChange('');
    }
    function abrirCalendario() {
        const el = calendario.current;
        if (!el)
            return;
        try {
            const conPicker = el;
            if (typeof conPicker.showPicker === 'function')
                conPicker.showPicker();
            else
                el.click();
        }
        catch {
            el.click();
        }
    }
    const problema = tocado ? errorFechaVe(texto) : null;
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [_jsx("input", { className: className ?? 'input mono', style: { flex: 1, minWidth: 0, ...(problema ? { borderColor: 'var(--danger)' } : null), ...style }, name: name, id: id, value: texto, onChange: (e) => escribir(e.target.value), onBlur: () => setTocado(true), placeholder: placeholder ?? 'DD-MM-AAAA', inputMode: "numeric", maxLength: 10, disabled: disabled, autoFocus: autoFocus, "aria-label": "Fecha en formato d\u00EDa/mes/a\u00F1o" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: abrirCalendario, disabled: disabled, title: "Elegir en el calendario", "aria-label": "Elegir en el calendario", children: "\uD83D\uDCC5" }), _jsx("input", { ref: calendario, type: "date", value: value ?? '', max: max, min: min, tabIndex: -1, "aria-hidden": "true", onChange: (e) => { setTexto(isoAVe(e.target.value)); setTocado(false); onChange(e.target.value); }, style: {
                            position: 'absolute', width: 1, height: 1, opacity: 0,
                            pointerEvents: 'none', border: 0, padding: 0,
                        } })] }), problema && _jsx("small", { style: { color: 'var(--danger)' }, children: problema })] }));
}
