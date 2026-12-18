import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { date } from './../../shared/lib/format.js';
import { previewArchivo } from '#fiscal-producto';
import { ACEPTA_ADJUNTO, borrarAdjunto, errorArchivoAdjunto, listAdjuntos, subirAdjunto, urlAdjunto, } from './minutaAdjuntos.repository.js';
import { generarMinutaPdf } from './minutaPdf.js';
import { borrarMinuta } from './minutas.repository.js';
import { dimensionesVisor, escalaSiguiente, esImagenAdjunto, giroSiguiente, repartirTanda, } from './minutaVisor.js';
const msg = (e, def) => (e instanceof Error ? e.message : def);
const peso = (b) => b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
function Seccion({ titulo, children }) {
    return (_jsxs("section", { style: { marginBottom: '1rem' }, children: [_jsx("h4", { style: { margin: '0 0 .4rem' }, children: titulo }), children] }));
}
const Vacio = () => _jsx("p", { className: "muted", style: { margin: 0, fontSize: '.85rem' }, children: "\u2014" });
const Texto = ({ valor }) => valor?.trim()
    ? _jsx("p", { style: { margin: 0, whiteSpace: 'pre-wrap' }, children: valor })
    : _jsx(Vacio, {});
const Lista = ({ items }) => {
    const con = items.filter((s) => s.trim());
    return con.length === 0
        ? _jsx(Vacio, {})
        : _jsx("ol", { style: { margin: 0, paddingLeft: '1.3rem' }, children: con.map((s, i) => _jsx("li", { children: s }, i)) });
};
const pct = (n) => (n === null || n === undefined ? '—' : `${n} %`);
function VisorImagen({ url, nombre, onClose }) {
    const [escala, setEscala] = useState(1);
    const [giro, setGiro] = useState(0);
    const [medida, setMedida] = useState(null);
    const contenedor = useRef(null);
    const dim = medida ? dimensionesVisor(giro, escala, medida.base, medida.nw, medida.nh) : null;
    return (_jsx(Modal, { title: nombre, size: "xl", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", title: "Alejar", "aria-label": "Alejar", onClick: () => setEscala((e) => escalaSiguiente(e, -1)), children: "\u2212" }), _jsxs("span", { className: "muted", style: { minWidth: '3.5rem', textAlign: 'center' }, children: [Math.round(escala * 100), " %"] }), _jsx("button", { type: "button", className: "btn btn-ghost", title: "Acercar", "aria-label": "Acercar", onClick: () => setEscala((e) => escalaSiguiente(e, 1)), children: "+" }), _jsx("button", { type: "button", className: "btn btn-ghost", title: "Rotar", "aria-label": "Rotar", onClick: () => setGiro(giroSiguiente), children: "\u27F3" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => { setEscala(1); setGiro(0); }, children: "Restablecer" })] }), children: _jsx("div", { ref: contenedor, style: { overflow: 'auto', maxHeight: '70vh', padding: '1rem' }, children: _jsx("div", { style: dim ? { position: 'relative', width: dim.caja.w, height: dim.caja.h, margin: '0 auto' } : undefined, children: _jsx("img", { src: url, alt: nombre, onLoad: (e) => {
                        const im = e.currentTarget;
                        const ancho = (contenedor.current?.clientWidth ?? im.naturalWidth) - 32;
                        setMedida({ nw: im.naturalWidth, nh: im.naturalHeight, base: Math.max(1, ancho) });
                    }, style: dim
                        ? {
                            position: 'absolute', left: '50%', top: '50%', width: dim.img.w, height: dim.img.h,
                            maxWidth: 'none', transform: `translate(-50%, -50%) rotate(${giro}deg)`, transition: 'transform .15s',
                        }
                        : { maxWidth: '100%' } }) }) }) }));
}
export function MinutaDetalleModal({ minuta, canWrite, actor, onClose, onEditar, onBorrada, }) {
    const [adjuntos, setAdjuntos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [miniaturas, setMiniaturas] = useState({});
    const [subiendo, setSubiendo] = useState(false);
    const [visor, setVisor] = useState(null);
    const [porQuitar, setPorQuitar] = useState(null);
    const [confirmaBorrar, setConfirmaBorrar] = useState(false);
    const [imprimiendo, setImprimiendo] = useState(false);
    const [borrando, setBorrando] = useState(false);
    const [arrastrando, setArrastrando] = useState(false);
    const input = useRef(null);
    const recargar = useCallback(async () => {
        try {
            const lista = await listAdjuntos(minuta.id);
            setAdjuntos(lista);
            const pares = await Promise.all(lista.filter((a) => esImagenAdjunto(a.tipo)).map(async (a) => {
                try {
                    return [a.id, await urlAdjunto(a.path)];
                }
                catch {
                    return null;
                }
            }));
            setMiniaturas(Object.fromEntries(pares.filter((p) => p !== null)));
        }
        catch (e) {
            toast(msg(e, 'No se pudieron cargar los adjuntos'), 'error');
        }
        finally {
            setCargando(false);
        }
    }, [minuta.id]);
    useEffect(() => { void recargar(); }, [recargar]);
    async function subirVarios(files) {
        const { validos, rechazados } = repartirTanda(Array.from(files), errorArchivoAdjunto);
        for (const r of rechazados)
            toast(`${r.nombre}: ${r.motivo}`, 'error');
        if (validos.length === 0)
            return;
        setSubiendo(true);
        try {
            for (const f of validos) {
                try {
                    await subirAdjunto(minuta.id, f, actor);
                }
                catch (e) {
                    toast(`${f.name}: ${msg(e, 'no se pudo subir')}`, 'error');
                }
            }
            await recargar();
        }
        finally {
            setSubiendo(false);
        }
    }
    async function abrir(a) {
        try {
            const url = await urlAdjunto(a.path);
            if (esImagenAdjunto(a.tipo))
                setVisor({ url, nombre: a.nombre });
            else
                previewArchivo(url, a.nombre);
        }
        catch (e) {
            toast(msg(e, 'No se pudo abrir el archivo'), 'error');
        }
    }
    async function quitarAdjunto(a) {
        setPorQuitar(null);
        try {
            await borrarAdjunto(a);
            await recargar();
        }
        catch (e) {
            toast(msg(e, 'No se pudo borrar el adjunto'), 'error');
        }
    }
    async function adjuntosParaPdf() {
        if (!minuta.anexar_adjuntos_pdf)
            return [];
        const out = [];
        let fallidas = 0;
        for (const a of adjuntos) {
            if (!esImagenAdjunto(a.tipo)) {
                out.push({ nombre: a.nombre, tipo: a.tipo });
                continue;
            }
            try {
                const url = await urlAdjunto(a.path);
                const res = await fetch(url);
                if (!res.ok)
                    throw new Error(`HTTP ${res.status}`);
                const blob = await res.blob();
                const dataUrl = await new Promise((resolve, rej) => {
                    const fr = new FileReader();
                    fr.onload = () => resolve(String(fr.result));
                    fr.onerror = () => rej(fr.error);
                    fr.readAsDataURL(blob);
                });
                out.push({ nombre: a.nombre, dataUrl, tipo: a.tipo });
            }
            catch {
                fallidas += 1;
            }
        }
        if (fallidas > 0) {
            toast(`${fallidas === 1 ? 'Una imagen no se pudo anexar' : `${fallidas} imágenes no se pudieron anexar`} al PDF y quedó fuera.`, 'error');
        }
        return out;
    }
    function alSoltar(e) {
        e.preventDefault();
        setArrastrando(false);
        if (!canWrite || subiendo)
            return;
        if (e.dataTransfer.files.length > 0)
            void subirVarios(e.dataTransfer.files);
    }
    async function imprimir() {
        setImprimiendo(true);
        try {
            await generarMinutaPdf(minuta, { adjuntos: await adjuntosParaPdf() });
        }
        catch (e) {
            toast(msg(e, 'No se pudo generar el PDF'), 'error');
        }
        finally {
            setImprimiendo(false);
        }
    }
    async function borrar() {
        setConfirmaBorrar(false);
        setBorrando(true);
        try {
            await borrarMinuta(minuta.id);
            toast('Minuta borrada', 'success');
            onBorrada();
        }
        catch (e) {
            toast(msg(e, 'No se pudo borrar la minuta'), 'error');
            setBorrando(false);
        }
    }
    const participantes = minuta.participantes ?? [];
    const acuerdos = minuta.acuerdos ?? [];
    const avances = minuta.avances ?? [];
    return (_jsxs(_Fragment, { children: [_jsxs(Modal, { title: `Minuta ${minuta.numero}`, size: "xl", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", disabled: imprimiendo, onClick: () => void imprimir(), children: imprimiendo ? 'Generando…' : '🖨 Imprimir esta minuta' }), canWrite && (_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onEditar, children: "\u270E Editar" })), canWrite && (_jsx("button", { type: "button", className: "btn btn-ghost", style: { color: 'var(--danger)' }, disabled: borrando, onClick: () => setConfirmaBorrar(true), children: "\uD83D\uDDD1 Borrar" }))] }), children: [_jsxs(Seccion, { titulo: "Datos de la reuni\u00F3n", children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '.5rem' }, children: [_jsxs("div", { children: [_jsx("small", { className: "muted", children: "Fecha" }), _jsx("div", { children: date(minuta.fecha) })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", children: "Hora de inicio" }), _jsx("div", { children: minuta.hora_inicio || '—' })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", children: "Lugar" }), _jsx("div", { children: minuta.lugar || '—' })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", children: "Estado" }), _jsx("div", { children: minuta.estado === 'finalizada' ? 'Finalizada' : 'Borrador' })] })] }), _jsxs("div", { style: { marginTop: '.5rem' }, children: [_jsx("small", { className: "muted", children: "Objetivo" }), _jsx(Texto, { valor: minuta.objetivo })] })] }), _jsx(Seccion, { titulo: "Orden del d\u00EDa", children: _jsx(Lista, { items: minuta.orden_dia ?? [] }) }), _jsx(Seccion, { titulo: "Participantes", children: participantes.length === 0 ? _jsx(Vacio, {}) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nombre" }), _jsx("th", { children: "Cargo" })] }) }), _jsx("tbody", { children: participantes.map((p, i) => (_jsxs("tr", { children: [_jsx("td", { children: p.nombre || '—' }), _jsx("td", { children: p.cargo || '—' })] }, i))) })] }) })) }), _jsx(Seccion, { titulo: "Acuerdos y compromisos", children: acuerdos.length === 0 ? _jsx(Vacio, {}) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Responsable" }), _jsx("th", { children: "Actividad" }), _jsx("th", { children: "Fecha de compromiso" })] }) }), _jsx("tbody", { children: acuerdos.map((a, i) => (_jsxs("tr", { children: [_jsx("td", { children: a.responsable || '—' }), _jsx("td", { style: { whiteSpace: 'pre-wrap' }, children: a.actividad || '—' }), _jsx("td", { children: date(a.fecha_compromiso) })] }, i))) })] }) })) }), _jsx(Seccion, { titulo: "Otros asuntos", children: _jsx(Texto, { valor: minuta.otros_asuntos }) }), _jsxs(Seccion, { titulo: "Pr\u00F3xima reuni\u00F3n", children: [_jsxs("div", { style: { marginBottom: '.4rem' }, children: [_jsx("small", { className: "muted", children: "Fecha" }), " ", _jsx("strong", { children: date(minuta.proxima_fecha) })] }), _jsx("small", { className: "muted", children: "Puntos a tratar" }), _jsx(Lista, { items: minuta.proximos_puntos ?? [] })] }), _jsx(Seccion, { titulo: "Seguimiento de avances", children: avances.length === 0 ? _jsx(Vacio, {}) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Actividad" }), _jsx("th", { children: "Responsable" }), _jsx("th", { children: "Fecha programada" }), _jsx("th", { children: "Fecha de revisi\u00F3n" }), _jsx("th", { children: "% inicial" }), _jsx("th", { children: "Revisi\u00F3n final" }), _jsx("th", { children: "% avance" })] }) }), _jsx("tbody", { children: avances.map((a, i) => (_jsxs("tr", { children: [_jsx("td", { style: { whiteSpace: 'pre-wrap' }, children: a.actividad || '—' }), _jsx("td", { children: a.responsable || '—' }), _jsx("td", { children: date(a.fecha_programada) }), _jsx("td", { children: date(a.revision_fecha) }), _jsx("td", { children: pct(a.pct_inicial) }), _jsx("td", { style: { whiteSpace: 'pre-wrap' }, children: a.revision_final || '—' }), _jsx("td", { children: pct(a.pct_avance) })] }, i))) })] }) })) }), _jsx(Seccion, { titulo: "Observaciones", children: _jsx(Texto, { valor: minuta.observaciones }) }), _jsx(Seccion, { titulo: "Adjuntos", children: _jsxs("div", { onDragOver: (e) => { if (canWrite) {
                                e.preventDefault();
                                setArrastrando(true);
                            } }, onDragLeave: () => setArrastrando(false), onDrop: alSoltar, style: {
                                border: `2px dashed ${arrastrando ? 'var(--primary, #2563eb)' : 'transparent'}`,
                                borderRadius: 8, padding: '.4rem',
                                background: arrastrando ? 'rgba(37,99,235,.06)' : undefined,
                            }, children: [canWrite && (_jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: '0 0 .4rem' }, children: "Arrastr\u00E1 archivos ac\u00E1 o us\u00E1 el bot\u00F3n para elegirlos." })), canWrite && (_jsxs("div", { style: { marginBottom: '.5rem' }, children: [_jsx("input", { ref: input, type: "file", accept: ACEPTA_ADJUNTO, multiple: true, style: { display: 'none' }, onChange: (e) => {
                                                const files = e.target.files;
                                                if (files && files.length > 0)
                                                    void subirVarios(files);
                                                e.target.value = '';
                                            } }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: subiendo, onClick: () => input.current?.click(), children: subiendo ? 'Subiendo…' : '📎 Añadir adjuntos' })] })), cargando && _jsx("p", { className: "muted", style: { fontSize: '.85rem' }, children: "Cargando adjuntos\u2026" }), !cargando && adjuntos.length === 0 && (_jsx("p", { className: "muted", style: { fontSize: '.85rem', margin: 0 }, children: "Esta minuta no tiene adjuntos." })), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '.6rem' }, children: adjuntos.map((a) => {
                                        const thumb = miniaturas[a.id];
                                        return (_jsxs("div", { className: "tira", style: { padding: '.5rem' }, children: [_jsx("button", { type: "button", onClick: () => void abrir(a), title: "Abrir", style: {
                                                        all: 'unset', cursor: 'pointer', display: 'grid', placeItems: 'center',
                                                        width: '100%', height: '100px', overflow: 'hidden',
                                                    }, children: thumb
                                                        ? _jsx("img", { src: thumb, alt: a.nombre, loading: "lazy", style: { maxWidth: '100%', maxHeight: '100px', objectFit: 'contain' }, onError: () => setMiniaturas((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== a.id))) })
                                                        : _jsx("span", { style: { fontSize: '2.2rem' }, children: esImagenAdjunto(a.tipo) ? '🖼' : '📄' }) }), _jsx("div", { style: { fontSize: '.75rem', wordBreak: 'break-word', marginTop: '.3rem' }, children: a.nombre }), _jsx("div", { className: "muted", style: { fontSize: '.7rem' }, children: peso(a.bytes) }), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Quitar adjunto", "aria-label": "Quitar adjunto", onClick: () => setPorQuitar(a), children: "\uD83D\uDDD1" }))] }, a.id));
                                    }) }), minuta.anexar_adjuntos_pdf && (_jsx("small", { className: "muted", style: { display: 'block', marginTop: '.4rem' }, children: "Las im\u00E1genes se anexan al PDF al imprimir y los PDF se listan por nombre." }))] }) })] }), visor && _jsx(VisorImagen, { url: visor.url, nombre: visor.nombre, onClose: () => setVisor(null) }), porQuitar && (_jsx(ConfirmDialog, { title: "Quitar adjunto", danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: ["El archivo ", _jsx("strong", { children: porQuitar.nombre }), " se borra del servidor y no se puede recuperar."] }), onConfirm: () => { void quitarAdjunto(porQuitar); }, onCancel: () => setPorQuitar(null) })), confirmaBorrar && (_jsx(ConfirmDialog, { title: "Borrar minuta", danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: ["Vas a borrar la minuta ", _jsx("strong", { children: minuta.numero }), ". Se borra tambi\u00E9n con todos sus adjuntos y no se puede recuperar."] }), onConfirm: () => { void borrar(); }, onCancel: () => setConfirmaBorrar(false) }))] }));
}
