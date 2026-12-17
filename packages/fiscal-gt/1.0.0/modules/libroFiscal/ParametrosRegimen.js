import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { condicionVigente, consultarCondicion, faltaEnCondicion, listCondiciones, registrarCondicion, actualizarCondicion, eliminarCondicion, aplicarRegimenMaestro, guardarImpuestosEmpresa, impuestosVigentesDeCondiciones, IMPUESTOS_CONFIG_EMPRESA, } from './agenteCondiciones.repository.js';
import { esEmpresaGt } from './../retenciones/empresaActual.js';
import { regimenPorEmpresaDisponible } from './disponibilidad.js';
import { fechaCorta } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { rotuloAutor, rotuloMotivo } from './rotulos.js';
const hoyIso = hoyVenezuela;
const RENGLONES = [
    {
        impuesto: 'IVA', condicion: 'agente_retencion', titulo: 'Agente de retención de IVA',
        ayuda: 'Con esta designación la empresa retiene IVA a sus proveedores (75 % o 100 %).',
    },
    {
        impuesto: null, condicion: 'contribuyente_especial', titulo: 'Contribuyente especial',
        ayuda: 'El especial también retiene IVA y percibe el IGTF.',
    },
    {
        impuesto: 'ISLR', condicion: 'agente_retencion', titulo: 'Agente de retención de ISLR (Decreto 1.808)',
        ayuda: 'Por ley aplica a todas las personas jurídicas pagadoras salvo exoneración explícita.',
    },
    {
        impuesto: 'MUNICIPAL', condicion: 'agente_retencion', titulo: 'Agente de retención municipal (ISAE)',
        ayuda: 'Con esta designación formal de la Alcaldía, la empresa retiene Impuesto sobre Actividades Económicas (ISAE) a proveedores.',
    },
    {
        impuesto: 'ESTADAL', condicion: 'agente_retencion', titulo: 'Agente de retención de Timbre Fiscal Estadal',
        ayuda: 'Activar si la empresa funge como agente de retención del timbre fiscal del estado.',
    },
    {
        impuesto: 'IGTF', condicion: 'agente_percepcion', titulo: 'Agente de percepción de IGTF',
        ayuda: 'Condición específica de percepción de IGTF sobre pagos en divisas o criptoactivos.',
    },
];
export function ParametrosRegimen({ puedeEditar, empresas = [], empresaIdInicial = null, puedeBorrar = false, onRegimenCambiado }) {
    const [historial, setHistorial] = useState(null);
    const [error, setError] = useState(null);
    const [d2, setD2] = useState(false);
    useEffect(() => { regimenPorEmpresaDisponible().then(setD2).catch(() => setD2(false)); }, []);
    const porEmpresa = d2 && empresas.length > 1;
    const [empresaId, setEmpresaId] = useState(empresaIdInicial ?? empresas[0]?.id ?? null);
    useEffect(() => {
        if (empresaIdInicial)
            setEmpresaId(empresaIdInicial);
    }, [empresaIdInicial]);
    const cargar = useCallback(async () => {
        try {
            const esGtSel = !empresaId || esEmpresaGt({ id: empresaId });
            const todas = await listCondiciones(porEmpresa && !esGtSel ? empresaId : null);
            const filtradas = porEmpresa && esGtSel
                ? todas.filter((c) => !c.empresaId || esEmpresaGt({ id: c.empresaId }))
                : todas;
            setHistorial(filtradas);
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo leer el régimen.');
        }
    }, [porEmpresa, empresaId]);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_agente_condiciones'], () => { void cargar(); });
    const hoy = hoyIso();
    const empresaNombre = empresas.find((e) => e.id === empresaId)?.nombre ?? 'SD-BIZ';
    const vIva = historial ? condicionVigente(historial, 'IVA', 'agente_retencion', hoy) : null;
    const vEsp = historial ? condicionVigente(historial, null, 'contribuyente_especial', hoy) : null;
    const esEspecialActual = Boolean(vEsp?.valor);
    const esOrdinarioActual = !esEspecialActual;
    const impuestosActuales = historial
        ? impuestosVigentesDeCondiciones(historial, esEspecialActual, hoy)
        : null;
    const [targetRegimen, setTargetRegimen] = useState('ordinario');
    const [fechaDesde, setFechaDesde] = useState(hoy);
    const [motivo, setMotivo] = useState('');
    const [fuente, setFuente] = useState('');
    const [guardandoRegimen, setGuardandoRegimen] = useState(false);
    const [impuestosEdit, setImpuestosEdit] = useState({
        ISLR: true, MUNICIPAL: false, IVA: false, IGTF: false, ESTADAL: false,
    });
    const [fechaDesdeImp, setFechaDesdeImp] = useState(hoy);
    const [motivoImp, setMotivoImp] = useState('');
    const [guardandoImp, setGuardandoImp] = useState(false);
    useEffect(() => {
        if (historial) {
            setTargetRegimen(esEspecialActual ? 'especial' : 'ordinario');
            setFechaDesde(hoy);
            setFechaDesdeImp(vIva?.desde ?? vEsp?.desde ?? hoy);
            setImpuestosEdit(impuestosVigentesDeCondiciones(historial, esEspecialActual, hoy));
        }
    }, [historial, esEspecialActual, hoy, vIva?.desde, vEsp?.desde]);
    async function handleAplicarRegimen() {
        if (!fechaDesde) {
            toast('Indica la fecha de vigencia del régimen.', 'warning');
            return;
        }
        const esp = targetRegimen === 'especial';
        const mot = motivo.trim() || (esp
            ? 'Designación como Contribuyente Especial por el SENIAT'
            : 'Contribuyente Ordinario (No retiene IVA)');
        setGuardandoRegimen(true);
        try {
            await aplicarRegimenMaestro({
                empresaId: porEmpresa ? empresaId : null,
                esEspecial: esp,
                desde: fechaDesde,
                motivo: mot,
                fuente: fuente.trim() || (esp ? 'Providencia SENIAT' : null),
                impuestos: {
                    ...impuestosEdit,
                    IVA: esp,
                    IGTF: esp,
                },
            });
            toast(`Régimen aplicado con éxito: ${empresaNombre} ahora opera como ${esp ? 'Contribuyente Especial' : 'Contribuyente Ordinario'}.`, 'success');
            setMotivo('');
            setFuente('');
            await cargar();
            onRegimenCambiado?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo aplicar el régimen.', 'error');
        }
        finally {
            setGuardandoRegimen(false);
        }
    }
    async function handleGuardarImpuestosEmpresa() {
        if (!fechaDesdeImp) {
            toast('Indica la fecha de vigencia para los impuestos activos.', 'warning');
            return;
        }
        setGuardandoImp(true);
        try {
            await guardarImpuestosEmpresa({
                empresaId: porEmpresa ? empresaId : null,
                impuestos: impuestosEdit,
                desde: fechaDesdeImp,
                motivo: motivoImp.trim() || `Configuración de impuestos activos para ${empresaNombre}`,
            });
            toast(`Impuestos actualizados para ${empresaNombre} (vigentes desde ${fechaCorta(fechaDesdeImp)}).`, 'success');
            setMotivoImp('');
            await cargar();
            onRegimenCambiado?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron guardar los impuestos.', 'error');
        }
        finally {
            setGuardandoImp(false);
        }
    }
    return (_jsxs("div", { children: [porEmpresa && (_jsxs("div", { className: "form-row", style: { marginBottom: '.75rem' }, children: [_jsx("label", { style: { fontWeight: 600 }, children: "Empresa receptora" }), _jsx("select", { className: "select", value: empresaId ?? '', onChange: (e) => setEmpresaId(e.target.value), style: { maxWidth: 360 }, children: empresas.map((e) => _jsx("option", { value: e.id, children: e.nombre }, e.id)) }), _jsx("small", { className: "muted", style: { display: 'block', marginTop: 2 }, children: "El r\u00E9gimen se administra por empresa: cada designaci\u00F3n afecta a esta raz\u00F3n social." })] })), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.75rem' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), !historial && !error && _jsx("p", { className: "muted", children: "Consultando el r\u00E9gimen vigente\u2026" }), historial && (_jsxs(_Fragment, { children: [_jsxs("div", { style: {
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.6rem',
                            padding: '.85rem 1.15rem',
                            background: esEspecialActual ? 'rgba(245, 158, 11, 0.08)' : 'rgba(56, 189, 248, 0.08)',
                            border: `1.5px solid ${esEspecialActual ? 'rgba(245, 158, 11, 0.35)' : 'rgba(56, 189, 248, 0.3)'}`,
                            borderRadius: 12, marginBottom: '1rem',
                        }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsxs("strong", { style: { fontSize: '.96rem' }, children: [empresaNombre, " opera hoy como: ", esEspecialActual ? '⭐ Contribuyente Especial' : '🏢 Contribuyente Ordinario'] }), _jsx("span", { className: `lfv8-regimen-badge ${esEspecialActual ? 'especial' : 'ordinario'}`, children: esEspecialActual ? 'Sujeto Pasivo Especial' : 'Régimen General' })] }), _jsx("div", { className: "muted", style: { fontSize: '.8rem', marginTop: '.25rem', lineHeight: 1.4 }, children: esEspecialActual
                                            ? 'La empresa es Contribuyente Especial ante el SENIAT.'
                                            : 'La empresa opera como Contribuyente Ordinario (por defecto no retiene IVA ni percibe IGTF).' }), impuestosActuales && (_jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '.45rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.74rem', fontWeight: 600 }, children: "Impuestos activos hoy:" }), IMPUESTOS_CONFIG_EMPRESA.map((imp) => {
                                                const activo = impuestosActuales[imp.clave];
                                                return (_jsxs("span", { style: {
                                                        fontSize: '.7rem',
                                                        fontWeight: 700,
                                                        padding: '2px 7px',
                                                        borderRadius: 999,
                                                        background: activo ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                                                        color: activo ? '#10b981' : '#94a3b8',
                                                        border: `1px solid ${activo ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.08)'}`,
                                                    }, children: [activo ? '✓' : '✕', " ", imp.corto] }, imp.clave));
                                            })] })), esOrdinarioActual && impuestosActuales && (impuestosActuales.IVA || impuestosActuales.IGTF) && (_jsxs("div", { style: { marginTop: '.45rem', fontSize: '.76rem', color: '#f59e0b', fontWeight: 600 }, children: ["\u26A0\uFE0F Discrepancia detectada: es Contribuyente Ordinario pero a\u00FAn tiene ", impuestosActuales.IVA ? 'IVA' : '', impuestosActuales.IVA && impuestosActuales.IGTF ? ' e ' : '', impuestosActuales.IGTF ? 'IGTF' : '', " activo. Desact\u00EDvalo abajo o reaplica \u00ABOrdinario\u00BB para alinear con las dem\u00E1s empresas ordinarias."] }))] }), _jsxs("div", { style: { textAlign: 'right', fontSize: '.76rem', color: 'var(--text-muted)' }, children: [_jsxs("div", { children: ["Vigente desde: ", _jsx("strong", { children: fechaCorta(vIva?.desde ?? vEsp?.desde ?? '2026-10-01') })] }), _jsx("div", { children: vIva?.fuente ?? vEsp?.fuente ? `Acto: ${vIva?.fuente ?? vEsp?.fuente}` : 'Sin providencia registrada' })] })] }), _jsxs("div", { style: { marginBottom: '.5rem' }, children: [_jsx("h4", { style: { margin: '0 0 .25rem', fontSize: '1rem', fontWeight: 700 }, children: "Selector de R\u00E9gimen Tributario ante el SENIAT" }), _jsxs("p", { className: "muted", style: { fontSize: '.82rem', margin: 0 }, children: ["Escoge el tipo de contribuyente para gobernar en 1 clic todas las retenciones que aplican a las facturas de compras de ", empresaNombre, ":"] })] }), _jsxs("div", { className: "lfv8-regimen-grid", children: [_jsxs("button", { type: "button", className: `lfv8-regimen-card ${targetRegimen === 'ordinario' ? 'active' : ''}`, onClick: () => {
                                    setTargetRegimen('ordinario');
                                    if (!motivo || motivo.includes('Especial'))
                                        setMotivo('Contribuyente Ordinario (No retiene IVA)');
                                }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem' }, children: [_jsx("span", { className: "lfv8-regimen-badge ordinario", children: "R\u00E9gimen General" }), esOrdinarioActual && (_jsx("span", { style: { fontSize: '.72rem', color: '#38bdf8', fontWeight: 700 }, children: "\u25CF Activo hoy" }))] }), _jsxs("div", { className: "lfv8-regimen-title", children: [_jsx("span", { children: "\uD83C\uDFE2 Contribuyente Ordinario" }), targetRegimen === 'ordinario' && _jsx("span", { style: { color: 'var(--primary)', fontSize: '1.05rem' }, children: "\u2713" })] }), _jsx("div", { className: "lfv8-regimen-desc", children: "Empresa sujeta al r\u00E9gimen tributario general. No ha sido designada Sujeto Pasivo Especial por el SENIAT." }), _jsxs("ul", { className: "lfv8-regimen-bullets", children: [_jsxs("li", { children: [_jsx("span", { style: { color: 'var(--danger, #ef4444)', fontWeight: 800 }, children: "\u2715" }), _jsxs("span", { children: [_jsx("strong", { children: "No retiene IVA:" }), " Paga el 100 % del IVA facturado al proveedor. No emite comprobantes de IVA."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--danger, #ef4444)', fontWeight: 800 }, children: "\u2715" }), _jsxs("span", { children: [_jsx("strong", { children: "No percibe IGTF:" }), " No act\u00FAa como agente de percepci\u00F3n del 3 % sobre cobros en divisas."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--success, #10b981)', fontWeight: 800 }, children: "\u2713" }), _jsxs("span", { children: [_jsx("strong", { children: "S\u00ED retiene ISLR:" }), " Practica retenciones seg\u00FAn Decreto 1.808 a personas jur\u00EDdicas y naturales."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--primary, #f59e0b)', fontWeight: 800 }, children: "\u2022" }), _jsxs("span", { children: [_jsx("strong", { children: "ISAE Municipal configurable:" }), " Puedes activarlo o desactivarlo por cada empresa ordinaria seg\u00FAn su jurisdicci\u00F3n."] })] })] })] }), _jsxs("button", { type: "button", className: `lfv8-regimen-card ${targetRegimen === 'especial' ? 'active' : ''}`, onClick: () => {
                                    setTargetRegimen('especial');
                                    if (!motivo || motivo.includes('Ordinario'))
                                        setMotivo('Designación como Contribuyente Especial por el SENIAT');
                                }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem' }, children: [_jsx("span", { className: "lfv8-regimen-badge especial", children: "Sujeto Pasivo Especial" }), esEspecialActual && (_jsx("span", { style: { fontSize: '.72rem', color: '#fbbf24', fontWeight: 700 }, children: "\u25CF Activo hoy" }))] }), _jsxs("div", { className: "lfv8-regimen-title", children: [_jsx("span", { children: "\u2B50 Contribuyente Especial" }), targetRegimen === 'especial' && _jsx("span", { style: { color: 'var(--primary)', fontSize: '1.05rem' }, children: "\u2713" })] }), _jsx("div", { className: "lfv8-regimen-desc", children: "Designaci\u00F3n formal del SENIAT mediante Providencia Administrativa notificada a la empresa." }), _jsxs("ul", { className: "lfv8-regimen-bullets", children: [_jsxs("li", { children: [_jsx("span", { style: { color: 'var(--success, #10b981)', fontWeight: 800 }, children: "\u2713" }), _jsxs("span", { children: [_jsx("strong", { children: "S\u00ED retiene IVA:" }), " Retiene el 75 % de al\u00EDcuota general o 100 % en supuestos especiales (Art. 5 / sin RIF)."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--success, #10b981)', fontWeight: 800 }, children: "\u2713" }), _jsxs("span", { children: [_jsx("strong", { children: "S\u00ED percibe IGTF:" }), " Agente perceptor del 3 % sobre transacciones en moneda extranjera."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--success, #10b981)', fontWeight: 800 }, children: "\u2713" }), _jsxs("span", { children: [_jsx("strong", { children: "S\u00ED retiene ISLR:" }), " Aplica retenci\u00F3n seg\u00FAn Decreto 1.808."] })] }), _jsxs("li", { children: [_jsx("span", { style: { color: 'var(--success, #10b981)', fontWeight: 800 }, children: "\u2713" }), _jsxs("span", { children: [_jsx("strong", { children: "S\u00ED retiene ISAE Municipal:" }), " Aplica retenci\u00F3n de actividades econ\u00F3micas."] })] })] })] })] }), _jsxs("div", { className: "lfv8-regimen-action-box", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.4rem', marginBottom: '.65rem' }, children: [_jsxs("strong", { style: { fontSize: '.88rem' }, children: ["Aplicar configuraci\u00F3n: ", targetRegimen === 'especial' ? '⭐ Contribuyente Especial (Designado SENIAT)' : '🏢 Contribuyente Ordinario (No retiene IVA)'] }), _jsx("span", { className: "hint muted", style: { fontSize: '.76rem' }, children: "Queda asentado en el historial con fecha y justificaci\u00F3n." })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 140px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.78rem' }, children: "Fecha de vigencia" }), _jsx("input", { className: "input", type: "date", value: fechaDesde, onChange: (e) => setFechaDesde(e.target.value) })] }), targetRegimen === 'especial' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 200px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.78rem' }, children: "Providencia Administrativa SENIAT" }), _jsx("input", { className: "input", placeholder: "Ej. SNAT/2026/000054 (N\u00B0 y fecha)", value: fuente, onChange: (e) => setFuente(e.target.value) })] })), _jsxs("div", { className: "form-row", style: { flex: '2 1 230px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.78rem' }, children: "Motivo / Justificaci\u00F3n" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: targetRegimen === 'especial' ? 'Designación como Contribuyente Especial por el SENIAT' : 'Contribuyente ordinario (no designado agente de retención de IVA)' })] }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void handleAplicarRegimen(), disabled: guardandoRegimen || !puedeEditar, style: { minHeight: '36px', padding: '0 1.25rem', fontWeight: 600 }, children: guardandoRegimen ? 'Aplicando cambios…' : `⚡ Aplicar como ${targetRegimen === 'especial' ? 'Especial' : 'Ordinario'}` })] })] }), _jsxs("div", { className: "card", style: { marginTop: '1rem', background: 'var(--bg-2)', border: '1px solid var(--border)', padding: '.95rem 1.05rem', borderRadius: 12 }, children: [_jsx("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.5rem', marginBottom: '.6rem' }, children: _jsxs("div", { children: [_jsxs("strong", { style: { fontSize: '.92rem', display: 'block' }, children: ["\uD83C\uDF9B\uFE0F Impuestos activos que practica ", empresaNombre] }), _jsx("span", { className: "muted", style: { fontSize: '.78rem' }, children: "Diferencia exactamente qu\u00E9 tributos se muestran en Control de Retenciones, Por hacer y + Retener factura para esta empresa (incluso entre dos empresas ordinarias)." })] }) }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '.55rem', marginBottom: '.75rem' }, children: IMPUESTOS_CONFIG_EMPRESA.map((imp) => {
                                    const marcado = impuestosEdit[imp.clave];
                                    const alertaOrdinario = esOrdinarioActual && imp.requiereEspecialHabitual && marcado;
                                    return (_jsxs("label", { style: {
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '.55rem',
                                            padding: '.55rem .7rem',
                                            borderRadius: 8,
                                            cursor: puedeEditar ? 'pointer' : 'default',
                                            border: `1.5px solid ${alertaOrdinario ? '#f59e0b' : marcado ? 'rgba(16, 185, 129, 0.45)' : 'var(--border)'}`,
                                            background: alertaOrdinario
                                                ? 'rgba(245, 158, 11, 0.08)'
                                                : marcado
                                                    ? 'rgba(16, 185, 129, 0.07)'
                                                    : 'rgba(255, 255, 255, 0.02)',
                                        }, children: [_jsx("input", { type: "checkbox", checked: marcado, disabled: !puedeEditar || guardandoImp, onChange: (e) => setImpuestosEdit((prev) => ({ ...prev, [imp.clave]: e.target.checked })), style: { marginTop: '.2rem' } }), _jsxs("div", { style: { flex: 1 }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.82rem', color: 'var(--text)' }, children: imp.titulo }), _jsx("div", { className: "muted", style: { fontSize: '.73rem', lineHeight: 1.35, marginTop: '.12rem' }, children: imp.descripcion }), alertaOrdinario && (_jsx("div", { style: { fontSize: '.7rem', color: '#f59e0b', fontWeight: 600, marginTop: '.2rem' }, children: "\u26A0\uFE0F Empresa Ordinario: solo mantener activo si tiene designaci\u00F3n expresa." }))] })] }, imp.clave));
                                }) }), puedeEditar && (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 140px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.76rem' }, children: "Vigencia desde" }), _jsx("input", { className: "input", type: "date", value: fechaDesdeImp, onChange: (e) => setFechaDesdeImp(e.target.value), disabled: guardandoImp })] }), _jsx("input", { className: "input", style: { flex: '1 1 240px' }, value: motivoImp, onChange: (e) => setMotivoImp(e.target.value), placeholder: `Motivo (ej. Diferenciación fiscal de ${empresaNombre})` }), _jsx("button", { type: "button", className: "btn btn-primary", disabled: guardandoImp, onClick: () => void handleGuardarImpuestosEmpresa(), children: guardandoImp ? 'Guardando impuestos…' : `💾 Guardar impuestos de ${empresaNombre}` })] }))] }), _jsxs("details", { style: { marginTop: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: 12, padding: '.75rem 1rem', background: 'rgba(255, 255, 255, 0.015)' }, children: [_jsx("summary", { style: { cursor: 'pointer', fontWeight: 600, fontSize: '.84rem', color: 'var(--text-muted)', userSelect: 'none' }, children: "\u2699\uFE0F Ver / Ajustar condiciones individuales e historial por tributo (Auditor\u00EDa fiscal)" }), _jsx("p", { className: "muted", style: { fontSize: '.78rem', margin: '.5rem 0 .75rem' }, children: "Permite a los administradores fiscales y auditores consultar, editar o borrar registros hist\u00F3ricos espec\u00EDficos por cada impuesto." }), RENGLONES.map((r) => (_jsx(RenglonRegimen, { ...r, historial: historial.filter((h) => h.condicion === r.condicion && h.impuestoClave === r.impuesto), puedeEditar: puedeEditar, puedeBorrar: puedeBorrar, porEmpresa: porEmpresa, empresaId: porEmpresa ? empresaId : null, onCambio: () => { void cargar(); onRegimenCambiado?.(); } }, `${r.condicion}:${r.impuesto ?? '*'}`)))] })] }))] }));
}
function RenglonRegimen({ impuesto, condicion, titulo, ayuda, historial, puedeEditar, puedeBorrar, porEmpresa, empresaId, onCambio }) {
    const hoy = hoyIso();
    const vigente = condicionVigente(historial, impuesto, condicion, hoy);
    const [valorBase, setValorBase] = useState(null);
    const [valor, setValor] = useState('si');
    const [desde, setDesde] = useState(hoy);
    const [motivo, setMotivo] = useState('');
    const [fuente, setFuente] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [editId, setEditId] = useState(null);
    const [editDesde, setEditDesde] = useState('');
    const [editValor, setEditValor] = useState('si');
    const [editMotivo, setEditMotivo] = useState('');
    const [editFuente, setEditFuente] = useState('');
    const [guardandoFila, setGuardandoFila] = useState(false);
    function empezarEdicion(h) {
        setEditId(h.id);
        setEditDesde(h.desde);
        setEditValor(h.valor ? 'si' : 'no');
        setEditMotivo(h.motivo);
        setEditFuente(h.fuente ?? '');
    }
    async function guardarFila(id) {
        if (!editDesde) {
            toast('Indica la fecha desde.', 'error');
            return;
        }
        if (!editMotivo.trim()) {
            toast('Indica el motivo del cambio.', 'error');
            return;
        }
        const actualFila = historial.find((x) => x.id === id);
        if (actualFila?.hasta && editDesde > actualFila.hasta) {
            toast('La fecha «desde» no puede ser posterior a la fecha «hasta» de ese período.', 'error');
            return;
        }
        if (historial.some((x) => x.id !== id && x.desde === editDesde)) {
            toast('Ya existe otro registro en el historial que inicia en esa misma fecha.', 'error');
            return;
        }
        setGuardandoFila(true);
        try {
            await actualizarCondicion(id, {
                desde: editDesde,
                hasta: actualFila?.hasta ?? undefined,
                valor: editValor === 'si',
                motivo: editMotivo.trim(),
                fuente: editFuente.trim() || null,
            });
            toast('Régimen actualizado.', 'success');
            setEditId(null);
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo actualizar el registro.', 'error');
        }
        finally {
            setGuardandoFila(false);
        }
    }
    async function borrarFila(id) {
        if (!window.confirm('¿Seguro que deseas eliminar este registro del historial del régimen?'))
            return;
        setGuardandoFila(true);
        try {
            await eliminarCondicion(id);
            toast('Registro eliminado del régimen.', 'success');
            setEditId(null);
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar el registro.', 'error');
        }
        finally {
            setGuardandoFila(false);
        }
    }
    useEffect(() => {
        if (porEmpresa) {
            setValorBase(condicionVigente(historial, impuesto, condicion, hoy)?.valor ?? false);
            return;
        }
        let vivo = true;
        consultarCondicion(impuesto, condicion, hoy).then((v) => { if (vivo)
            setValorBase(v); }).catch(() => { if (vivo)
            setValorBase(null); });
        return () => { vivo = false; };
    }, [impuesto, condicion, hoy, historial, porEmpresa]);
    const vigenteId = vigente?.id;
    const vigenteValor = vigente?.valor;
    useEffect(() => { if (vigenteId)
        setValor(vigenteValor ? 'no' : 'si'); }, [vigenteId, vigenteValor]);
    const nueva = { impuestoClave: impuesto, condicion, valor: valor === 'si', desde, motivo, fuente };
    const falta = faltaEnCondicion(nueva);
    async function registrar() {
        setGuardando(true);
        try {
            await registrarCondicion(nueva, empresaId);
            toast(`${titulo}: cambio registrado.`, 'success');
            setMotivo('');
            setFuente('');
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo registrar el cambio.', 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    const actual = vigente ? vigente.valor : valorBase;
    return (_jsxs("div", { className: "card", style: { marginBottom: '.7rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsx("strong", { children: titulo }), _jsxs("span", { style: { fontWeight: 700, color: actual ? 'var(--success)' : 'var(--text-muted)' }, children: ["Hoy: ", actual == null ? '—' : actual ? 'Sí' : 'No'] })] }), _jsxs("p", { className: "muted", style: { fontSize: '.78rem', margin: '.2rem 0 .4rem' }, children: [ayuda, " ", vigente ? `Vigente desde ${fechaCorta(vigente.desde)}${vigente.fuente ? ` · ${vigente.fuente}` : ''}.` : 'Sin cambios registrados todavía: vale lo cargado en Parámetros.'] }), puedeEditar && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 110px', margin: 0 }, children: [_jsx("label", { children: "Pasa a" }), _jsxs("select", { className: "select", value: valor, onChange: (e) => setValor(e.target.value), children: [_jsx("option", { value: "si", children: "S\u00ED" }), _jsx("option", { value: "no", children: "No" })] })] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 150px', margin: 0 }, children: [_jsx("label", { children: "Desde" }), _jsx("input", { className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Providencia o acto" }), _jsx("input", { className: "input", value: fuente, onChange: (e) => setFuente(e.target.value), placeholder: "N\u00B0 y fecha" })] }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void registrar(), disabled: !!falta || guardando, children: guardando ? 'Guardando…' : 'Registrar cambio' })] })), puedeEditar && falta && _jsx("small", { className: "hint", style: { color: motivo || fuente ? 'var(--warning)' : undefined }, children: falta }), historial.length > 0 && (_jsxs("details", { style: { marginTop: '.5rem' }, open: historial.length <= 3, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.8rem' }, children: ["Historial (", historial.length, ")"] }), _jsxs("table", { className: "table", style: { fontSize: '.78rem', width: '100%', marginTop: '.3rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Desde" }), _jsx("th", { children: "Hasta" }), _jsx("th", { children: "Valor" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Fuente" }), _jsx("th", { children: "Qui\u00E9n" }), puedeEditar && _jsx("th", { children: "Acci\u00F3n" })] }) }), _jsx("tbody", { children: historial.map((h) => {
                                    const enEdicion = editId === h.id;
                                    if (enEdicion) {
                                        return (_jsxs("tr", { style: { background: 'rgba(255,255,255,0.05)' }, children: [_jsx("td", { children: _jsx("input", { className: "input", type: "date", value: editDesde, onChange: (e) => setEditDesde(e.target.value), style: { width: '130px', padding: '2px 6px', fontSize: '.78rem' } }) }), _jsx("td", { children: h.hasta ? fechaCorta(h.hasta) : '—' }), _jsx("td", { children: _jsxs("select", { className: "select", value: editValor, onChange: (e) => setEditValor(e.target.value), style: { width: '65px', padding: '2px 4px', fontSize: '.78rem' }, children: [_jsx("option", { value: "si", children: "S\u00ED" }), _jsx("option", { value: "no", children: "No" })] }) }), _jsx("td", { children: _jsx("input", { className: "input", value: editMotivo, onChange: (e) => setEditMotivo(e.target.value), placeholder: "Motivo", style: { padding: '2px 6px', fontSize: '.78rem' } }) }), _jsx("td", { children: _jsx("input", { className: "input", value: editFuente, onChange: (e) => setEditFuente(e.target.value), placeholder: "Providencia/Acto", style: { padding: '2px 6px', fontSize: '.78rem' } }) }), _jsx("td", { children: rotuloAutor(h.actualizadoPor) }), _jsx("td", { children: _jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => void guardarFila(h.id), disabled: guardandoFila, children: "Guardar" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditId(null), disabled: guardandoFila, children: "Cancelar" }), puedeBorrar && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, onClick: () => void borrarFila(h.id), disabled: guardandoFila, title: "Eliminar registro (solo administrador)", children: "\u2715" }))] }) })] }, h.id));
                                    }
                                    return (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: fechaCorta(h.desde) }) }), _jsx("td", { children: h.hasta ? fechaCorta(h.hasta) : '—' }), _jsx("td", { children: _jsx("span", { style: { fontWeight: 600, color: h.valor ? 'var(--success)' : 'var(--text-muted)' }, children: h.valor ? 'Sí' : 'No' }) }), _jsx("td", { children: rotuloMotivo(h.motivo) }), _jsx("td", { children: h.fuente ?? '—' }), _jsx("td", { children: rotuloAutor(h.actualizadoPor) }), puedeEditar && (_jsx("td", { children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => empezarEdicion(h), children: "Editar" }) }))] }, h.id));
                                }) })] })] }))] }));
}
