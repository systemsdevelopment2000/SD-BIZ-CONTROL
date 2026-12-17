import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { numerosPagina, TAMANOS_PAGINA } from './listas.js';
const nf = (n) => n.toLocaleString('es-VE');
export function BarraLista({ q, onQ, placeholder, resultados, unidad, filtros, onFiltro, orden, onOrden, onQuitar, extra, }) {
    const [texto, setTexto] = useState(q);
    useEffect(() => { setTexto(q); }, [q]);
    useEffect(() => {
        if (texto === q)
            return;
        const t = setTimeout(() => onQ(texto), 200);
        return () => clearTimeout(t);
    }, [texto, q, onQ]);
    const activos = filtros.filter((f) => f.valor);
    const movil = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches;
    return (_jsxs("div", { className: "lf-barra", role: "search", "aria-label": `Buscar y filtrar ${unidad}`, children: [_jsxs("div", { className: "lf-buscar", children: [_jsxs("span", { className: "lf-campo-q", children: [_jsx("input", { type: "search", className: "input", value: texto, placeholder: placeholder, "aria-label": placeholder, autoComplete: "off", onChange: (e) => setTexto(e.target.value) }), texto && (_jsx("button", { type: "button", className: "lf-limpiar", "aria-label": "Limpiar la b\u00FAsqueda", onClick: () => { setTexto(''); onQ(''); }, children: "\u00D7" }))] }), _jsxs("span", { className: "lf-res", role: "status", "aria-live": "polite", children: [nf(resultados), " ", unidad] })] }), _jsxs("details", { className: "lf-filtros", open: !movil, children: [_jsxs("summary", { children: ["Filtros", activos.length ? ` (${activos.length})` : ''] }), _jsxs("div", { className: "lf-filtros-c", children: [filtros.map((f) => (_jsxs("label", { className: "lf-campo", children: [_jsx("span", { children: f.etiqueta }), _jsxs("select", { className: "select", value: f.valor, onChange: (e) => onFiltro(f.campo, e.target.value), children: [_jsxs("option", { value: "", children: ["Todos", f.total != null ? ` (${nf(f.total)})` : ''] }), f.opciones.map((o) => (_jsxs("option", { value: o.valor, children: [o.texto, o.cuenta != null ? ` (${nf(o.cuenta)})` : ''] }, o.valor)))] })] }, f.campo))), orden && onOrden && (_jsxs("label", { className: "lf-campo", children: [_jsx("span", { children: "Ordenar por" }), _jsx("select", { className: "select", value: orden.valor, onChange: (e) => onOrden(e.target.value), children: orden.opciones.map(([v, t]) => _jsx("option", { value: v, children: t }, v)) })] })), extra] })] }), (activos.length > 0 || q) && (_jsxs("div", { className: "lf-activos", children: [q && _jsxs("span", { className: "lf-chip", children: ["B\u00FAsqueda: \u00AB", q, "\u00BB"] }), activos.map((f) => (_jsxs("span", { className: "lf-chip", children: [f.etiqueta, ": ", f.opciones.find((o) => o.valor === f.valor)?.texto ?? f.valor] }, f.campo))), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onQuitar, children: "Quitar filtros" })] }))] }));
}
export function Paginador({ pagina, tam, unidad, onPagina, onTam, tamanos = TAMANOS_PAGINA }) {
    const { pag, paginas, desde, hasta, total } = pagina;
    const [ir, setIr] = useState('');
    const [aviso, setAviso] = useState(null);
    const irA = () => {
        const n = Math.round(Number(ir));
        if (!(n >= 1 && n <= paginas)) {
            setAviso(`Indica una página entre 1 y ${nf(paginas)}.`);
            return;
        }
        setAviso(null);
        setIr('');
        onPagina(n);
    };
    const boton = (p, contenido, etiqueta, cls = '') => (_jsx("button", { type: "button", className: `lf-pb ${cls}`, disabled: p < 1 || p > paginas || p === pag, "aria-label": etiqueta, onClick: () => onPagina(p), children: contenido }));
    return (_jsxs("nav", { className: "lf-pag", "aria-label": "P\u00E1ginas de la lista", children: [_jsxs("span", { className: "lf-pag-info", children: [total ? `Mostrando ${nf(desde)}–${nf(hasta)} de ${nf(total)}` : 'Sin resultados', " ", _jsx("span", { className: "muted", children: unidad })] }), paginas > 1 && (_jsxs("span", { className: "lf-pag-nav", children: [boton(1, '«', 'Primera página', 'ext'), boton(pag - 1, _jsxs(_Fragment, { children: ["\u2039", _jsx("span", { className: "lf-pag-txt", children: " Anterior" })] }), 'Página anterior'), _jsx("span", { className: "lf-pag-nums", children: numerosPagina(pag, paginas).map((x, i) => (x === '…'
                            ? _jsx("span", { className: "lf-pag-el", "aria-hidden": "true", children: "\u2026" }, `e${i}`)
                            : (_jsx("button", { type: "button", className: "lf-pb num", "aria-current": x === pag ? 'page' : undefined, "aria-label": `Página ${x}`, onClick: () => x !== pag && onPagina(x), children: nf(x) }, x)))) }), _jsxs("span", { className: "lf-pag-movil", children: [nf(pag), " / ", nf(paginas)] }), boton(pag + 1, _jsxs(_Fragment, { children: [_jsx("span", { className: "lf-pag-txt", children: "Siguiente " }), "\u203A"] }), 'Página siguiente'), boton(paginas, '»', 'Última página', 'ext')] })), paginas > 1 && (_jsxs("span", { className: "lf-pag-ir", children: [_jsxs("label", { children: [_jsx("span", { className: "lf-pag-ir-t", children: "Ir a la p\u00E1gina" }), ' ', _jsx("input", { type: "number", min: 1, max: paginas, inputMode: "numeric", className: "input", value: ir, placeholder: String(pag), "aria-label": `Ir a la página (de 1 a ${paginas})`, onChange: (e) => setIr(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') {
                                    e.preventDefault();
                                    irA();
                                } } })] }), _jsx("button", { type: "button", className: "btn btn-ghost btn-sm", onClick: irA, children: "Ir" }), aviso && _jsx("small", { className: "lf-pag-aviso", role: "alert", children: aviso })] })), total > tamanos[0] && (_jsxs("label", { className: "lf-pag-tam", children: [_jsx("span", { children: "Filas" }), _jsx("select", { className: "select", value: tam, "aria-label": "Filas por p\u00E1gina", onChange: (e) => onTam(Number(e.target.value)), children: tamanos.map((x) => _jsx("option", { value: x, children: x }, x)) })] }))] }));
}
