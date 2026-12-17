import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { listEntes } from './entes.repository.js';
import { EXPORTA, PERIODICIDADES, VENCE_SI_INHABIL, corregirVersion, crearImpuesto, faltaEnImpuesto, faltaEnVersion, guardarImpuesto, historialImpuesto, listImpuestos, nuevaVersion, plazoEntrega, versionDeFecha, } from './impuestos.repository.js';
import { desdeMinimo, fechaCorta } from './parametrosR1.js';
import { cambiosTexto, lineaHistorial, resumenVersion } from './parametrosR2.js';
import { AYUDA_ORDEN, ROTULO_ORDEN, rotuloAutor, rotuloMotivo, rotuloSerie } from './rotulos.js';
import { r4Disponible } from './clasificaciones.repository.js';
import { ParametrosClasificaciones } from './ParametrosClasificaciones.js';
import { r5Disponible } from './tarifas.repository.js';
import { limiteEntregaComprobante } from './retencionesCalculo.js';
import { ParametrosTarifas } from './ParametrosTarifas.js';
import { r7Disponible } from './reglas.repository.js';
import { ParametrosReglas } from './ParametrosReglas.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { numeroATexto } from './validarCarga.js';
import { ListaChecksAcordeon } from './SupuestosIvaAcordeon.js';
import { ENTEROS_IMPUESTO, faltaEnEnteros, leerEntero, normalizarClaveImpuesto, pistaClave } from './parametrosNumeros.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
const etiqueta = (xs, k) => xs.find((x) => x.key === k)?.label ?? k;
const VERSION_VACIA = {
    periodicidad: 'mensual', venceDia: null, venceSiInhabil: 'siguiente_habil', plazoEntregaDias: 2, plazoDiasHabiles: true,
    convive: false, otroSistemaNombre: null, otroSistemaEnTotales: false, baseLegal: null, fuente: null,
};
const datosDe = (v) => (v ? {
    periodicidad: v.periodicidad, venceDia: v.venceDia, venceSiInhabil: v.venceSiInhabil, plazoEntregaDias: v.plazoEntregaDias,
    plazoDiasHabiles: v.plazoDiasHabiles, convive: v.convive, otroSistemaNombre: v.otroSistemaNombre,
    otroSistemaEnTotales: v.otroSistemaEnTotales, baseLegal: v.baseLegal, fuente: v.fuente,
} : { ...VERSION_VACIA });
const fichaDe = (i) => ({
    clave: i.clave, nombre: i.nombre, enteId: i.enteId, admitePracticada: i.admitePracticada, admiteSufrida: i.admiteSufrida,
    numera: i.numera, serieFormato: i.serieFormato, serieModo: i.serieModo, serieInicial: i.serieInicial,
    serieUltimoOtroSistema: i.serieUltimoOtroSistema, numeraOperacion: i.numeraOperacion, agrupa: i.agrupa,
    exporta: i.exporta, orden: i.orden, activo: i.activo,
});
export function ParametrosImpuestos({ puedeEditar, conceptosIslr }) {
    const [impuestos, setImpuestos] = useState(null);
    const [entes, setEntes] = useState([]);
    const [error, setError] = useState(null);
    const [nuevo, setNuevo] = useState(false);
    const [conR4, setConR4] = useState(false);
    useEffect(() => { r4Disponible().then(setConR4).catch(() => setConR4(false)); }, []);
    const [conR5, setConR5] = useState(false);
    const [conR7, setConR7] = useState(false);
    useEffect(() => {
        r5Disponible().then(setConR5).catch(() => setConR5(false));
        r7Disponible().then(setConR7).catch(() => setConR7(false));
    }, []);
    const cargar = useCallback(async () => {
        try {
            const [imps, es] = await Promise.all([listImpuestos(), listEntes().catch(() => [])]);
            setImpuestos(imps);
            setEntes(es);
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los impuestos.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_impuestos', 'retencion_impuesto_versiones'], () => { void cargar(); });
    return (_jsxs("div", { children: [_jsxs("div", { style: {
                    padding: '.75rem 1rem',
                    background: 'rgba(255, 255, 255, 0.025)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 10,
                    marginBottom: '.85rem',
                    fontSize: '.82rem',
                    lineHeight: 1.45,
                }, children: [_jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.25rem' }, children: _jsx("strong", { style: { color: 'var(--text-normal)' }, children: "\uD83C\uDFDB\uFE0F Cat\u00E1logo Global de Tributos del Sistema" }) }), _jsxs("p", { className: "muted", style: { margin: 0 }, children: ["Define la ficha t\u00E9cnica de cada tributo (ente recaudador, periodicidad, series y numeraci\u00F3n oficial).", _jsx("br", {}), "\u2139\uFE0F ", _jsx("strong", { children: "\u00BFQu\u00E9 retiene cada empresa?" }), " Se estipula individualmente en ", _jsx("strong", { children: "Par\u00E1metros \u203A R\u00E9gimen fiscal de la empresa" }), " (donde se define si opera como ", _jsx("em", { children: "Contribuyente Ordinario" }), " \u2014sin retenci\u00F3n de IVA\u2014 o ", _jsx("em", { children: "Especial" }), ") y en ", _jsx("strong", { children: "Flujo de compras" }), " (para ISAE municipal)."] })] }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.6rem' }, children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: 0 }, children: "Cada impuesto con su serie y su exportaci\u00F3n; lo que cambia con el tiempo (periodicidad, vencimiento, plazo de entrega) va por versiones desde una fecha." }), puedeEditar && _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setNuevo(true), children: "Nuevo impuesto" })] }), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), !impuestos && !error && _jsx("p", { className: "muted", children: "Leyendo los impuestos\u2026" }), impuestos?.map((i) => (_jsx(FichaImpuestoCard, { impuesto: i, entes: entes, puedeEditar: puedeEditar, conR4: conR4, conR5: conR5, conR7: conR7, onCambio: () => void cargar() }, i.clave))), !conR4 && conceptosIslr && (_jsxs("section", { style: { marginTop: '1rem' }, children: [_jsx("h4", { style: { margin: '0 0 .4rem' }, children: "Conceptos del ISLR" }), conceptosIslr] })), nuevo && _jsx(NuevoImpuestoModal, { entes: entes, onClose: () => setNuevo(false), onHecho: () => { setNuevo(false); void cargar(); } })] }));
}
function FichaImpuestoCard({ impuesto, entes, puedeEditar, conR4, conR5, conR7, onCambio }) {
    const vigente = versionDeFecha(impuesto.versiones);
    const ente = entes.find((e) => e.id === impuesto.enteId);
    const [ficha, setFicha] = useState(fichaDe(impuesto));
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [modoVersion, setModoVersion] = useState(null);
    const [historial, setHistorial] = useState(null);
    const firma = JSON.stringify(fichaDe(impuesto));
    const cambio = JSON.stringify(ficha) !== firma;
    useEffect(() => { if (!cambio && !motivo)
        setFicha(JSON.parse(firma)); }, [firma]);
    const falta = faltaEnEnteros(ficha) ?? faltaEnImpuesto(ficha);
    async function guardar() {
        setGuardando(true);
        try {
            await guardarImpuesto(impuesto.clave, ficha, motivo);
            toast(`${impuesto.nombre}: guardado.`, 'success');
            setMotivo('');
            setHistorial(null);
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar el impuesto.'), 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    async function verHistorial() {
        try {
            setHistorial(await historialImpuesto(impuesto.clave));
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo leer el historial.'), 'error');
        }
    }
    const set = (p) => setFicha((f) => ({ ...f, ...p }));
    async function alternarActivo() {
        const nuevoActivo = !impuesto.activo;
        setGuardando(true);
        try {
            await guardarImpuesto(impuesto.clave, { activo: nuevoActivo }, nuevoActivo ? 'Habilitar impuesto' : 'Deshabilitar impuesto');
            toast(`${impuesto.nombre}: ${nuevoActivo ? 'habilitado' : 'deshabilitado'}.`, 'success');
            setMotivo('');
            setHistorial(null);
            onCambio();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar el impuesto.'), 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsxs("details", { className: "card", style: { marginBottom: '.6rem', opacity: impuesto.activo ? 1 : 0.7 }, children: [_jsxs("summary", { style: { cursor: 'pointer', display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsx("strong", { children: impuesto.nombre }), _jsx("span", { className: "muted", style: { fontSize: '.8rem' }, children: ente?.nombre ?? 'Sin ente' }), !impuesto.activo && _jsx("span", { className: "lfv8-pill falta", children: "Inactivo" }), _jsx("span", { className: "muted", style: { fontSize: '.78rem', marginLeft: 'auto' }, children: resumenVersion(vigente) })] }), _jsxs("fieldset", { disabled: !puedeEditar || guardando, style: { border: 0, padding: 0, margin: '.6rem 0 0' }, children: [_jsx(CamposFicha, { ficha: ficha, set: set, entes: entes }), puedeEditar && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 260px', margin: 0 }, children: [_jsx("label", { children: "Motivo del cambio" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !cambio || !!falta || !motivo.trim() || guardando, children: guardando ? 'Guardando…' : 'Guardar ficha' }), cambio && _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => setFicha(JSON.parse(firma)), children: "Deshacer" }), _jsx("button", { type: "button", className: "btn btn-ghost", style: { marginLeft: 'auto' }, title: impuesto.activo
                                    ? 'Deja el impuesto fuera de uso de una vez. No se borra: queda en el historial y se puede volver a habilitar. Deja de aparecer en tarjetas, filtros y columnas.'
                                    : 'Vuelve a poner el impuesto en uso de una vez.', onClick: () => void alternarActivo(), children: impuesto.activo ? '⊘ Deshabilitar impuesto' : '✓ Habilitar impuesto' })] })), puedeEditar && (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.4rem' }, children: "Deshabilitar un impuesto lo apaga para todo el m\u00F3dulo (todas las empresas). Para que una empresa puntual no retenga un impuesto, us\u00E1 Par\u00E1metros \u2192 R\u00E9gimen, que es por empresa." })), cambio && falta && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: falta }), puedeEditar && cambio && !falta && !motivo.trim() && _jsx("small", { className: "hint muted", children: "Indica el motivo del cambio para guardar la ficha: queda en el historial." })] }), _jsxs("div", { className: "card", style: { marginTop: '.7rem', background: 'var(--bg-2)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsxs("strong", { style: { fontSize: '.88rem' }, children: ["Versi\u00F3n vigente", vigente ? ` · desde ${fechaCorta(vigente.desde)}` : ''] }), puedeEditar && (_jsxs("span", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setModoVersion('nueva'), children: "Nueva versi\u00F3n desde\u2026" }), vigente && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setModoVersion('corregir'), children: "Corregir" })] }))] }), vigente ? (_jsxs("div", { style: { fontSize: '.82rem', marginTop: '.3rem' }, children: [_jsx("div", { children: resumenVersion(vigente) }), _jsxs("div", { className: "muted", children: ["Si vence en d\u00EDa inh\u00E1bil: ", etiqueta(VENCE_SI_INHABIL, vigente.venceSiInhabil).toLowerCase(), ".", impuesto.clave === 'IVA'
                                        ? ` Ejemplo (Art. 16 de la 0054): una operación de hoy se emite y entrega hasta el ${fechaCorta(limiteEntregaComprobante(hoyIso()))}, sin contar feriados.`
                                        : ` Ejemplo con el plazo configurado: una operación de hoy se entrega hasta el ${fechaCorta(plazoEntrega(vigente, hoyIso()))}.`] }), vigente.baseLegal && _jsxs("div", { className: "muted", children: ["Base legal: ", vigente.baseLegal] }), vigente.fuente && _jsxs("div", { className: "muted", children: ["Fuente: ", vigente.fuente] }), _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: [rotuloMotivo(vigente.motivo), " \u00B7 ", rotuloAutor(vigente.actualizadoPor)] })] })) : _jsx("p", { className: "muted", style: { fontSize: '.82rem' }, children: "Sin versi\u00F3n: agrega la primera con \u00ABNueva versi\u00F3n desde\u2026\u00BB." }), impuesto.versiones.length > 1 && (_jsxs("details", { style: { marginTop: '.4rem' }, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.8rem' }, children: ["Versiones (", impuesto.versiones.length, ")"] }), impuesto.versiones.map((v) => (_jsxs("div", { style: { fontSize: '.78rem', padding: '.2rem 0' }, children: [fechaCorta(v.desde), " \u2013 ", v.hasta ? fechaCorta(v.hasta) : 'hoy', " \u00B7 ", resumenVersion(v), " \u00B7 ", _jsx("span", { className: "muted", children: rotuloMotivo(v.motivo) })] }, v.id)))] }))] }), conR7 && (_jsxs("details", { style: { marginTop: '.5rem' }, children: [_jsx("summary", { style: { cursor: 'pointer', fontSize: '.84rem', fontWeight: 600 }, children: "Reglas (cu\u00E1ndo y c\u00F3mo se retiene)" }), _jsx("div", { style: { marginTop: '.4rem' }, children: _jsx(ParametrosReglas, { puedeEditar: puedeEditar, impuestoClave: impuesto.clave }) })] })), conR5 && (_jsxs("details", { style: { marginTop: '.5rem' }, children: [_jsx("summary", { style: { cursor: 'pointer', fontSize: '.84rem', fontWeight: 600 }, children: "Tarifas progresivas" }), _jsx("div", { style: { marginTop: '.4rem' }, children: _jsx(ParametrosTarifas, { puedeEditar: puedeEditar, impuestoClave: impuesto.clave }) })] })), conR4 && (_jsxs("details", { style: { marginTop: '.5rem' }, children: [_jsx("summary", { style: { cursor: 'pointer', fontSize: '.84rem', fontWeight: 600 }, children: "Clasificaci\u00F3n (conceptos o actividades, con sus valores)" }), _jsx("div", { style: { marginTop: '.4rem' }, children: _jsx(ParametrosClasificaciones, { puedeEditar: puedeEditar, impuestoClave: impuesto.clave }) })] })), _jsxs("details", { style: { marginTop: '.5rem' }, onToggle: (e) => { if (e.target.open && !historial)
                    void verHistorial(); }, children: [_jsx("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.8rem' }, children: "Historial de cambios" }), !historial && _jsx("p", { className: "muted", style: { fontSize: '.8rem' }, children: "Leyendo\u2026" }), historial && historial.length === 0 && _jsx("p", { className: "muted", style: { fontSize: '.8rem' }, children: "Sin cambios registrados." }), historial?.map((h) => {
                        const l = lineaHistorial(h);
                        return (_jsxs("div", { style: { fontSize: '.78rem', padding: '.2rem 0', borderBottom: '1px solid var(--border)' }, children: [_jsx("strong", { children: new Date(h.at).toLocaleString('es-VE') }), " \u00B7 ", l.que, " \u00B7 ", l.quien, _jsxs("div", { className: "muted", children: [l.motivo, cambiosTexto(h)] })] }, h.id));
                    })] }), modoVersion && (_jsx(VersionModal, { impuesto: impuesto, vigente: vigente, modo: modoVersion, onClose: () => setModoVersion(null), onHecho: () => { setModoVersion(null); setHistorial(null); onCambio(); } }))] }));
}
function CamposFicha({ ficha, set, entes, conClave = false }) {
    const num = (v) => (v.trim() === '' ? null : Number(v));
    const [claveEscrita, setClaveEscrita] = useState(ficha.clave);
    const pista = pistaClave(claveEscrita, ficha.clave);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [conClave && (_jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Clave" }), _jsx("input", { className: "input mono", value: claveEscrita, onChange: (e) => { setClaveEscrita(e.target.value); set({ clave: normalizarClaveImpuesto(e.target.value) }); }, placeholder: "Ej.: timbre fiscal" }), pista && _jsx("small", { className: "hint muted", children: pista })] })), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px' }, children: [_jsx("label", { children: "Nombre" }), _jsx("input", { className: "input", value: ficha.nombre, onChange: (e) => set({ nombre: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Ente que lo crea y cobra" }), _jsxs("select", { className: "select", value: ficha.enteId ?? '', onChange: (e) => set({ enteId: e.target.value || null }), children: [_jsx("option", { value: "", children: "Sin ente" }), entes.filter((e) => e.activo || e.id === ficha.enteId).map((e) => _jsx("option", { value: e.id, children: e.nombre }, e.id))] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: ROTULO_ORDEN }), _jsx(CampoEntero, { valor: ficha.orden, ...ENTEROS_IMPUESTO.orden, onValor: (orden) => set({ orden }) }), _jsx("small", { className: "hint muted", children: AYUDA_ORDEN })] })] }), _jsx(ListaChecksAcordeon, { titulo: "Opciones y comportamiento del impuesto", conteoMarcados: [ficha.activo, ficha.admitePracticada, ficha.admiteSufrida, ficha.agrupa, ficha.numeraOperacion].filter(Boolean).length, conteoTotal: 5, inicialAbierto: true, children: _jsxs("div", { style: { display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '.86rem' }, children: [_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: ficha.activo, onChange: (e) => set({ activo: e.target.checked }) }), " Activo"] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', cursor: 'pointer' }, title: "Habilita la retenci\u00F3n a proveedores para empresas facultadas seg\u00FAn su r\u00E9gimen", children: [_jsx("input", { type: "checkbox", checked: ficha.admitePracticada, onChange: (e) => set({ admitePracticada: e.target.checked }) }), " Admite retenci\u00F3n practicada (a proveedores)"] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', cursor: 'pointer' }, title: "Habilita registrar retenciones que clientes aplican a la empresa", children: [_jsx("input", { type: "checkbox", checked: ficha.admiteSufrida, onChange: (e) => set({ admiteSufrida: e.target.checked }) }), " Admite retenci\u00F3n recibida (de clientes)"] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: ficha.agrupa, onChange: (e) => set({ agrupa: e.target.checked }) }), " Agrupar comprobantes"] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: ficha.numeraOperacion, onChange: (e) => set({ numeraOperacion: e.target.checked }) }), " Lleva \u00ABOperaci\u00F3n N\u00B0\u00BB"] })] }) }), _jsxs("div", { className: "card", style: { margin: '0 0 .5rem' }, children: [_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', fontSize: '.86rem', fontWeight: 600 }, children: [_jsx("input", { type: "checkbox", checked: ficha.numera, onChange: (e) => set({ numera: e.target.checked, serieFormato: e.target.checked ? ficha.serieFormato ?? 'N10' : ficha.serieFormato }) }), "Numera sus comprobantes"] }), ficha.numera && (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginTop: '.3rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 200px', margin: 0 }, children: [_jsx("label", { children: "Formato del n\u00FAmero" }), _jsx("select", { className: "select", value: ficha.serieFormato ?? '', onChange: (e) => set({ serieFormato: (e.target.value || null) }), children: ['AAAAMM8', 'N10'].map((f) => _jsx("option", { value: f, children: rotuloSerie(f) }, f)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 200px', margin: 0 }, children: [_jsx("label", { children: "Qui\u00E9n da el n\u00FAmero" }), _jsxs("select", { className: "select", value: ficha.serieModo, onChange: (e) => set({ serieModo: e.target.value }), children: [_jsx("option", { value: "automatica", children: "El sistema (editable)" }), _jsx("option", { value: "manual", children: "El otro sistema (se escribe a mano)" })] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 130px', margin: 0 }, children: [_jsx("label", { children: "Primer n\u00FAmero" }), _jsx(CampoEntero, { valor: ficha.serieInicial, ...ENTEROS_IMPUESTO.serieInicial, onValor: (serieInicial) => set({ serieInicial }) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 170px', margin: 0 }, children: [_jsx("label", { children: "\u00DAltimo del otro sistema" }), _jsx("input", { className: "input mono", inputMode: "numeric", value: ficha.serieUltimoOtroSistema == null ? '' : String(ficha.serieUltimoOtroSistema), onChange: (e) => set({ serieUltimoOtroSistema: num(e.target.value.replace(/\D/g, '')) }), placeholder: "Si convive" })] })] })), ficha.numera && _jsx("small", { className: "hint muted", children: "Una serie que ya dio n\u00FAmeros no cambia de formato." })] }), _jsxs("div", { className: "form-row", style: { maxWidth: 260 }, children: [_jsx("label", { children: "Exporta" }), _jsx("select", { className: "select", value: ficha.exporta, onChange: (e) => set({ exporta: e.target.value }), children: EXPORTA.map((x) => _jsx("option", { value: x.key, children: x.label }, x.key)) })] })] }));
}
function CampoEntero({ valor, campo, porDefecto, onValor }) {
    const [texto, setTexto] = useState(numeroATexto(valor));
    const leido = leerEntero(texto, campo, porDefecto);
    useEffect(() => {
        if (!Number.isFinite(valor))
            return;
        const l = leerEntero(texto, campo, porDefecto);
        if ('error' in l || l.valor !== valor)
            setTexto(numeroATexto(valor));
    }, [valor]);
    return (_jsxs(_Fragment, { children: [_jsx("input", { className: "input mono", type: "text", inputMode: "numeric", value: texto, onChange: (e) => { setTexto(e.target.value); const l = leerEntero(e.target.value, campo, porDefecto); onValor('error' in l ? NaN : l.valor); } }), 'error' in leido
                ? _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: leido.error })
                : !texto.trim() && _jsxs("small", { className: "hint muted", children: ["Vac\u00EDo = ", porDefecto] })] }));
}
function CamposVersion({ v, set }) {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Periodicidad" }), _jsx("select", { className: "select", value: v.periodicidad, onChange: (e) => set({ periodicidad: e.target.value }), children: PERIODICIDADES.map((p) => _jsx("option", { value: p.key, children: p.label }, p.key)) })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 120px' }, children: [_jsx("label", { children: "Vence el d\u00EDa" }), _jsx("input", { className: "input mono", inputMode: "numeric", value: v.venceDia == null ? '' : String(v.venceDia), onChange: (e) => set({ venceDia: e.target.value.trim() ? Number(e.target.value.replace(/\D/g, '')) : null }), placeholder: "Calendario" })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsx("label", { children: "Si vence en d\u00EDa inh\u00E1bil" }), _jsx("select", { className: "select", value: v.venceSiInhabil, onChange: (e) => set({ venceSiInhabil: e.target.value }), children: VENCE_SI_INHABIL.map((x) => _jsx("option", { value: x.key, children: x.label }, x.key)) })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 170px' }, children: [_jsx("label", { children: "Plazo de entrega (d\u00EDas)" }), _jsx(CampoEntero, { valor: v.plazoEntregaDias, ...ENTEROS_IMPUESTO.plazoEntregaDias, onValor: (plazoEntregaDias) => set({ plazoEntregaDias }) })] }), _jsxs("label", { className: "form-row", style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', minHeight: 36 }, children: [_jsx("input", { type: "checkbox", checked: v.plazoDiasHabiles, onChange: (e) => set({ plazoDiasHabiles: e.target.checked }) }), " D\u00EDas h\u00E1biles (lunes a viernes)"] })] }), _jsxs("div", { className: "card", style: { margin: '0 0 .5rem' }, children: [_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', fontSize: '.86rem' }, children: [_jsx("input", { type: "checkbox", checked: v.convive, onChange: (e) => set({ convive: e.target.checked }) }), " Convive con otro sistema"] }), v.convive && (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: '.3rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Nombre del otro sistema" }), _jsx("input", { className: "input", value: v.otroSistemaNombre ?? '', onChange: (e) => set({ otroSistemaNombre: e.target.value }) })] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.84rem', minHeight: 36 }, children: [_jsx("input", { type: "checkbox", checked: v.otroSistemaEnTotales, onChange: (e) => set({ otroSistemaEnTotales: e.target.checked }) }), " Sumar lo del otro sistema en los totales"] })] }))] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 240px' }, children: [_jsx("label", { children: "Base legal" }), _jsx("input", { className: "input", value: v.baseLegal ?? '', onChange: (e) => set({ baseLegal: e.target.value }), placeholder: "Providencia, decreto u ordenanza" })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px' }, children: [_jsx("label", { children: "Fuente" }), _jsx("input", { className: "input", value: v.fuente ?? '', onChange: (e) => set({ fuente: e.target.value }) })] })] })] }));
}
function VersionModal({ impuesto, vigente, modo, onClose, onHecho }) {
    const ultima = impuesto.versiones[0] ?? null;
    const minimo = desdeMinimo(ultima);
    const [v, setV] = useState(datosDe(modo === 'corregir' ? vigente : ultima));
    const [desde, setDesde] = useState(minimo && minimo > hoyIso() ? minimo : hoyIso());
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const falta = faltaEnEnteros(v) ?? faltaEnVersion(v, modo === 'nueva' ? desde : '2000-01-01', motivo)
        ?? (modo === 'nueva' && minimo && desde < minimo ? `La versión nueva tiene que empezar el ${fechaCorta(minimo)} o después.` : null);
    async function guardar() {
        setGuardando(true);
        try {
            if (modo === 'nueva')
                await nuevaVersion(impuesto.clave, v, desde, motivo);
            else if (vigente)
                await corregirVersion(vigente.id, v, motivo);
            toast(modo === 'nueva' ? 'Versión nueva guardada.' : 'Versión corregida.', 'success');
            onHecho();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar la versión.'), 'error');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: `${impuesto.nombre} · ${modo === 'nueva' ? 'Nueva versión' : `Corregir la versión desde ${fechaCorta(vigente?.desde)}`}`, size: "lg", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Guardar' })] })), children: _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [modo === 'nueva'
                    ? _jsx("p", { className: "muted", style: { fontSize: '.82rem', marginTop: 0 }, children: "La versi\u00F3n vigente se cierra el d\u00EDa antes de la nueva. Las retenciones anteriores siguen con la suya." })
                    : _jsx("p", { className: "muted", style: { fontSize: '.82rem', marginTop: 0 }, children: "Corrige lo que se carg\u00F3 mal en la vigente, sin cambiar su fecha. Para un cambio de reglas desde una fecha, usa \u00ABNueva versi\u00F3n desde\u2026\u00BB." }), _jsx(CamposVersion, { v: v, set: (p) => setV((x) => ({ ...x, ...p })) }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [modo === 'nueva' && (_jsxs("div", { className: "form-row", style: { flex: '0 1 170px' }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: minimo ?? undefined, onChange: (e) => setDesde(e.target.value) })] })), _jsxs("div", { className: "form-row", style: { flex: '2 1 260px' }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), falta && _jsx("small", { className: "hint", style: { color: motivo || modo === 'nueva' ? 'var(--warning)' : undefined }, children: falta })] }) }));
}
function NuevoImpuestoModal({ entes, onClose, onHecho }) {
    const [ficha, setFicha] = useState({
        clave: '', nombre: '', enteId: null, admitePracticada: true, admiteSufrida: true, numera: true, serieFormato: 'N10',
        serieModo: 'automatica', serieInicial: 1, serieUltimoOtroSistema: null, numeraOperacion: false, agrupa: false,
        exporta: 'ninguno', orden: 10, activo: true,
    });
    const [v, setV] = useState({ ...VERSION_VACIA });
    const [desde, setDesde] = useState(hoyIso());
    const [motivo, setMotivo] = useState('Alta del impuesto');
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const falta = faltaEnEnteros({ ...ficha, ...v }) ?? faltaEnImpuesto(ficha) ?? faltaEnVersion(v, desde, motivo);
    async function crear() {
        setGuardando(true);
        setError(null);
        try {
            await crearImpuesto(ficha, v, desde, motivo);
            toast(`Impuesto ${ficha.nombre} creado.`, 'success');
            onHecho();
        }
        catch (e) {
            setError(mensaje(e, 'No se pudo crear el impuesto.'));
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: "Nuevo impuesto", size: "xl", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void crear(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Crear impuesto' })] })), children: [error && _jsx("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.6rem' }, children: error }), _jsxs("fieldset", { disabled: guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsx(CamposFicha, { ficha: ficha, set: (p) => setFicha((f) => ({ ...f, ...p })), entes: entes, conClave: true }), _jsx("h4", { style: { margin: '.6rem 0 .3rem' }, children: "Primera versi\u00F3n" }), _jsx(CamposVersion, { v: v, set: (p) => setV((x) => ({ ...x, ...p })) }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 170px' }, children: [_jsx("label", { children: "Vale desde" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 260px' }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), falta && _jsx("small", { className: "hint", style: { color: ficha.clave ? 'var(--warning)' : undefined }, children: falta })] })] }));
}
