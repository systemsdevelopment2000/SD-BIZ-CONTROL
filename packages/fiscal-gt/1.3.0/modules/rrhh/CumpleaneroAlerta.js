import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { cumpleanerosHoy, edad } from './fichaPersonal.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
export function CumpleaneroAlerta({ personal }) {
    const hoy = useMemo(() => hoyVenezuela(), []);
    const cumpleaneros = useMemo(() => cumpleanerosHoy(personal, hoy), [personal, hoy]);
    if (cumpleaneros.length === 0)
        return null;
    return (_jsxs("div", { role: "region", "aria-label": "Cumplea\u00F1eros del d\u00EDa", style: {
            background: 'linear-gradient(135deg, rgba(255, 153, 0, 0.15) 0%, rgba(255, 204, 0, 0.22) 100%)',
            border: '1px solid rgba(255, 170, 0, 0.45)',
            boxShadow: '0 4px 16px rgba(255, 160, 0, 0.12)',
            borderRadius: '12px',
            padding: '0.85rem 1.15rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap',
        }, children: [_jsx("div", { style: {
                    fontSize: '1.8rem',
                    lineHeight: 1,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
                    animation: 'bounce 2s infinite',
                }, "aria-hidden": "true", children: "\uD83C\uDF82" }), _jsxs("div", { style: { flex: '1 1 280px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }, children: [_jsxs("span", { style: {
                                    fontWeight: 800,
                                    fontSize: '0.95rem',
                                    color: 'var(--text, #fff)',
                                    letterSpacing: '0.3px',
                                    textTransform: 'uppercase',
                                }, children: ["\uD83C\uDF89 Cumplea\u00F1ero", cumpleaneros.length > 1 ? 's' : '', " del d\u00EDa:"] }), _jsx("span", { style: { fontSize: '0.88rem', color: 'var(--text-muted, #ccc)' }, children: "\u00A1Hoy celebramos y felicitamos a nuestro equipo!" })] }), _jsx("div", { style: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.4rem' }, children: cumpleaneros.map((p) => {
                            const anios = edad(p.fecha_nacimiento, hoy);
                            const nombreCompleto = `${p.nombre || ''} ${p.apellido || ''}`.trim() || 'Trabajador';
                            return (_jsxs("div", { style: {
                                    background: 'var(--bg-1, rgba(20, 20, 20, 0.6))',
                                    border: '1px solid rgba(255, 180, 0, 0.35)',
                                    borderRadius: '20px',
                                    padding: '0.25rem 0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    fontSize: '0.88rem',
                                }, children: [_jsx("span", { style: { fontWeight: 700, color: '#ffb300' }, children: nombreCompleto }), p.cargo && (_jsxs("span", { style: { opacity: 0.85, fontSize: '0.8rem', color: 'var(--text-muted, #aaa)' }, children: ["\u00B7 ", p.cargo] })), anios !== null && (_jsxs("span", { style: {
                                            background: 'rgba(255, 180, 0, 0.2)',
                                            color: '#ffd54f',
                                            fontWeight: 700,
                                            borderRadius: '10px',
                                            padding: '0.05rem 0.45rem',
                                            fontSize: '0.78rem',
                                            marginLeft: '0.15rem',
                                        }, children: [anios, " a\u00F1os"] }))] }, p.id));
                        }) })] })] }));
}
