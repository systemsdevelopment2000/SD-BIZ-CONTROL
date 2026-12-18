import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { identidadEmpresa } from '#fiscal-producto';
import { fotoPersonalDataUrl } from './personal.repository.js';
import { recorteDeEncuadre } from './encuadreFoto.js';
import { htmlDirectorioImpresion, personasDirectorio } from './directorioFotos.js';
const FOTO_W = 300;
const FOTO_H = 360;
const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function cargarImagen(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}
async function fotoRecortada(p) {
    if (!p.foto_path)
        return null;
    try {
        const img = await cargarImagen(await fotoPersonalDataUrl(p.foto_path));
        const canvas = document.createElement('canvas');
        canvas.width = FOTO_W;
        canvas.height = FOTO_H;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return null;
        const { sx, sy, sw, sh } = recorteDeEncuadre(img.width, img.height, FOTO_W, FOTO_H, p.foto_encuadre);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, FOTO_W, FOTO_H);
        return canvas.toDataURL('image/jpeg', 0.85);
    }
    catch {
        return null;
    }
}
function imprimirHtml(html) {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    const quitar = () => setTimeout(() => iframe.remove(), 1000);
    iframe.onload = () => {
        const w = iframe.contentWindow;
        if (!w) {
            iframe.remove();
            return;
        }
        const imgs = Array.from(w.document.images);
        void Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; }))))
            .then(() => { w.focus(); w.print(); quitar(); });
    };
    iframe.srcdoc = html;
}
export function DirectorioFotosModal({ personas, empresa, filtro, onClose }) {
    const base = useMemo(() => personasDirectorio(personas), [personas]);
    const [fotos, setFotos] = useState({});
    const [hechas, setHechas] = useState(0);
    const [busca, setBusca] = useState('');
    const conFoto = useMemo(() => personas.filter((p) => p.foto_path).length, [personas]);
    useEffect(() => {
        let vivo = true;
        void (async () => {
            const porId = new Map(personas.map((p) => [p.id, p]));
            let n = 0;
            for (const b of base) {
                const p = porId.get(b.id);
                const foto = p ? await fotoRecortada(p) : null;
                if (!vivo)
                    return;
                n += 1;
                setFotos((x) => ({ ...x, [b.id]: foto }));
                setHechas(n);
            }
        })();
        return () => { vivo = false; };
    }, [base, personas]);
    const cargando = hechas < base.length;
    const lista = useMemo(() => {
        const t = normal(busca.trim());
        return base
            .filter((b) => !t || normal(`${b.nombre} ${b.cargo} ${b.departamento ?? ''} ${b.ficha ?? ''} ${b.cedula ?? ''}`).includes(t))
            .map((b) => ({ ...b, foto: fotos[b.id] ?? null }));
    }, [base, fotos, busca]);
    function imprimir() {
        const e = identidadEmpresa(empresa);
        const logo = /^https?:/i.test(e.logoPantalla) ? e.logoPantalla : `${window.location.origin}/${encodeURI(e.logoPantalla)}`;
        const fecha = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', dateStyle: 'long', timeStyle: 'short' }).format(new Date());
        const filtroTxt = [filtro, busca.trim() ? `búsqueda «${busca.trim()}»` : null].filter(Boolean).join(' · ');
        try {
            imprimirHtml(htmlDirectorioImpresion(lista, { empresa: e.nombre, rif: e.rif, logoUrl: logo, filtro: filtroTxt || null, fecha }));
        }
        catch {
            toast('No se pudo preparar la impresión', 'error');
        }
    }
    return (_jsxs(Modal, { title: "\uD83D\uDCF8 Directorio de fotos", size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), _jsx("button", { className: "btn btn-primary", onClick: imprimir, disabled: cargando || !lista.length, title: cargando ? 'Esperando a que carguen las fotos' : 'Imprime una persona debajo de la otra', children: cargando ? `Cargando fotos… ${hechas}/${base.length}` : '🖨 Imprimir' })] }), children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '.75rem' }, children: [_jsx("input", { id: "dir-fotos-busca", className: "input", style: { flex: '1 1 220px', maxWidth: 320 }, value: busca, onChange: (e) => setBusca(e.target.value), placeholder: "\uD83D\uDD0D Buscar por nombre, cargo, ficha\u2026", "aria-label": "Buscar en el directorio" }), _jsxs("span", { className: "chip", children: [lista.length, " de ", base.length, " \u00B7 ", conFoto, " con foto"] }), filtro && _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: ["Filtro de la lista: ", filtro] })] }), !lista.length ? (_jsx("p", { className: "muted", style: { textAlign: 'center', margin: '1rem 0' }, children: "Nadie coincide con la b\u00FAsqueda." })) : (_jsx("div", { className: "dir-fotos", children: lista.map((p) => (_jsxs("figure", { className: "dir-fotos-item", children: [p.foto
                            ? _jsx("img", { src: p.foto, alt: `Foto de ${p.nombre}`, className: "dir-fotos-img" })
                            : _jsx("div", { className: "dir-fotos-img dir-fotos-sin", children: p.id in fotos ? 'Sin foto' : 'Cargando…' }), _jsxs("figcaption", { children: [_jsx("strong", { children: p.nombre }), _jsx("span", { children: p.cargo }), p.departamento && _jsx("span", { className: "muted", children: p.departamento })] })] }, p.id))) }))] }));
}
