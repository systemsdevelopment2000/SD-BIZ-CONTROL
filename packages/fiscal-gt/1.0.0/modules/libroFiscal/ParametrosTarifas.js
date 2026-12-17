import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { crearTarifa, faltaEnTarifa, faltaEnTramos, guardarTramos, listTarifas, nuevaVersionTarifa, probarTarifa, publicarVersion, quitarTramo, revisarTramos, revisarVersion, versionAplicable, } from './tarifas.repository.js';
import { desdeMinimo, fechaCorta } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { numeroATexto } from './validarCarga.js';
import { rotuloMotivo, rotuloUnidad } from './rotulos.js';
import { faltaPositivo, filasATramos, leerObligatorio, leerOpcional, normalizarClave, pistaClave, pistaLeido } from './parametrosNumeros.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosTarifas({ puedeEditar, impuestoClave }) {
    const [tarifas, setTarifas] = useState(null);
    const [error, setError] = useState(null);
    const [nueva, setNueva] = useState(false);
    const cargar = useCallback(async () => {
        try {
            const xs = await listTarifas();
            setTarifas(impuestoClave ? xs.filter((t) => t.impuestoClave === impuestoClave) : xs);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer las tarifas.'));
        }
    }, [impuestoClave]);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_tarifas', 'retencion_tarifa_versiones', 'retencion_tarifa_tramos'], () => { void cargar(); });
    return (_jsxs("div", { children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !tarifas && !error && _jsx("p", { className: "muted", children: "Leyendo las tarifas\u2026" }), tarifas?.length === 0 && _jsxs("p", { className: "muted", style: { fontSize: '.82rem' }, children: ["Sin tarifas", impuestoClave ? ' de este impuesto' : '', "."] }), tarifas?.map((t) => _jsx(TarifaCard, { tarifa: t, puedeEditar: puedeEditar, onCambio: () => void cargar() }, t.id)), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setNueva(true), children: "Nueva tarifa" }), nueva && _jsx(NuevaTarifaModal, { impuestoClave: impuestoClave ?? null, onClose: () => setNueva(false), onHecho: () => { setNueva(false); void cargar(); } })] }));
}
function TarifaCard({ tarifa, puedeEditar, onCambio }) {
    const [selId, setSelId] = useState(tarifa.versiones[0]?.id ?? null);
    const [nuevaVersion, setNuevaVersion] = useState(false);
    const [probar, setProbar] = useState(false);
    useEffect(() => { if (!tarifa.versiones.some((v) => v.id === selId))
        setSelId(tarifa.versiones[0]?.id ?? null); }, [tarifa.versiones, selId]);
    const sel = tarifa.versiones.find((v) => v.id === selId) ?? null;
    const aplicable = versionAplicable(tarifa);
    return (_jsxs("div", { className: "card", style: { marginBottom: '.5rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsx("strong", { children: tarifa.nombre }), _jsxs("span", { className: "muted", style: { fontSize: '.78rem' }, children: ["Montos en ", rotuloUnidad(tarifa.unidad), " \u00B7 ", aplicable ? `aplica la versión desde el ${fechaCorta(aplicable.desde)}` : 'ninguna versión publicada: todavía no se aplica'] })] }), tarifa.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: tarifa.nota }), _jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', margin: '.4rem 0' }, children: [tarifa.versiones.map((v) => (_jsxs("button", { type: "button", className: `btn btn-sm ${v.id === selId ? 'btn-primary' : ''}`, onClick: () => setSelId(v.id), children: ["Desde ", fechaCorta(v.desde), " \u00B7 ", v.cerrada ? 'publicada' : 'sin publicar'] }, v.id))), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setNuevaVersion(true), children: "Nueva versi\u00F3n desde\u2026" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setProbar(true), children: "Probar" })] }), sel && _jsx(EditorTramos, { tarifa: tarifa, version: sel, puedeEditar: puedeEditar, onCambio: onCambio }), !sel && _jsx("p", { className: "muted", style: { fontSize: '.8rem' }, children: "Sin versiones: crea la primera con \u00ABNueva versi\u00F3n desde\u2026\u00BB." }), nuevaVersion && _jsx(NuevaVersionModal, { tarifa: tarifa, onClose: () => setNuevaVersion(false), onHecho: (id) => { setNuevaVersion(false); setSelId(id); onCambio(); } }), probar && _jsx(ProbarTarifaModal, { tarifa: tarifa, onClose: () => setProbar(false) })] }));
}
const COLUMNA_TRAMO = { desde: 'Más de', hasta: 'Hasta', pct: '%', sustraendo: 'Sustraendo' };
const aFila = (t) => ({ id: t.id, desde: numeroATexto(t.desdeMonto), hasta: numeroATexto(t.hastaMonto), pct: numeroATexto(t.pct), sustraendo: numeroATexto(t.sustraendo) });
function EditorTramos({ tarifa, version, puedeEditar, onCambio }) {
    const editable = puedeEditar && !version.cerrada;
    const [filas, setFilas] = useState(version.tramos.map(aFila));
    const [versionIdActual, setVersionIdActual] = useState(version.id);
    const [trabajando, setTrabajando] = useState(false);
    const tramosServidor = useMemo(() => version.tramos.map(aFila), [version.tramos]);
    const cambio = JSON.stringify(filas) !== JSON.stringify(tramosServidor);
    useEffect(() => {
        if (version.id !== versionIdActual) {
            setVersionIdActual(version.id);
            setFilas(tramosServidor);
        }
        else if (!cambio) {
            setFilas(tramosServidor);
        }
    }, [version.id, versionIdActual, tramosServidor, cambio]);
    const leidos = useMemo(() => filasATramos(filas), [filas]);
    const ilegible = 'error' in leidos ? leidos.error : null;
    const faltaGuardar = ilegible ?? ('valor' in leidos ? faltaEnTramos(leidos.valor) : null);
    const problemas = 'error' in leidos ? [leidos.error] : revisarTramos(leidos.valor);
    const set = (i, p) => setFilas((xs) => xs.map((x, j) => (j === i ? { ...x, ...p } : x)));
    async function quitar(i) {
        const f = filas[i];
        if (!f.id) {
            setFilas((xs) => xs.filter((_, j) => j !== i));
            return;
        }
        try {
            await quitarTramo(f.id);
            toast('Tramo quitado.', 'success');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo quitar.'), 'error');
        }
    }
    async function guardar() {
        if ('error' in leidos || faltaGuardar) {
            toast(faltaGuardar ?? 'Revisa los tramos.', 'error');
            return;
        }
        setTrabajando(true);
        try {
            await guardarTramos(version.id, leidos.valor);
            toast('Tramos guardados.', 'success');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudieron guardar.'), 'error');
        }
        finally {
            setTrabajando(false);
        }
    }
    async function publicar() {
        setTrabajando(true);
        try {
            const enBase = await revisarVersion(version.id);
            if (enBase.length) {
                toast(`La base no deja publicar: ${enBase.join('; ')}.`, 'error');
                return;
            }
            if (!window.confirm('Al publicar, los tramos ya no cambian y la tarifa se aplica desde su fecha. ¿Publicar?'))
                return;
            await publicarVersion(version.id);
            toast('Versión publicada.', 'success');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo publicar.'), 'error');
        }
        finally {
            setTrabajando(false);
        }
    }
    return (_jsxs("div", { children: [_jsxs("div", { className: "muted", style: { fontSize: '.76rem', marginBottom: '.3rem' }, children: [rotuloMotivo(version.motivo), version.fuente ? ` · ${version.fuente}` : ''] }), _jsxs("table", { className: "table", style: { fontSize: '.8rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsxs("th", { children: ["M\u00E1s de (", rotuloUnidad(tarifa.unidad), ")"] }), _jsxs("th", { children: ["Hasta (", rotuloUnidad(tarifa.unidad), ")", editable && _jsx("div", { className: "muted", style: { fontWeight: 400, fontSize: '.72rem' }, children: "Vac\u00EDo = sin tope" })] }), _jsx("th", { children: "%" }), _jsxs("th", { children: ["Sustraendo (", rotuloUnidad(tarifa.unidad), ")"] }), editable && _jsx("th", { "aria-label": "Quitar" })] }) }), _jsx("tbody", { children: filas.map((f, i) => (_jsxs("tr", { children: [['desde', 'hasta', 'pct', 'sustraendo'].map((k) => (_jsx("td", { children: editable
                                        ? _jsxs(_Fragment, { children: [_jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: f[k], placeholder: k === 'hasta' ? 'sin tope' : '', onChange: (e) => set(i, { [k]: e.target.value }), "aria-label": COLUMNA_TRAMO[k] }), pistaLeido(f[k], 0) && _jsx("small", { className: "hint muted", children: pistaLeido(f[k], 0) })] })
                                        : (k === 'hasta' && !f.hasta ? 'sin tope' : f[k]) }, k))), editable && _jsx("td", { children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void quitar(i), children: "Quitar" }) })] }, f.id ?? `n${i}`))) })] }), editable && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginTop: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setFilas((xs) => [...xs, { desde: xs.length ? xs[xs.length - 1].hasta : '0', hasta: '', pct: '', sustraendo: '0' }]), children: "Agregar tramo" }), _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => void guardar(), disabled: !cambio || !!faltaGuardar || trabajando, children: "Guardar tramos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => void publicar(), disabled: cambio || problemas.length > 0 || trabajando, children: "Publicar" })] })), editable && cambio && faltaGuardar && _jsxs("small", { className: "hint", style: { color: 'var(--warning)', display: 'block' }, children: ["No se puede guardar: ", faltaGuardar] }), editable && (problemas.length > 0
                ? _jsx("ul", { style: { color: 'var(--warning)', fontSize: '.78rem', margin: '.3rem 0 0 1rem', padding: 0 }, children: problemas.map((p, i) => _jsx("li", { children: p }, i)) })
                : _jsxs("small", { className: "hint", style: { color: 'var(--success)' }, children: ["Los tramos est\u00E1n completos", cambio ? ': guárdalos antes de publicar.' : '.'] }))] }));
}
function NuevaVersionModal({ tarifa, onClose, onHecho }) {
    const ultima = tarifa.versiones[0] ?? null;
    const minimo = desdeMinimo(ultima);
    const [desde, setDesde] = useState(minimo && minimo > hoyIso() ? minimo : hoyIso());
    const [motivo, setMotivo] = useState('');
    const [fuente, setFuente] = useState('');
    const [copiar, setCopiar] = useState(!!ultima?.tramos.length);
    const [guardando, setGuardando] = useState(false);
    const falta = !desde ? 'Indica desde qué fecha vale la versión.'
        : minimo && desde < minimo ? `La versión nueva tiene que empezar el ${fechaCorta(minimo)} o después.`
            : !motivo.trim() ? 'Indica el motivo: queda en el historial.' : null;
    async function crear() {
        if (falta) {
            toast(falta, 'error');
            return;
        }
        setGuardando(true);
        try {
            const id = await nuevaVersionTarifa(tarifa.id, desde, motivo, { fuente, copiarTramos: copiar ? ultima?.tramos : undefined });
            toast('Versión creada sin publicar.', 'success');
            onHecho(id);
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: `${tarifa.nombre} · nueva versión`, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void crear(), disabled: guardando || !!falta, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: minimo ?? undefined, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value), placeholder: "Decreto, gaceta" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), !!ultima?.tramos.length && _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', fontSize: '.84rem' }, children: [_jsx("input", { type: "checkbox", checked: copiar, onChange: (e) => setCopiar(e.target.checked) }), " Copiar los tramos de la versi\u00F3n del ", fechaCorta(ultima.desde)] }), falta && _jsx("small", { className: "hint", style: { color: motivo ? 'var(--warning)' : undefined, display: 'block' }, children: falta })] }) }));
}
function ProbarTarifaModal({ tarifa, onClose }) {
    const [base, setBase] = useState('');
    const [fecha, setFecha] = useState(hoyIso());
    const [ut, setUt] = useState('');
    const [res, setRes] = useState(null);
    useEffect(() => {
        if (tarifa.unidad !== 'UT')
            return;
        let vivo = true;
        import('./parametros.repository.js').then(async ({ r3Disponible, parametroEnFecha }) => {
            if (!(await r3Disponible()) || !vivo)
                return;
            const v = await parametroEnFecha(null, 'ut', fecha);
            if (!vivo)
                return;
            setUt(typeof v === 'number' ? numeroATexto(v) : '');
        }).catch(() => undefined);
        return () => { vivo = false; };
    }, [tarifa.unidad, fecha]);
    const baseLeida = leerObligatorio(base, 'la base', 'Indica la base.');
    const utLeida = leerOpcional(ut, 'la UT');
    const errorPrueba = 'error' in baseLeida ? baseLeida.error
        : 'error' in utLeida ? utLeida.error
            : faltaPositivo(baseLeida.valor, 'la base') ?? (tarifa.unidad === 'UT' ? faltaPositivo(utLeida.valor, 'la UT') : null);
    async function probar() {
        if (errorPrueba || 'error' in baseLeida || 'error' in utLeida) {
            toast(errorPrueba ?? 'Revisa la base y la UT.', 'error');
            return;
        }
        try {
            const r = await probarTarifa(tarifa.id, baseLeida.valor, utLeida.valor, fecha);
            setRes(r ?? 'nada');
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo probar.'), 'error');
        }
    }
    return (_jsxs(Modal, { title: `Probar ${tarifa.nombre}`, onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { children: "Base (Bs)" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: base, onChange: (e) => setBase(e.target.value) }), pistaLeido(base) && _jsx("small", { className: "hint muted", children: pistaLeido(base) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 150px', margin: 0 }, children: [_jsx("label", { children: "Fecha" }), _jsx("input", { className: "input", type: "date", value: fecha, onChange: (e) => setFecha(e.target.value) })] }), tarifa.unidad === 'UT' && _jsxs("div", { className: "form-row", style: { flex: '0 1 110px', margin: 0 }, children: [_jsx("label", { children: "UT (Bs)" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: ut, onChange: (e) => setUt(e.target.value) }), pistaLeido(ut) && _jsx("small", { className: "hint muted", children: pistaLeido(ut) })] }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void probar(), disabled: !!errorPrueba, children: "Probar" })] }), errorPrueba && _jsx("small", { className: "hint", style: { color: base.trim() || ut.trim() ? 'var(--warning)' : undefined }, children: errorPrueba }), res === 'nada' && _jsx("p", { className: "muted", style: { marginTop: '.5rem' }, children: "Sin resultado: no hay versi\u00F3n publicada para esa fecha, o falta la UT." }), res && res !== 'nada' && (_jsxs("div", { className: "card", style: { marginTop: '.5rem' }, children: [_jsxs("div", { children: ["Tramo: m\u00E1s de ", res.desdeMonto, " hasta ", res.hastaMonto ?? 'sin tope', " ", rotuloUnidad(tarifa.unidad), " \u00B7 ", res.pct, " % \u00B7 sustraendo ", res.sustraendo.toLocaleString('es-VE'), " Bs"] }), _jsxs("div", { className: "mono", style: { fontSize: '1.2rem', fontWeight: 700 }, children: ["Retenci\u00F3n: ", res.monto.toLocaleString('es-VE', { minimumFractionDigits: 2 }), " Bs"] })] }))] }));
}
function NuevaTarifaModal({ impuestoClave, onClose, onHecho }) {
    const [escrita, setEscrita] = useState('');
    const clave = normalizarClave(escrita);
    const [nombre, setNombre] = useState('');
    const [unidad, setUnidad] = useState('UT');
    const [fuente, setFuente] = useState('');
    const [guardando, setGuardando] = useState(false);
    const falta = faltaEnTarifa({ clave, nombre, unidad });
    const pista = pistaClave(escrita, clave);
    async function crear() {
        if (falta) {
            toast(falta, 'error');
            return;
        }
        setGuardando(true);
        try {
            await crearTarifa({ clave, nombre, impuestoClave, unidad, fuente });
            toast('Tarifa creada: agrégale su primera versión.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: "Nueva tarifa", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void crear(), disabled: guardando || !!falta, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Clave" }), _jsx("input", { className: "input mono", value: escrita, onChange: (e) => setEscrita(e.target.value), placeholder: "Ej.: tarifa 1 ISLR" }), pista && _jsx("small", { className: "hint muted", children: pista })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 100px' }, children: [_jsx("label", { children: "Unidad" }), _jsx("select", { className: "select", value: unidad, onChange: (e) => setUnidad(e.target.value), children: ['UT', 'Bs'].map((u) => _jsx("option", { value: u, children: rotuloUnidad(u) }, u)) })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: nombre, onChange: (e) => setNombre(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: escrita || nombre ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
