import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from '#fiscal-producto';
import { faltaEnImagen, listImagenesAgente, subirImagenAgente, versionVigente, } from './entes.repository.js';
import { listEmpresasReceptoras, obtenerFichaElementosDigitales, guardarElementoDigitalEmpresa, } from './../retenciones/empresasReceptoras.repository.js';
import { CLASES_AGENTE, fechaCorta } from './parametrosR1.js';
import { ImagenRetencion } from './ImagenRetencion.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { faltaEnFechaRango } from './parametrosNumeros.js';
import { rotuloMotivo } from './rotulos.js';
const hoyIso = hoyVenezuela;
export function ParametrosFirmaSello({ puedeEditar, empresaIdInicial = null, empresas = [], }) {
    const [listaEmpresas, setListaEmpresas] = useState(empresas);
    const [empresaSel, setEmpresaSel] = useState(empresaIdInicial || empresaPrincipal().id);
    useEffect(() => {
        let vivo = true;
        void listEmpresasReceptoras()
            .then((emps) => {
            if (!vivo)
                return;
            const noGt = emps.filter((e) => {
                const k = (e.clave || e.id || '').toLowerCase();
                return k !== 'sd_biz' && k !== empresaPrincipal().id && k !== 'gt';
            });
            const unificadas = noGt.map((e) => ({
                id: e.id,
                nombre: e.nombreCorto || e.nombre,
                rif: e.rif,
                clave: e.clave,
            }));
            setListaEmpresas(unificadas);
        })
            .catch(() => { });
        return () => { vivo = false; };
    }, []);
    const esGt = !empresaSel ||
        empresaSel === empresaPrincipal().id ||
        empresaSel === 'sd_biz' ||
        empresaSel === 'gt' ||
        empresaSel === 'GT';
    const [imagenesGt, setImagenesGt] = useState(null);
    const [errorGt, setErrorGt] = useState(null);
    const cargarGt = useCallback(async () => {
        try {
            setImagenesGt(await listImagenesAgente());
            setErrorGt(null);
        }
        catch (e) {
            setErrorGt(e instanceof Error ? e.message : 'No se pudieron leer las imágenes de SD-BIZ.');
        }
    }, []);
    useEffect(() => {
        if (esGt)
            void cargarGt();
    }, [esGt, cargarGt]);
    useRealtime(['retencion_agente_imagenes'], () => {
        if (esGt)
            void cargarGt();
    });
    const [fichaExterna, setFichaExterna] = useState(null);
    const [cargandoExterna, setCargandoExterna] = useState(false);
    const cargarExterna = useCallback(async (id) => {
        setCargandoExterna(true);
        try {
            const f = await obtenerFichaElementosDigitales(id);
            setFichaExterna(f);
        }
        catch (e) {
            console.error(e);
            setFichaExterna({ logo: null, firma: null, sello: null });
        }
        finally {
            setCargandoExterna(false);
        }
    }, []);
    useEffect(() => {
        if (!esGt && empresaSel) {
            void cargarExterna(empresaSel);
        }
    }, [esGt, empresaSel, cargarExterna]);
    const empActual = listaEmpresas.find((e) => e.id === empresaSel);
    return (_jsxs("div", { children: [_jsxs("div", { style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '.8rem',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '.65rem 1rem',
                    marginBottom: '1rem',
                    flexWrap: 'wrap',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.65rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 700, color: 'var(--text-muted)' }, children: "\uD83C\uDFE2 Empresa para comprobantes:" }), _jsxs("select", { className: "select", style: { minWidth: '260px', fontWeight: 600, padding: '.35rem .6rem' }, value: empresaSel, onChange: (e) => setEmpresaSel(e.target.value), children: [_jsx("option", { value: "sin-empresa", children: "SD-BIZ (S/RIF)" }), listaEmpresas.map((e) => (_jsxs("option", { value: e.id, children: [e.nombre.toUpperCase(), " ", e.rif ? `(${e.rif})` : ''] }, e.id)))] })] }), _jsx("div", { children: esGt ? (_jsx("span", { style: {
                                fontSize: '.74rem',
                                fontWeight: 700,
                                color: '#eab308',
                                background: 'rgba(234, 179, 8, 0.12)',
                                border: '1px solid rgba(234, 179, 8, 0.3)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                            }, children: "\u2605 SD-BIZ" })) : (_jsxs("span", { style: {
                                fontSize: '.74rem',
                                fontWeight: 700,
                                color: '#38bdf8',
                                background: 'rgba(56, 189, 248, 0.12)',
                                border: '1px solid rgba(56, 189, 248, 0.3)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                            }, children: ["\uD83C\uDFE2 ", empActual?.nombre || 'Empresa Receptora', " ", empActual?.rif ? `(${empActual.rif})` : ''] })) })] }), _jsxs("p", { className: "muted", style: { fontSize: '.84rem', marginTop: 0 }, children: ["Logo, firma y sello digital de", ' ', _jsx("strong", { children: esGt ? 'SD-BIZ' : (empActual?.nombre || 'la empresa seleccionada') }), ' ', "para sus comprobantes de retenci\u00F3n emitidos. Si no se carga una imagen, el comprobante se emite con el recuadro en blanco para firma manuscrita y sello h\u00FAmedo f\u00EDsico, garantizando estricta validez fiscal."] }), esGt && (_jsxs(_Fragment, { children: [errorGt && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [errorGt, ' ', _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargarGt(), children: "Reintentar" })] })), !imagenesGt && !errorGt && _jsx("p", { className: "muted", children: "Leyendo las im\u00E1genes de SD-BIZ\u2026" }), imagenesGt && (_jsx("div", { style: { display: 'grid', gap: '.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }, children: CLASES_AGENTE.map((c) => (_jsx(TarjetaImagenGt, { clase: c.key, titulo: c.label, ayuda: c.ayuda, versiones: imagenesGt.filter((i) => i.clase === c.key), puedeEditar: puedeEditar, onCambio: () => void cargarGt() }, c.key))) }))] })), !esGt && (_jsxs(_Fragment, { children: [cargandoExterna && _jsx("p", { className: "muted", children: "Cargando elementos digitales de la empresa\u2026" }), !cargandoExterna && fichaExterna && (_jsxs("div", { style: { display: 'grid', gap: '.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }, children: [_jsx(TarjetaImagenEmpresa, { clase: "logo", titulo: "Logo de la empresa", ayuda: "Va en el encabezado superior del comprobante de retenci\u00F3n.", version: fichaExterna.logo, puedeEditar: puedeEditar, empresaId: empresaSel, empresaNombre: empActual?.nombre || 'la empresa', onCambio: () => void cargarExterna(empresaSel) }), _jsx(TarjetaImagenEmpresa, { clase: "firma", titulo: "Firma digital", ayuda: "De quien firma los comprobantes de la empresa, con su nombre y cargo.", version: fichaExterna.firma, puedeEditar: puedeEditar, empresaId: empresaSel, empresaNombre: empActual?.nombre || 'la empresa', onCambio: () => void cargarExterna(empresaSel) }), _jsx(TarjetaImagenEmpresa, { clase: "sello", titulo: "Sello h\u00FAmedo de la empresa", ayuda: "El sello h\u00FAmedo escaneado de la empresa.", version: fichaExterna.sello, puedeEditar: puedeEditar, empresaId: empresaSel, empresaNombre: empActual?.nombre || 'la empresa', onCambio: () => void cargarExterna(empresaSel) })] }))] }))] }));
}
function TarjetaImagenEmpresa({ clase, titulo, ayuda, version, puedeEditar, empresaId, empresaNombre, onCambio, }) {
    const [archivo, setArchivo] = useState(null);
    const [desde, setDesde] = useState(hoyIso());
    const [firmante, setFirmante] = useState(version?.firmante || '');
    const [motivo, setMotivo] = useState('');
    const [subiendo, setSubiendo] = useState(false);
    const faltaArchivo = archivo ? faltaEnImagen(archivo) : null;
    const faltaDesde = desde
        ? faltaEnFechaRango(desde, `la fecha «vale desde» ${clase === 'logo' ? 'del logo' : clase === 'firma' ? 'de la firma' : 'del sello'}`)
        : 'Indica desde qué fecha vale la imagen.';
    const faltaFirmante = clase === 'firma' && !firmante.trim() ? 'Indica el nombre y el cargo de quien firma.' : null;
    const falta = !archivo ? 'Elige la imagen.' : faltaArchivo ?? faltaFirmante ?? faltaDesde;
    async function subir() {
        if (!archivo || falta) {
            if (falta)
                toast(falta, 'error');
            return;
        }
        setSubiendo(true);
        try {
            await guardarElementoDigitalEmpresa(empresaId, clase, archivo, desde, {
                firmante,
                motivo,
            });
            toast(`${titulo} de ${empresaNombre}: imagen guardada con éxito.`, 'success');
            setArchivo(null);
            setMotivo('');
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar la imagen.', 'error');
        }
        finally {
            setSubiendo(false);
        }
    }
    return (_jsxs("div", { className: "card", style: { margin: 0 }, children: [_jsx("strong", { children: titulo }), _jsx("p", { className: "muted", style: { fontSize: '.78rem', margin: '.2rem 0 .5rem' }, children: ayuda }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', alignItems: 'center' }, children: [_jsx(ImagenRetencion, { ruta: version?.ruta, alt: `${titulo} de ${empresaNombre}`, ancho: 120, alto: 70, vacio: "Sin imagen: recuadro en blanco" }), _jsx("div", { style: { fontSize: '.8rem' }, children: version?.ruta ? (_jsxs(_Fragment, { children: ["Vigente desde ", fechaCorta(version.desde), version.firmante && _jsx("div", { style: { fontWeight: 600 }, children: version.firmante }), version.nombreArchivo && _jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: version.nombreArchivo })] })) : (_jsxs("div", { children: [_jsx("span", { className: "muted", style: { display: 'block', fontWeight: 600 }, children: "Sin imagen cargada." }), _jsx("small", { className: "hint muted", style: { fontSize: '.72rem', display: 'block', marginTop: '.2rem' }, children: "Se emite con recuadro en blanco para firma o sello f\u00EDsico." })] })) })] }), puedeEditar && (_jsxs("div", { style: { marginTop: '.6rem', borderTop: '1px solid var(--border)', paddingTop: '.5rem' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { children: "Imagen nueva (PNG o JPG, hasta 2 MB)" }), _jsx("input", { className: "input", type: "file", accept: "image/png,image/jpeg", onChange: (e) => setArchivo(e.target.files?.[0] ?? null) }), faltaArchivo && _jsx("small", { style: { color: 'var(--danger)' }, children: faltaArchivo })] }), clase === 'firma' && (_jsxs("div", { className: "form-row", style: { margin: '.4rem 0 0' }, children: [_jsx("label", { children: "Qui\u00E9n firma (nombre y cargo)" }), _jsx("input", { className: "input", placeholder: "Ej. Ing. Carlos P\u00E9rez - Administrador", value: firmante, onChange: (e) => setFirmante(e.target.value) })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.4rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 130px', margin: 0 }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: "2000-01-01", max: "2100-12-31", onChange: (e) => setDesde(e.target.value) }), faltaDesde && _jsx("small", { style: { color: 'var(--danger)' }, children: faltaDesde })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 160px', margin: 0 }, children: [_jsx("label", { children: "Motivo (opcional)" }), _jsx("input", { className: "input", placeholder: "Ej. Logo institucional oficial", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), _jsx("button", { type: "button", className: "btn btn-primary", style: { marginTop: '.5rem' }, onClick: () => void subir(), disabled: !!falta || subiendo, children: subiendo ? 'Subiendo…' : 'Cargar' }), falta && falta !== faltaArchivo && falta !== faltaDesde && (_jsx("small", { className: "hint muted", style: { marginLeft: '.5rem' }, children: falta }))] }))] }));
}
function TarjetaImagenGt({ clase, titulo, ayuda, versiones, puedeEditar, onCambio, }) {
    const vigente = versionVigente(versiones);
    const [archivo, setArchivo] = useState(null);
    const [desde, setDesde] = useState(hoyIso());
    const [firmante, setFirmante] = useState('');
    const [motivo, setMotivo] = useState('');
    const [subiendo, setSubiendo] = useState(false);
    const faltaArchivo = archivo ? faltaEnImagen(archivo) : null;
    const faltaDesde = desde
        ? faltaEnFechaRango(desde, `la fecha «vale desde» ${clase === 'logo' ? 'del logo' : clase === 'firma' ? 'de la firma' : 'del sello'}`)
        : 'Indica desde qué fecha vale la imagen.';
    const faltaFirmante = clase === 'firma' && !firmante.trim() ? 'Indica el nombre y el cargo de quien firma.' : null;
    const falta = !archivo ? 'Elige la imagen.' : faltaArchivo ?? faltaFirmante ?? faltaDesde;
    async function subir() {
        if (!archivo || falta) {
            if (falta)
                toast(falta, 'error');
            return;
        }
        setSubiendo(true);
        try {
            await subirImagenAgente(clase, archivo, desde, { firmante, motivo });
            toast(`${titulo}: imagen cargada para SD-BIZ.`, 'success');
            setArchivo(null);
            setMotivo('');
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar la imagen.', 'error');
        }
        finally {
            setSubiendo(false);
        }
    }
    return (_jsxs("div", { className: "card", style: { margin: 0 }, children: [_jsx("strong", { children: titulo }), _jsx("p", { className: "muted", style: { fontSize: '.78rem', margin: '.2rem 0 .5rem' }, children: ayuda }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', alignItems: 'center' }, children: [_jsx(ImagenRetencion, { ruta: vigente?.ruta, alt: `${titulo} vigente`, ancho: 120, alto: 70, vacio: "Sin imagen: recuadro en blanco" }), _jsx("div", { style: { fontSize: '.8rem' }, children: vigente ? (_jsxs(_Fragment, { children: ["Vigente desde ", fechaCorta(vigente.desde), vigente.firmante && _jsx("div", { children: vigente.firmante })] })) : (_jsx("span", { className: "muted", children: "Sin imagen cargada." })) })] }), versiones.length > 1 && (_jsxs("details", { style: { marginTop: '.5rem' }, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.8rem' }, children: ["Versiones (", versiones.length, ")"] }), versiones.map((v) => (_jsxs("div", { style: {
                            display: 'flex',
                            gap: '.5rem',
                            alignItems: 'center',
                            padding: '.25rem 0',
                            opacity: v.activo ? 1 : 0.55,
                        }, children: [_jsx(ImagenRetencion, { ruta: v.ruta, alt: `${titulo} desde ${fechaCorta(v.desde)}`, ancho: 60, alto: 36 }), _jsxs("span", { style: { fontSize: '.76rem' }, children: ["Desde ", fechaCorta(v.desde), v.firmante ? ` · ${v.firmante}` : '', v.motivo ? ` · ${rotuloMotivo(v.motivo)}` : '', !v.activo ? ' · desactivada' : ''] })] }, v.id)))] })), puedeEditar && (_jsxs("div", { style: { marginTop: '.6rem', borderTop: '1px solid var(--border)', paddingTop: '.5rem' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { children: "Imagen nueva (PNG o JPG, hasta 1 MB)" }), _jsx("input", { className: "input", type: "file", accept: "image/png,image/jpeg", onChange: (e) => setArchivo(e.target.files?.[0] ?? null) }), faltaArchivo && _jsx("small", { style: { color: 'var(--danger)' }, children: faltaArchivo })] }), clase === 'firma' && (_jsxs("div", { className: "form-row", style: { margin: '.4rem 0 0' }, children: [_jsx("label", { children: "Qui\u00E9n firma (nombre y cargo)" }), _jsx("input", { className: "input", value: firmante, onChange: (e) => setFirmante(e.target.value) })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.4rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 130px', margin: 0 }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: "2000-01-01", max: "2100-12-31", onChange: (e) => setDesde(e.target.value) }), faltaDesde && _jsx("small", { style: { color: 'var(--danger)' }, children: faltaDesde })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 160px', margin: 0 }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), _jsx("button", { type: "button", className: "btn", style: { marginTop: '.5rem' }, onClick: () => void subir(), disabled: !!falta || subiendo, children: subiendo ? 'Subiendo…' : 'Cargar' }), falta && falta !== faltaArchivo && falta !== faltaDesde && (_jsx("small", { className: "hint muted", style: { marginLeft: '.5rem' }, children: falta }))] }))] }));
}
