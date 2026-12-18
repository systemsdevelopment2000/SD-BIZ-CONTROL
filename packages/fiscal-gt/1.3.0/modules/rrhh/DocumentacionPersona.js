import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { date } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { previewArchivo } from '#fiscal-producto';
import { ACEPTA_DOCUMENTO, TIPOS_DOCUMENTO, borrarDocumentoPersonal, errorArchivoDocumento, errorNombreDocumento, listDocumentosPersonal, nombreSugerido, renombrarDocumentoPersonal, subirDocumentoPersonal, urlDocumentoPersonal, } from './documentos.repository.js';
const peso = (b) => {
    const n = Number(b) || 0;
    if (!n)
        return '';
    return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};
const labelDocumento = (tipo) => TIPOS_DOCUMENTO.find((t) => t.tipo === tipo)?.label ?? tipo;
const esImagen = (doc) => (doc.mime ?? '').startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(doc.nombre ?? '');
async function verDocumento(doc) {
    const url = await urlDocumentoPersonal(doc.path);
    previewArchivo(url, doc.nombre);
}
export function DocumentacionPersona({ personalId, canWrite, pendientes, onPendiente, onCambio, compacto, esChofer, }) {
    const [docs, setDocs] = useState([]);
    const [cargando, setCargando] = useState(!!personalId);
    const [ocupado, setOcupado] = useState(null);
    const [nuevoArchivo, setNuevoArchivo] = useState(null);
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [renombrando, setRenombrando] = useState(null);
    const [nombreEdit, setNombreEdit] = useState('');
    const [error, setError] = useState(null);
    const [porQuitar, setPorQuitar] = useState(null);
    const [miniatura, setMiniatura] = useState(null);
    const inputs = useRef({});
    const inputNuevo = useRef(null);
    const recargar = useCallback(async () => {
        if (!personalId) {
            setDocs([]);
            setCargando(false);
            return;
        }
        try {
            setDocs(await listDocumentosPersonal(personalId));
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar la documentación');
        }
        finally {
            setCargando(false);
        }
    }, [personalId]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal_documentos'], () => { void recargar(); });
    useEffect(() => {
        if (!porQuitar || !esImagen(porQuitar)) {
            setMiniatura(null);
            return;
        }
        let vigente = true;
        setMiniatura(null);
        urlDocumentoPersonal(porQuitar.path)
            .then((url) => { if (vigente)
            setMiniatura(url); })
            .catch(() => { if (vigente)
            setMiniatura(null); });
        return () => { vigente = false; };
    }, [porQuitar]);
    async function elegir(tipo, file) {
        setError(null);
        const problema = errorArchivoDocumento(file);
        if (problema) {
            setError(problema);
            return;
        }
        if (!personalId) {
            onPendiente?.(tipo, file);
            return;
        }
        setOcupado(tipo);
        try {
            await subirDocumentoPersonal(personalId, tipo, file, docs.find((d) => d.tipo === tipo) ?? null);
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar el documento');
        }
        finally {
            setOcupado(null);
        }
    }
    function pedirQuitar(tipo) {
        setError(null);
        const doc = docs.find((d) => d.tipo === tipo);
        if (!doc) {
            onPendiente?.(tipo, null);
            return;
        }
        setPorQuitar(doc);
    }
    async function quitar(doc) {
        setPorQuitar(null);
        setError(null);
        setOcupado(doc.tipo === 'otro' ? doc.id : doc.tipo);
        try {
            await borrarDocumentoPersonal(doc);
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo quitar el documento');
        }
        finally {
            setOcupado(null);
        }
    }
    function elegirNuevo(file) {
        setError(null);
        const problema = errorArchivoDocumento(file);
        if (problema) {
            setError(problema);
            return;
        }
        setNuevoArchivo(file);
        setNuevoNombre(nombreSugerido(file.name));
    }
    async function guardarNuevo() {
        if (!nuevoArchivo || !personalId)
            return;
        const malNombre = errorNombreDocumento(nuevoNombre);
        if (malNombre) {
            setError(malNombre);
            return;
        }
        setOcupado('nuevo');
        try {
            await subirDocumentoPersonal(personalId, 'otro', nuevoArchivo, null, nuevoNombre);
            setNuevoArchivo(null);
            setNuevoNombre('');
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar el documento');
        }
        finally {
            setOcupado(null);
        }
    }
    async function guardarNombre() {
        if (!renombrando)
            return;
        const malNombre = errorNombreDocumento(nombreEdit);
        if (malNombre) {
            setError(malNombre);
            return;
        }
        const doc = renombrando;
        setOcupado(doc.tipo === 'otro' ? doc.id : doc.tipo);
        try {
            await renombrarDocumentoPersonal(doc, nombreEdit);
            setRenombrando(null);
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cambiar el nombre');
        }
        finally {
            setOcupado(null);
        }
    }
    function pedirRenombrar(doc) {
        setError(null);
        setRenombrando(doc);
        setNombreEdit(doc.nombre ?? '');
    }
    async function ver(doc) {
        try {
            await verDocumento(doc);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir el documento', 'error');
        }
    }
    const otros = docs.filter((d) => d.tipo === 'otro');
    const fotoPorQuitar = !porQuitar
        ? undefined
        : miniatura
            ? _jsx("img", { className: "confirm-preview-foto", src: miniatura, alt: porQuitar.nombre, onError: () => setMiniatura(null) })
            : esImagen(porQuitar)
                ? undefined
                : _jsx("div", { className: "confirm-preview-foto", style: { display: 'grid', placeItems: 'center', fontSize: '2rem' }, children: "\uD83D\uDCC4" });
    return (_jsxs("div", { children: [error && (_jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] })), esChofer && (_jsxs("div", { className: "aviso info sm", style: { marginBottom: '.5rem', fontSize: '.8rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDE9B" }), _jsxs("div", { children: [_jsx("strong", { children: "Ficha de conductor / chofer:" }), " la ", _jsx("strong", { children: "licencia de conducir" }), ", el ", _jsx("strong", { children: "certificado m\u00E9dico" }), " y el ", _jsx("strong", { children: "seguro" }), " que cargues ac\u00E1 se ven tambi\u00E9n en Choferes / Conductores, en su expediente."] })] })), cargando && _jsx("p", { className: "muted", style: { fontSize: '.85rem' }, children: "Cargando documentaci\u00F3n\u2026" }), _jsx("div", { style: {
                    display: 'grid',
                    gridTemplateColumns: compacto ? 'repeat(auto-fit, minmax(210px, 1fr))' : 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '.5rem',
                }, children: TIPOS_DOCUMENTO.map(({ tipo, label, icono, ayuda }) => {
                    const doc = docs.find((d) => d.tipo === tipo) ?? null;
                    const pend = pendientes?.[tipo] ?? null;
                    const hay = !!doc || !!pend;
                    const trabajando = ocupado === tipo;
                    return (_jsxs("div", { className: "tira", style: { padding: '.6rem .7rem .65rem .95rem' }, children: [_jsxs("div", { className: "tira-titulo", style: { display: 'flex', justifyContent: 'space-between', gap: '.4rem' }, children: [_jsxs("span", { children: [icono, " ", label] }), _jsx("span", { style: { color: hay ? 'var(--success)' : 'var(--text-dim)' }, children: hay ? '✓ cargado' : 'falta' })] }), _jsx("div", { style: { fontSize: '.78rem', margin: '.25rem 0 .4rem', wordBreak: 'break-word' }, children: doc
                                    ? _jsxs(_Fragment, { children: [doc.nombre, doc.tamano ? _jsxs("span", { className: "muted", children: [" \u00B7 ", peso(doc.tamano)] }) : null] })
                                    : pend
                                        ? _jsxs(_Fragment, { children: [pend.name, " ", _jsx("span", { className: "muted", children: "\u00B7 se sube al guardar" })] })
                                        : _jsx("span", { className: "muted", children: ayuda }) }), _jsx("input", { ref: (el) => { inputs.current[tipo] = el; }, type: "file", accept: ACEPTA_DOCUMENTO, style: { display: 'none' }, onChange: (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (file)
                                        void elegir(tipo, file);
                                } }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap' }, children: [doc && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void ver(doc), children: "\uD83D\uDC41 Ver" })), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: trabajando, onClick: () => inputs.current[tipo]?.click(), children: trabajando ? 'Subiendo…' : hay ? '📎 Cambiar' : '📎 Cargar' })), canWrite && doc && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: trabajando, title: "Cambiar el nombre con el que se ve", onClick: () => pedirRenombrar(doc), children: "\u270E Nombre" })), canWrite && hay && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, disabled: trabajando, onClick: () => pedirQuitar(tipo), children: "\uD83D\uDDD1" }))] })] }, tipo));
                }) }), _jsxs("div", { style: { marginTop: '.7rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsxs("strong", { style: { fontSize: '.8rem' }, children: ["Otros documentos", otros.length > 0 && _jsxs("span", { className: "muted", style: { fontWeight: 400 }, children: [" \u00B7 ", otros.length] })] }), canWrite && (_jsxs(_Fragment, { children: [_jsx("input", { ref: inputNuevo, type: "file", accept: ACEPTA_DOCUMENTO, style: { display: 'none' }, onChange: (e) => {
                                            const file = e.target.files?.[0];
                                            e.target.value = '';
                                            if (file)
                                                elegirNuevo(file);
                                        } }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: !personalId || ocupado === 'nuevo', title: personalId ? 'Cargar un documento que no esté en la lista' : 'Primero guarda el registro', onClick: () => inputNuevo.current?.click(), children: ocupado === 'nuevo' ? 'Subiendo…' : '➕ Añadir documento' })] }))] }), otros.length === 0
                        ? (_jsx("p", { className: "muted", style: { fontSize: '.78rem', margin: '.3rem 0 0' }, children: personalId
                                ? 'Sin documentos adicionales. Con ➕ se carga cualquier otro: título, certificado médico, referencia laboral…'
                                : 'Los documentos adicionales se cargan una vez guardado el registro.' }))
                        : (_jsx("div", { style: {
                                display: 'grid',
                                gridTemplateColumns: compacto ? 'repeat(auto-fit, minmax(210px, 1fr))' : 'repeat(auto-fit, minmax(250px, 1fr))',
                                gap: '.5rem', marginTop: '.4rem',
                            }, children: otros.map((doc) => {
                                const trabajando = ocupado === doc.id;
                                return (_jsxs("div", { className: "tira", style: { padding: '.6rem .7rem .65rem .95rem' }, children: [_jsxs("div", { className: "tira-titulo", style: { display: 'flex', justifyContent: 'space-between', gap: '.4rem' }, children: [_jsxs("span", { style: { wordBreak: 'break-word' }, children: ["\uD83D\uDCCE ", doc.nombre] }), _jsx("span", { style: { color: 'var(--success)' }, children: "\u2713" })] }), _jsxs("div", { className: "muted", style: { fontSize: '.72rem', margin: '.25rem 0 .4rem' }, children: [peso(doc.tamano), doc.tamano && doc.created_at ? ' · ' : '', date(doc.created_at)] }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void ver(doc), children: "\uD83D\uDC41 Ver" }), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: trabajando, onClick: () => pedirRenombrar(doc), children: "\u270E Nombre" })), canWrite && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, disabled: trabajando, onClick: () => { setError(null); setPorQuitar(doc); }, children: "\uD83D\uDDD1" }))] })] }, doc.id));
                            }) }))] }), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.5rem' }, children: [_jsx("strong", { children: "PDF o imagen" }), " (foto del documento), hasta ", _jsx("strong", { children: "10 MB" }), " cada uno. Se guardan en un almac\u00E9n ", _jsx("strong", { children: "privado" }), ": los ve quien puede leer RRHH y los carga o borra quien tiene escritura.", !personalId && ' Como la persona todavía no existe, los archivos se suben al guardar el registro.'] }), porQuitar && (_jsx(ConfirmDialog, { title: `Quitar ${labelDocumento(porQuitar.tipo)}`, danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: ["El archivo ", _jsx("strong", { children: "se borra del servidor" }), " y no se puede recuperar. Si m\u00E1s adelante hace falta, hay que volver a cargarlo."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a borrar", foto: fotoPorQuitar, children: [_jsx(Dato, { label: "Documento", children: labelDocumento(porQuitar.tipo) }), _jsx(Dato, { label: "Archivo", children: porQuitar.nombre }), _jsx(Dato, { label: "Peso", children: peso(porQuitar.tamano) || undefined }), _jsx(Dato, { label: "Cargado", children: date(porQuitar.created_at) || undefined })] }), onConfirm: () => { void quitar(porQuitar); }, onCancel: () => setPorQuitar(null) })), nuevoArchivo && (_jsxs(Modal, { title: "Nombre del documento", onClose: () => { setNuevoArchivo(null); setNuevoNombre(''); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => { setNuevoArchivo(null); setNuevoNombre(''); }, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", disabled: !!errorNombreDocumento(nuevoNombre) || ocupado === 'nuevo', onClick: () => { void guardarNuevo(); }, children: ocupado === 'nuevo' ? 'Subiendo…' : 'Cargar documento' })] }), children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFQu\u00E9 documento es? *" }), _jsx("input", { className: "input", autoFocus: true, value: nuevoNombre, maxLength: 80, onChange: (e) => setNuevoNombre(e.target.value), placeholder: "Ej. Licencia de conducir, Certificado m\u00E9dico" }), _jsx("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap', marginTop: '.35rem' }, children: ['Licencia de conducir', 'Certificado médico', 'Seguro vehicular', 'Carta de antecedentes', 'Título profesional'].map((sug) => (_jsxs("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: () => setNuevoNombre(sug), style: { fontSize: '.72rem', padding: '2px 8px', borderRadius: 4, border: '1px dashed var(--border)' }, children: ["+ ", sug] }, sug))) }), errorNombreDocumento(nuevoNombre)
                                ? _jsx("small", { style: { color: 'var(--danger)' }, children: errorNombreDocumento(nuevoNombre) })
                                : _jsx("small", { className: "muted", children: "Es el nombre con el que se va a ver en la lista y en Choferes / Conductores." })] }), _jsxs("p", { className: "muted", style: { fontSize: '.78rem', marginTop: '.5rem' }, children: ["Archivo: ", _jsx("strong", { children: nuevoArchivo.name }), " \u00B7 ", peso(nuevoArchivo.size)] })] })), renombrando && (_jsx(Modal, { title: "Cambiar el nombre", onClose: () => setRenombrando(null), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setRenombrando(null), children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", disabled: !!errorNombreDocumento(nombreEdit), onClick: () => { void guardarNombre(); }, children: "Guardar" })] }), children: _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre *" }), _jsx("input", { className: "input", autoFocus: true, value: nombreEdit, maxLength: 80, onChange: (e) => setNombreEdit(e.target.value) }), errorNombreDocumento(nombreEdit)
                            ? _jsx("small", { style: { color: 'var(--danger)' }, children: errorNombreDocumento(nombreEdit) })
                            : _jsx("small", { className: "muted", children: "Cambia c\u00F3mo se ve en la lista. El archivo no se toca." })] }) }))] }));
}
