import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useRef } from 'react';
import { esEmpresaGt } from './empresaActual.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
export function EmpresaActualSelector({ empresas, empresaId, onChange, conteos, esEspecial, }) {
    const activas = empresas.filter((e) => e.activo);
    const lista = activas.length ? activas : empresas;
    const railRef = useRef(null);
    const empresaActiva = useMemo(() => {
        return lista.find((e) => e.id === empresaId) ?? lista[0];
    }, [lista, empresaId]);
    const esGtActiva = esEmpresaGt(empresaActiva);
    const esEspecialActiva = esEspecial !== undefined ? esEspecial : (esGtActiva ? false : Boolean(empresaActiva?.esContribuyenteEspecial));
    const opcionesSearch = useMemo(() => {
        return lista.map((e) => ({
            value: e.id,
            label: e.nombreCorto?.trim() || e.nombre,
            hint: `${e.rif}${conteos?.[e.id] ? ` · ⚡ ${conteos[e.id]} pendientes` : ''}`,
            keywords: [e.rif, e.nombre, e.municipio ?? '', esEmpresaGt(e) ? 'compras' : 'buzon'],
        }));
    }, [lista, conteos]);
    if (lista.length === 0)
        return null;
    const cantidadActiva = empresaActiva ? conteos?.[empresaActiva.id] : undefined;
    const scrollRail = (delta) => {
        if (railRef.current) {
            railRef.current.scrollBy({ left: delta, behavior: 'smooth' });
        }
    };
    return (_jsxs("section", { "aria-label": "Selector multi-empresa agente de retenci\u00F3n", style: {
            margin: '0 0 1rem 0',
            padding: '.75rem .95rem',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--border)',
        }, children: [_jsxs("div", { style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '.6rem',
                    marginBottom: '.65rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.45rem' }, children: [_jsx("span", { style: { fontSize: '1.25rem' }, children: "\uD83C\uDFE2" }), _jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { style: { fontSize: '.9rem', color: '#f8fafc' }, children: "Empresa Agente de Retenci\u00F3n Activa" }), _jsxs("span", { style: {
                                                    fontSize: '.7rem',
                                                    fontWeight: 700,
                                                    color: '#94a3b8',
                                                    background: 'rgba(255, 255, 255, 0.05)',
                                                    border: '1px solid var(--border)',
                                                    padding: '1px 7px',
                                                    borderRadius: '999px',
                                                }, children: [lista.length, " ", lista.length === 1 ? 'empresa' : 'empresas registradas'] })] }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '.74rem', marginTop: '1px' }, children: "Los libros fiscales, comprobantes emitidos y facturas en cola corresponden a la empresa seleccionada:" })] })] }), lista.length > 2 && (_jsx("div", { style: { minWidth: 240, maxWidth: 300, flex: '1 1 auto' }, children: _jsx(SearchSelect, { value: empresaId ?? '', onChange: (id) => { if (id)
                                onChange(id); }, options: opcionesSearch, placeholder: "\uD83D\uDD0D Buscar o saltar a otra empresa\u2026" }) }))] }), empresaActiva && (_jsxs("div", { style: {
                    padding: '.75rem .95rem',
                    borderRadius: '10px',
                    border: '2px solid var(--primary, #f59e0b)',
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(255, 255, 255, 0.02) 100%)',
                    boxShadow: '0 0 16px rgba(245, 158, 11, 0.18)',
                    marginBottom: lista.length > 1 ? '.75rem' : 0,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '.6rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.7rem', flexWrap: 'wrap' }, children: [_jsx("div", { style: {
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '8px',
                                    background: 'rgba(245, 158, 11, 0.2)',
                                    border: '1px solid rgba(245, 158, 11, 0.4)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.3rem',
                                    flexShrink: 0,
                                }, children: "\uD83C\uDFE2" }), _jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontWeight: 800, fontSize: '1.02rem', color: 'var(--primary, #f59e0b)' }, children: empresaActiva.nombreCorto?.trim() || empresaActiva.nombre }), _jsxs("span", { style: {
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    fontSize: '.72rem',
                                                    fontWeight: 700,
                                                    color: '#22c55e',
                                                    background: 'rgba(34, 197, 94, 0.15)',
                                                    border: '1px solid rgba(34, 197, 94, 0.4)',
                                                    padding: '2px 8px',
                                                    borderRadius: '999px',
                                                }, children: [_jsx("span", { style: { fontSize: '.6rem' }, children: "\u25CF" }), " ACTIVA"] }), _jsx("span", { style: {
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    fontSize: '.72rem',
                                                    fontWeight: 700,
                                                    color: esEspecialActiva ? '#fbbf24' : '#38bdf8',
                                                    background: esEspecialActiva ? 'rgba(245, 158, 11, 0.15)' : 'rgba(56, 189, 248, 0.12)',
                                                    border: `1px solid ${esEspecialActiva ? 'rgba(245, 158, 11, 0.4)' : 'rgba(56, 189, 248, 0.35)'}`,
                                                    padding: '2px 8px',
                                                    borderRadius: '999px',
                                                }, title: esEspecialActiva ? 'Designada Sujeto Pasivo Especial por el SENIAT (Retiene IVA y percibe IGTF)' : 'Contribuyente Ordinario ante el SENIAT (No retiene IVA · Retiene ISLR e ISAE)', children: esEspecialActiva ? '⭐ Especial' : '🏢 Ordinario' })] }), _jsxs("div", { style: { fontSize: '.76rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("code", { style: { fontSize: '.74rem', padding: '1px 5px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px' }, children: empresaActiva.rif }), empresaActiva.municipio && _jsxs("span", { children: ["\u00B7 Municipio ", empresaActiva.municipio] }), _jsx("span", { style: { color: 'var(--border)' }, children: "|" }), _jsx("span", { style: { color: esGtActiva ? 'var(--text-normal)' : 'var(--info, #38bdf8)', fontWeight: 600 }, children: esGtActiva ? '🛒 Compras / OCs + 📱 Buzón Móvil' : '📱 Solo Buzón Móvil (Recepción Externa)' })] })] })] }), _jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: cantidadActiva !== undefined && (_jsx("span", { style: {
                                fontSize: '.8rem',
                                fontWeight: 700,
                                color: cantidadActiva > 0 ? 'var(--warning, #eab308)' : 'var(--success, #22c55e)',
                                background: cantidadActiva > 0 ? 'rgba(234, 179, 8, 0.15)' : 'rgba(34, 197, 94, 0.12)',
                                border: `1px solid ${cantidadActiva > 0 ? 'rgba(234, 179, 8, 0.35)' : 'rgba(34, 197, 94, 0.3)'}`,
                                padding: '4px 10px',
                                borderRadius: '6px',
                                whiteSpace: 'nowrap',
                            }, children: cantidadActiva > 0 ? `⚡ ${cantidadActiva} por retener` : '✓ Al día (sin pendientes)' })) })] })), lista.length > 1 && (_jsxs("div", { style: { marginTop: '.4rem' }, children: [_jsx("style", { children: `
            .gt-pill-rail::-webkit-scrollbar { display: none; }
            .gt-pill-rail { -ms-overflow-style: none; scrollbar-width: none; }
          ` }), _jsxs("div", { style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '.35rem',
                        }, children: [_jsxs("span", { style: { fontSize: '.73rem', fontWeight: 600, color: '#94a3b8' }, children: ["Cambiar a otra empresa receptora (", lista.length, "):"] }), lista.length > 3 && (_jsxs("div", { style: { display: 'flex', gap: '4px' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '1px 8px', fontSize: '.75rem', lineHeight: 1, borderRadius: '4px' }, onClick: () => scrollRail(-240), title: "Desplazar a la izquierda", "aria-label": "Desplazar izquierda", children: "\u25C0" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '1px 8px', fontSize: '.75rem', lineHeight: 1, borderRadius: '4px' }, onClick: () => scrollRail(240), title: "Desplazar a la derecha", "aria-label": "Desplazar derecha", children: "\u25B6" })] }))] }), _jsx("div", { ref: railRef, className: "gt-pill-rail", style: {
                            display: 'flex',
                            gap: '.45rem',
                            overflowX: 'auto',
                            paddingBottom: '2px',
                            scrollSnapType: 'x mandatory',
                            WebkitOverflowScrolling: 'touch',
                        }, children: lista.map((e) => {
                            const esActiva = e.id === empresaId;
                            const cantidad = conteos?.[e.id];
                            return (_jsxs("button", { type: "button", onClick: () => {
                                    if (!esActiva)
                                        onChange(e.id);
                                }, "aria-pressed": esActiva, style: {
                                    flex: '0 0 auto',
                                    textAlign: 'left',
                                    padding: '.35rem .75rem',
                                    borderRadius: '20px',
                                    cursor: esActiva ? 'default' : 'pointer',
                                    transition: 'all 0.15s ease-in-out',
                                    scrollSnapAlign: 'start',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '.5rem',
                                    color: '#f8fafc',
                                    border: esActiva
                                        ? '1.5px solid var(--primary, #f59e0b)'
                                        : '1px solid rgba(255, 255, 255, 0.12)',
                                    background: esActiva
                                        ? 'rgba(245, 158, 11, 0.14)'
                                        : 'rgba(255, 255, 255, 0.03)',
                                    boxShadow: esActiva ? '0 0 10px rgba(245, 158, 11, 0.25)' : 'none',
                                }, children: [_jsx("span", { style: { fontSize: '.85rem' }, children: "\uD83C\uDFE2" }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: {
                                                    fontWeight: esActiva ? 800 : 600,
                                                    fontSize: '.82rem',
                                                    color: esActiva ? 'var(--primary, #f59e0b)' : '#f8fafc',
                                                    whiteSpace: 'nowrap',
                                                }, children: e.nombreCorto?.trim() || e.nombre }), _jsx("code", { style: {
                                                    fontSize: '.68rem',
                                                    color: esActiva ? '#fde68a' : '#94a3b8',
                                                    background: 'rgba(0,0,0,0.3)',
                                                    padding: '0 4px',
                                                    borderRadius: '3px',
                                                }, children: e.rif })] }), esActiva ? (_jsx("span", { style: {
                                            fontSize: '.65rem',
                                            fontWeight: 700,
                                            color: '#22c55e',
                                            background: 'rgba(34, 197, 94, 0.15)',
                                            border: '1px solid rgba(34, 197, 94, 0.3)',
                                            padding: '1px 5px',
                                            borderRadius: '999px',
                                            whiteSpace: 'nowrap',
                                        }, children: "\u25CF Activa" })) : cantidad !== undefined && cantidad > 0 ? (_jsxs("span", { style: {
                                            fontSize: '.65rem',
                                            fontWeight: 700,
                                            color: 'var(--warning, #eab308)',
                                            background: 'rgba(234, 179, 8, 0.15)',
                                            border: '1px solid rgba(234, 179, 8, 0.3)',
                                            padding: '1px 5px',
                                            borderRadius: '999px',
                                            whiteSpace: 'nowrap',
                                        }, children: ["\u26A1 ", cantidad] })) : null] }, e.id));
                        }) })] }))] }));
}
