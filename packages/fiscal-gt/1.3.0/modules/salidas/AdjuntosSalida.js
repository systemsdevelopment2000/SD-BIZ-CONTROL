import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { ConfirmDialog } from './../../shared/ui/Modal.js';
import { previewArchivo } from '#fiscal-producto';
import { useRealtime } from '#fiscal-producto';
import { dateTime } from './../../shared/lib/format.js';
import { MAX_ADJUNTOS_SALIDA, cuposLibres, enMegas, errorArchivoAdjunto, errorCupo, esImagenAdjunto, } from './adjuntosSalidaReglas.js';
import { adjuntosSalidasRepo } from './adjuntosSalida.repository.js';
import { comprimirImagen } from './../../shared/lib/comprimirImagen.js';
const ACEPTA = 'application/pdf,image/*';
function Icono({ contentType, nombre }) {
    return _jsx("span", { "aria-hidden": true, children: esImagenAdjunto(contentType, nombre) ? '🖼' : '📄' });
}
export function AdjuntosSalida({ modulo, refId, actor, soloLectura = false, titulo = '📎 Fotos y documentos', repo = adjuntosSalidasRepo, grande = false, regla, miniaturas = false }) {
    const [lista, setLista] = useState([]);
    const [urls, setUrls] = useState(new Map());
    const [cargando, setCargando] = useState(true);
    const [subiendo, setSubiendo] = useState(false);
    const [borrar, setBorrar] = useState(null);
    const inputRef = useRef(null);
    const reload = useCallback(async () => {
        try {
            setLista(await repo.list(modulo, refId));
        }
        catch { }
        finally {
            setCargando(false);
        }
    }, [modulo, refId, repo]);
    useEffect(() => { void reload(); }, [reload]);
    useRealtime([repo.tabla], () => { void reload(); });
    const imagenes = miniaturas ? lista.filter((a) => esImagenAdjunto(a.content_type, a.nombre)) : [];
    const clavesImagenes = imagenes.map((a) => a.path).join('|');
    useEffect(() => {
        if (!clavesImagenes) {
            setUrls(new Map());
            return;
        }
        let vivo = true;
        repo.urls(clavesImagenes.split('|'))
            .then((m) => { if (vivo)
            setUrls(m); })
            .catch(() => { });
        return () => { vivo = false; };
    }, [clavesImagenes, repo]);
    async function abrir(a) {
        try {
            previewArchivo(await repo.url(a.path), a.nombre);
        }
        catch {
            toast('No se pudo abrir el adjunto', 'error');
        }
    }
    async function onPick(archivos) {
        if (!archivos.length)
            return;
        const sinCupo = regla
            ? regla.error(lista.map((a) => ({ tipo: a.content_type ?? '', nombre: a.nombre })), archivos.map((f) => ({ tipo: f.type, nombre: f.name })))
            : errorCupo(lista.length, archivos.length);
        if (sinCupo) {
            toast(sinCupo, 'error');
            if (inputRef.current)
                inputRef.current.value = '';
            return;
        }
        setSubiendo(true);
        try {
            const optimizados = await Promise.all(archivos.map(async (f) => {
                if (esImagenAdjunto(f.type, f.name)) {
                    return await comprimirImagen(f, { maximo: 1400, calidad: 0.78 }).catch(() => f);
                }
                return f;
            }));
            const { subidos, fallos } = await repo.subir(modulo, refId, optimizados, actor);
            if (subidos)
                toast(subidos > 1 ? `${subidos} archivos cargados` : 'Archivo cargado', 'success');
            for (const f of fallos)
                toast(f, 'error');
        }
        finally {
            if (inputRef.current)
                inputRef.current.value = '';
            await reload();
            setSubiendo(false);
        }
    }
    async function confirmarBorrar() {
        const a = borrar;
        if (!a)
            return;
        try {
            await repo.eliminar(a);
            toast('Adjunto eliminado', 'success');
            setBorrar(null);
            await reload();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error');
        }
    }
    const libres = regla ? regla.libres(lista.map((a) => ({ tipo: a.content_type ?? '', nombre: a.nombre }))) : cuposLibres(lista.length);
    const max = regla?.max ?? MAX_ADJUNTOS_SALIDA;
    return (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsxs("strong", { style: { fontSize: '.9rem' }, children: [titulo, " ", _jsxs("span", { className: "badge", children: [lista.length, " de ", max] })] }), !soloLectura && (_jsxs(_Fragment, { children: [_jsx("input", { ref: inputRef, type: "file", accept: ACEPTA, multiple: true, style: { display: 'none' }, onChange: (e) => void onPick(Array.from(e.target.files ?? [])) }), _jsx("button", { type: "button", className: grande ? 'btn btn-primary btn-grande' : 'btn btn-sm btn-primary', disabled: subiendo || libres === 0, title: libres === 0 ? 'Está completo: borra uno para subir otro' : `Puedes subir ${libres} más`, onClick: () => inputRef.current?.click(), children: subiendo ? 'Subiendo…' : '📷 Agregar foto o PDF' })] }))] }), cargando ? (_jsx("div", { className: "muted", style: { fontSize: '.8rem' }, children: "Cargando\u2026" })) : !lista.length ? (_jsx("div", { className: "muted", style: { fontSize: '.8rem' }, children: soloLectura ? 'Sin fotos ni documentos.' : regla ? `Sin archivos. ${regla.ayuda} Hasta 10 MB cada uno.` : `Sin fotos ni documentos. Se admiten hasta ${MAX_ADJUNTOS_SALIDA} (imagen o PDF, hasta 10 MB cada uno).` })) : (_jsxs(_Fragment, { children: [imagenes.length > 0 && (_jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: '.5rem', margin: '.1rem 0 .65rem' }, children: imagenes.map((a) => (_jsx("button", { type: "button", onClick: () => abrir(a), title: `Ver «${a.nombre}» en grande`, style: { padding: 0, aspectRatio: '1 / 1', overflow: 'hidden', cursor: 'zoom-in', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface-2)' }, children: urls.get(a.path)
                                ? _jsx("img", { src: urls.get(a.path), alt: a.nombre, loading: "lazy", decoding: "async", style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } })
                                : _jsx("span", { className: "muted", style: { fontSize: '.72rem' }, children: "Cargando\u2026" }) }, a.id))) })), _jsx("ul", { style: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '.35rem' }, children: lista.map((a) => (_jsxs("li", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', justifyContent: 'space-between' }, children: [_jsxs("span", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', minWidth: 0 }, children: [_jsx(Icono, { contentType: a.content_type, nombre: a.nombre }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, onClick: () => abrir(a), title: "Ver", children: a.nombre }), _jsxs("small", { className: "muted", children: [a.tamano ? enMegas(a.tamano) + ' · ' : '', dateTime(a.created_at)] })] }), !soloLectura && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, onClick: () => setBorrar(a), title: "Eliminar adjunto", children: "\uD83D\uDDD1" }))] }, a.id))) })] })), borrar && (_jsx(ConfirmDialog, { title: "Eliminar adjunto", message: `¿Eliminar «${borrar.nombre}»? No se puede deshacer.`, confirmText: "Eliminar", danger: true, onConfirm: confirmarBorrar, onCancel: () => setBorrar(null) }))] }));
}
export function SelectorAdjuntos({ archivos, onChange, titulo = '📎 Fotos y documentos', grande = false, regla }) {
    const inputRef = useRef(null);
    const [optimizando, setOptimizando] = useState(false);
    const comoRegla = (fs) => fs.map((f) => ({ tipo: f.type, nombre: f.name }));
    const [previas, setPrevias] = useState(new Map());
    useEffect(() => {
        const mapa = new Map();
        archivos.forEach((f, i) => {
            if (esImagenAdjunto(f.type, f.name)) {
                mapa.set(i, URL.createObjectURL(f));
            }
        });
        setPrevias(mapa);
        return () => {
            mapa.forEach((u) => URL.revokeObjectURL(u));
        };
    }, [archivos]);
    async function elegir(nuevos) {
        if (!nuevos.length)
            return;
        const sinCupo = regla ? regla.error(comoRegla(archivos), comoRegla(nuevos)) : errorCupo(archivos.length, nuevos.length);
        if (sinCupo) {
            toast(sinCupo, 'error');
            if (inputRef.current)
                inputRef.current.value = '';
            return;
        }
        setOptimizando(true);
        try {
            const optimizados = await Promise.all(nuevos.map(async (f) => {
                if (esImagenAdjunto(f.type, f.name)) {
                    return await comprimirImagen(f, { maximo: 1400, calidad: 0.78 }).catch(() => f);
                }
                return f;
            }));
            const buenos = [];
            for (const f of optimizados) {
                const malo = errorArchivoAdjunto(f);
                if (malo)
                    toast(malo, 'error');
                else
                    buenos.push(f);
            }
            if (buenos.length)
                onChange([...archivos, ...buenos]);
        }
        finally {
            setOptimizando(false);
            if (inputRef.current)
                inputRef.current.value = '';
        }
    }
    const libres = regla ? regla.libres(comoRegla(archivos)) : cuposLibres(archivos.length);
    const max = regla?.max ?? MAX_ADJUNTOS_SALIDA;
    return (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsxs("strong", { style: { fontSize: '.9rem' }, children: [titulo, " ", _jsxs("span", { className: "badge", children: [archivos.length, " de ", max] })] }), _jsx("input", { ref: inputRef, type: "file", accept: ACEPTA, multiple: true, style: { display: 'none' }, onChange: (e) => void elegir(Array.from(e.target.files ?? [])) }), _jsx("button", { type: "button", className: grande ? 'btn btn-primary btn-grande' : 'btn btn-sm btn-ghost', disabled: libres === 0 || optimizando, title: libres === 0 ? 'Está completo' : `Puedes elegir ${libres} más`, onClick: () => inputRef.current?.click(), children: optimizando ? '⏳ Optimizando…' : grande ? '📷 Tomar foto o elegir archivo' : '＋ Agregar foto o PDF' })] }), optimizando && (_jsx("div", { className: "muted", style: { fontSize: '.8rem', marginBottom: '.4rem' }, children: "\u23F3 Preparando y optimizando imagen\u2026" })), !archivos.length ? (_jsx("div", { className: "muted", style: { fontSize: '.8rem' }, children: regla ? `Opcional. ${regla.ayuda} Se optimizan y suben al guardar.` : `Opcional. Hasta ${MAX_ADJUNTOS_SALIDA} fotos o documentos. Se optimizan automáticamente.` })) : (_jsxs(_Fragment, { children: [previas.size > 0 && (_jsx("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', margin: '.2rem 0 .5rem' }, children: archivos.map((f, i) => {
                            const url = previas.get(i);
                            if (!url)
                                return null;
                            return (_jsxs("div", { style: { position: 'relative', width: 68, height: 68, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }, children: [_jsx("img", { src: url, alt: f.name, style: { width: '100%', height: '100%', objectFit: 'cover' } }), _jsx("button", { type: "button", onClick: () => onChange(archivos.filter((_, j) => j !== i)), "aria-label": "Quitar foto", style: { position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.65)', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }, children: "\u2715" })] }, `${f.name}-${i}`));
                        }) })), _jsx("ul", { style: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '.3rem' }, children: archivos.map((f, i) => (_jsxs("li", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', justifyContent: 'space-between' }, children: [_jsxs("span", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', minWidth: 0 }, children: [_jsx(Icono, { contentType: f.type, nombre: f.name }), _jsx("span", { style: { maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: f.name, children: f.name }), _jsx("small", { className: "muted", children: enMegas(f.size) })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, onClick: () => onChange(archivos.filter((_, j) => j !== i)), title: "Quitar", children: "\uD83D\uDDD1" })] }, `${f.name}-${i}`))) })] }))] }));
}
