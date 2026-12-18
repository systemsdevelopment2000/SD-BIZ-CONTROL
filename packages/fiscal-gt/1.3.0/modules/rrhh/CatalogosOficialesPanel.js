import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { CATALOGOS_OFICIALES } from './catalogosOficiales.js';
const LIMITE = 300;
function normaliza(v) {
    return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}
export function CatalogosOficialesPanel() {
    const [clave, setClave] = useState('educacion');
    const [busqueda, setBusqueda] = useState('');
    const [desde, setDesde] = useState(0);
    const catalogo = CATALOGOS_OFICIALES.find((c) => c.clave === clave) ?? CATALOGOS_OFICIALES[0];
    const filtrados = useMemo(() => {
        const q = normaliza(busqueda.trim());
        if (!q)
            return catalogo.items;
        return catalogo.items.filter((i) => normaliza(i.codigo).includes(q) ||
            normaliza(i.descripcion).includes(q) ||
            normaliza(i.detalle ?? '').includes(q));
    }, [catalogo, busqueda]);
    const visibles = filtrados.slice(desde, desde + LIMITE);
    return (_jsxs("section", { className: "card", style: { marginTop: '1rem' }, children: [_jsx("div", { className: "card-title", children: "\uD83D\uDCDA Cat\u00E1logos oficiales de N\u00F3mina (Banco del Tesoro 0163)" }), _jsx("small", { className: "muted", style: { display: 'block', marginBottom: '.9rem' }, children: "Cargados desde \u00AB1-FORMATO CARGA MASIVA-MONEDA NACIONAL.xls\u00BB. Cada rengl\u00F3n muestra su c\u00F3digo oficial; la b\u00FAsqueda acepta c\u00F3digo, descripci\u00F3n o estado/municipio. Los cat\u00E1logos grandes se muestran por partes." }), _jsxs("div", { className: "form-grid", style: { gridTemplateColumns: 'minmax(220px, 1fr) minmax(220px, 2fr)' }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cat\u00E1logo" }), _jsx("select", { className: "input", value: clave, onChange: (e) => { setClave(e.target.value); setBusqueda(''); setDesde(0); }, children: CATALOGOS_OFICIALES.map((c) => (_jsxs("option", { value: c.clave, children: [c.titulo, " (", c.items.length, ")"] }, c.clave))) })] }), _jsxs("div", { className: "form-row", children: [_jsxs("label", { children: ["Buscar en ", catalogo.titulo.toLowerCase()] }), _jsx("input", { className: "input", value: busqueda, onChange: (e) => { setBusqueda(e.target.value); setDesde(0); }, placeholder: catalogo.clave === 'educacion' ? '01 PRIMARIA · 02 BACHILLERATO…' : 'Código o descripción…' })] })] }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '.85rem 0 .5rem', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { children: catalogo.titulo }), _jsxs("span", { className: "muted", children: [filtrados.length, " de ", catalogo.items.length, " registros", desde > 0 ? ` · desde ${desde + 1}` : ''] })] }), _jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "tabla", style: { width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 110 }, children: "C\u00F3digo" }), _jsx("th", { children: "Descripci\u00F3n" }), _jsx("th", { style: { width: 220 }, children: "Detalle" })] }) }), _jsxs("tbody", { children: [visibles.map((item, i) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: _jsx("strong", { children: item.codigo }) }), _jsx("td", { children: item.descripcion }), _jsx("td", { className: "muted", children: item.detalle ?? '' })] }, `${item.codigo}-${desde + i}`))), visibles.length === 0 && (_jsx("tr", { children: _jsxs("td", { colSpan: 3, className: "muted", children: ["Sin resultados para \u00AB", busqueda, "\u00BB."] }) }))] })] }) }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', marginTop: '.9rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: desde === 0, onClick: () => setDesde(Math.max(0, desde - LIMITE)), children: "\u2190 Anterior" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: desde + LIMITE >= filtrados.length, onClick: () => setDesde(desde + LIMITE), children: "Siguiente \u2192" })] })] }));
}
