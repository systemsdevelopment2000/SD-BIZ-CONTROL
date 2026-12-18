import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { ENCUADRE_NEUTRO, ZOOM_MAX, ZOOM_MIN, moverFoco, normalizarEncuadre, recorteDeEncuadre, } from './encuadreFoto.js';
const VISTA_W = 260;
const VISTA_H = 312;
export function AjustarFoto({ fotoDataUrl, encuadreInicial, guardando, onGuardar, onCerrar, vistaW = VISTA_W, vistaH = VISTA_H, destino = 'el carnet' }) {
    const [encuadre, setEncuadre] = useState(normalizarEncuadre(encuadreInicial));
    const [medidas, setMedidas] = useState(null);
    const lienzo = useRef(null);
    const img = useRef(null);
    const arrastre = useRef(null);
    useEffect(() => {
        let vigente = true;
        const im = new Image();
        im.onload = () => {
            if (!vigente)
                return;
            img.current = im;
            setMedidas({ w: im.width, h: im.height });
        };
        im.src = fotoDataUrl;
        return () => { vigente = false; };
    }, [fotoDataUrl]);
    useEffect(() => {
        const cv = lienzo.current;
        const im = img.current;
        if (!cv || !im || !medidas)
            return;
        const ctx = cv.getContext('2d');
        if (!ctx)
            return;
        ctx.clearRect(0, 0, vistaW, vistaH);
        const { sx, sy, sw, sh } = recorteDeEncuadre(medidas.w, medidas.h, vistaW, vistaH, encuadre);
        if (sw > 0 && sh > 0)
            ctx.drawImage(im, sx, sy, sw, sh, 0, 0, vistaW, vistaH);
    }, [encuadre, medidas, vistaW, vistaH]);
    function alBajar(e) {
        e.currentTarget.setPointerCapture(e.pointerId);
        arrastre.current = { x: e.clientX, y: e.clientY };
    }
    function alMover(e) {
        if (!arrastre.current || !medidas)
            return;
        const dx = e.clientX - arrastre.current.x;
        const dy = e.clientY - arrastre.current.y;
        arrastre.current = { x: e.clientX, y: e.clientY };
        const escala = vistaW / (e.currentTarget.getBoundingClientRect().width || vistaW);
        setEncuadre((prev) => moverFoco(prev, dx * escala, dy * escala, medidas.w, medidas.h, vistaW, vistaH));
    }
    function alSoltar(e) {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        arrastre.current = null;
    }
    const estiloLienzo = {
        width: vistaW, maxWidth: '100%', height: 'auto', aspectRatio: `${vistaW} / ${vistaH}`,
        borderRadius: 12, border: '2px solid var(--primary)',
        cursor: arrastre.current ? 'grabbing' : 'grab',
        touchAction: 'none',
        display: 'block', margin: '0 auto',
    };
    return (_jsxs(Modal, { title: "Ajustar la foto", onClose: onCerrar, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onCerrar, children: "Cancelar" }), _jsx("button", { className: "btn btn-ghost", disabled: guardando, onClick: () => setEncuadre(ENCUADRE_NEUTRO), children: "\u21BA Centrar" }), _jsx("button", { className: "btn btn-primary", disabled: guardando || !medidas, onClick: () => onGuardar(encuadre), children: guardando ? 'Guardando…' : 'Guardar encuadre' })] }), children: [_jsxs("p", { className: "muted", style: { fontSize: '.8rem', marginTop: 0 }, children: [_jsx("strong", { children: "Arrastr\u00E1 la foto" }), " para elegir qu\u00E9 queda en el centro y usa la barra para acercar. Lo que ves aqu\u00ED es ", _jsx("strong", { children: "exactamente" }), " lo que va a salir en ", destino, "."] }), _jsx("canvas", { ref: lienzo, width: vistaW, height: vistaH, style: estiloLienzo, onPointerDown: alBajar, onPointerMove: alMover, onPointerUp: alSoltar, onPointerCancel: alSoltar }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', marginTop: '.8rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.78rem' }, children: "Alejar" }), _jsx("input", { type: "range", min: ZOOM_MIN, max: ZOOM_MAX, step: 0.05, value: encuadre.zoom, style: { flex: 1 }, onChange: (e) => setEncuadre((prev) => normalizarEncuadre({ ...prev, zoom: Number(e.target.value) })) }), _jsx("span", { className: "muted", style: { fontSize: '.78rem' }, children: "Acercar" }), _jsxs("span", { style: { fontVariantNumeric: 'tabular-nums', minWidth: 46, textAlign: 'right' }, children: [encuadre.zoom.toFixed(2), "\u00D7"] })] }), !medidas && _jsx("p", { className: "muted", style: { fontSize: '.8rem' }, children: "Cargando la foto\u2026" })] }));
}
