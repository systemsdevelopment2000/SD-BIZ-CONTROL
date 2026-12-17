import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
export function cabeceraDeGrupo(visibles, i) {
    const o = visibles[i];
    if (!o?.group)
        return null;
    if (i > 0 && visibles[i - 1].group === o.group)
        return null;
    return { group: o.group, icon: o.groupIcon };
}
const normBusqueda = (s) => {
    try {
        return (s ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
    }
    catch {
        return (s ?? '').toLowerCase().trim();
    }
};
export function filtrarOpciones(options, query) {
    const palabras = normBusqueda(query).split(/\s+/).filter(Boolean);
    if (!palabras.length)
        return options.map((opcion) => ({ opcion, por: null }));
    const out = [];
    for (const o of options) {
        const base = normBusqueda(`${o.label} ${o.hint ?? ''}`);
        const kws = (o.keywords ?? []).map((k) => ({ k, n: normBusqueda(k) }));
        const todo = `${base} ${kws.map((x) => x.n).join(' ')}`;
        if (!palabras.every((p) => todo.includes(p)))
            continue;
        const faltan = palabras.filter((p) => !base.includes(p));
        const por = faltan.length ? kws.find((x) => faltan.every((p) => x.n.includes(p)))?.k ?? kws.find((x) => faltan.some((p) => x.n.includes(p)))?.k ?? null : null;
        out.push({ opcion: o, por });
    }
    return out;
}
const PANEL_LOOK = {
    overflowY: 'auto',
    background: 'var(--surface-2, #182230)',
    border: '1.5px solid rgba(255, 138, 0, 0.45)',
    borderRadius: 12,
    boxShadow: '0 20px 48px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 138, 0, 0.15)',
};
const GRUPO_STYLE = {
    position: 'sticky', top: 0, zIndex: 2,
    padding: '.45rem .85rem', fontSize: '.75rem', fontWeight: 800, letterSpacing: '.06em',
    textTransform: 'uppercase', color: '#FF8A00',
    background: '#0f172a', borderBottom: '1px solid rgba(255, 138, 0, 0.25)',
};
const optStyle = (activo, sel) => ({
    minHeight: 46,
    display: 'flex',
    alignItems: 'center',
    padding: '.65rem .9rem',
    cursor: 'pointer',
    fontSize: '.98rem',
    background: activo ? 'rgba(255, 138, 0, 0.16)' : sel ? 'rgba(255, 138, 0, 0.08)' : 'transparent',
    color: sel ? 'var(--primary-2, #ffa733)' : 'var(--text, #f8fafc)',
    fontWeight: sel ? 700 : 500,
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    transition: 'background 0.15s ease',
});
const MAX_OPCIONES = 80;
function useAnchoredPos(anchorRef, open) {
    const [pos, setPos] = useState(null);
    useLayoutEffect(() => {
        if (!open) {
            setPos(null);
            return;
        }
        const el = anchorRef.current;
        if (!el)
            return;
        const update = () => {
            const r = el.getBoundingClientRect();
            const spaceBelow = window.innerHeight - r.bottom;
            const spaceAbove = r.top;
            const isMobile = window.innerWidth <= 640;
            const flip = spaceBelow < (isMobile ? 180 : 200) && spaceAbove > spaceBelow;
            const maxHeight = Math.max(140, Math.min(isMobile ? 320 : 260, (flip ? spaceAbove : spaceBelow) - 12));
            const left = Math.max(8, Math.min(r.left, window.innerWidth - r.width - 8));
            setPos(flip
                ? { left, width: r.width, bottom: window.innerHeight - r.top + 2, maxHeight }
                : { left, width: r.width, top: r.bottom + 2, maxHeight });
        };
        update();
        window.addEventListener('scroll', update, true);
        window.addEventListener('resize', update);
        return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
    }, [open, anchorRef]);
    return pos;
}
function DropdownPortal({ anchorRef, panelRef, open, onClose, children }) {
    const pos = useAnchoredPos(anchorRef, open);
    if (!open || !pos)
        return null;
    const style = {
        ...PANEL_LOOK, position: 'fixed', zIndex: 9500,
        left: pos.left, width: pos.width, maxHeight: pos.maxHeight,
        ...(pos.top != null ? { top: pos.top } : { bottom: pos.bottom }),
    };
    return createPortal(_jsxs(_Fragment, { children: [_jsx("div", { role: "presentation", style: { position: 'fixed', inset: 0, zIndex: 9499, background: 'transparent' }, onMouseDown: onClose, onTouchStart: onClose }), _jsx("div", { ref: panelRef, role: "listbox", style: style, children: children })] }), (document.getElementById('gt-portales') || document.body));
}
export function SearchSelect({ options, value, onChange, placeholder = 'Buscar…', emptyText = 'Sin resultados', style, id, disabled = false, allowCreate = false, createLabel, pageSize, }) {
    const [query, setQuery] = useState('');
    const [pagina, setPagina] = useState(0);
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const wrapRef = useRef(null);
    const inputRef = useRef(null);
    const panelRef = useRef(null);
    const selected = options.find((o) => o.value === value) ?? null;
    const coincidencias = useMemo(() => filtrarOpciones(options, query), [options, query]);
    const filtered = useMemo(() => coincidencias.map((c) => c.opcion), [coincidencias]);
    const limite = pageSize && pageSize > 0 ? Math.max(1, Math.floor(pageSize)) : MAX_OPCIONES;
    const paginas = Math.max(1, Math.ceil(coincidencias.length / limite));
    const paginaActual = pageSize ? Math.min(pagina, paginas - 1) : 0;
    const visiblesCo = coincidencias.slice(paginaActual * limite, (paginaActual + 1) * limite);
    const visibles = visiblesCo.map((c) => c.opcion);
    const queryTrim = query.trim();
    const showCreate = allowCreate && queryTrim !== '' && !options.some((o) => o.label.toLowerCase() === queryTrim.toLowerCase());
    useEffect(() => {
        function onDoc(e) {
            const t = e.target;
            if (wrapRef.current?.contains(t) || panelRef.current?.contains(t))
                return;
            setOpen(false);
            setQuery('');
        }
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
    }, []);
    function pick(v) {
        onChange(v);
        setOpen(false);
        setQuery('');
    }
    function onKeyDown(e) {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setHi((h) => Math.min(h + 1, visibles.length - 1));
        }
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHi((h) => Math.max(h - 1, 0));
        }
        else if (e.key === 'Enter') {
            if (open && visibles[hi]) {
                e.preventDefault();
                pick(visibles[hi].value);
            }
            else if (open && showCreate) {
                e.preventDefault();
                pick(queryTrim);
            }
        }
        else if (e.key === 'Escape') {
            setOpen(false);
            setQuery('');
        }
    }
    return (_jsxs("div", { ref: wrapRef, style: { position: 'relative', ...style }, children: [_jsx("input", { ref: inputRef, id: id, className: "input", autoComplete: "off", disabled: disabled, value: open ? query : (selected?.label ?? (allowCreate ? value : '')), placeholder: selected ? selected.label : ((allowCreate && value) || placeholder), onFocus: () => { if (disabled)
                    return; setOpen(true); setQuery(''); setPagina(0); setHi(0); }, onChange: (e) => { setQuery(e.target.value); setPagina(0); setOpen(true); setHi(0); }, onKeyDown: onKeyDown }), _jsxs(DropdownPortal, { anchorRef: inputRef, panelRef: panelRef, open: open && !disabled, onClose: () => setOpen(false), children: [filtered.length === 0 && !showCreate && (_jsx("div", { className: "muted", style: { padding: '.5rem .7rem', fontSize: '.85rem' }, children: emptyText })), showCreate && (_jsx("div", { role: "option", onMouseDown: (e) => { e.preventDefault(); pick(queryTrim); }, style: {
                            padding: '.45rem .7rem', cursor: 'pointer', fontSize: '.9rem',
                            color: 'var(--primary-3, #ff8a00)', fontWeight: 600,
                            borderBottom: filtered.length ? '1px solid var(--border, #2a3240)' : undefined,
                        }, children: createLabel ? createLabel(queryTrim) : `➕ Usar «${queryTrim}»` })), pageSize && paginas > 1 && (_jsxs("div", { role: "group", "aria-label": "Paginaci\u00F3n del cat\u00E1logo", style: { position: 'sticky', top: 0, zIndex: 3, background: PANEL_LOOK.background, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.3rem', padding: '.3rem .45rem', fontSize: '.75rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: paginaActual === 0, onClick: () => { setPagina(paginaActual - 1); setHi(0); }, children: "Anterior" }), _jsxs("span", { "aria-live": "polite", children: [paginaActual + 1, " / ", paginas] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: paginaActual + 1 >= paginas, onClick: () => { setPagina(paginaActual + 1); setHi(0); }, children: "Siguiente" })] })), visiblesCo.map(({ opcion: o, por }, i) => {
                        const cab = cabeceraDeGrupo(visibles, i);
                        return (_jsxs("div", { children: [cab && (_jsxs("div", { role: "presentation", style: GRUPO_STYLE, children: [cab.icon ? `${cab.icon} ` : '', cab.group] })), _jsx("div", { role: "option", "aria-selected": o.value === value, onMouseDown: (e) => { e.preventDefault(); pick(o.value); }, onMouseEnter: () => setHi(i), style: optStyle(i === hi, o.value === value), children: o.hint || por ? (_jsxs("div", { style: { display: 'flex', alignItems: 'baseline', gap: '.6rem' }, children: [_jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [_jsx("div", { children: o.label }), por && _jsxs("div", { className: "muted", style: { fontSize: '.72rem', fontWeight: 400 }, children: ["contiene: ", por] })] }), o.hint && _jsx("span", { className: "muted mono", title: o.hint, style: { fontSize: '.72rem', fontWeight: 400, whiteSpace: 'nowrap', maxWidth: '55%', overflow: 'hidden', textOverflow: 'ellipsis' }, children: o.hint })] })) : o.label })] }, o.value));
                    }), !pageSize && filtered.length > visibles.length && (_jsxs("div", { className: "muted", style: { padding: '.4rem .7rem', fontSize: '.78rem', borderTop: '1px solid var(--border, #2a3240)' }, children: ["\u2026y ", filtered.length - visibles.length, " m\u00E1s \u00B7 sigue escribiendo para afinar"] }))] })] }));
}
export function SearchCreateSelect({ options, value, onChange, placeholder = 'Escribe o elige…', emptyText = 'Sin coincidencias', style, id, disabled = false, }) {
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(-1);
    const wrapRef = useRef(null);
    const inputRef = useRef(null);
    const panelRef = useRef(null);
    const norm = (s) => normBusqueda(s);
    const [text, setText] = useState(value);
    useEffect(() => { if (!open)
        setText(value); }, [value, open]);
    const filtered = useMemo(() => {
        const q = norm(text);
        if (!q)
            return options;
        return options.filter((o) => norm(o).includes(q));
    }, [options, text]);
    const exact = options.some((o) => norm(o) === norm(text));
    const showCreate = text.trim() !== '' && !exact;
    const items = useMemo(() => [...(showCreate ? [{ create: true, val: text }] : []), ...filtered.map((o) => ({ create: false, val: o }))], [showCreate, text, filtered]);
    useEffect(() => {
        function onDoc(e) {
            const t = e.target;
            if (wrapRef.current?.contains(t) || panelRef.current?.contains(t))
                return;
            setOpen(false);
        }
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
    }, []);
    function pick(v) { setText(v); onChange(v); setOpen(false); }
    function onKeyDown(e) {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setHi((h) => Math.min(h + 1, items.length - 1));
        }
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHi((h) => Math.max(h - 1, 0));
        }
        else if (e.key === 'Enter') {
            if (open && items[hi]) {
                e.preventDefault();
                pick(items[hi].val);
            }
        }
        else if (e.key === 'Escape') {
            setOpen(false);
        }
    }
    return (_jsxs("div", { ref: wrapRef, style: { position: 'relative', ...style }, children: [_jsx("input", { ref: inputRef, id: id, className: "input", autoComplete: "off", disabled: disabled, value: text, placeholder: placeholder, onFocus: () => { if (!disabled) {
                    setOpen(true);
                    setHi(-1);
                } }, onChange: (e) => { setText(e.target.value); onChange(e.target.value); setOpen(true); setHi(-1); }, onKeyDown: onKeyDown }), _jsxs(DropdownPortal, { anchorRef: inputRef, panelRef: panelRef, open: open && !disabled && (items.length > 0 || !text), children: [items.length === 0 && _jsx("div", { className: "muted", style: { padding: '.5rem .7rem', fontSize: '.85rem' }, children: emptyText }), items.map((it, i) => (_jsx("div", { role: "option", "aria-selected": !it.create && norm(it.val) === norm(text), onMouseDown: (e) => { e.preventDefault(); pick(it.val); }, onMouseEnter: () => setHi(i), style: optStyle(i === hi, !it.create && norm(it.val) === norm(text)), children: it.create ? _jsxs("span", { children: [_jsx("span", { style: { color: 'var(--primary-3, #ff8a00)' }, children: "\u2795 Usar" }), " \u00AB", it.val, "\u00BB ", _jsx("span", { className: "muted", children: "(nuevo)" })] }) : it.val }, (it.create ? '__new__' : '') + it.val)))] })] }));
}
