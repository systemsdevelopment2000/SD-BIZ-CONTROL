import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { CLAVES_IMPUESTO, activarEnte, opcionesImpuestoEnte, crearEnte, desactivarLogoEnte, editarEnte, enteRepetido, faltaEnEnte, faltaEnImagen, fijarImpuestosEnte, leerRifEnte, listEntes, subirLogoEnte, versionVigente, } from './entes.repository.js';
import { formatearRif, normalizarRif } from './../../shared/lib/rif.js';
import { faltaEnFechaRango } from './parametrosNumeros.js';
import { TIPOS_ENTE, fechaCorta, labelClave, labelTipoEnte, territorio } from './parametrosR1.js';
import { ImagenRetencion } from './ImagenRetencion.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { rotuloAutor, rotuloMotivo } from './rotulos.js';
import { ListaChecksAcordeon } from './SupuestosIvaAcordeon.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosEntes({ puedeEditar }) {
    const [entes, setEntes] = useState(null);
    const [error, setError] = useState(null);
    const [editando, setEditando] = useState(null);
    const [cambiarEstado, setCambiarEstado] = useState(null);
    const cargar = useCallback(async () => {
        try {
            setEntes(await listEntes());
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los entes.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_entes', 'retencion_ente_impuestos', 'retencion_ente_logos'], () => { void cargar(); });
    const abierto = editando && editando !== 'nuevo' ? entes?.find((e) => e.id === editando.id) ?? editando : editando;
    return (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.6rem' }, children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: 0 }, children: "Qui\u00E9n crea y cobra cada impuesto. El comprobante lleva el logo del ente vigente a su fecha de emisi\u00F3n." }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setEditando('nuevo'), children: "Nuevo ente" })] }), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), !entes && !error && _jsx("p", { className: "muted", children: "Leyendo los entes\u2026" }), entes && entes.length === 0 && _jsx("p", { className: "muted", children: "No hay entes cargados." }), entes && entes.length > 0 && (_jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.84rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Logo vigente" }), _jsx("th", { children: "Ente" }), _jsx("th", { children: "Tipo" }), _jsx("th", { children: "Territorio" }), _jsx("th", { children: "Impuestos" }), _jsx("th", { children: "Estado" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: entes.map((e) => (_jsxs("tr", { style: e.activo ? undefined : { opacity: 0.6 }, children: [_jsx("td", { children: _jsx(ImagenRetencion, { ruta: versionVigente(e.logos)?.ruta, alt: `Logo de ${e.nombre}`, ancho: 72, alto: 44, vacio: "Sin logo" }) }), _jsxs("td", { children: [_jsx("strong", { children: e.nombre }), e.rif && _jsx("div", { className: "muted mono", style: { fontSize: '.74rem' }, children: formatearRif(e.rif) })] }), _jsx("td", { children: labelTipoEnte(e.tipo) }), _jsx("td", { children: territorio(e) }), _jsx("td", { children: e.impuestos.length ? e.impuestos.map(labelClave).join(', ') : _jsx("span", { className: "muted", children: "Ninguno" }) }), _jsx("td", { children: e.activo ? 'Activo' : `Inactivo${e.hasta ? ` desde ${fechaCorta(e.hasta)}` : ''}` }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setEditando(e), children: puedeEditar ? 'Editar' : 'Ver' }), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setCambiarEstado(e), children: e.activo ? 'Desactivar' : 'Activar' }))] })] }, e.id))) })] }) })), abierto && (_jsx(EnteModal, { ente: abierto === 'nuevo' ? null : abierto, entes: entes ?? [], puedeEditar: puedeEditar, onClose: () => setEditando(null), onCambio: () => void cargar() })), cambiarEstado && (_jsx(EstadoEnteModal, { ente: cambiarEstado, onClose: () => setCambiarEstado(null), onHecho: () => { setCambiarEstado(null); void cargar(); } }))] }));
}
function EstadoEnteModal({ ente, onClose, onHecho }) {
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const activar = !ente.activo;
    async function confirmar() {
        setGuardando(true);
        try {
            await activarEnte(ente.id, activar, motivo);
            toast(activar ? 'Ente activado.' : 'Ente desactivado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cambiar el ente.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: `${activar ? 'Activar' : 'Desactivar'} ${ente.nombre}`, compact: true, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void confirmar(), disabled: guardando || !motivo.trim(), children: guardando ? 'Guardando…' : activar ? 'Activar' : 'Desactivar' })] })), children: [!activar && _jsx("p", { style: { fontSize: '.86rem' }, children: "No se borra: los comprobantes emitidos con este ente lo conservan. Deja de ofrecerse desde hoy." }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), autoFocus: true })] })] }));
}
function EnteModal({ ente, entes, puedeEditar, onClose, onCambio }) {
    const [nombre, setNombre] = useState(ente?.nombre ?? '');
    const [tipo, setTipo] = useState(ente?.tipo ?? 'municipal');
    const [estado, setEstado] = useState(ente?.estado ?? '');
    const [municipio, setMunicipio] = useState(ente?.municipio ?? '');
    const [rif, setRif] = useState(ente?.rif ?? '');
    const [impuestos, setImpuestos] = useState(ente?.impuestos ?? []);
    const [motivo, setMotivo] = useState('');
    const [logo, setLogo] = useState(null);
    const [logoDesde, setLogoDesde] = useState(hoyIso());
    const [logoMotivo, setLogoMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [opciones, setOpciones] = useState(CLAVES_IMPUESTO.map((clave) => ({ clave, nombre: null })));
    useEffect(() => { opcionesImpuestoEnte().then(setOpciones).catch(() => { }); }, []);
    const falta = faltaEnEnte({ nombre, tipo, estado, municipio, rif }) ?? enteRepetido({ nombre, tipo }, entes, ente?.id);
    const faltaLogo = logo ? faltaEnImagen(logo) ?? faltaEnFechaRango(logoDesde, 'la fecha «vale desde» del logo') : null;
    const rifLeido = leerRifEnte(rif);
    const rifPista = 'valor' in rifLeido && rifLeido.valor && rifLeido.valor !== normalizarRif(rif) ? `Se guardará como: ${formatearRif(rifLeido.valor)}` : null;
    const toggleImp = (c) => setImpuestos((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
    async function guardar() {
        if (falta) {
            setError(falta);
            return;
        }
        if (faltaLogo) {
            setError(faltaLogo);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            if (ente) {
                await editarEnte(ente.id, { nombre, tipo, estado, municipio, rif, ...(motivo.trim() ? { motivo } : {}) });
                await fijarImpuestosEnte(ente.id, impuestos, motivo.trim() || `Impuestos de ${nombre.trim()}`);
                toast('Ente guardado.', 'success');
            }
            else {
                const id = await crearEnte({ nombre, tipo, estado, municipio, rif, impuestos, motivo });
                if (logo) {
                    try {
                        await subirLogoEnte(id, logo, logoDesde, logoMotivo || 'Logo inicial');
                    }
                    catch (e) {
                        onCambio();
                        setError(`El ente quedó creado, pero el logo no: ${mensaje(e, 'error')}. Cárgalo desde «Editar».`);
                        setGuardando(false);
                        return;
                    }
                }
                toast('Ente creado.', 'success');
            }
            onCambio();
            onClose();
        }
        catch (e) {
            onCambio();
            setError(mensaje(e, 'No se pudo guardar el ente.'));
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: ente ? ente.nombre : 'Nuevo ente', size: "lg", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: puedeEditar ? 'Cancelar' : 'Cerrar' }), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando || !!falta || !!faltaLogo, children: guardando ? 'Guardando…' : ente ? 'Guardar cambios' : 'Crear ente' }))] })), children: [error && _jsx("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.6rem' }, children: error }), _jsxs("fieldset", { disabled: !puedeEditar || guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 240px' }, children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: nombre, onChange: (e) => setNombre(e.target.value), placeholder: "Ej.: Alcald\u00EDa del Municipio\u2026" })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Tipo" }), _jsx("select", { className: "select", value: tipo, onChange: (e) => setTipo(e.target.value), children: TIPOS_ENTE.map((t) => _jsx("option", { value: t.key, children: t.label }, t.key)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "RIF" }), _jsx("input", { className: "input mono", value: rif, onChange: (e) => setRif(e.target.value), placeholder: "G-XXXXXXXX-X" }), 'error' in rifLeido
                                        ? _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: rifLeido.error })
                                        : rifPista && _jsx("small", { className: "hint muted", children: rifPista })] })] }), tipo !== 'nacional' && (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: "Estado" }), _jsx("input", { className: "input", value: estado, onChange: (e) => setEstado(e.target.value) })] }), tipo === 'municipal' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: "Municipio" }), _jsx("input", { className: "input", value: municipio, onChange: (e) => setMunicipio(e.target.value) })] }))] })), _jsx("div", { className: "form-row", children: _jsx(ListaChecksAcordeon, { titulo: "Impuestos que crea o cobra", conteoMarcados: impuestos.length, conteoTotal: opciones.length, inicialAbierto: impuestos.length > 0, children: _jsx("div", { style: { display: 'flex', gap: '.8rem', flexWrap: 'wrap' }, children: opciones.map(({ clave, nombre }) => (_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.86rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: impuestos.includes(clave), onChange: () => toggleImp(clave) }), " ", nombre ?? labelClave(clave)] }, clave))) }) }) }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: ente ? 'Motivo del cambio' : 'Nota del alta' }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), puedeEditar && (falta || faltaLogo) && _jsx("small", { className: "hint", style: { color: 'var(--warning)', display: 'block' }, children: falta ?? faltaLogo }), !ente && (_jsxs("div", { className: "card", style: { marginTop: '.4rem' }, children: [_jsx("strong", { style: { fontSize: '.86rem' }, children: "Logo inicial" }), _jsx(LogoForm, { archivo: logo, onArchivo: setLogo, desde: logoDesde, onDesde: setLogoDesde, motivo: logoMotivo, onMotivo: setLogoMotivo })] }))] }), ente && _jsx(HistorialLogos, { ente: ente, puedeEditar: puedeEditar, onCambio: onCambio })] }));
}
function LogoForm({ archivo, onArchivo, desde, onDesde, motivo, onMotivo }) {
    const falta = archivo ? faltaEnImagen(archivo) : null;
    const faltaDesde = faltaEnFechaRango(desde, 'la fecha «vale desde» del logo');
    return (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: '.4rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 220px', margin: 0 }, children: [_jsx("label", { children: "Imagen (PNG o JPG, hasta 1 MB)" }), _jsx("input", { className: "input", type: "file", accept: "image/png,image/jpeg", onChange: (e) => onArchivo(e.target.files?.[0] ?? null) }), falta && _jsx("small", { style: { color: 'var(--danger)' }, children: falta })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: "2000-01-01", max: "2100-12-31", onChange: (e) => onDesde(e.target.value) }), faltaDesde && _jsx("small", { style: { color: 'var(--danger)' }, children: faltaDesde })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => onMotivo(e.target.value), placeholder: "Ej.: logo nuevo de la alcald\u00EDa" })] })] }));
}
function HistorialLogos({ ente, puedeEditar, onCambio }) {
    const [archivo, setArchivo] = useState(null);
    const [desde, setDesde] = useState(hoyIso());
    const [motivo, setMotivo] = useState('');
    const [subiendo, setSubiendo] = useState(false);
    const vigente = versionVigente(ente.logos);
    const faltaSubir = !archivo
        ? 'Elige la imagen del logo.'
        : faltaEnImagen(archivo) ?? faltaEnFechaRango(desde, 'la fecha «vale desde» del logo') ?? (!desde ? 'Indica desde qué fecha vale el logo.' : !motivo.trim() ? 'Indica el motivo del logo.' : null);
    async function subir() {
        if (!archivo || faltaSubir) {
            if (faltaSubir)
                toast(faltaSubir, 'error');
            return;
        }
        setSubiendo(true);
        try {
            await subirLogoEnte(ente.id, archivo, desde, motivo);
            toast('Logo cargado.', 'success');
            setArchivo(null);
            setMotivo('');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cargar el logo.'), 'error');
        }
        finally {
            setSubiendo(false);
        }
    }
    async function desactivar(id) {
        const m = window.prompt('¿Por qué se desactiva esta versión del logo?');
        if (!m?.trim())
            return;
        try {
            await desactivarLogoEnte(id, m);
            toast('Versión del logo desactivada.', 'success');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo desactivar.'), 'error');
        }
    }
    return (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "Logos" }), ente.logos.length === 0 && _jsx("p", { className: "muted", style: { fontSize: '.82rem' }, children: "Sin logo: el comprobante deja el recuadro en blanco." }), ente.logos.map((l) => (_jsxs("div", { style: { display: 'flex', gap: '.6rem', alignItems: 'center', padding: '.3rem 0', borderBottom: '1px solid var(--border)', opacity: l.activo ? 1 : 0.55 }, children: [_jsx(ImagenRetencion, { ruta: l.ruta, alt: `Logo desde ${fechaCorta(l.desde)}`, ancho: 72, alto: 44 }), _jsxs("div", { style: { flex: 1, fontSize: '.82rem' }, children: ["Desde ", fechaCorta(l.desde), vigente?.id === l.id && _jsx("strong", { children: " \u00B7 vigente" }), !l.activo && ' · desactivado', _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: [l.nombreArchivo, rotuloMotivo(l.motivo), rotuloAutor(l.actualizadoPor)].filter(Boolean).join(' · ') })] }), puedeEditar && l.activo && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void desactivar(l.id), children: "Desactivar" })] }, l.id))), puedeEditar && (_jsxs(_Fragment, { children: [_jsx("p", { style: { fontSize: '.84rem', margin: '.6rem 0 0', fontWeight: 600 }, children: "Cargar logo nuevo desde\u2026" }), _jsx(LogoForm, { archivo: archivo, onArchivo: setArchivo, desde: desde, onDesde: setDesde, motivo: motivo, onMotivo: setMotivo }), _jsx("button", { type: "button", className: "btn", style: { marginTop: '.5rem' }, onClick: () => void subir(), disabled: !!faltaSubir || subiendo, children: subiendo ? 'Subiendo…' : 'Cargar logo' }), faltaSubir && !archivo && _jsx("small", { className: "hint muted", style: { marginLeft: '.5rem' }, children: faltaSubir })] }))] }));
}
