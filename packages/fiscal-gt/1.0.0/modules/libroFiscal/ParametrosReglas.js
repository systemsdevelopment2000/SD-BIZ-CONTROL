import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { CAMPOS_MONTO, OPERACIONES_PASO, PIEZAS, VALORES_PIEZA } from './motorReglas.js';
import { activarRegla, crearRegla, faltaEnEstadoRegla, faltaEnReglaNueva, guardarCondicion, guardarPaso, listReglas, nuevaVersionRegla, quitarCondicion, quitarPaso, retirarRegla, } from './reglas.repository.js';
import { cargarDatosPrueba, correrPrueba, loQueUsa } from './probarRegla.js';
import { desdeMinimo, fechaCorta } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { entradaDePrueba, leerPrioridad, pistaLeido } from './parametrosNumeros.js';
import { AYUDA_ACCION, ESTADO_REGLA, NOMBRE_MONTO, NOMBRE_OPERACION, NOMBRE_OPERADOR, NOMBRE_PIEZA, PASO_LEGIBLE, ROTULO_VALOR, TOPE_MAXIMO, detalleFoto, fraseCondicion, frasePaso, rotuloAutor, rotuloDatoFoto, rotuloImpuesto, rotuloMotivo, rotuloParametro, rotuloSujeto, sinRotulo, } from './rotulos.js';
import { condicionDeForm, formCondicionVacio, formDePaso, valoresDeForm } from './formularioRegla.js';
import { listClavesParametro, parametroEnFecha, r3Disponible } from './parametros.repository.js';
import { listClasificaciones, r4Disponible } from './clasificaciones.repository.js';
import { listTarifas, r5Disponible } from './tarifas.repository.js';
import { ListaChecksAcordeon } from './SupuestosIvaAcordeon.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
const COLOR = { en_prueba: 'var(--warning)', vigente: 'var(--success)', retirada: 'var(--text-muted)' };
const SIN_CATALOGOS = { parametros: [], clasificaciones: [], tarifas: [], vigentes: {} };
function parametrosDe(reglas) {
    const xs = new Set();
    for (const r of reglas)
        for (const p of r.pasos)
            for (const k of ['parametro', 'supuestos'])
                if (typeof p.valores?.[k] === 'string')
                    xs.add(p.valores[k]);
    return [...xs];
}
export function ParametrosReglas({ puedeEditar, impuestoClave }) {
    const [reglas, setReglas] = useState(null);
    const [error, setError] = useState(null);
    const [selId, setSelId] = useState(null);
    const [accion, setAccion] = useState(null);
    const [cat, setCat] = useState(SIN_CATALOGOS);
    const cargar = useCallback(async () => {
        try {
            const xs = await listReglas(impuestoClave);
            setReglas(xs);
            setError(null);
            setSelId((id) => (id && xs.some((r) => r.id === id) ? id : xs.find((r) => r.estado === 'vigente')?.id ?? xs[0]?.id ?? null));
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer las reglas.'));
        }
    }, [impuestoClave]);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_reglas', 'retencion_regla_condiciones', 'retencion_regla_pasos'], () => { void cargar(); });
    const claves = useMemo(() => parametrosDe(reglas ?? []).join(','), [reglas]);
    useEffect(() => {
        let vivo = true;
        void (async () => {
            const [con3, con4, con5] = await Promise.all([r3Disponible(), r4Disponible(), r5Disponible()]).catch(() => [false, false, false]);
            const [ps, cs, ts] = await Promise.all([
                con3 ? listClavesParametro().catch(() => []) : [],
                con4 ? listClasificaciones().catch(() => []) : [],
                con5 ? listTarifas().catch(() => []) : [],
            ]);
            const vigentes = {};
            if (con3) {
                for (const k of claves.split(',').filter(Boolean)) {
                    const v = await parametroEnFecha(impuestoClave, k, hoyIso()).catch(() => null);
                    if (typeof v === 'number')
                        vigentes[k] = v;
                }
            }
            if (!vivo)
                return;
            setCat({
                parametros: ps.filter((p) => p.activo && p.tipoValor === 'numero').map((p) => ({ clave: p.clave, nombre: p.nombre })),
                clasificaciones: cs.filter((c) => c.activo && c.clave && (!c.impuestoClave || c.impuestoClave === impuestoClave)).map((c) => ({ clave: c.clave, nombre: c.nombre })),
                tarifas: ts.filter((t) => t.activo && (!t.impuestoClave || t.impuestoClave === impuestoClave)).map((t) => ({ clave: t.clave, nombre: t.nombre })),
                vigentes,
            });
        })();
        return () => { vivo = false; };
    }, [impuestoClave, claves]);
    const sel = reglas?.find((r) => r.id === selId) ?? null;
    const editable = puedeEditar && sel?.estado === 'en_prueba';
    return (_jsxs("div", { children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !reglas && !error && _jsx("p", { className: "muted", children: "Leyendo las reglas\u2026" }), reglas && (_jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.4rem' }, children: [reglas.map((r) => (_jsxs("button", { type: "button", className: `btn btn-sm ${r.id === selId ? 'btn-primary' : ''}`, "aria-pressed": r.id === selId, onClick: () => setSelId(r.id), children: [r.nombre, " \u00B7 versi\u00F3n ", r.version, " \u00B7 ", _jsx("span", { style: { color: r.id === selId ? undefined : COLOR[r.estado] }, children: ESTADO_REGLA[r.estado].nombre })] }, r.id))), reglas.length === 0 && _jsx("span", { className: "muted", children: "Sin reglas: el registro calcula como siempre." }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setAccion('nueva'), children: "Nueva regla" })] })), sel && (_jsxs("div", { className: "card", style: { margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsxs("strong", { children: [sel.nombre, " \u00B7 versi\u00F3n ", sel.version] }), _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: [ESTADO_REGLA[sel.estado].nombre, " \u00B7 desde el ", fechaCorta(sel.desde), sel.hasta ? ` hasta el ${fechaCorta(sel.hasta)}` : '', " \u00B7 se revisa en el lugar ", sel.prioridad] })] }), _jsxs("div", { className: "muted", style: { fontSize: '.76rem' }, children: [rotuloMotivo(sel.motivo), " \u00B7 ", rotuloAutor(sel.actualizadoPor)] }), _jsx("p", { className: "hint muted", style: { fontSize: '.76rem', margin: '.2rem 0' }, children: ESTADO_REGLA[sel.estado].ayuda }), _jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', margin: '.4rem 0' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", title: AYUDA_ACCION.probar, onClick: () => setAccion('probar'), children: "Probar la regla" }), puedeEditar && sel.estado === 'en_prueba' && _jsx("button", { type: "button", className: "btn btn-sm", title: AYUDA_ACCION.activar, onClick: () => setAccion('activar'), children: "Activar" }), puedeEditar && sel.estado === 'vigente' && _jsx("button", { type: "button", className: "btn btn-sm", title: AYUDA_ACCION.retirar, onClick: () => setAccion('retirar'), children: "Retirar" }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", title: AYUDA_ACCION.nuevaVersion, onClick: () => setAccion('version'), children: "Nueva versi\u00F3n desde\u2026" })] }), _jsxs("ul", { className: "hint muted", style: { fontSize: '.74rem', margin: '0 0 .4rem 1rem', padding: 0 }, children: [_jsx("li", { children: AYUDA_ACCION.probar }), puedeEditar && sel.estado === 'en_prueba' && _jsx("li", { children: AYUDA_ACCION.activar }), puedeEditar && sel.estado === 'vigente' && _jsx("li", { children: AYUDA_ACCION.retirar }), puedeEditar && _jsx("li", { children: AYUDA_ACCION.nuevaVersion })] }), _jsx(Condiciones, { regla: sel, editable: editable, cat: cat, onCambio: () => void cargar() }), _jsx(Pasos, { regla: sel, editable: editable, cat: cat, onCambio: () => void cargar() })] })), accion === 'nueva' && _jsx(NuevaReglaModal, { impuestoClave: impuestoClave, onClose: () => setAccion(null), onHecho: (id) => { setAccion(null); setSelId(id); void cargar(); } }), sel && (accion === 'activar' || accion === 'retirar' || accion === 'version') && (_jsx(EstadoReglaModal, { regla: sel, accion: accion, onClose: () => setAccion(null), onHecho: (id) => { setAccion(null); if (id)
                    setSelId(id); void cargar(); } })), sel && accion === 'probar' && _jsx(ProbarModal, { regla: sel, cat: cat, onClose: () => setAccion(null) })] }));
}
function Condiciones({ regla, editable, cat, onCambio }) {
    const [f, setF] = useState(formCondicionVacio());
    const lista = VALORES_PIEZA[f.pieza];
    const multiple = f.operador === 'en' || f.operador === 'no_en';
    const leido = condicionDeForm(f);
    const set = (p) => setF((x) => ({ ...x, ...p }));
    async function agregar() {
        if ('error' in leido) {
            toast(leido.error, 'error');
            return;
        }
        try {
            await guardarCondicion(regla.id, leido.condicion);
            toast('Condición agregada.', 'success');
            setF(formCondicionVacio(f.pieza));
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
        }
    }
    async function quitar(i) {
        try {
            await quitarCondicion(regla.idsCondiciones[i]);
            toast('Condición quitada.', 'success');
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo quitar.'), 'error');
        }
    }
    return (_jsxs("div", { style: { marginTop: '.4rem' }, children: [_jsx("strong", { style: { fontSize: '.84rem' }, children: "Cu\u00E1ndo se aplica" }), regla.condiciones.length === 0 && _jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: '.2rem 0' }, children: "Siempre (sin condiciones)." }), regla.condiciones.map((c, i) => (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', fontSize: '.8rem', padding: '.15rem 0' }, children: [_jsxs("span", { style: { flex: 1 }, children: ["\u2022 ", fraseCondicion(c)] }), editable && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void quitar(i), children: "Quitar" })] }, regla.idsCondiciones[i] ?? i))), editable && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: '.3rem' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 220px' }, children: [_jsx("label", { children: "Qu\u00E9 se mira" }), _jsx("select", { className: "select", value: f.pieza, onChange: (e) => setF(formCondicionVacio(e.target.value)), children: PIEZAS.map((p) => _jsx("option", { value: p, children: NOMBRE_PIEZA[p] }, p)) })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 160px' }, children: [_jsx("label", { children: "C\u00F3mo" }), _jsx("select", { className: "select", value: f.operador, onChange: (e) => set({ operador: e.target.value, elegidos: f.elegidos.slice(0, e.target.value === 'en' || e.target.value === 'no_en' ? undefined : 1) }), children: (lista ? ['es', 'no_es', 'en', 'no_en'] : ['es', 'no_es']).map((o) => (_jsx("option", { value: o, children: f.pieza === 'monto_minimo' ? (o === 'es' ? 'llega a' : 'no llega a') : NOMBRE_OPERADOR[o] }, o))) })] }), lista && !multiple && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Valor" }), _jsxs("select", { className: "select", value: f.elegidos[0] ?? '', onChange: (e) => set({ elegidos: e.target.value ? [e.target.value] : [] }), children: [_jsx("option", { value: "", children: "\u2014 elige \u2014" }), lista.map((v) => _jsx("option", { value: v, children: ROTULO_VALOR[f.pieza]?.[v] ?? sinRotulo(v) }, v))] })] })), lista && multiple && (_jsx("div", { className: "form-row", style: { margin: 0, flex: '1 1 260px' }, children: _jsx(ListaChecksAcordeon, { titulo: "Valores de la condici\u00F3n", conteoMarcados: f.elegidos.length, conteoTotal: lista.length, inicialAbierto: f.elegidos.length > 0, children: _jsx("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: lista.map((v) => (_jsxs("label", { style: { display: 'inline-flex', gap: '.25rem', alignItems: 'center', fontSize: '.8rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: f.elegidos.includes(v), onChange: (e) => set({ elegidos: e.target.checked ? [...f.elegidos, v] : f.elegidos.filter((x) => x !== v) }) }), ROTULO_VALOR[f.pieza]?.[v] ?? sinRotulo(v)] }, v))) }) }) })), f.pieza === 'clasificacion' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Clasificaci\u00F3n" }), cat.clasificaciones.length ? (_jsxs("select", { className: "select", value: f.clasificacion, onChange: (e) => set({ clasificacion: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014 elige \u2014" }), cat.clasificaciones.map((c) => _jsx("option", { value: c.clave, children: c.nombre }, c.clave))] })) : _jsx("small", { className: "hint muted", children: "Primero carga una clasificaci\u00F3n en \u00ABClasificaciones\u00BB de este impuesto." })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 200px' }, children: [_jsx("label", { children: "C\u00F3digos (vac\u00EDo = todos)" }), _jsx("input", { className: "input mono", value: f.codigos, onChange: (e) => set({ codigos: e.target.value }), placeholder: "Ej.: 1.01, 1.02" })] })] })), f.pieza === 'monto_minimo' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 140px' }, children: [_jsx("label", { children: "Sobre" }), _jsxs("select", { className: "select", value: f.sobre, onChange: (e) => set({ sobre: e.target.value === 'pago' ? 'pago' : 'base' }), children: [_jsx("option", { value: "base", children: "La base imponible" }), _jsx("option", { value: "pago", children: "El pago" })] })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "Monto" }), _jsx("input", { className: "input mono", inputMode: "decimal", value: f.monto, onChange: (e) => set({ monto: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 100px' }, children: [_jsx("label", { children: "En" }), _jsxs("select", { className: "select", value: f.unidad, onChange: (e) => set({ unidad: e.target.value === 'Bs' ? 'Bs' : 'UT' }), children: [_jsx("option", { value: "UT", children: "UT" }), _jsx("option", { value: "Bs", children: "Bs" })] })] })] })), _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => void agregar(), disabled: 'error' in leido, children: "Agregar condici\u00F3n" }), 'error' in leido ? _jsx("small", { className: "hint muted", style: { width: '100%' }, children: leido.error })
                        : _jsxs("small", { className: "hint muted", style: { width: '100%' }, children: ["Se agregar\u00E1: ", fraseCondicion(leido.condicion)] })] }))] }));
}
function Pasos({ regla, editable, cat, onCambio }) {
    const [editando, setEditando] = useState(null);
    const vigente = (k) => cat.vigentes[k];
    return (_jsxs("div", { style: { marginTop: '.6rem' }, children: [_jsx("strong", { style: { fontSize: '.84rem' }, children: "C\u00F3mo se calcula (8 pasos)" }), [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                const p = regla.pasos.find((x) => x.paso === n) ?? null;
                return (_jsxs("div", { style: { fontSize: '.8rem', padding: '.2rem 0', borderBottom: '1px solid var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center' }, children: [_jsx("span", { className: "mono", style: { width: 18 }, children: n }), _jsxs("span", { style: { flex: 1 }, children: [p ? frasePaso(p, vigente) : _jsxs("span", { className: "muted", children: [PASO_LEGIBLE[n].nombre, ": ", frasePaso(null)] }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '.72rem' }, children: PASO_LEGIBLE[n].explica })] }), editable && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditando(editando === n ? null : n), children: p ? 'Editar' : 'Usar' }), editable && p && n !== 1 && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void quitarPaso(regla.id, n).then(() => { toast('Paso quitado.', 'success'); onCambio(); }).catch((e) => toast(mensaje(e, 'No se pudo quitar.'), 'error')), children: "Quitar" })] }), editando === n && _jsx(EditorPaso, { reglaId: regla.id, paso: n, actual: p, cat: cat, onHecho: () => { setEditando(null); onCambio(); } }, `${regla.id}-${n}`)] }, n));
            })] }));
}
function EditorPaso({ reglaId, paso, actual, cat, onHecho }) {
    const ops = OPERACIONES_PASO[paso];
    const [operacion, setOperacion] = useState(actual?.operacion ?? ops[0]);
    const [f, setF] = useState(() => formDePaso(actual?.operacion ?? ops[0], actual?.valores));
    const set = (p) => setF((x) => ({ ...x, ...p }));
    const leido = valoresDeForm(paso, operacion, f);
    async function guardar() {
        if ('error' in leido) {
            toast(leido.error, 'error');
            return;
        }
        try {
            await guardarPaso(reglaId, { paso, operacion, valores: leido.valores });
            toast(`Paso ${paso} guardado.`, 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
        }
    }
    const selectorParametro = (valor, onChange, vacio = '— elige —') => (cat.parametros.length ? (_jsxs("select", { className: "select", value: valor, onChange: (e) => onChange(e.target.value), children: [_jsx("option", { value: "", children: vacio }), cat.parametros.map((p) => _jsx("option", { value: p.clave, children: rotuloParametro(p.clave, p.nombre) }, p.clave)), valor && !cat.parametros.some((p) => p.clave === valor) && _jsx("option", { value: valor, children: rotuloParametro(valor) })] })) : _jsx("small", { className: "hint muted", children: "Los valores se cargan en Par\u00E1metros \u203A Valores con vigencia." }));
    return (_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'flex-end', margin: '.3rem 0 .2rem 1.4rem' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Qu\u00E9 hace" }), _jsx("select", { className: "select", value: operacion, onChange: (e) => { setOperacion(e.target.value); setF(formDePaso(e.target.value)); }, children: ops.map((o) => _jsx("option", { value: o, children: NOMBRE_OPERACION[o] ?? sinRotulo(o) }, o)) })] }), operacion === 'componer_base' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 100%' }, children: [_jsx("label", { children: "Montos de la factura" }), f.componentes.map((c, i) => (_jsxs("div", { style: { display: 'flex', gap: '.3rem', marginBottom: '.2rem' }, children: [_jsxs("select", { className: "select", style: { maxWidth: 110 }, value: c.signo, onChange: (e) => set({ componentes: f.componentes.map((x, j) => (j === i ? { ...x, signo: e.target.value === '-' ? '-' : '+' } : x)) }), children: [_jsx("option", { value: "+", children: "Suma" }), _jsx("option", { value: "-", children: "Resta" })] }), _jsx("select", { className: "select", value: c.campo, onChange: (e) => set({ componentes: f.componentes.map((x, j) => (j === i ? { ...x, campo: e.target.value } : x)) }), children: CAMPOS_MONTO.map((m) => _jsx("option", { value: m, children: NOMBRE_MONTO[m].charAt(0).toUpperCase() + NOMBRE_MONTO[m].slice(1) }, m)) }), f.componentes.length > 1 && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => set({ componentes: f.componentes.filter((_, j) => j !== i) }), children: "Quitar" })] }, i))), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => set({ componentes: [...f.componentes, { campo: 'descuento', signo: '-' }] }), children: "Agregar monto" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', marginTop: '.3rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.8rem' }, children: "De ese total se toma:" }), _jsxs("select", { className: "select", style: { maxWidth: 220 }, value: f.porcionDe, onChange: (e) => set({ porcionDe: e.target.value }), children: [_jsx("option", { value: "toda", children: "Todo" }), _jsx("option", { value: "concepto", children: "La porci\u00F3n que dice el concepto" }), _jsx("option", { value: "pct", children: "Un porcentaje" })] }), f.porcionDe === 'pct' && _jsxs(_Fragment, { children: [_jsx("input", { className: "input mono", style: { width: 80 }, inputMode: "decimal", value: f.porcion, onChange: (e) => set({ porcion: e.target.value }) }), " %"] })] })] })), operacion === 'comparar_minimo' && (_jsxs(_Fragment, { children: [_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.8rem', minHeight: 36 }, children: [_jsx("input", { type: "checkbox", checked: f.desdeConcepto, onChange: (e) => set({ desdeConcepto: e.target.checked }) }), " El m\u00EDnimo que dice el concepto"] }), !f.desdeConcepto && _jsx(CampoMontoUnidad, { f: f, set: set, unidades: ['UT', 'Bs', 'MMV'] })] })), operacion === 'monto_fijo' && _jsx(CampoMontoUnidad, { f: f, set: set, unidades: ['UT', 'Bs'] }), (operacion === 'pct_fijo' || (operacion === 'retener_pct' && f.pctDe === 'fijo')) && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "Porcentaje" }), _jsx("input", { className: "input mono", inputMode: "decimal", value: f.pct, onChange: (e) => set({ pct: e.target.value }) })] })), operacion === 'retener_pct' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 220px' }, children: [_jsx("label", { children: "El porcentaje sale de" }), _jsxs("select", { className: "select", value: f.pctDe, onChange: (e) => set({ pctDe: e.target.value === 'fijo' ? 'fijo' : 'parametro' }), children: [_jsx("option", { value: "parametro", children: "Un valor de Par\u00E1metros" }), _jsx("option", { value: "fijo", children: "Un porcentaje fijo" })] })] })), (operacion === 'pct_parametro' || (operacion === 'retener_pct' && f.pctDe === 'parametro')) && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Valor de Par\u00E1metros" }), selectorParametro(f.parametro, (v) => set({ parametro: v }))] })), operacion === 'retener_pct' && f.pctDe === 'parametro' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Si aplica un supuesto del art. 5, usar" }), selectorParametro(f.supuestos, (v) => set({ supuestos: v }), '— no cambia —')] })), operacion === 'pct_clasificacion' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Clasificaci\u00F3n" }), cat.clasificaciones.length ? (_jsxs("select", { className: "select", value: f.clasificacion, onChange: (e) => set({ clasificacion: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014 elige \u2014" }), cat.clasificaciones.map((c) => _jsx("option", { value: c.clave, children: c.nombre }, c.clave))] })) : _jsx("small", { className: "hint muted", children: "Primero carga una clasificaci\u00F3n en \u00ABClasificaciones\u00BB." })] })), operacion === 'tramos' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 220px' }, children: [_jsx("label", { children: "Tarifa por tramos" }), cat.tarifas.length ? (_jsxs("select", { className: "select", value: f.tarifa, onChange: (e) => set({ tarifa: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014 elige \u2014" }), cat.tarifas.map((t) => _jsx("option", { value: t.clave, children: t.nombre }, t.clave))] })) : _jsx("small", { className: "hint muted", children: "Primero carga una tarifa en \u00ABTarifas\u00BB." })] })), operacion === 'restar_sustraendo' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 220px' }, children: [_jsx("label", { children: "El sustraendo sale de" }), _jsxs("select", { className: "select", value: f.sustraendoPor, onChange: (e) => set({ sustraendoPor: e.target.value }), children: [_jsx("option", { value: "concepto", children: "Lo que dice el concepto" }), _jsx("option", { value: "factor", children: "Un factor \u00D7 UT" }), _jsx("option", { value: "monto", children: "Un monto en Bs" })] })] }), f.sustraendoPor !== 'concepto' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: f.sustraendoPor === 'factor' ? 'Factor' : 'Monto (Bs)' }), _jsx("input", { className: "input mono", inputMode: "decimal", value: f.sustraendoPor === 'factor' ? f.factor : f.monto, onChange: (e) => set(f.sustraendoPor === 'factor' ? { factor: e.target.value } : { monto: e.target.value }) })] }))] })), operacion === 'topes' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "M\u00EDnimo (vac\u00EDo = sin m\u00EDnimo)" }), _jsx("input", { className: "input mono", inputMode: "decimal", value: f.minimo, onChange: (e) => set({ minimo: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 200px' }, children: [_jsx("label", { children: "M\u00E1ximo" }), _jsxs("select", { className: "select", value: f.maximo, onChange: (e) => set({ maximo: e.target.value }), children: [_jsx("option", { value: "", children: "Sin m\u00E1ximo" }), Object.keys(TOPE_MAXIMO).map((k) => _jsx("option", { value: k, children: TOPE_MAXIMO[k].charAt(0).toUpperCase() + TOPE_MAXIMO[k].slice(1) }, k))] })] })] })), operacion === 'redondear' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "Decimales" }), _jsx("select", { className: "select", value: f.decimales, onChange: (e) => set({ decimales: e.target.value }), children: ['0', '1', '2', '3', '4'].map((d) => _jsx("option", { value: d, children: d }, d)) })] })), operacion === 'convertir_moneda' && _jsx("small", { className: "hint muted", children: "Con la tasa BCV de la fecha de la factura." }), operacion === 'retener_todo' && _jsx("small", { className: "hint muted", children: "Se retiene el 100 % del impuesto." }), _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => void guardar(), disabled: 'error' in leido, children: "Guardar paso" }), 'error' in leido ? _jsx("small", { className: "hint muted", style: { width: '100%' }, children: leido.error })
                : _jsxs("small", { className: "hint muted", style: { width: '100%' }, children: ["Quedar\u00E1: ", frasePaso({ paso, operacion, valores: leido.valores }, (k) => cat.vigentes[k])] })] }));
}
function CampoMontoUnidad({ f, set, unidades }) {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "Monto" }), _jsx("input", { className: "input mono", inputMode: "decimal", value: f.monto, onChange: (e) => set({ monto: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 120px' }, children: [_jsx("label", { children: "En" }), _jsx("select", { className: "select", value: f.unidad, onChange: (e) => set({ unidad: e.target.value }), children: unidades.map((u) => _jsx("option", { value: u, children: u === 'MMV' ? 'MMV (moneda de mayor valor)' : u }, u)) })] })] }));
}
function NuevaReglaModal({ impuestoClave, onClose, onHecho }) {
    const [nombre, setNombre] = useState('');
    const [desde, setDesde] = useState(hoyIso());
    const [prioridad, setPrioridad] = useState('100');
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const prioridadLeida = leerPrioridad(prioridad);
    const falta = 'error' in prioridadLeida ? prioridadLeida.error : faltaEnReglaNueva({ nombre, desde, prioridad: prioridadLeida.valor, motivo });
    async function crear() {
        if ('error' in prioridadLeida || falta) {
            toast(falta ?? 'Revisa la regla.', 'error');
            return;
        }
        setGuardando(true);
        try {
            const id = await crearRegla({ impuestoClave, nombre, desde, prioridad: prioridadLeida.valor, motivo });
            toast('Regla creada en prueba. Agrega sus condiciones y pasos.', 'success');
            onHecho(id);
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo crear.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: `Nueva regla · ${rotuloImpuesto(impuestoClave)}`, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void crear(), disabled: guardando || !!falta, children: guardando ? 'Guardando…' : 'Crear' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: nombre, onChange: (e) => setNombre(e.target.value), placeholder: "Ej.: ISAE de otro municipio" })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 160px' }, children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 200px' }, children: [_jsx("label", { children: "Orden de revisi\u00F3n" }), _jsx("input", { className: "input mono", type: "text", inputMode: "numeric", value: prioridad, onChange: (e) => setPrioridad(e.target.value) }), _jsx("small", { className: "hint muted", children: "Si varias reglas aplican, gana la de n\u00FAmero menor. Vac\u00EDo = 100." })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: nombre || motivo || 'error' in prioridadLeida ? 'var(--warning)' : undefined, display: 'block' }, children: falta }), _jsx("small", { className: "hint muted", children: "Nace \u00ABEn prueba\u00BB: no calcula retenciones reales hasta que la actives." })] }) }));
}
function EstadoReglaModal({ regla, accion, onClose, onHecho }) {
    const minVersion = accion === 'version' ? desdeMinimo(regla) : null;
    const [fecha, setFecha] = useState(minVersion && minVersion > hoyIso() ? minVersion : hoyIso());
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const titulo = { activar: 'Activar', retirar: 'Retirar', version: 'Nueva versión de' }[accion];
    const ayuda = { activar: AYUDA_ACCION.activar, retirar: AYUDA_ACCION.retirar, version: AYUDA_ACCION.nuevaVersion }[accion];
    const falta = faltaEnEstadoRegla(accion, fecha, motivo);
    async function confirmar() {
        if (falta) {
            toast(falta, 'error');
            return;
        }
        setGuardando(true);
        try {
            if (accion === 'activar') {
                await activarRegla(regla.id, motivo);
                toast('Regla activada: desde su fecha se usa al registrar.', 'success');
                onHecho();
            }
            else if (accion === 'retirar') {
                await retirarRegla(regla.id, fecha, motivo);
                toast('Regla retirada.', 'success');
                onHecho();
            }
            else {
                const id = await nuevaVersionRegla(regla.id, fecha, motivo);
                toast('Versión nueva creada en prueba.', 'success');
                onHecho(id);
            }
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: `${titulo} «${regla.nombre}» · versión ${regla.version}`, compact: true, onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void confirmar(), disabled: guardando || !!falta, children: guardando ? 'Guardando…' : titulo })] })), children: [_jsx("p", { style: { fontSize: '.84rem' }, children: ayuda }), accion === 'activar' && _jsxs("p", { style: { fontSize: '.84rem' }, children: ["Antes de activarla, pru\u00E9bala y comp\u00E1rala con el c\u00E1lculo de hoy. Desde el ", fechaCorta(regla.desde), " el registro la usa."] }), accion !== 'activar' && _jsxs("div", { className: "form-row", children: [_jsx("label", { children: accion === 'retirar' ? 'Vale hasta' : 'Vale desde' }), _jsx("input", { className: "input", type: "date", value: fecha, onChange: (e) => setFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), falta && _jsx("small", { className: "hint", style: { color: motivo ? 'var(--warning)' : undefined }, children: falta })] }));
}
function ProbarModal({ regla, cat, onClose }) {
    const usa = loQueUsa(regla);
    const [e, setE] = useState({ fecha: hoyIso(), direccion: 'practicada', sujeto: 'PJD', moneda: 'Bs', supuesto: false, codigo: null });
    const [textos, setTextos] = useState({ tasa: '', pago: '1000', base: '1000', iva: '160' });
    const [resultado, setResultado] = useState(null);
    const [probando, setProbando] = useState(false);
    const set = (p) => setE((x) => ({ ...x, ...p }));
    const setTexto = (p) => setTextos((x) => ({ ...x, ...p }));
    const entrada = entradaDePrueba(e, textos);
    const pista = (t) => { const x = pistaLeido(t); return x ? _jsx("small", { className: "hint muted", children: x }) : null; };
    const nombreClasificacion = usa.clasificacion ? cat.clasificaciones.find((c) => c.clave === usa.clasificacion)?.nombre ?? sinRotulo(usa.clasificacion) : null;
    async function probar() {
        if ('error' in entrada) {
            toast(entrada.error, 'error');
            return;
        }
        const datos = entrada.valor;
        setProbando(true);
        try {
            setResultado(correrPrueba(regla, datos, await cargarDatosPrueba(regla, datos)));
        }
        catch (err) {
            toast(mensaje(err, 'No se pudo probar.'), 'error');
        }
        finally {
            setProbando(false);
        }
    }
    return (_jsxs(Modal, { title: `Probar «${regla.nombre}» · versión ${regla.version}`, size: "xl", onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsx("p", { className: "hint muted", style: { fontSize: '.8rem', marginTop: 0 }, children: AYUDA_ACCION.probar }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 150px', margin: 0 }, children: [_jsx("label", { children: "Fecha de la factura" }), _jsx("input", { className: "input", type: "date", value: e.fecha, onChange: (x) => set({ fecha: x.target.value }) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 200px', margin: 0 }, children: [_jsx("label", { children: "Qui\u00E9n retiene" }), _jsxs("select", { className: "select", value: e.direccion, onChange: (x) => set({ direccion: x.target.value }), children: [_jsx("option", { value: "practicada", children: "La practica la empresa" }), _jsx("option", { value: "sufrida", children: "Recibida" })] })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 230px', margin: 0 }, children: [_jsx("label", { children: "Tipo de proveedor" }), _jsx("select", { className: "select", value: e.sujeto ?? '', onChange: (x) => set({ sujeto: (x.target.value || null) }), children: ['PJD', 'PJND', 'PNR', 'PNNR'].map((s) => _jsx("option", { value: s, children: rotuloSujeto(s) }, s)) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 100px', margin: 0 }, children: [_jsx("label", { children: "Moneda" }), _jsxs("select", { className: "select", value: e.moneda, onChange: (x) => set({ moneda: x.target.value }), children: [_jsx("option", { value: "Bs", children: "Bs" }), _jsx("option", { value: "USD", children: "$" })] })] }), e.moneda !== 'Bs' && _jsxs("div", { className: "form-row", style: { flex: '0 1 110px', margin: 0 }, children: [_jsx("label", { children: "Tasa" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: textos.tasa, onChange: (x) => setTexto({ tasa: x.target.value }) }), pista(textos.tasa)] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 120px', margin: 0 }, children: [_jsx("label", { children: "Pago" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: textos.pago, onChange: (x) => setTexto({ pago: x.target.value }) }), pista(textos.pago)] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 120px', margin: 0 }, children: [_jsx("label", { children: "Base imponible" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: textos.base, onChange: (x) => setTexto({ base: x.target.value }) }), pista(textos.base)] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 110px', margin: 0 }, children: [_jsx("label", { children: "IVA" }), _jsx("input", { className: "input mono", type: "text", inputMode: "decimal", value: textos.iva, onChange: (x) => setTexto({ iva: x.target.value }) }), pista(textos.iva)] }), usa.clasificacion && _jsxs("div", { className: "form-row", style: { flex: '0 1 180px', margin: 0 }, children: [_jsxs("label", { children: ["C\u00F3digo de ", nombreClasificacion] }), _jsx("input", { className: "input mono", value: e.codigo ?? '', onChange: (x) => set({ codigo: x.target.value.trim().toUpperCase() || null }) })] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.84rem', minHeight: 36 }, children: [_jsx("input", { type: "checkbox", checked: e.supuesto, onChange: (x) => set({ supuesto: x.target.checked }) }), " Aplica un supuesto del art. 5"] }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void probar(), disabled: probando || 'error' in entrada, children: probando ? 'Probando…' : 'Probar' })] }), 'error' in entrada && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: entrada.error }), resultado && (_jsxs("div", { style: { marginTop: '.7rem' }, children: [resultado.condicionesQueFallan.length > 0 && (_jsxs("div", { className: "card", style: { borderColor: 'var(--warning)' }, children: [_jsx("strong", { style: { fontSize: '.84rem' }, children: "Con estos datos la regla no aplicar\u00EDa:" }), _jsx("ul", { style: { margin: '.2rem 0 0 1rem', padding: 0, fontSize: '.8rem' }, children: resultado.condicionesQueFallan.map((f, i) => _jsx("li", { children: f }, i)) })] })), _jsxs("div", { style: { display: 'flex', gap: '1.2rem', flexWrap: 'wrap', margin: '.5rem 0' }, children: [_jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Con la regla" }), _jsxs("div", { className: "mono", style: { fontSize: '1.2rem', fontWeight: 700 }, children: [resultado.motor.monto.toLocaleString('es-VE', { minimumFractionDigits: 2 }), " ", e.moneda] }), resultado.motor.motivo && _jsx("small", { className: "muted", children: resultado.motor.motivo })] }), _jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Con el c\u00E1lculo de hoy" }), _jsx("div", { className: "mono", style: { fontSize: '1.2rem' }, children: resultado.hoy ? `${resultado.hoy.monto.toLocaleString('es-VE', { minimumFractionDigits: 2 })} ${e.moneda}` : '—' }), resultado.hoy && _jsx("small", { className: "muted", children: resultado.hoy.explicacion })] }), _jsx("div", { style: { alignSelf: 'center', fontWeight: 700, color: resultado.coinciden == null ? 'var(--text-muted)' : resultado.coinciden ? 'var(--success)' : 'var(--danger)' }, children: resultado.coinciden == null ? 'Sin cálculo de hoy para comparar' : resultado.coinciden ? 'Coinciden' : 'Difieren: revisa la regla antes de activarla' })] }), _jsxs("table", { className: "table", style: { fontSize: '.78rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Paso" }), _jsx("th", { children: "Qu\u00E9 hizo" }), _jsx("th", { children: "Datos" })] }) }), _jsx("tbody", { children: resultado.motor.foto.pasos.map((p) => (_jsxs("tr", { children: [_jsxs("td", { children: [p.paso, " \u00B7 ", PASO_LEGIBLE[p.paso]?.nombre ?? `Paso ${p.paso}`] }), _jsx("td", { children: detalleFoto(p.operacion, p.detalle) }), _jsx("td", { className: "mono", children: Object.entries(p.valores).map(([k, v]) => `${rotuloDatoFoto(k)}: ${v == null ? '—' : typeof v === 'string' ? (TOPE_MAXIMO[v] ?? sinRotulo(v)) : v}`).join(' · ') })] }, p.paso))) })] })] }))] }));
}
