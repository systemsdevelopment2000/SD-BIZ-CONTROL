import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { toast } from './Toast.js';
import { enlaceWhatsappInteligente } from './../../../../../src/services/gtAdapter.js';
function descargarFotos(fotos) {
    fotos.forEach((f, i) => {
        const url = URL.createObjectURL(f);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name || `foto-${i + 1}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
}
const SIN_FOTOS = [];
export function CompartirWhatsapp({ texto, fotos = SIN_FOTOS, onAccion, }) {
    const [copiado, setCopiado] = useState(false);
    const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    const puedeConFotos = useMemo(() => {
        if (!puedeCompartir || !fotos.length || typeof navigator.canShare !== 'function')
            return false;
        try {
            return navigator.canShare({ files: fotos });
        }
        catch {
            return false;
        }
    }, [puedeCompartir, fotos]);
    const previas = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
    useEffect(() => () => { previas.forEach((u) => URL.revokeObjectURL(u)); }, [previas]);
    async function compartir(e) {
        onAccion?.();
        if (fotos.length && !puedeConFotos) {
            descargarFotos(fotos);
            toast(`Se descargaron ${fotos.length === 1 ? 'la foto' : `las ${fotos.length} fotos`}: arrástralas al chat de WhatsApp.`, 'info');
            return;
        }
        if (!puedeCompartir)
            return;
        e.preventDefault();
        try {
            await navigator.share(puedeConFotos ? { text: texto, files: fotos } : { text: texto });
        }
        catch (err) {
            if (err?.name === 'AbortError')
                return;
            window.open(enlaceWhatsappInteligente(texto), '_blank', 'noopener,noreferrer');
            if (fotos.length)
                descargarFotos(fotos);
        }
    }
    async function copiar() {
        let copiadoOk = false;
        try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(texto);
                copiadoOk = true;
            }
        }
        catch {
        }
        if (!copiadoOk) {
            try {
                const ta = document.createElement('textarea');
                ta.value = texto;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                copiadoOk = document.execCommand('copy');
                ta.remove();
            }
            catch {
                copiadoOk = false;
            }
        }
        if (copiadoOk) {
            setCopiado(true);
            onAccion?.();
            toast('Mensaje copiado al portapapeles', 'success');
            setTimeout(() => setCopiado(false), 2500);
        }
        else {
            toast('No se pudo copiar automáticamente. Mantén presionado el texto para copiarlo.', 'error');
        }
    }
    return (_jsxs("div", { className: "surt-compartir", children: [_jsx("div", { className: "surt-compartir-txt", children: texto }), !!fotos.length && (_jsx("div", { className: "rep-fotos", style: { marginBottom: '.5rem' }, children: fotos.map((f, i) => (_jsx("div", { className: "rep-foto", children: _jsx("img", { src: previas[i], alt: f.name }) }, `${f.name}-${i}`))) })), _jsxs("div", { className: "surt-compartir-btns", children: [_jsx("a", { className: "btn btn-wsp btn-grande", href: enlaceWhatsappInteligente(texto), target: "_blank", rel: "noopener noreferrer", onClick: (e) => void compartir(e), children: fotos.length ? `📲 Enviar por WhatsApp con ${fotos.length === 1 ? 'la foto' : `${fotos.length} fotos`}` : '📲 Enviar por WhatsApp' }), _jsx("button", { type: "button", className: "btn btn-ghost btn-grande", onClick: () => void copiar(), title: "Copiar texto al portapapeles (puedes volver a copiar cuantas veces lo requieras)", children: copiado ? '✅ ¡Copiado!' : '📋 Copiar' })] }), fotos.length > 0 && !puedeConFotos ? (_jsx("small", { className: "muted", style: { display: 'block', marginTop: '.45rem' }, children: "Este navegador no le pasa fotos a WhatsApp: se abre el chat con el mensaje y las fotos se descargan para que las arrastres al chat." })) : puedeCompartir && (_jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.45rem' }, children: ["Se abre el men\u00FA de compartir: elige WhatsApp y el chat. As\u00ED el mensaje llega con los emojis y los renglones enteros", fotos.length ? ', y las fotos van junto con el texto' : '', "."] }))] }));
}
