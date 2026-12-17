import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { DOCUMENTO_COMPROBANTE, corregirFormato, listFormatos, nuevaVersionFormato, volverAFabrica, } from './formatos.repository.js';
import { CLAVES_TEXTO, NOMBRE_ROTULO, ROTULOS_FABRICA, aplicarFormato, columnasCatalogo, columnasOrdenDesalineado, faltaEnFormato, moverColumnaLista, ordenarColumnasPorNumero, textosFabrica, } from './formatoComprobante.js';
import { retencionDeMuestra } from './formatoMuestra.js';
import { getConfigRetencion } from './retencionesFiscal.repository.js';
import { leerMonto, numeroATexto } from './validarCarga.js';
import { fechaCorta } from './parametrosR1.js';
import { AYUDA_ORDEN, ROTULO_ORDEN, rotuloAutor, rotuloImpuesto, rotuloMotivo, sinRotulo } from './rotulos.js';
import { ListaChecksAcordeon } from './SupuestosIvaAcordeon.js';
const IMPUESTOS = [
    ['IVA', 'iva'], ['ISLR', 'islr'], ['MUNICIPAL', 'municipal'], ['ESTADAL', 'regional'], ['IGTF', 'igtf'],
].map(([clave, tipo]) => ({ clave, tipo, nombre: rotuloImpuesto(clave) }));
const NOMBRE_TEXTO = { encabezado: 'Encabezado (título)', nota_legal: 'Nota legal (bajo el título)', leyenda_art19: 'Leyenda «emitido conforme a esta providencia» (Art. 19)', pie: 'Pie' };
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
const diaSiguiente = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
function versionesDe(todas, clave, hoy) {
    const mias = todas.filter((f) => f.impuestoClave === clave).sort((a, b) => b.desde.localeCompare(a.desde));
    const vigente = mias.find((f) => f.desde <= hoy && (!f.hasta || f.hasta >= hoy)) ?? null;
    const proxima = mias.find((f) => f.desde > hoy) ?? null;
    return { vigente, proxima, historial: mias };
}
export function ParametrosFormatos({ puedeEditar }) {
    const [formatos, setFormatos] = useState(null);
    const [error, setError] = useState(null);
    const [editar, setEditar] = useState(null);
    const [historial, setHistorial] = useState(null);
    const hoy = hoyVenezuela();
    const cargar = useCallback(async () => {
        try {
            setFormatos(await listFormatos(DOCUMENTO_COMPROBANTE));
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los formatos.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_formatos'], () => { void cargar(); });
    return (_jsxs("div", { children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', marginTop: 0 }, children: "C\u00F3mo se imprime el comprobante de cada impuesto. Cada versi\u00F3n vale desde su fecha: el comprobante usa la vigente a su fecha de emisi\u00F3n. Sin versi\u00F3n, se imprime con el dise\u00F1o de f\u00E1brica." }), error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !formatos && !error && _jsx("p", { className: "muted", children: "Leyendo los formatos\u2026" }), formatos && (_jsxs("table", { className: "table", style: { fontSize: '.84rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Comprobante" }), _jsx("th", { children: "Vigente hoy" }), _jsx("th", { children: "Pr\u00F3xima" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: IMPUESTOS.map((imp) => {
                            const { vigente, proxima, historial: h } = versionesDe(formatos, imp.clave, hoy);
                            const abierta = h.find((f) => !f.hasta) ?? null;
                            return (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: imp.nombre }) }), _jsxs("td", { children: [!vigente || vigente.deFabrica ? 'De fábrica' : `Desde el ${fechaCorta(vigente.desde)}`, vigente && _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: [rotuloMotivo(vigente.motivo), " \u00B7 ", rotuloAutor(vigente.actualizadoPor)] })] }), _jsx("td", { children: proxima ? `${proxima.deFabrica ? 'De fábrica' : 'Versión nueva'} desde el ${fechaCorta(proxima.desde)}` : '—' }), _jsxs("td", { style: { textAlign: 'right', whiteSpace: 'nowrap' }, children: [h.length > 0 && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setHistorial(historial === imp.clave ? null : imp.clave), children: "Historial" }), puedeEditar && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditar({ modo: 'nueva', imp, base: vigente ?? abierta, abierta }), children: "Versi\u00F3n nueva" }), vigente && !vigente.deFabrica && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditar({ modo: 'corregir', imp, base: vigente, abierta: vigente }), children: "Corregir" }), abierta && !abierta.deFabrica && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditar({ modo: 'fabrica', imp, base: null, abierta }), children: "Volver a f\u00E1brica" })] }))] })] }, imp.clave));
                        }) })] })), formatos && historial && (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsxs("strong", { style: { fontSize: '.88rem' }, children: ["Historial \u00B7 ", IMPUESTOS.find((i) => i.clave === historial)?.nombre] }), _jsxs("table", { className: "table", style: { fontSize: '.8rem', width: '100%', marginTop: '.4rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Vigencia" }), _jsx("th", { children: "Contenido" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Qui\u00E9n" })] }) }), _jsx("tbody", { children: versionesDe(formatos, historial, hoy).historial.map((f) => (_jsxs("tr", { children: [_jsxs("td", { children: [fechaCorta(f.desde), " \u2013 ", f.hasta ? fechaCorta(f.hasta) : 'sin fin'] }), _jsx("td", { children: f.deFabrica ? 'De fábrica' : `${f.orientacion === 'vertical' ? 'Vertical' : 'Horizontal'}${f.textos ? ` · textos: ${Object.keys(f.textos).length}` : ''}${f.rotulos ? ` · rótulos: ${Object.keys(f.rotulos).length}` : ''}${f.columnas ? ' · columnas propias' : ''}` }), _jsxs("td", { children: [rotuloMotivo(f.motivo), f.fuente && _jsx("div", { className: "muted", children: f.fuente })] }), _jsx("td", { children: rotuloAutor(f.actualizadoPor) })] }, f.id))) })] })] })), editar && _jsx(EditorFormato, { edicion: editar, hoy: hoy, onClose: () => setEditar(null), onHecho: () => { setEditar(null); void cargar(); } })] }));
}
function EditorFormato({ edicion, hoy, onClose, onHecho }) {
    const { modo, imp, base, abierta } = edicion;
    const minDesde = abierta ? diaSiguiente(abierta.desde) : '2000-01-01';
    const [desde, setDesde] = useState(modo === 'corregir' && abierta ? abierta.desde : (hoy > minDesde ? hoy : minDesde));
    const [motivo, setMotivo] = useState('');
    const [fuente, setFuente] = useState(modo === 'corregir' ? base?.fuente ?? '' : '');
    const [orientacion, setOrientacion] = useState(base && !base.deFabrica ? base.orientacion : 'horizontal');
    const [textos, setTextos] = useState(() => Object.fromEntries(CLAVES_TEXTO.map((k) => [k, String(base?.textos?.[k] ?? '')])));
    const [rotulos, setRotulos] = useState(() => Object.fromEntries(Object.keys(ROTULOS_FABRICA).map((k) => [k, String(base?.rotulos?.[k] ?? '')])));
    const [columnas, setColumnas] = useState(() => {
        const aplicado = aplicarFormato(imp.tipo, base);
        const propias = new Map(aplicado.columnas.map((c) => [c.campo, c]));
        return columnasCatalogo(imp.tipo)
            .map((c) => {
            const p = propias.get(c.campo);
            return { campo: c.campo, rotulo: p?.rotulo ?? c.rotulo, visible: !!p, orden: String(p?.orden ?? c.orden), ancho: p?.ancho ? numeroATexto(p.ancho) : '' };
        })
            .sort((a, b) => Number(a.orden) - Number(b.orden));
    });
    const [dragIdx, setDragIdx] = useState(null);
    const [dropIdx, setDropIdx] = useState(null);
    const [dragListoIdx, setDragListoIdx] = useState(null);
    const moverColumna = (from, to) => {
        setColumnas((xs) => moverColumnaLista(xs, from, to));
    };
    const ordenarPorNumeros = () => {
        setColumnas((xs) => ordenarColumnasPorNumero(xs, leerMonto));
    };
    const ordenDesalineado = useMemo(() => columnasOrdenDesalineado(columnas, leerMonto), [columnas]);
    const [guardando, setGuardando] = useState(false);
    const [falla, setFalla] = useState(null);
    const fabrica = textosFabrica(imp.tipo);
    const rotuloFabrica = useMemo(() => new Map(columnasCatalogo(imp.tipo).map((c) => [c.campo, c.rotulo])), [imp.tipo]);
    const leidas = useMemo(() => {
        const cols = [];
        for (const c of columnas) {
            const orden = leerMonto(c.orden);
            if (orden == null || !Number.isInteger(orden) || orden < 0)
                return { cols, error: `La posición de la columna «${c.rotulo || (rotuloFabrica.get(c.campo) ?? sinRotulo(c.campo))}» va como número entero.` };
            const ancho = c.ancho.trim() ? leerMonto(c.ancho) : null;
            if (c.ancho.trim() && ancho == null)
                return { cols, error: `No se entiende el ancho de «${c.rotulo || (rotuloFabrica.get(c.campo) ?? sinRotulo(c.campo))}».` };
            cols.push({ campo: c.campo, rotulo: c.rotulo, visible: c.visible, orden, ancho });
        }
        return { cols, error: null };
    }, [columnas, rotuloFabrica]);
    const contenido = () => ({ orientacion, textos, rotulos, columnas: leidas.cols, fuente });
    const falta = modo === 'fabrica'
        ? faltaEnFormato({ desde, motivo, columnas: [] })
        : leidas.error ?? faltaEnFormato({ desde, motivo, columnas: leidas.cols });
    const fueraDeRango = modo !== 'corregir' && desde < minDesde ? `La versión nueva tiene que empezar después del ${fechaCorta(abierta?.desde ?? '')}.` : null;
    async function vistaPrevia() {
        if (leidas.error) {
            setFalla(leidas.error);
            return;
        }
        try {
            const [{ verComprobanteRetencionPdf }, config] = await Promise.all([import('./comprobanteRetencionPdf.js'), getConfigRetencion()]);
            const borrador = modo === 'fabrica' ? null : { orientacion, textos, rotulos, columnas: leidas.cols };
            await verComprobanteRetencionPdf(retencionDeMuestra(imp.tipo, hoy), config, borrador);
        }
        catch (e) {
            setFalla(mensaje(e, 'No se pudo armar la vista previa.'));
        }
    }
    async function guardar() {
        const motivoFalla = fueraDeRango ?? falta;
        if (motivoFalla) {
            setFalla(motivoFalla);
            return;
        }
        setGuardando(true);
        setFalla(null);
        try {
            if (modo === 'fabrica')
                await volverAFabrica(imp.clave, DOCUMENTO_COMPROBANTE, desde, motivo);
            else if (modo === 'corregir' && abierta)
                await corregirFormato(abierta.id, abierta.desde, motivo, contenido());
            else
                await nuevaVersionFormato(imp.clave, DOCUMENTO_COMPROBANTE, desde, motivo, contenido());
            toast(modo === 'fabrica' ? 'El comprobante vuelve al diseño de fábrica desde esa fecha.' : modo === 'corregir' ? 'Formato corregido.' : 'Versión nueva guardada.', 'success');
            onHecho();
        }
        catch (e) {
            setFalla(mensaje(e, 'No se pudo guardar el formato.'));
            setGuardando(false);
        }
    }
    const titulo = `${modo === 'nueva' ? 'Versión nueva' : modo === 'corregir' ? 'Corregir la vigente' : 'Volver a fábrica'} · comprobante de ${imp.nombre}`;
    return (_jsxs(Modal, { title: titulo, size: "lg", onClose: onClose, footer: (_jsxs(_Fragment, { children: [_jsx("span", { className: "hint", style: { marginRight: 'auto', color: 'var(--danger)', fontSize: '.8rem' }, children: falla ?? fueraDeRango ?? falta ?? '' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void vistaPrevia(), disabled: guardando, children: "Vista previa" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: modo === 'corregir' ? undefined : minDesde, max: "2100-12-31", disabled: modo === 'corregir', onChange: (e) => setDesde(e.target.value) }), _jsx("small", { className: "hint muted", children: modo === 'corregir' ? 'La vigente conserva su fecha.' : abierta ? `Después del ${fechaCorta(abierta.desde)}: la vigente cierra el día antes.` : 'Desde esta fecha se imprime así.' })] }), modo !== 'fabrica' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Orientaci\u00F3n" }), _jsxs("select", { className: "select", value: orientacion, onChange: (e) => setOrientacion(e.target.value === 'vertical' ? 'vertical' : 'horizontal'), children: [_jsx("option", { value: "horizontal", children: "Horizontal (la de f\u00E1brica)" }), _jsx("option", { value: "vertical", children: "Vertical" })] })] }))] }), modo === 'fabrica' ? (_jsxs("p", { className: "muted", style: { fontSize: '.84rem' }, children: ["Desde esa fecha, el comprobante de ", imp.nombre, " se imprime con el dise\u00F1o del sistema. La versi\u00F3n actual queda en el historial."] })) : (_jsxs(_Fragment, { children: [_jsxs("fieldset", { style: { border: 0, padding: 0, margin: '.4rem 0' }, children: [_jsxs("legend", { style: { fontWeight: 600, fontSize: '.86rem' }, children: ["Textos ", _jsx("span", { className: "muted", style: { fontWeight: 400 }, children: "(vac\u00EDo = el de f\u00E1brica)" })] }), CLAVES_TEXTO.map((k) => (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: NOMBRE_TEXTO[k] }), _jsx("textarea", { className: "input", rows: k === 'pie' ? 2 : 1, value: textos[k] ?? '', placeholder: fabrica[k] || '—', onChange: (e) => setTextos((t) => ({ ...t, [k]: e.target.value })) })] }, k)))] }), _jsxs("fieldset", { style: { border: 0, padding: 0, margin: '.4rem 0' }, children: [_jsxs("legend", { style: { fontWeight: 600, fontSize: '.86rem' }, children: ["R\u00F3tulos ", _jsx("span", { className: "muted", style: { fontWeight: 400 }, children: "(vac\u00EDo = el de f\u00E1brica)" })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '.4rem .6rem' }, children: Object.keys(ROTULOS_FABRICA).map((k) => (_jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { style: { fontSize: '.78rem' }, children: NOMBRE_ROTULO[k] }), _jsx("input", { className: "input", value: rotulos[k] ?? '', placeholder: ROTULOS_FABRICA[k], onChange: (e) => setRotulos((r) => ({ ...r, [k]: e.target.value })) })] }, k))) })] }), _jsx("div", { style: { margin: '.4rem 0' }, children: _jsxs(ListaChecksAcordeon, { titulo: "Columnas de la tabla del comprobante", conteoMarcados: columnas.filter((c) => c.visible).length, conteoTotal: columnas.length, inicialAbierto: true, children: [_jsxs("table", { className: "table", style: { fontSize: '.8rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 52 }, title: "Arrastra o usa \u2191\u2193 para reordenar", children: "Orden" }), _jsx("th", { children: "Se ve" }), _jsx("th", { children: "R\u00F3tulo" }), _jsx("th", { children: ROTULO_ORDEN }), _jsx("th", { children: "Ancho (pt)" })] }) }), _jsx("tbody", { children: columnas.map((c, i) => {
                                                const esArrastrada = dragIdx === i;
                                                const esDestino = dropIdx === i && dragIdx !== null && dragIdx !== i;
                                                return (_jsxs("tr", { draggable: dragListoIdx === i, onDragStart: (e) => {
                                                        setDragIdx(i);
                                                        setDropIdx(i);
                                                        e.dataTransfer.effectAllowed = 'move';
                                                        e.dataTransfer.setData('text/plain', c.campo);
                                                    }, onDragOver: (e) => {
                                                        e.preventDefault();
                                                        e.dataTransfer.dropEffect = 'move';
                                                        if (dropIdx !== i)
                                                            setDropIdx(i);
                                                    }, onDrop: (e) => {
                                                        e.preventDefault();
                                                        if (dragIdx != null)
                                                            moverColumna(dragIdx, i);
                                                        setDragIdx(null);
                                                        setDropIdx(null);
                                                        setDragListoIdx(null);
                                                    }, onDragEnd: () => { setDragIdx(null); setDropIdx(null); setDragListoIdx(null); }, style: {
                                                        opacity: esArrastrada ? 0.45 : 1,
                                                        background: esDestino ? 'rgba(245, 158, 11, 0.12)' : undefined,
                                                        boxShadow: esDestino ? 'inset 0 2px 0 var(--primary, #f59e0b)' : undefined,
                                                        transition: 'background .12s ease',
                                                    }, children: [_jsxs("td", { style: { whiteSpace: 'nowrap', userSelect: 'none' }, onMouseEnter: () => setDragListoIdx(i), onMouseLeave: () => { if (dragIdx === null)
                                                                setDragListoIdx(null); }, children: [_jsx("span", { title: "Arrastra para mover de posici\u00F3n", style: { cursor: 'grab', display: 'inline-block', padding: '0 4px', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '-1px' }, children: "\u22EE\u22EE" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '0 3px', fontSize: '.72rem', minHeight: 0 }, disabled: i === 0, "aria-label": `Subir ${c.rotulo}`, onClick: () => moverColumna(i, i - 1), children: "\u2191" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '0 3px', fontSize: '.72rem', minHeight: 0 }, disabled: i === columnas.length - 1, "aria-label": `Bajar ${c.rotulo}`, onClick: () => moverColumna(i, i + 1), children: "\u2193" })] }), _jsx("td", { children: _jsx("input", { type: "checkbox", checked: c.visible, "aria-label": `Mostrar ${c.rotulo}`, onChange: (e) => setColumnas((xs) => xs.map((x, j) => (j === i ? { ...x, visible: e.target.checked } : x))) }) }), _jsx("td", { children: _jsx("input", { className: "input", value: c.rotulo, onChange: (e) => setColumnas((xs) => xs.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x))) }) }), _jsx("td", { children: _jsx("input", { className: "input mono", style: { width: 60 }, inputMode: "numeric", value: c.orden, onChange: (e) => setColumnas((xs) => xs.map((x, j) => (j === i ? { ...x, orden: e.target.value } : x))) }) }), _jsx("td", { children: _jsx("input", { className: "input mono", style: { width: 70 }, inputMode: "decimal", value: c.ancho, placeholder: "auto", onChange: (e) => setColumnas((xs) => xs.map((x, j) => (j === i ? { ...x, ancho: e.target.value } : x))) }) })] }, c.campo));
                                            }) })] }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', marginTop: '.25rem' }, children: [_jsxs("small", { className: "hint muted", children: ["Arrastra desde \u22EE\u22EE, usa \u2191\u2193 o edita el n\u00FAmero de \u00AB", ROTULO_ORDEN, "\u00BB: ", AYUDA_ORDEN.charAt(0).toLowerCase(), AYUDA_ORDEN.slice(1)] }), ordenDesalineado && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.75rem' }, onClick: ordenarPorNumeros, children: "\u21BB Alinear lista por n\u00FAmero" }))] })] }) })] })), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: "Por qu\u00E9 cambia: queda en el historial" })] }), modo !== 'fabrica' && (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value), placeholder: "Providencia, ordenanza o instrucci\u00F3n que lo pide" })] }))] }));
}
