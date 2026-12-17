import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { norm } from './../../shared/lib/texto.js';
import { RAMOS_ORDENANZA, filasExcelAClasificador, sectorYRamoOrdenanza, } from './clasificadorSectorRamo.js';
import { SUJETOS_GT, cargarClasificador, corregirValorCodigo, crearClasificacion, crearCodigo, editarCodigo, faltaEnClasificacion, faltaEnCodigoNuevo, faltaEnValorCodigo, leerTablaPegada, listClasificaciones, listCodigos, nuevoValorCodigo, planCarga, resumenValor, valorVigenteCodigo, } from './clasificaciones.repository.js';
import { listEntes, opcionesImpuestoEnte } from './entes.repository.js';
import { desdeMinimo, fechaCorta, labelClave } from './parametrosR1.js';
import { listTarifas, r5Disponible } from './tarifas.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { numeroATexto } from './validarCarga.js';
import { AYUDA_ORDEN, ROTULO_ORDEN, rotuloAutor, rotuloMotivo, rotuloSujeto, rotuloUnidad, siglaSujeto } from './rotulos.js';
import { leerEntero, leerValorCodigo, normalizarClave, normalizarCodigo, pistaClave, pistaLeido } from './parametrosNumeros.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
const UNIDADES_MINIMO = ['UT', 'Bs', 'MMV'];
const nombreSujeto = (s) => (s ? siglaSujeto(s) : 'Todos los sujetos');
export function ParametrosClasificaciones({ puedeEditar, impuestoClave }) {
    const [clasificaciones, setClasificaciones] = useState(null);
    const [selId, setSelId] = useState(null);
    const [codigos, setCodigos] = useState(null);
    const [entes, setEntes] = useState([]);
    const [error, setError] = useState(null);
    const [q, setQ] = useState('');
    const [ramoFiltro, setRamoFiltro] = useState('');
    const [verInactivos, setVerInactivos] = useState(false);
    const [modal, setModal] = useState(null);
    const cargarClasificaciones = useCallback(async () => {
        try {
            const [ks, es] = await Promise.all([listClasificaciones(), listEntes().catch(() => [])]);
            const visibles = impuestoClave ? ks.filter((k) => k.impuestoClave === impuestoClave) : ks;
            setClasificaciones(visibles);
            setEntes(es);
            setError(null);
            setSelId((id) => (id && visibles.some((k) => k.id === id) ? id : visibles[0]?.id ?? null));
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer las clasificaciones.'));
        }
    }, [impuestoClave]);
    const cargarCodigos = useCallback(async (idActual = selId) => {
        if (!idActual) {
            setCodigos([]);
            return;
        }
        try {
            setCodigos(await listCodigos(idActual));
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los códigos.'));
        }
    }, [selId]);
    useEffect(() => { void cargarClasificaciones(); }, [cargarClasificaciones]);
    useEffect(() => {
        let cancelado = false;
        if (!selId) {
            setCodigos([]);
            return;
        }
        setCodigos(null);
        listCodigos(selId)
            .then((xs) => { if (!cancelado)
            setCodigos(xs); })
            .catch((e) => { if (!cancelado)
            setError(mensaje(e, 'No se pudieron leer los códigos.')); });
        return () => { cancelado = true; };
    }, [selId]);
    useRealtime(['retencion_clasificaciones'], () => { void cargarClasificaciones(); });
    useRealtime(['retencion_clasificacion_codigos', 'retencion_clasificacion_valores'], () => { void cargarCodigos(); });
    const sel = clasificaciones?.find((k) => k.id === selId) ?? null;
    const esMunicipal = sel?.impuestoClave === 'MUNICIPAL';
    const filtrados = useMemo(() => {
        const t = norm(q.trim());
        return (codigos ?? []).filter((c) => {
            if (!verInactivos && !c.activo)
                return false;
            const sr = esMunicipal ? sectorYRamoOrdenanza(c.codigo) : null;
            if (esMunicipal && ramoFiltro && sr?.clave !== ramoFiltro)
                return false;
            if (!t)
                return true;
            return norm(`${c.codigo} ${c.descripcion} ${sr?.sector ?? ''} ${sr?.ramo ?? ''}`).includes(t);
        });
    }, [codigos, q, verInactivos, esMunicipal, ramoFiltro]);
    const abierto = modal?.codigo ? codigos?.find((c) => c.id === modal.codigo?.id) ?? modal.codigo : undefined;
    async function alternar(c) {
        const nota = window.prompt(c.activo ? `¿Por qué se desactiva ${c.codigo}?` : `¿Por qué se reactiva ${c.codigo}?`);
        if (!nota?.trim())
            return;
        try {
            await editarCodigo(c.id, { activo: !c.activo, nota });
            toast(c.activo ? 'Código desactivado.' : 'Código activado.', 'success');
            void cargarCodigos();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo cambiar.'), 'error');
        }
    }
    return (_jsxs("div", { children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { void cargarClasificaciones(); void cargarCodigos(); }, children: "Reintentar" })] }), !clasificaciones && !error && _jsx("p", { className: "muted", children: "Leyendo las clasificaciones\u2026" }), clasificaciones && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.5rem' }, children: [clasificaciones.map((k) => (_jsx("button", { type: "button", className: `btn btn-sm ${k.id === selId ? 'btn-primary' : ''}`, "aria-pressed": k.id === selId, onClick: () => setSelId(k.id), style: k.activo ? undefined : { opacity: 0.6 }, children: k.nombre }, k.id))), clasificaciones.length === 0 && _jsxs("span", { className: "muted", children: ["No hay clasificaciones", impuestoClave ? ' de este impuesto' : '', "."] }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setModal({ tipo: 'clasificacion' }), children: "Nueva clasificaci\u00F3n" })] })), sel && (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.4rem' }, children: [_jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: [sel.impuestoClave ? labelClave(sel.impuestoClave) : '', sel.enteId ? ` · ${entes.find((e) => e.id === sel.enteId)?.nombre ?? 'ente'}` : '', sel.fuente ? ` · ${sel.fuente}` : ''] }), esMunicipal && (_jsx("div", { style: { minWidth: 230, flex: '1 1 240px' }, children: _jsx(SearchSelect, { options: [
                                        { value: '', label: 'Todos los sectores y ramos' },
                                        ...RAMOS_ORDENANZA.map((r) => ({
                                            value: r.clave,
                                            label: `${r.clave} · ${r.ramo}`,
                                            sublabel: `Sector ${r.sector}`,
                                        })),
                                    ], value: ramoFiltro, onChange: setRamoFiltro, placeholder: "Filtrar por Sector / Ramo\u2026" }) })), _jsx("input", { className: "input", style: { maxWidth: 260, marginLeft: 'auto' }, placeholder: "Buscar c\u00F3digo o descripci\u00F3n", "aria-label": "Buscar c\u00F3digo", value: q, onChange: (e) => setQ(e.target.value) }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', fontSize: '.8rem' }, children: [_jsx("input", { type: "checkbox", checked: verInactivos, onChange: (e) => setVerInactivos(e.target.checked) }), " Ver inactivos"] }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setModal({ tipo: 'codigo' }), children: "Nuevo c\u00F3digo" }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setModal({ tipo: 'carga' }), children: "\uD83D\uDCCA Importar Excel" })] }), !codigos && _jsx("p", { className: "muted", children: "Leyendo los c\u00F3digos\u2026" }), codigos && filtrados.length === 0 && _jsx("p", { className: "muted", children: codigos.length ? 'Ningún código coincide.' : 'Sin códigos: agrégalos o importa el clasificador en Excel.' }), filtrados.length > 0 && (_jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.8rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "C\u00F3digo" }), esMunicipal && _jsx("th", { children: "Sector / Ramo" }), _jsx("th", { children: "Descripci\u00F3n" }), _jsx("th", { children: "Valores de hoy" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: filtrados.map((c) => {
                                        const sr = esMunicipal ? sectorYRamoOrdenanza(c.codigo) : null;
                                        return (_jsxs("tr", { style: c.activo ? undefined : { opacity: 0.55 }, children: [_jsx("td", { className: "mono", children: c.codigo }), esMunicipal && (_jsx("td", { style: { fontSize: '.74rem' }, children: sr ? (_jsxs(_Fragment, { children: [_jsx("div", { style: { fontWeight: 600 }, children: sr.ramo }), _jsx("div", { className: "muted", children: sr.sector })] })) : _jsx("span", { className: "muted", children: "\u2014" }) })), _jsxs("td", { children: [c.descripcion, !c.activo && _jsx("span", { className: "muted", children: " \u00B7 inactivo" })] }), _jsxs("td", { style: { fontSize: '.76rem' }, children: [SUJETOS_GT.map((s) => {
                                                            const v = c.valores.find((x) => x.sujeto === s.key) ? valorVigenteCodigo(c.valores.filter((x) => x.sujeto === s.key), s.key) : null;
                                                            return v ? _jsxs("div", { children: [_jsxs("strong", { children: [nombreSujeto(s.key), ":"] }), " ", resumenValor(v)] }, s.key ?? 'todos') : null;
                                                        }), !c.valores.length && _jsx("span", { className: "muted", children: "Sin valores" })] }), _jsxs("td", { style: { whiteSpace: 'nowrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setModal({ tipo: 'valores', codigo: c }), children: "Valores" }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void alternar(c), children: c.activo ? 'Desactivar' : 'Activar' })] })] }, c.id));
                                    }) })] }) }))] })), modal?.tipo === 'valores' && abierto && _jsx(ValoresModal, { codigo: abierto, puedeEditar: puedeEditar, onClose: () => setModal(null), onCambio: () => void cargarCodigos() }), modal?.tipo === 'codigo' && sel && _jsx(CodigoModal, { clasificacion: sel, onClose: () => setModal(null), onHecho: () => { setModal(null); void cargarCodigos(); } }), modal?.tipo === 'carga' && sel && codigos && _jsx(CargaModal, { clasificacion: sel, codigos: codigos, onClose: () => setModal(null), onHecho: () => { setModal(null); void cargarCodigos(); } }), modal?.tipo === 'clasificacion' && _jsx(ClasificacionModal, { entes: entes, impuestoClave: impuestoClave, onClose: () => setModal(null), onHecho: (id) => { setModal(null); setSelId(id); void cargarClasificaciones(); } })] }));
}
const VALOR_VACIO = { sujeto: null, pct: null, basePct: 100, minimo: null, minimoUnidad: null, sustraendoFactor: null, fuente: null, nota: null };
const datosDe = (v, sujeto) => (v
    ? { sujeto, pct: v.pct, basePct: v.basePct, minimo: v.minimo, minimoUnidad: v.minimoUnidad, sustraendoFactor: v.sustraendoFactor, fuente: v.fuente, nota: v.nota }
    : { ...VALOR_VACIO, sujeto });
function ValoresModal({ codigo, puedeEditar, onClose, onCambio }) {
    const [editar, setEditar] = useState(null);
    return (_jsxs(Modal, { title: `${codigo.codigo} · ${codigo.descripcion}`, size: "xl", onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [SUJETOS_GT.map((s) => {
                const propios = codigo.valores.filter((v) => v.sujeto === s.key);
                const vig = valorVigenteCodigo(propios, s.key);
                return (_jsxs("div", { className: "card", style: { marginBottom: '.5rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsx("strong", { style: { fontSize: '.86rem' }, children: nombreSujeto(s.key) }), _jsx("span", { className: "mono", style: { fontSize: '.84rem' }, children: vig ? `${resumenValor(vig)} · desde ${fechaCorta(vig.desde)}` : _jsx("span", { className: "muted", children: "Sin valor vigente" }) }), puedeEditar && (_jsxs("span", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setEditar({ sujeto: s.key, modo: 'nuevo' }), children: "Nuevo valor desde\u2026" }), vig && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditar({ sujeto: s.key, modo: 'corregir' }), children: "Corregir" })] }))] }), vig?.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: vig.nota }), propios.length > 1 && (_jsxs("details", { style: { marginTop: '.3rem' }, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.78rem' }, children: ["Vigencias (", propios.length, ")"] }), propios.map((v) => (_jsxs("div", { style: { fontSize: '.76rem', padding: '.15rem 0' }, children: [fechaCorta(v.desde), " \u2013 ", v.hasta ? fechaCorta(v.hasta) : 'hoy', " \u00B7 ", resumenValor(v), " \u00B7 ", _jsxs("span", { className: "muted", children: [rotuloMotivo(v.motivo), " \u00B7 ", rotuloAutor(v.actualizadoPor)] })] }, v.id)))] }))] }, s.key ?? 'todos'));
            }), editar && (_jsx(ValorCodigoModal, { codigo: codigo, sujeto: editar.sujeto, modo: editar.modo, onClose: () => setEditar(null), onHecho: () => { setEditar(null); onCambio(); } }))] }));
}
function ValorCodigoModal({ codigo, sujeto, modo, onClose, onHecho }) {
    const propios = codigo.valores.filter((v) => v.sujeto === sujeto);
    const vig = valorVigenteCodigo(propios, sujeto);
    const minimo = modo === 'nuevo' ? desdeMinimo(propios[0] ?? null) : null;
    const inicial = datosDe(vig, sujeto);
    const [pct, setPct] = useState(numeroATexto(inicial.pct));
    const [basePct, setBasePct] = useState(numeroATexto(inicial.basePct));
    const [min, setMin] = useState(numeroATexto(inicial.minimo));
    const [unidad, setUnidad] = useState(inicial.minimoUnidad ?? 'UT');
    const [sustraendo, setSustraendo] = useState(numeroATexto(inicial.sustraendoFactor));
    const [fuente, setFuente] = useState(modo === 'corregir' ? inicial.fuente ?? '' : '');
    const [nota, setNota] = useState(modo === 'corregir' ? inicial.nota ?? '' : '');
    const [desde, setDesde] = useState(minimo && minimo > hoyIso() ? minimo : hoyIso());
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [tarifas, setTarifas] = useState(null);
    const [tarifaId, setTarifaId] = useState(vig?.tarifaId ?? '');
    useEffect(() => { r5Disponible().then((si) => (si ? listTarifas().then(setTarifas) : setTarifas(null))).catch(() => setTarifas(null)); }, []);
    const numeros = leerValorCodigo({ pct, basePct, minimo: min, sustraendo }, !!tarifaId);
    const datos = 'error' in numeros ? null : {
        ...(tarifas ? { tarifaId: tarifaId || null } : {}),
        sujeto, ...numeros.valor, minimoUnidad: numeros.valor.minimo == null ? null : unidad, fuente, nota,
    };
    const falta = 'error' in numeros ? numeros.error
        : faltaEnValorCodigo(datos, modo === 'nuevo' ? desde : '2000-01-01', motivo)
            ?? (minimo && modo === 'nuevo' && desde < minimo ? `El valor nuevo tiene que empezar el ${fechaCorta(minimo)} o después.` : null);
    async function guardar() {
        if (!datos || falta) {
            if (falta)
                toast(falta, 'error');
            return;
        }
        setGuardando(true);
        try {
            if (modo === 'corregir' && vig)
                await corregirValorCodigo(vig.id, datos, motivo);
            else
                await nuevoValorCodigo(codigo.id, datos, desde, motivo);
            toast(modo === 'corregir' ? 'Valor corregido.' : 'Valor guardado.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: `${codigo.codigo} · ${sujeto ? rotuloSujeto(sujeto) : 'Todos los sujetos'} · ${modo === 'nuevo' ? 'nuevo valor' : `corregir el vigente desde ${fechaCorta(vig?.desde)}`}`, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [tarifas && (_jsxs("div", { className: "form-row", style: { flex: '1 1 200px' }, children: [_jsx("label", { children: "Tasa" }), _jsxs("select", { className: "select", value: tarifaId, onChange: (e) => setTarifaId(e.target.value), children: [_jsx("option", { value: "", children: "Un % fijo" }), tarifas.filter((t) => t.activo).map((t) => _jsxs("option", { value: t.id, children: ["Tarifa \u00B7 ", t.nombre] }, t.id))] })] })), !tarifaId && _jsxs("div", { className: "form-row", style: { flex: '0 1 110px' }, children: [_jsx("label", { children: "%" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: pct, onChange: (e) => setPct(e.target.value) }), _jsx(Pista, { texto: pct })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 130px' }, children: [_jsx("label", { children: "Porci\u00F3n de la base (%)" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: basePct, onChange: (e) => setBasePct(e.target.value) }), _jsx(Pista, { texto: basePct })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 130px' }, children: [_jsx("label", { children: "M\u00EDnimo" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: min, onChange: (e) => setMin(e.target.value) }), _jsx(Pista, { texto: min })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 100px' }, children: [_jsx("label", { children: "Unidad" }), _jsx("select", { className: "select", value: unidad, onChange: (e) => setUnidad(e.target.value), children: UNIDADES_MINIMO.map((u) => _jsx("option", { value: u, children: rotuloUnidad(u) }, u)) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 150px' }, children: [_jsx("label", { children: "Factor del sustraendo" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: sustraendo, onChange: (e) => setSustraendo(e.target.value) }), _jsx(Pista, { texto: sustraendo })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [modo === 'nuevo' && _jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: minimo ?? undefined, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value) })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nota" }), _jsx("input", { className: "input", value: nota, onChange: (e) => setNota(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: motivo || 'error' in numeros ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
function Pista({ texto }) {
    const p = pistaLeido(texto, 0);
    return p ? _jsx("small", { className: "hint muted", children: p }) : null;
}
function CodigoModal({ clasificacion, onClose, onHecho }) {
    const [codigo, setCodigo] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [orden, setOrden] = useState('100');
    const [guardando, setGuardando] = useState(false);
    const ordenLeido = leerEntero(orden, 'la posición en la lista', 100);
    const pista = pistaClave(codigo, normalizarCodigo(codigo));
    const falta = 'error' in ordenLeido ? ordenLeido.error : faltaEnCodigoNuevo({ codigo, descripcion, orden: ordenLeido.valor });
    async function guardar() {
        if ('error' in ordenLeido || falta) {
            toast(falta ?? 'Revisa el código.', 'error');
            return;
        }
        setGuardando(true);
        try {
            await crearCodigo(clasificacion.id, { codigo, descripcion, orden: ordenLeido.valor });
            toast('Código creado. Cárgale sus valores con «Valores».', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: `Nuevo código · ${clasificacion.nombre}`, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 120px' }, children: [_jsx("label", { children: "C\u00F3digo" }), _jsx("input", { className: "input mono", value: codigo, onChange: (e) => setCodigo(e.target.value) }), pista && _jsx("small", { className: "hint muted", children: pista })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: ROTULO_ORDEN }), _jsx("input", { className: "input mono", type: "text", inputMode: "numeric", value: orden, onChange: (e) => setOrden(e.target.value) }), _jsxs("small", { className: "hint muted", children: [AYUDA_ORDEN, " Vac\u00EDo = 100."] })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Descripci\u00F3n" }), _jsx("input", { className: "input", value: descripcion, onChange: (e) => setDescripcion(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: codigo || descripcion || 'error' in ordenLeido ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
function CargaModal({ clasificacion, codigos, onClose, onHecho }) {
    const [crudo, setCrudo] = useState('');
    const [archivoNombre, setArchivoNombre] = useState(null);
    const [errorArchivo, setErrorArchivo] = useState(null);
    const fileRef = useRef(null);
    const [desde, setDesde] = useState(hoyIso());
    const [unidad, setUnidad] = useState(clasificacion.impuestoClave === 'MUNICIPAL' ? 'MMV' : 'UT');
    const [fuente, setFuente] = useState(clasificacion.fuente ?? '');
    const [motivo, setMotivo] = useState('');
    const [cargando, setCargando] = useState(false);
    const lectura = useMemo(() => leerTablaPegada(crudo), [crudo]);
    const plan = useMemo(() => planCarga(codigos, lectura.filas, desde), [codigos, lectura, desde]);
    const hayAlgo = plan.nuevos.length + plan.cambian.length > 0;
    const falta = !crudo.trim() ? 'Selecciona un archivo Excel (.xlsx / .csv) con las actividades del clasificador.'
        : !hayAlgo ? 'No hay códigos nuevos ni cambios que importar.'
            : !desde ? 'Indica desde qué fecha valen las alícuotas.'
                : !motivo.trim() ? 'Indica el motivo de la carga: queda en el historial.' : null;
    async function descargarPlantilla() {
        try {
            const xlsx = await import('xlsx-js-style');
            const ws = xlsx.utils.aoa_to_sheet([
                ['Código', 'Descripción', 'Alícuota (%)', 'Mínimo'],
                ['2.1.01', 'Industria de la carne', 1.0, 12],
                ['3.2.09.01', 'Detal de materiales y productos para la construcción, metálicos, no metálicos y otros', 2.0, 12],
            ]);
            ws['!cols'] = [{ wch: 14 }, { wch: 68 }, { wch: 14 }, { wch: 12 }];
            const wb = xlsx.utils.book_new();
            xlsx.utils.book_append_sheet(wb, ws, 'Clasificador');
            xlsx.writeFile(wb, 'plantilla-clasificador-isae.xlsx');
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo generar la plantilla Excel.'), 'error');
        }
    }
    async function leerArchivoExcel(e) {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file)
            return;
        setErrorArchivo(null);
        try {
            const xlsx = await import('xlsx-js-style');
            const buf = await file.arrayBuffer();
            const wb = xlsx.read(buf, { type: 'array' });
            const hojaNombre = wb.SheetNames[0];
            if (!hojaNombre)
                throw new Error('El archivo no contiene hojas.');
            const matriz = xlsx.utils.sheet_to_json(wb.Sheets[hojaNombre], { header: 1, defval: '' });
            const texto = filasExcelAClasificador(matriz);
            if (!texto.trim())
                throw new Error('La primera hoja no tiene filas con código y descripción.');
            setCrudo(texto);
            setArchivoNombre(file.name);
        }
        catch (err) {
            setArchivoNombre(null);
            setErrorArchivo(mensaje(err, 'No se pudo leer el archivo Excel o CSV.'));
        }
    }
    async function cargar() {
        if (falta) {
            toast(falta, 'error');
            return;
        }
        setCargando(true);
        try {
            const r = await cargarClasificador(clasificacion.id, plan, { desde, motivo, minimoUnidad: unidad, fuente });
            const resumen = `${r.creados} código(s) nuevo(s), ${r.actualizados} descripción(es) y ${r.valores} valor(es).`;
            if (r.fallas.length)
                toast(`Importado en parte: ${resumen} Fallaron ${r.fallas.length}: ${r.fallas.slice(0, 3).join(' · ')}`, 'error');
            else
                toast(`Clasificador importado: ${resumen}`, 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo importar el clasificador.'), 'error');
            setCargando(false);
        }
    }
    return (_jsxs(Modal, { title: `📊 Importar clasificador · ${clasificacion.nombre}`, size: "xl", onClose: () => !cargando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: cargando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void cargar(), disabled: !!falta || cargando, children: cargando ? 'Importando…' : 'Importar clasificador' })] })), children: [_jsxs("p", { className: "muted", style: { fontSize: '.82rem', marginTop: 0 }, children: ["Importa un archivo Excel (", _jsx("code", { children: ".xlsx" }), ", ", _jsx("code", { children: ".xls" }), ") o ", _jsx("code", { children: ".csv" }), " con las columnas ", _jsx("strong", { children: "C\u00F3digo" }), ", ", _jsx("strong", { children: "Descripci\u00F3n" }), ", ", _jsx("strong", { children: "Al\u00EDcuota (%)" }), " y ", _jsx("strong", { children: "M\u00EDnimo" }), ". La al\u00EDcuota y el m\u00EDnimo valen para todos los sujetos desde la fecha indicada."] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsx("input", { ref: fileRef, type: "file", accept: ".xlsx,.xls,.csv", onChange: (ev) => void leerArchivoExcel(ev), style: { display: 'none' } }), _jsx("button", { type: "button", className: "btn btn-primary btn-sm", onClick: () => fileRef.current?.click(), disabled: cargando, children: "\uD83D\uDCC2 Seleccionar archivo Excel (.xlsx / .csv)" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void descargarPlantilla(), disabled: cargando, children: "\u2B07 Descargar plantilla Excel" }), archivoNombre && (_jsxs("span", { className: "pill", style: { fontSize: '.76rem' }, children: ["\uD83D\uDCC4 ", archivoNombre] }))] }), errorArchivo && _jsx("p", { style: { color: 'var(--danger)', fontSize: '.8rem', margin: '0 0 .5rem' }, children: errorArchivo }), _jsxs("details", { style: { marginBottom: '.55rem' }, children: [_jsx("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.78rem' }, children: "O pegar filas manualmente (opcional)" }), _jsx("textarea", { className: "input mono", rows: 6, value: crudo, onChange: (e) => setCrudo(e.target.value), placeholder: 'Código\tDescripción\tAlícuota\tMínimo\n1.01\tActividad de ejemplo\t2,5\t10', style: { width: '100%', marginTop: '.35rem' } })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginTop: '.4rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 120px' }, children: [_jsx("label", { children: "M\u00EDnimo en" }), _jsx("select", { className: "select", value: unidad, onChange: (e) => setUnidad(e.target.value), children: UNIDADES_MINIMO.map((u) => _jsx("option", { value: u, children: rotuloUnidad(u) }, u)) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value), placeholder: "Ordenanza y gaceta" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: "Ej.: clasificador revisado por el contador" })] }), falta && _jsx("small", { className: "hint", style: { color: crudo.trim() ? 'var(--warning)' : undefined }, children: falta }), crudo.trim() && (_jsxs("div", { className: "card", style: { marginTop: '.4rem' }, children: [_jsx("strong", { style: { fontSize: '.86rem' }, children: "Vista previa" }), _jsxs("p", { style: { fontSize: '.82rem', margin: '.3rem 0' }, children: [plan.nuevos.length, " nuevo(s) \u00B7 ", plan.cambian.length, " cambian \u00B7 ", plan.iguales.length, " igual(es)", lectura.errores.length ? ` · ${lectura.errores.length} con error (no se cargan)` : ''] }), lectura.errores.length > 0 && (_jsx("ul", { style: { color: 'var(--danger)', fontSize: '.78rem', margin: '0 0 .4rem 1rem', padding: 0 }, children: lectura.errores.slice(0, 15).map((e, i) => _jsx("li", { children: e }, i)) })), _jsx("div", { style: { maxHeight: 260, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.76rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Qu\u00E9 pasa" }), _jsx("th", { children: "C\u00F3digo" }), _jsx("th", { children: "Descripci\u00F3n" }), _jsx("th", { children: "Al\u00EDcuota" }), _jsx("th", { children: "M\u00EDnimo" })] }) }), _jsxs("tbody", { children: [plan.nuevos.map((f) => _jsxs("tr", { children: [_jsx("td", { children: "Nuevo" }), _jsx("td", { className: "mono", children: f.codigo }), _jsx("td", { children: f.descripcion }), _jsx("td", { children: f.alicuota ?? '—' }), _jsx("td", { children: f.minimo ?? '—' })] }, `n${f.codigo}`)), plan.cambian.map((c) => {
                                            const v = c.cambiaValor ? valorVigenteCodigo(c.codigo.valores, null, desde) : null;
                                            const alicuota = c.fila.alicuota ?? (v?.tarifaId ? 'tarifa (se conserva)' : v?.pct != null ? `${v.pct} (se conserva)` : '—');
                                            const minimoTxt = c.fila.minimo ?? (v?.minimo != null ? `${v.minimo} ${v.minimoUnidad ?? ''} (se conserva)` : '—');
                                            return (_jsxs("tr", { children: [_jsx("td", { children: [c.cambiaDescripcion && 'descripción', c.cambiaValor && 'valor'].filter(Boolean).join(' y ') }), _jsx("td", { className: "mono", children: c.fila.codigo }), _jsx("td", { children: c.fila.descripcion }), _jsx("td", { children: alicuota }), _jsx("td", { children: minimoTxt })] }, `c${c.fila.codigo}`));
                                        })] })] }) })] }))] }));
}
function ClasificacionModal({ entes, impuestoClave, onClose, onHecho }) {
    const [nombre, setNombre] = useState('');
    const [escrita, setEscrita] = useState('');
    const clave = normalizarClave(escrita);
    const pista = pistaClave(escrita, clave);
    const [impuesto, setImpuesto] = useState(impuestoClave ?? '');
    const [enteId, setEnteId] = useState('');
    const [fuente, setFuente] = useState('');
    const [impuestos, setImpuestos] = useState([]);
    const [guardando, setGuardando] = useState(false);
    useEffect(() => { opcionesImpuestoEnte().then(setImpuestos).catch(() => undefined); }, []);
    const datos = { clave: clave || null, nombre, impuestoClave: impuesto || null, enteId: enteId || null, fuente };
    const falta = faltaEnClasificacion(datos);
    async function guardar() {
        setGuardando(true);
        try {
            const id = await crearClasificacion(datos);
            toast('Clasificación creada.', 'success');
            onHecho(id);
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: "Nueva clasificaci\u00F3n", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: nombre, onChange: (e) => setNombre(e.target.value), placeholder: "Ej.: Actividades econ\u00F3micas \u00B7 Municipio \u2026" })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Impuesto" }), _jsxs("select", { className: "select", value: impuesto, onChange: (e) => setImpuesto(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), impuestos.map((i) => _jsx("option", { value: i.clave, children: i.nombre ?? labelClave(i.clave) }, i.clave))] })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px' }, children: [_jsx("label", { children: "Ente" }), _jsxs("select", { className: "select", value: enteId, onChange: (e) => setEnteId(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), entes.filter((e) => e.activo).map((e) => _jsx("option", { value: e.id, children: e.nombre }, e.id))] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Clave" }), _jsx("input", { className: "input mono", value: escrita, onChange: (e) => setEscrita(e.target.value), placeholder: "Ej.: ISAE otro municipio" }), pista && _jsx("small", { className: "hint muted", children: pista })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: nombre || escrita ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
