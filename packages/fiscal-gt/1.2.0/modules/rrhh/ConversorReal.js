import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { money, date } from './../../shared/lib/format.js';
import { aDolaresDesdeReal, aReal } from '#fiscal-producto';
import { reales, tasaRealTexto } from './nominaReciboPdf.js';
export function convertirReal(monto, tasa, dir) {
    if (!(monto > 0) || !(tasa > 0))
        return null;
    return dir === 'usd_a_brl' ? aReal(monto, tasa) : aDolaresDesdeReal(monto, tasa);
}
export function ConversorReal({ tasa, tasaFecha, onTasa, onActualizar, actualizando }) {
    const [monto, setMonto] = useState('');
    const [dir, setDir] = useState('usd_a_brl');
    const resultado = convertirReal(Number(monto) || 0, tasa, dir);
    return (_jsxs("div", { className: "card", style: { padding: '.6rem .8rem', marginTop: '.7rem', borderColor: 'var(--brand, #ff8a00)', display: 'flex', flexWrap: 'wrap', gap: '.6rem', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "Conversor \u00B7 monto" }), _jsx("input", { className: "input mono", name: "cr-monto", type: "number", min: 0, step: "any", value: monto, onChange: (e) => setMonto(e.target.value), placeholder: "0,00", style: { width: 140 } })] }), _jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { style: { fontSize: '.72rem' }, children: "Direcci\u00F3n" }), _jsxs("select", { className: "select", value: dir, onChange: (e) => setDir(e.target.value), style: { width: 150 }, children: [_jsx("option", { value: "usd_a_brl", children: "$ \u2192 R$" }), _jsx("option", { value: "brl_a_usd", children: "R$ \u2192 $" })] })] }), _jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsxs("label", { style: { fontSize: '.72rem' }, children: ["Tasa Real (R$/$)", tasaFecha ? ` · ${date(tasaFecha)}` : ''] }), _jsx("input", { className: "input mono", name: "cr-tasa", type: "number", min: 0, step: "any", value: tasa || '', onChange: (e) => onTasa(Number(e.target.value) || 0), placeholder: "R$ por 1 $", style: { width: 130 } })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onActualizar, disabled: actualizando, title: "Traer la tasa del d\u00EDa de la API del Real brasile\u00F1o", children: actualizando ? 'Actualizando…' : '↻ Tasa del día' }), _jsxs("div", { style: { marginLeft: 'auto', textAlign: 'right' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Equivale a" }), _jsx("strong", { className: "mono", style: { fontSize: '1.05rem' }, children: resultado != null ? (dir === 'usd_a_brl' ? reales(resultado) : money(resultado)) : '—' }), resultado != null && (_jsxs("div", { className: "muted", style: { fontSize: '.7rem' }, children: ["1 $ = R$ ", tasaRealTexto(tasa)] }))] })] }));
}
