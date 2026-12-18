import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Quien } from './../../shared/ui/Quien.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, ConfirmDialog } from './../../shared/ui/Modal.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { date as fmtDate } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { listPersonal } from './personal.repository.js';
import { AusenciasReporteModal } from './AusenciasReporteModal.js';
import { aplicarPlanDescansos, crearDescanso, editarDescanso, eliminarDescanso, getConfigDescansos, getSeleccionPlan, guardarConfigDescansos, guardarSeleccionPlan, listDescansos, } from './descansos.repository.js';
import { CONFIG_POR_DEFECTO, capacidadRotacion, cargaPorDia, diasConChoque, diasDe, fechasEntre, fueraEl, generarPlan, minimoSimultaneo, seCruzan, seleccionInicialPlan, sumarDias, } from './descansosPlan.js';
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIA_SEM = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const hoyVE = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const nombre = (p) => (p ? `${p.nombre} ${p.apellido}`.trim() : '—');
const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function finDePlan(desde, meses) {
    const [y, m, d] = desde.split('-').map(Number);
    const f = new Date(Date.UTC(y, m - 1 + meses, d));
    return sumarDias(f.toISOString().slice(0, 10), -1);
}
export function DescansosTab({ empresa, canWrite, actor, actorName, soloPersonal, claveConfig, etiquetaGente = 'activos en la nómina' }) {
    const clave = claveConfig ?? empresa;
    const hoy = useMemo(hoyVE, []);
    const [cursor, setCursor] = useState(() => ({ y: Number(hoy.slice(0, 4)), m: Number(hoy.slice(5, 7)) - 1 }));
    const [personal, setPersonal] = useState([]);
    const [descansos, setDescansos] = useState([]);
    const [cfg, setCfg] = useState(CONFIG_POR_DEFECTO);
    const [selGuardada, setSelGuardada] = useState({ ids: [], en: null, por: null });
    const [loading, setLoading] = useState(true);
    const [texto, setTexto] = useState('');
    const [editar, setEditar] = useState(null);
    const [ajustes, setAjustes] = useState(false);
    const [plan, setPlan] = useState(false);
    const [lista, setLista] = useState(null);
    const [reporte, setReporte] = useState(false);
    const recargar = useCallback(async () => {
        try {
            const base = soloPersonal ? (await listPersonal(true)).filter(soloPersonal) : await listPersonal(true, empresa);
            const ps = base.sort((a, b) => nombre(a).localeCompare(nombre(b)));
            const [ds, c, sg] = await Promise.all([
                listDescansos(ps.map((p) => p.id)),
                getConfigDescansos(clave).catch(() => CONFIG_POR_DEFECTO),
                getSeleccionPlan(clave).catch(() => ({ ids: [], en: null, por: null })),
            ]);
            setPersonal(ps);
            setDescansos(ds);
            setCfg(c);
            setSelGuardada(sg);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron cargar los descansos', 'error');
        }
        finally {
            setLoading(false);
        }
    }, [empresa, clave, soloPersonal]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['rrhh_descansos', 'rrhh_descansos_config', 'choferes_descansos_config', 'personal'], () => { void recargar(); });
    const persById = useMemo(() => new Map(personal.map((p) => [p.id, p])), [personal]);
    const D = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const mesIni = iso(cursor.y, cursor.m, 1);
    const mesFin = iso(cursor.y, cursor.m, D);
    const dias = useMemo(() => fechasEntre(mesIni, mesFin), [mesIni, mesFin]);
    const carga = useMemo(() => cargaPorDia(descansos, mesIni, mesFin), [descansos, mesIni, mesFin]);
    const choquesMes = useMemo(() => diasConChoque(carga, cfg.max_simultaneos), [carga, cfg.max_simultaneos]);
    const fueraHoy = useMemo(() => fueraEl(descansos, hoy), [descansos, hoy]);
    const proximos = useMemo(() => {
        const fin = sumarDias(hoy, 7);
        return descansos.filter((d) => d.desde > hoy && d.desde <= fin).sort((a, b) => a.desde.localeCompare(b.desde));
    }, [descansos, hoy]);
    const filas = useMemo(() => {
        const t = normal(texto.trim());
        return personal.filter((p) => !t || normal(`${nombre(p)} ${p.cedula ?? ''} ${p.cargo ?? ''} ${p.departamento ?? ''} ${p.ficha_nro ?? ''}`).includes(t));
    }, [personal, texto]);
    function mover(delta) {
        setCursor((c) => {
            const d = new Date(c.y, c.m + delta, 1);
            return { y: d.getFullYear(), m: d.getMonth() };
        });
    }
    const minimo = minimoSimultaneo(personal.length, cfg);
    return (_jsxs("div", { className: "descansos", children: [_jsxs("div", { className: "kpi-grid", style: { marginBottom: '1rem' }, children: [_jsxs("button", { type: "button", className: `kpi desc-kpi${fueraHoy.length > cfg.max_simultaneos ? ' alerta' : ''}`, onClick: () => setLista('fuera'), children: [_jsx("div", { className: "label", children: "Fuera hoy" }), _jsxs("div", { className: "value", children: [fueraHoy.length, _jsxs("small", { children: [" / ", cfg.max_simultaneos] })] }), _jsx("div", { className: "muted", style: { fontSize: '.78rem' }, children: "Tope de personas de descanso a la vez" }), _jsx("div", { className: "icon", "aria-hidden": "true", children: "\uD83C\uDFE0" })] }), _jsxs("div", { className: "kpi", children: [_jsx("div", { className: "label", children: "Trabajando hoy" }), _jsx("div", { className: "value", children: Math.max(0, personal.length - fueraHoy.length) }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem' }, children: ["de ", personal.length, " ", etiquetaGente] }), _jsx("div", { className: "icon", "aria-hidden": "true", children: "\u26CF" })] }), _jsxs("button", { type: "button", className: "kpi desc-kpi", onClick: () => setLista('proximos'), children: [_jsx("div", { className: "label", children: "Salen en 7 d\u00EDas" }), _jsx("div", { className: "value", children: proximos.length }), _jsx("div", { className: "muted", style: { fontSize: '.78rem' }, children: "Descansos que empiezan esta semana" }), _jsx("div", { className: "icon", "aria-hidden": "true", children: "\uD83D\uDCC5" })] }), _jsxs("div", { className: `kpi${choquesMes.length ? ' desc-kpi alerta' : ''}`, children: [_jsx("div", { className: "label", children: "D\u00EDas sobre el tope" }), _jsx("div", { className: "value", children: choquesMes.length }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem' }, children: ["en ", MESES[cursor.m].toLowerCase(), " de ", cursor.y] }), _jsx("div", { className: "icon", "aria-hidden": "true", children: "\u26A0" })] })] }), _jsxs("div", { className: "desc-barra", children: [_jsxs("div", { className: "desc-mes", children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => mover(-1), "aria-label": "Mes anterior", children: "\u2190" }), _jsxs("strong", { children: [MESES[cursor.m], " ", cursor.y] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => mover(1), "aria-label": "Mes siguiente", children: "\u2192" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setCursor({ y: Number(hoy.slice(0, 4)), m: Number(hoy.slice(5, 7)) - 1 }), children: "Hoy" })] }), _jsx("input", { id: "desc-buscar", className: "input desc-buscar", placeholder: "\uD83D\uDD0D Buscar por nombre, c\u00E9dula, cargo, departamento\u2026", value: texto, onChange: (e) => setTexto(e.target.value) }), _jsxs("div", { className: "desc-acciones", children: [_jsxs("span", { className: "chip", title: "D\u00EDas de trabajo \u00D7 d\u00EDas de descanso \u00B7 tope a la vez", children: [cfg.dias_trabajo, "\u00D7", cfg.dias_descanso, " \u00B7 tope ", cfg.max_simultaneos] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setReporte(true), disabled: loading, title: "Descansos en PDF o Excel, por rango de fechas y trabajador", children: "\uD83D\uDCC4 PDF / \uD83D\uDCCA Excel" }), canWrite && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setAjustes(true), children: "\u2699 Ajustes" }), canWrite && _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setPlan(true), disabled: !personal.length, children: "\uD83D\uDDD3 Generar plan" }), canWrite && _jsx("button", { className: "btn btn-sm btn-primary", onClick: () => setEditar({}), disabled: !personal.length, children: "+ Descanso" })] })] }), minimo > cfg.max_simultaneos && (_jsxs("div", { className: "aviso warning", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: ["Con ", _jsx("strong", { children: personal.length }), " trabajadores en ", cfg.dias_trabajo, "\u00D7", cfg.dias_descanso, ", lo m\u00EDnimo que puede haber fuera a la vez es ", _jsx("strong", { children: minimo }), ": el tope de ", cfg.max_simultaneos, " alcanza para ", capacidadRotacion(cfg), " personas. Sube el tope en \u2699 Ajustes o acepta esos d\u00EDas en rojo."] })] })), loading ? _jsx("div", { className: "muted", style: { textAlign: 'center', padding: '1rem' }, children: "Cargando\u2026" })
                : !personal.length ? _jsx(EmptyState, { icon: "\uD83C\uDFE0", message: "No hay personal activo en esta n\u00F3mina." })
                    : (_jsx("div", { className: "card desc-scroll", children: _jsxs("div", { className: "desc-grid", style: { gridTemplateColumns: `minmax(150px, 190px) repeat(${D}, minmax(28px, 1fr))`, minWidth: 170 + D * 28 }, children: [_jsx("div", { className: "desc-nombre desc-cab", children: "Trabajador" }), dias.map((f) => {
                                    const dia = new Date(`${f}T12:00:00`).getDay();
                                    return (_jsxs("div", { className: `desc-cab desc-dia${f === hoy ? ' hoy' : ''}${dia === 0 ? ' domingo' : ''}${(carga.get(f) ?? 0) > cfg.max_simultaneos ? ' choque' : ''}`, children: [_jsx("small", { children: DIA_SEM[dia] }), Number(f.slice(8))] }, f));
                                }), filas.map((p, i) => {
                                    const row = i + 2;
                                    const suyos = descansos.filter((d) => d.personal_id === p.id && seCruzan(d, { desde: mesIni, hasta: mesFin }));
                                    const fuera = fueraHoy.includes(p.id);
                                    return (_jsx(FilaPersona, { row: row, persona: p, dias: dias, hoy: hoy, fuera: fuera, descansos: suyos, mesIni: mesIni, mesFin: mesFin, canWrite: canWrite, onDia: (f) => setEditar({ personalId: p.id, desde: f }), onDescanso: (d) => setEditar({ descanso: d }) }, p.id));
                                }), _jsx("div", { className: "desc-nombre desc-pie", style: { gridRow: filas.length + 2 }, children: "Fuera por d\u00EDa" }), dias.map((f, i) => {
                                    const n = carga.get(f) ?? 0;
                                    return (_jsx("div", { style: { gridColumn: i + 2, gridRow: filas.length + 2 }, className: `desc-pie desc-total${n > cfg.max_simultaneos ? ' choque' : n === cfg.max_simultaneos ? ' lleno' : ''}`, title: `${fmtDate(f)}: ${n} fuera (tope ${cfg.max_simultaneos})`, children: n }, `t${f}`));
                                })] }) })), _jsxs("div", { className: "desc-leyenda muted", children: [_jsxs("span", { children: [_jsx("i", { className: "desc-muestra plan" }), " Del plan"] }), _jsxs("span", { children: [_jsx("i", { className: "desc-muestra manual" }), " Cargado a mano"] }), _jsxs("span", { children: [_jsx("i", { className: "desc-muestra choque" }), " D\u00EDa sobre el tope"] }), canWrite && _jsx("span", { children: "Toca un d\u00EDa vac\u00EDo para cargar un descanso, o una barra para cambiarla." })] }), editar && (_jsx(DescansoModal, { inicial: editar, personal: personal, descansos: descansos, cfg: cfg, canWrite: canWrite, actor: actor, actorName: actorName, onClose: () => setEditar(null), onSaved: async () => { setEditar(null); await recargar(); } })), ajustes && (_jsx(AjustesModal, { empresa: clave, cfg: cfg, personas: personal.length, actor: actor, onClose: () => setAjustes(false), onSaved: async () => { setAjustes(false); await recargar(); } })), plan && (_jsx(GenerarPlanModal, { personal: personal, descansos: descansos, cfg: cfg, hoy: hoy, actor: actor, actorName: actorName, empresa: clave, selGuardada: selGuardada, onSeleccionGuardada: (sg) => setSelGuardada(sg), onClose: () => setPlan(false), onSaved: async () => { setPlan(false); await recargar(); } })), reporte && (_jsx(AusenciasReporteModal, { tipo: "descansos", empresa: empresa, personas: personal, mes: cursor, items: descansos.map((d) => ({ id: d.id, personal_id: d.personal_id, desde: d.desde, hasta: d.hasta,
                    estado: d.origen === 'plan' ? 'Plan' : 'Manual', nota: d.nota ?? null })), onClose: () => setReporte(false) })), lista && (_jsxs(Modal, { title: lista === 'fuera' ? `🏠 Fuera hoy (${fueraHoy.length} / ${cfg.max_simultaneos})` : `📅 Salen en los próximos 7 días (${proximos.length})`, size: "md", onClose: () => setLista(null), footer: _jsx("button", { className: "btn btn-primary", onClick: () => setLista(null), children: "Cerrar" }), children: [(lista === 'fuera'
                        ? descansos.filter((d) => d.desde <= hoy && hoy <= d.hasta)
                        : proximos).map((d) => (_jsxs("button", { type: "button", className: "desc-item", onClick: () => { setLista(null); setEditar({ descanso: d }); }, children: [_jsx("strong", { children: nombre(persById.get(d.personal_id)) }), _jsx("span", { className: "muted", children: persById.get(d.personal_id)?.cargo || '' }), _jsxs("span", { className: "mono", children: [fmtDate(d.desde), " \u2192 ", fmtDate(d.hasta), " \u00B7 vuelve ", fmtDate(sumarDias(d.hasta, 1))] })] }, d.id))), !(lista === 'fuera' ? fueraHoy.length : proximos.length) && _jsx(EmptyState, { icon: "\u2705", message: lista === 'fuera' ? 'Nadie está de descanso hoy.' : 'Nadie sale esta semana.' })] }))] }));
}
function FilaPersona({ row, persona, dias, hoy, fuera, descansos, mesIni, mesFin, canWrite, onDia, onDescanso }) {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "desc-nombre", style: { gridRow: row }, title: `${nombre(persona)}${persona.cargo ? ` · ${persona.cargo}` : ''}`, children: [_jsx("i", { className: `desc-estado${fuera ? ' fuera' : ''}`, "aria-label": fuera ? 'De descanso hoy' : 'Trabajando hoy' }), _jsx("span", { className: "desc-nombre-txt", children: nombre(persona) }), persona.cargo && _jsx("small", { className: "muted", children: persona.cargo })] }), dias.map((f, i) => (canWrite
                ? _jsx("button", { type: "button", className: `desc-celda${f === hoy ? ' hoy' : ''}`, style: { gridColumn: i + 2, gridRow: row }, onClick: () => onDia(f), "aria-label": `Cargar descanso de ${nombre(persona)} desde el ${fmtDate(f)}` }, f)
                : _jsx("div", { className: `desc-celda${f === hoy ? ' hoy' : ''}`, style: { gridColumn: i + 2, gridRow: row } }, f))), descansos.map((d) => {
                const ini = d.desde < mesIni ? mesIni : d.desde;
                const fin = d.hasta > mesFin ? mesFin : d.hasta;
                const c0 = Number(ini.slice(8)) + 1;
                const c1 = Number(fin.slice(8)) + 2;
                return (_jsxs("button", { type: "button", className: `desc-bar ${d.origen}`, style: { gridColumn: `${c0} / ${c1}`, gridRow: row }, onClick: () => onDescanso(d), title: `${fmtDate(d.desde)} → ${fmtDate(d.hasta)} (${diasDe(d)} días)${d.nota ? ` · ${d.nota}` : ''}`, children: [diasDe(d), "d", d.nota ? ` · ${d.nota}` : ''] }, d.id));
            })] }));
}
function DescansoModal({ inicial, personal, descansos, cfg, canWrite, actor, actorName, onClose, onSaved }) {
    const d0 = inicial.descanso;
    const [personaId, setPersonaId] = useState(d0?.personal_id ?? inicial.personalId ?? '');
    const [desde, setDesde] = useState(d0?.desde ?? inicial.desde ?? hoyVE());
    const [hasta, setHasta] = useState(d0?.hasta ?? sumarDias(inicial.desde ?? hoyVE(), cfg.dias_descanso - 1));
    const [nota, setNota] = useState(d0?.nota ?? '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [aceptoChoque, setAceptoChoque] = useState(false);
    const [borrar, setBorrar] = useState(false);
    const persona = personal.find((p) => p.id === personaId) ?? null;
    const otros = descansos.filter((d) => d.id !== d0?.id);
    const valido = !!personaId && !!desde && !!hasta && hasta >= desde;
    const propio = valido ? otros.find((d) => d.personal_id === personaId && seCruzan(d, { desde, hasta })) : undefined;
    const choques = useMemo(() => {
        if (!valido)
            return [];
        const c = cargaPorDia([...otros, { personal_id: personaId, desde, hasta }], desde, hasta);
        return diasConChoque(c, cfg.max_simultaneos);
    }, [valido, otros, personaId, desde, hasta, cfg.max_simultaneos]);
    const regreso = valido ? sumarDias(hasta, 1) : null;
    function cambiarDesde(v) {
        if (desde && hasta && diasDe({ desde, hasta }) === cfg.dias_descanso && v)
            setHasta(sumarDias(v, cfg.dias_descanso - 1));
        setDesde(v);
    }
    async function guardar(e) {
        e.preventDefault();
        setError(null);
        if (!persona) {
            setError('Elige el trabajador.');
            return;
        }
        if (!valido) {
            setError('La fecha «hasta» tiene que ser igual o posterior a «desde».');
            return;
        }
        if (propio) {
            setError(`Ya tiene un descanso del ${fmtDate(propio.desde)} al ${fmtDate(propio.hasta)} que se cruza.`);
            return;
        }
        if (choques.length && !aceptoChoque) {
            setError('Esos días se pasa el tope. Marca «Guardar igual» si es a propósito, o cambia las fechas.');
            return;
        }
        setSaving(true);
        try {
            if (d0)
                await editarDescanso(d0.id, { desde, hasta, nota });
            else
                await crearDescanso({ personal_id: persona.id, desde, hasta, nota }, actor, actorName);
            toast(d0 ? 'Descanso actualizado' : 'Descanso cargado', 'success');
            onSaved();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar');
            setSaving(false);
        }
    }
    async function eliminar() {
        if (!d0)
            return;
        setBorrar(false);
        setSaving(true);
        try {
            await eliminarDescanso(d0.id);
            toast('Descanso eliminado', 'success');
            onSaved();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo eliminar');
            setSaving(false);
        }
    }
    return (_jsxs(Modal, { title: d0 ? '🏠 Descanso' : '🏠 Nuevo descanso', size: "md", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [canWrite && d0 && _jsx("button", { className: "btn btn-ghost", style: { color: 'var(--danger)' }, onClick: () => setBorrar(true), disabled: saving, children: "\uD83D\uDDD1 Eliminar" }), _jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: canWrite ? 'Cancelar' : 'Cerrar' }), canWrite && _jsx("button", { type: "submit", form: "desc-form", className: "btn btn-primary", disabled: saving, children: saving ? 'Guardando…' : 'Guardar' })] }), children: [_jsxs("form", { id: "desc-form", onSubmit: guardar, children: [error && _jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { htmlFor: "desc-persona", children: "Trabajador" }), d0 ? _jsxs("strong", { children: [nombre(persona), persona?.cargo ? ` · ${persona.cargo}` : ''] })
                                        : _jsx(SearchSelect, { id: "desc-persona", value: personaId, onChange: setPersonaId, placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", options: personal.map((p) => ({ value: p.id, label: `${nombre(p)}${p.cedula ? ` · ${p.cedula}` : ''}${p.cargo ? ` · ${p.cargo}` : ''}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "desc-desde", children: "Sale (desde)" }), _jsx("input", { id: "desc-desde", className: "input", type: "date", value: desde, disabled: !canWrite, onChange: (e) => cambiarDesde(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "desc-hasta", children: "\u00DAltimo d\u00EDa de descanso" }), _jsx("input", { id: "desc-hasta", className: "input", type: "date", value: hasta, min: desde || undefined, disabled: !canWrite, onChange: (e) => setHasta(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { htmlFor: "desc-nota", children: "Nota (opcional)" }), _jsx("input", { id: "desc-nota", className: "input", value: nota, disabled: !canWrite, onChange: (e) => setNota(e.target.value), placeholder: "Ej.: cambio con otro trabajador, permiso m\u00E9dico\u2026" })] })] }), valido && (_jsxs("div", { className: "muted", style: { marginTop: '.4rem', fontSize: '.85rem' }, children: [diasDe({ desde, hasta }), " d\u00EDa(s) de descanso \u00B7 vuelve a trabajar el ", _jsx("strong", { children: fmtDate(regreso) }), d0 && _jsxs(_Fragment, { children: [" \u00B7 ", d0.origen === 'plan' ? 'generado por el plan' : 'cargado a mano', d0.actor_name ? _jsxs(_Fragment, { children: [" por ", _jsx(Quien, { nombre: d0.actor_name, correo: d0.created_by })] }) : ''] })] })), propio && (_jsxs("div", { className: "aviso danger sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: ["Se cruza con otro descanso de la misma persona (", fmtDate(propio.desde), " \u2192 ", fmtDate(propio.hasta), ")."] })] })), !!choques.length && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: ["Con este descanso quedan ", _jsxs("strong", { children: ["m\u00E1s de ", cfg.max_simultaneos] }), " personas fuera ", choques.length === 1 ? 'el' : 'los días', " ", choques.slice(0, 6).map((f) => fmtDate(f)).join(', '), choques.length > 6 ? '…' : '', ".", canWrite && (_jsxs("label", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', marginTop: '.35rem' }, children: [_jsx("input", { type: "checkbox", checked: aceptoChoque, onChange: (e) => setAceptoChoque(e.target.checked) }), " Guardar igual"] }))] })] })), d0?.origen === 'plan' && canWrite && (_jsx("p", { className: "muted", style: { fontSize: '.78rem', marginTop: '.5rem' }, children: "Si lo cambias queda como \u00ABcargado a mano\u00BB y el generador de plan ya no lo mueve." }))] }), borrar && d0 && (_jsx(ConfirmDialog, { title: "Eliminar descanso", danger: true, confirmText: "S\u00ED, borrar", message: _jsxs(_Fragment, { children: ["Se borra el descanso de ", _jsx("strong", { children: nombre(persona) }), " del ", fmtDate(d0.desde), " al ", fmtDate(d0.hasta), "."] }), onConfirm: () => { void eliminar(); }, onCancel: () => setBorrar(false) }))] }));
}
function AjustesModal({ empresa, cfg, personas, actor, onClose, onSaved }) {
    const [v, setV] = useState({ ...cfg });
    const [saving, setSaving] = useState(false);
    const ok = v.dias_trabajo >= 1 && v.dias_descanso >= 1 && v.max_simultaneos >= 1;
    const minimo = minimoSimultaneo(personas, v);
    const campo = (k, label, max) => (_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: `desc-cfg-${k}`, children: label }), _jsx("input", { id: `desc-cfg-${k}`, className: "input", type: "number", min: 1, max: max, step: 1, value: v[k] || '', onChange: (e) => setV((x) => ({ ...x, [k]: Math.max(0, Math.round(Number(e.target.value) || 0)) })) })] }));
    async function guardar() {
        setSaving(true);
        try {
            await guardarConfigDescansos(empresa, v, actor);
            toast('Ajustes guardados', 'success');
            onSaved();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar', 'error');
            setSaving(false);
        }
    }
    return (_jsxs(Modal, { title: `⚙ Ajustes de descansos · ${empresa === 'choferes' ? 'Choferes' : empresa}`, size: "md", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: () => void guardar(), disabled: saving || !ok, children: saving ? 'Guardando…' : 'Guardar' })] }), children: [_jsxs("div", { className: "form-grid", children: [campo('dias_trabajo', 'Días de trabajo', 120), campo('dias_descanso', 'Días de descanso', 60), campo('max_simultaneos', 'Máximo fuera a la vez', 500)] }), ok && (_jsxs("p", { className: "muted", style: { fontSize: '.84rem', marginTop: '.5rem' }, children: ["Ciclo de ", v.dias_trabajo + v.dias_descanso, " d\u00EDas. Con tope ", v.max_simultaneos, " entran hasta ", _jsx("strong", { children: capacidadRotacion(v) }), " personas sin pasarse; hoy hay ", personas, " activas (m\u00EDnimo ", minimo, " fuera a la vez)."] }))] }));
}
function GenerarPlanModal({ personal, descansos, cfg, hoy, actor, actorName, empresa, selGuardada, onSeleccionGuardada, onClose, onSaved }) {
    const [desde, setDesde] = useState(hoy);
    const [meses, setMeses] = useState(3);
    const [sel, setSel] = useState(() => seleccionInicialPlan(selGuardada.ids, personal.map((p) => p.id)));
    const [texto, setTexto] = useState('');
    const [saving, setSaving] = useState(false);
    const [guardandoSel, setGuardandoSel] = useState(false);
    const guardadaVigente = useMemo(() => selGuardada.ids.filter((id) => personal.some((p) => p.id === id)), [selGuardada, personal]);
    const igualAGuardada = guardadaVigente.length === sel.size && guardadaVigente.every((id) => sel.has(id));
    async function guardarSeleccion() {
        setGuardandoSel(true);
        try {
            const ids = personal.filter((p) => sel.has(p.id)).map((p) => p.id);
            await guardarSeleccionPlan(empresa, ids, actor);
            onSeleccionGuardada({ ids, en: new Date().toISOString(), por: actor });
            toast(ids.length ? `Selección guardada: ${ids.length} trabajador(es) para el próximo descanso` : 'Selección guardada vaciada', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar la selección', 'error');
        }
        finally {
            setGuardandoSel(false);
        }
    }
    const hasta = desde ? finDePlan(desde, Math.max(1, meses)) : '';
    const visibles = personal.filter((p) => !texto.trim() || normal(`${nombre(p)} ${p.cargo ?? ''} ${p.cedula ?? ''}`).includes(normal(texto.trim())));
    const propuesta = useMemo(() => {
        if (!desde || !hasta || !sel.size)
            return null;
        const ids = [...sel];
        const fijos = descansos.filter((d) => !(sel.has(d.personal_id) && d.origen === 'plan' && d.desde >= desde));
        const personas = ids.map((id) => {
            const previos = descansos.filter((d) => d.personal_id === id && d.desde < desde);
            const ultimoHasta = previos.reduce((m, d) => (!m || d.hasta > m ? d.hasta : m), null);
            return { personal_id: id, ultimoHasta };
        });
        return generarPlan({ personas, desde, hasta, cfg, fijos });
    }, [desde, hasta, sel, descansos, cfg]);
    const reemplaza = descansos.filter((d) => sel.has(d.personal_id) && d.origen === 'plan' && d.desde >= desde).length;
    const aMano = descansos.filter((d) => sel.has(d.personal_id) && d.origen === 'manual' && d.hasta >= desde).length;
    async function aplicar() {
        if (!propuesta)
            return;
        setSaving(true);
        try {
            const n = await aplicarPlanDescansos([...sel], desde, propuesta.descansos, actor, actorName);
            toast(`Plan aplicado: ${n} descansos`, 'success');
            onSaved();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo aplicar el plan', 'error');
            setSaving(false);
        }
    }
    const alternar = (id) => setSel((s) => { const n = new Set(s); if (n.has(id))
        n.delete(id);
    else
        n.add(id); return n; });
    return (_jsxs(Modal, { title: "\uD83D\uDDD3 Generar plan de descansos", size: "lg", onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: () => void aplicar(), disabled: saving || !propuesta?.descansos.length, children: saving ? 'Aplicando…' : `Aplicar plan (${propuesta?.descansos.length ?? 0} descansos)` })] }), children: [_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "plan-desde", children: "Desde" }), _jsx("input", { id: "plan-desde", className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "plan-meses", children: "Meses a planificar" }), _jsx("select", { id: "plan-meses", className: "select", value: meses, onChange: (e) => setMeses(Number(e.target.value)), children: [1, 2, 3, 4, 6, 9, 12].map((m) => _jsxs("option", { value: m, children: [m, " ", m === 1 ? 'mes' : 'meses'] }, m)) })] })] }), _jsxs("p", { className: "muted", style: { fontSize: '.84rem', margin: '.5rem 0' }, children: ["Del ", _jsx("strong", { children: fmtDate(desde) }), " al ", _jsx("strong", { children: fmtDate(hasta) }), ", ", cfg.dias_trabajo, "\u00D7", cfg.dias_descanso, " con tope ", cfg.max_simultaneos, ". Cada uno sigue su ritmo (\u00FAltimo descanso + ", cfg.dias_trabajo, " d\u00EDas) cuando entra en el tope; si no, se corre al hueco m\u00E1s libre. Se reemplazan los descansos ", _jsx("strong", { children: "del plan" }), " de los elegidos desde esa fecha (", reemplaza, "); los ", _jsx("strong", { children: "cargados a mano" }), " (", aMano, ") se respetan."] }), propuesta && (_jsxs("div", { className: `aviso ${propuesta.choques.length ? 'warning' : 'success'} sm`, style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: propuesta.choques.length ? '⚠' : '✅' }), _jsxs("div", { children: [propuesta.descansos.length, " descansos para ", sel.size, " trabajadores \u00B7 pico de ", _jsx("strong", { children: propuesta.pico }), " fuera a la vez.", propuesta.choques.length
                                ? _jsxs(_Fragment, { children: [" Igual se pasa el tope ", propuesta.choques.length, " d\u00EDa(s) (desde el ", fmtDate(propuesta.choques[0]), "): con ", sel.size, " personas el m\u00EDnimo es ", minimoSimultaneo(sel.size, cfg), "."] })
                                : _jsx(_Fragment, { children: " Nunca se pasa el tope." })] })] })), _jsxs("div", { className: "desc-plan-personas", children: [_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.4rem' }, children: [_jsx("input", { id: "plan-buscar", className: "input", style: { flex: '1 1 200px' }, placeholder: "\uD83D\uDD0D Buscar trabajador\u2026", value: texto, onChange: (e) => setTexto(e.target.value) }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setSel(new Set(personal.map((p) => p.id))), children: "Todos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setSel(new Set()), children: "Ninguno" }), guardadaVigente.length > 0 && (_jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setSel(new Set(guardadaVigente)), disabled: igualAGuardada, title: `Selección guardada${selGuardada.en ? ` el ${fmtDate(selGuardada.en.slice(0, 10))}` : ''}${selGuardada.por ? ` por ${selGuardada.por}` : ''}`, children: ["\u21BA Usar guardada (", guardadaVigente.length, ")"] })), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void guardarSeleccion(), disabled: guardandoSel || igualAGuardada, title: "Guarda esta selecci\u00F3n para el pr\u00F3ximo descanso: la pr\u00F3xima vez \u00ABGenerar plan\u00BB abre con ella", children: guardandoSel ? 'Guardando…' : '💾 Guardar selección' }), _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: [sel.size, " de ", personal.length, igualAGuardada && guardadaVigente.length ? ' · es la guardada' : ''] })] }), _jsx("div", { className: "desc-plan-lista", children: visibles.map((p) => {
                            const primero = propuesta?.descansos.find((d) => d.personal_id === p.id);
                            return (_jsxs("label", { className: "desc-plan-fila", children: [_jsx("input", { type: "checkbox", checked: sel.has(p.id), onChange: () => alternar(p.id) }), _jsx("span", { className: "desc-nombre-txt", children: nombre(p) }), _jsx("small", { className: "muted", children: p.cargo || '' }), _jsx("span", { className: "mono", style: { marginLeft: 'auto', fontSize: '.78rem' }, children: sel.has(p.id) ? (primero ? `sale ${fmtDate(primero.desde)}` : '—') : '' })] }, p.id));
                        }) })] })] }));
}
