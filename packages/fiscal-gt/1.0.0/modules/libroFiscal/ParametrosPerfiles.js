import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { etiquetaActividad } from './../../../../../src/services/gtAdapter.js';
import { useActividadesEconomicas } from './../../../../../src/services/gtAdapter.js';
import { labelSujeto } from './retencionesCalculo.js';
import { paginar } from './listas.js';
import { Paginador } from './ListaControles.js';
import { listEntes } from './entes.repository.js';
import { codigosDeEnte, r4Disponible } from './clasificaciones.repository.js';
import { ESTADOS_LICENCIA, TEXTO_FALTA, agregarActividad, anotarPerfil, bajaActividad, faltaEnActividad, faltaEnPerfil, filtrarPerfiles, guardarPerfil, listActividades, listPerfiles, marcarPrincipal, perfilVigente, pideLicencia, sujetoDelPerfil, versionesPerfil, } from './perfilesFiscales.repository.js';
import { LABEL_LICENCIA, TIPOS_CONTRIBUYENTE, desdeMinimo, fechaCorta, filtrarPorCompleto, labelContribuyente, perfilInicial, sugerenciaDistinta, } from './parametrosR1.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { listTiposLicencia } from './retencionesFiscal.repository.js';
import { normalizarCodigo, pistaClave } from './parametrosNumeros.js';
import { rotuloAutor, rotuloMotivo } from './rotulos.js';
const hoyIso = hoyVenezuela;
const mensaje = (e, d) => (e instanceof Error ? e.message : d);
export function ParametrosPerfiles({ puedeEditar, onIrALicencias }) {
    const [filas, setFilas] = useState(null);
    const [error, setError] = useState(null);
    const [q, setQ] = useState('');
    const [filtro, setFiltro] = useState('todos');
    const [pag, setPag] = useState(1);
    const [tam, setTam] = useState(25);
    const [abierto, setAbierto] = useState(null);
    const cargar = useCallback(async () => {
        try {
            setFilas(await listPerfiles());
            setError(null);
        }
        catch (e) {
            setError(mensaje(e, 'No se pudieron leer los perfiles.'));
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_contraparte_perfiles', 'retencion_contraparte_actividades', 'proveedores'], () => { void cargar(); });
    useEffect(() => { setPag(1); }, [q, filtro]);
    const visibles = useMemo(() => filtrarPorCompleto(filtrarPerfiles(filas ?? [], { texto: q }), filtro), [filas, q, filtro]);
    const pagina = paginar(visibles, pag, tam);
    const incompletos = (filas ?? []).filter((f) => !f.completo).length;
    return (_jsxs("div", { children: [_jsx("p", { className: "muted", style: { fontSize: '.84rem', marginTop: 0 }, children: "Los datos fiscales de cada proveedor que deciden qu\u00E9 se le retiene. Cada cambio es una versi\u00F3n desde una fecha: las retenciones ya registradas conservan los datos con que se emitieron." }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '.5rem' }, children: [_jsx("input", { className: "input", style: { flex: '1 1 240px', maxWidth: 360 }, placeholder: "Buscar proveedor o RIF", "aria-label": "Buscar proveedor o RIF", value: q, onChange: (e) => setQ(e.target.value) }), _jsx("div", { role: "group", "aria-label": "Estado del perfil", style: { display: 'flex', gap: '.3rem' }, children: [['todos', 'Todos'], ['incompletos', `Incompletos (${incompletos})`], ['completos', 'Completos']].map(([k, l]) => (_jsx("button", { type: "button", className: `btn btn-sm ${filtro === k ? 'btn-primary' : ''}`, "aria-pressed": filtro === k, onClick: () => setFiltro(k), children: l }, k))) })] }), error && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)' }, children: [error, " ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] })), !filas && !error && _jsx("p", { className: "muted", children: "Leyendo los proveedores\u2026" }), filas && visibles.length === 0 && _jsx("p", { className: "muted", children: "Ning\u00FAn proveedor coincide." }), pagina.filas.length > 0 && (_jsxs("div", { style: { overflowX: 'auto' }, children: [_jsxs("table", { className: "table", style: { fontSize: '.82rem', width: '100%' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Proveedor" }), _jsx("th", { children: "Sujeto" }), _jsx("th", { children: "Contribuyente" }), _jsx("th", { children: "Actividades" }), _jsx("th", { children: "Licencia" }), _jsx("th", { children: "Falta" }), _jsx("th", { "aria-label": "Acciones" })] }) }), _jsx("tbody", { children: pagina.filas.map((r) => (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("strong", { children: r.razonSocial }), _jsx("div", { className: "muted mono", style: { fontSize: '.74rem' }, children: r.rif ?? 'Sin RIF' })] }), _jsx("td", { children: r.sujeto ? labelSujeto(r.sujeto) : '—' }), _jsx("td", { children: labelContribuyente(r.tipoContribuyente) }), _jsx("td", { children: r.actividades }), _jsxs("td", { children: [r.licenciaEstado ? LABEL_LICENCIA[r.licenciaEstado] : '—', r.licenciaVence && _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: ["Vence ", fechaCorta(r.licenciaVence)] }), pideLicencia(r) && (_jsx("div", { style: { fontSize: '.74rem' }, children: r.telefonoAdministracion ? _jsxs(_Fragment, { children: ["Administraci\u00F3n: ", _jsx("a", { href: `tel:${r.telefonoAdministracion}`, children: r.telefonoAdministracion })] }) : _jsx("span", { className: "muted", children: "Sin tel\u00E9fono de administraci\u00F3n" }) }))] }), _jsx("td", { children: r.completo ? _jsx("span", { style: { color: 'var(--success)' }, children: "Completo" })
                                                : r.faltan.map((f) => _jsx("span", { className: "lfv8-pill falta", style: { marginRight: '.2rem' }, children: TEXTO_FALTA[f] }, f)) }), _jsx("td", { children: _jsx("button", { type: "button", className: "btn btn-sm", onClick: () => setAbierto(r), children: puedeEditar ? 'Editar' : 'Ver' }) })] }, r.proveedorId))) })] }), _jsx(Paginador, { pagina: pagina, tam: tam, unidad: "proveedores", onPagina: setPag, onTam: (t) => { setTam(t); setPag(1); } })] })), abierto && (_jsx(PerfilFiscalModal, { fila: abierto, puedeEditar: puedeEditar, onIrALicencias: onIrALicencias, onClose: () => setAbierto(null), onCambio: () => void cargar() }))] }));
}
export function PerfilFiscalModal({ fila, puedeEditar, onClose, onCambio, onIrALicencias }) {
    const [versiones, setVersiones] = useState(null);
    const [actividades, setActividades] = useState([]);
    const [municipales, setMunicipales] = useState([]);
    const [error, setError] = useState(null);
    const [form, setForm] = useState(perfilInicial(null));
    const [desde, setDesde] = useState(hoyIso());
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [tiposLicencia, setTiposLicencia] = useState(null);
    useEffect(() => {
        listTiposLicencia().then((ts) => setTiposLicencia(ts.filter((t) => t.activo).map((t) => t.nombre))).catch(() => setTiposLicencia(null));
    }, []);
    const recargar = useCallback(async () => {
        try {
            const [vs, acts, entes] = await Promise.all([versionesPerfil(fila.proveedorId), listActividades(fila.proveedorId), listEntes()]);
            setVersiones(vs);
            setActividades(acts);
            setMunicipales(entes.filter((e) => e.tipo === 'municipal' && e.activo));
            setError(null);
            return vs;
        }
        catch (e) {
            setError(mensaje(e, 'No se pudo leer el perfil.'));
            return null;
        }
    }, [fila.proveedorId]);
    useEffect(() => {
        void recargar().then((vs) => {
            if (!vs)
                return;
            const vig = perfilVigente(vs);
            setForm(perfilInicial(vig));
            const minimo = desdeMinimo(vs[0] ?? null);
            setDesde(minimo && minimo > hoyIso() ? minimo : hoyIso());
            setMotivo(vs.length ? '' : 'Alta del perfil');
        });
    }, [recargar]);
    const vigente = versiones ? perfilVigente(versiones) : null;
    const minimo = desdeMinimo(versiones?.[0] ?? null);
    const sugerencia = sugerenciaDistinta(fila.rif, form);
    const falta = faltaEnPerfil(form, desde, motivo, tiposLicencia) ?? (minimo && desde < minimo ? `La versión nueva tiene que empezar el ${fechaCorta(minimo)} o después.` : null);
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    async function guardar() {
        if (falta) {
            setError(falta);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await guardarPerfil(fila.proveedorId, form, desde, motivo);
            toast('Perfil fiscal guardado.', 'success');
            onCambio();
            const vs = await recargar();
            if (vs) {
                setMotivo('');
                const m = desdeMinimo(vs[0] ?? null);
                if (m)
                    setDesde(m > hoyIso() ? m : hoyIso());
            }
        }
        catch (e) {
            setError(mensaje(e, 'No se pudo guardar el perfil.'));
        }
        finally {
            setGuardando(false);
        }
    }
    async function marcarSolicitado() {
        if (!vigente)
            return;
        try {
            await anotarPerfil(vigente.id, { datosSolicitadosEn: new Date().toISOString() });
            toast('Anotado: datos pedidos hoy al proveedor.', 'success');
            onCambio();
            void recargar();
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo anotar.'), 'error');
        }
    }
    return (_jsxs(Modal, { title: `Perfil fiscal · ${fila.razonSocial}`, size: "xl", className: "modal-perfil-proveedor", onClose: () => !guardando && onClose(), footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cerrar" }), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando || !!falta || !versiones, children: guardando ? 'Guardando…' : vigente ? 'Guardar versión nueva' : 'Guardar perfil' }))] })), children: [_jsx("style", { children: `
        .modal-backdrop.modal-perfil-proveedor-backdrop {
          z-index: 10050 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 1.5rem !important;
        }
        .modal.modal-perfil-proveedor {
          z-index: 10051 !important;
          width: min(840px, calc(100vw - 2.5rem)) !important;
          max-width: min(840px, calc(100vw - 2.5rem)) !important;
          height: auto !important;
          max-height: min(85vh, 720px) !important;
          border-radius: 14px !important;
          border: 1px solid var(--border-strong, rgba(255, 255, 255, 0.16)) !important;
          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.85) !important;
          margin: auto !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .modal.modal-perfil-proveedor .modal-body {
          max-height: calc(85vh - 120px) !important;
          overflow-y: auto !important;
          padding: 1.25rem 1.4rem !important;
        }
      ` }), error && _jsx("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.6rem' }, children: error }), _jsxs("div", { className: "card", style: { marginBottom: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { style: { fontSize: '.84rem' }, children: [_jsx("strong", { children: fila.razonSocial }), " \u00B7 ", _jsx("span", { className: "mono", children: fila.rif ?? 'Sin RIF' }), _jsxs("div", { className: "muted", children: ["Tel\u00E9fono de administraci\u00F3n: ", fila.telefonoAdministracion ?? '—'] }), fila.actividadFicha && _jsxs("div", { className: "muted", children: ["En la ficha figura la actividad \u00AB", fila.actividadFicha, "\u00BB (texto: b\u00FAscala en el cat\u00E1logo abajo)."] })] }), _jsx("a", { className: "btn btn-sm btn-ghost", href: "#/app/proveedores", children: "Corregir en Proveedores" })] }), vigente && (_jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginTop: '.3rem' }, children: ["Perfil vigente desde ", fechaCorta(vigente.desde), " \u00B7 ", rotuloAutor(vigente.actualizadoPor), vigente.datosSolicitadosEn && ` · datos pedidos el ${fechaCorta(vigente.datosSolicitadosEn)}`, puedeEditar && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void marcarSolicitado(), children: "Anotar: datos pedidos hoy" })] }))] }), !versiones && !error && _jsx("p", { className: "muted", children: "Leyendo el perfil\u2026" }), versiones && (_jsxs("fieldset", { disabled: !puedeEditar || guardando, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 160px' }, children: [_jsx("label", { children: "Tipo de contribuyente" }), _jsx("select", { className: "select", value: form.tipoContribuyente, onChange: (e) => set({ tipoContribuyente: e.target.value }), children: TIPOS_CONTRIBUYENTE.map((t) => _jsx("option", { value: t.key, children: t.label }, t.key)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 200px' }, children: [_jsx("label", { children: "Persona" }), _jsxs("div", { style: { display: 'flex', gap: '.8rem', alignItems: 'center', minHeight: 36 }, children: [_jsxs("label", { style: { display: 'inline-flex', gap: '.3rem' }, children: [_jsx("input", { type: "radio", checked: form.tipoPersona === 'juridica', onChange: () => set({ tipoPersona: 'juridica' }) }), " Jur\u00EDdica"] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem' }, children: [_jsx("input", { type: "radio", checked: form.tipoPersona === 'natural', onChange: () => set({ tipoPersona: 'natural' }) }), " Natural"] })] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 200px' }, children: [_jsx("label", { children: form.tipoPersona === 'juridica' ? 'Domiciliada en el país' : 'Residente en el país' }), _jsxs("select", { className: "select", value: form.residente ? 'si' : 'no', onChange: (e) => set({ residente: e.target.value === 'si' }), children: [_jsx("option", { value: "si", children: "S\u00ED" }), _jsx("option", { value: "no", children: "No" })] })] })] }), _jsxs("p", { style: { fontSize: '.84rem', margin: '0 0 .3rem' }, children: ["Sujeto para el ISLR: ", _jsx("strong", { children: labelSujeto(sujetoDelPerfil(form)) })] }), sugerencia && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '.4rem' }, children: [_jsxs("small", { className: "hint muted", children: ["Seg\u00FAn la letra del RIF ser\u00EDa \u00AB", labelSujeto(sugerencia.sujeto), "\u00BB. Verif\u00EDcalo: el porcentaje del ISLR cambia con el sujeto."] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => set({ tipoPersona: sugerencia.tipo, residente: sugerencia.residencia === 'residente' }), children: "Usar la sugerencia" })] })), _jsxs("label", { style: { display: 'inline-flex', gap: '.4rem', alignItems: 'center', fontSize: '.86rem', marginBottom: '.5rem' }, children: [_jsx("input", { type: "checkbox", checked: form.esAgenteRetencion, onChange: (e) => set({ esAgenteRetencion: e.target.checked }) }), "El proveedor es agente de retenci\u00F3n"] }), _jsxs("div", { className: "card", style: { margin: '.3rem 0' }, children: [_jsx("strong", { style: { fontSize: '.86rem' }, children: "Licencia de actividad econ\u00F3mica" }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginTop: '.3rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 150px', margin: 0 }, children: [_jsx("label", { children: "Estado" }), _jsx("select", { className: "select", value: form.licenciaEstado, onChange: (e) => set({ licenciaEstado: e.target.value }), children: ESTADOS_LICENCIA.map((l) => _jsx("option", { value: l.key, children: l.label }, l.key)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 160px', margin: 0 }, children: [_jsx("label", { children: "Tipo" }), tiposLicencia && tiposLicencia.length === 0 ? (_jsxs("small", { className: "hint", style: { color: 'var(--warning)' }, children: ["Primero carga los tipos de licencia en Par\u00E1metros \u203A Tipos de licencia.", onIrALicencias && _jsxs(_Fragment, { children: [" ", _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onIrALicencias, children: "Ir a Tipos de licencia" })] })] })) : (_jsxs(_Fragment, { children: [_jsx("input", { className: "input", list: "tipos-licencia", value: form.licenciaTipo ?? '', onChange: (e) => set({ licenciaTipo: e.target.value }) }), _jsx("datalist", { id: "tipos-licencia", children: (tiposLicencia ?? []).map((t) => _jsx("option", { value: t }, t)) })] }))] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsxs("label", { children: ["N\u00FAmero", form.licenciaEstado === 'vigente' ? ' (obligatorio)' : ''] }), _jsx("input", { className: "input mono", value: form.licenciaNumero ?? '', onChange: (e) => set({ licenciaNumero: e.target.value }) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { children: "Vence" }), _jsx("input", { className: "input", type: "date", min: "2000-01-01", max: "2100-12-31", value: form.licenciaVence ?? '', onChange: (e) => set({ licenciaVence: e.target.value || null }) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Alcald\u00EDa que la emite" }), _jsxs("select", { className: "select", value: form.licenciaEnteId ?? '', onChange: (e) => set({ licenciaEnteId: e.target.value || null }), children: [_jsx("option", { value: "", children: "\u2014" }), municipales.map((m) => _jsx("option", { value: m.id, children: m.nombre }, m.id))] })] })] }), form.licenciaEstado === 'por_solicitar' && (_jsxs("small", { className: "hint muted", children: ["Para pedirla: ", fila.telefonoAdministracion ?? 'el proveedor no tiene teléfono de administración en su ficha', "."] }))] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Observaci\u00F3n" }), _jsx("input", { className: "input", value: form.observacion ?? '', onChange: (e) => set({ observacion: e.target.value }) })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 170px' }, children: [_jsx("label", { children: "Vigente desde" }), _jsx("input", { className: "input", type: "date", value: desde, min: minimo ?? undefined, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 260px' }, children: [_jsx("label", { children: "Motivo del cambio" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), falta && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: falta })] })), versiones && (_jsx(Actividades, { proveedorId: fila.proveedorId, actividades: actividades, municipales: municipales, puedeEditar: puedeEditar, onCambio: () => { onCambio(); void recargar(); } })), versiones && versiones.length > 0 && (_jsxs("details", { style: { marginTop: '.6rem' }, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.82rem' }, children: ["Versiones del perfil (", versiones.length, ")"] }), _jsxs("table", { className: "table", style: { fontSize: '.78rem', width: '100%', marginTop: '.3rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Desde" }), _jsx("th", { children: "Hasta" }), _jsx("th", { children: "Sujeto" }), _jsx("th", { children: "Contribuyente" }), _jsx("th", { children: "Licencia" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Qui\u00E9n" })] }) }), _jsx("tbody", { children: versiones.map((v) => (_jsxs("tr", { children: [_jsx("td", { children: fechaCorta(v.desde) }), _jsx("td", { children: v.hasta ? fechaCorta(v.hasta) : '—' }), _jsx("td", { children: v.sujeto ? labelSujeto(v.sujeto) : '—' }), _jsx("td", { children: labelContribuyente(v.tipoContribuyente) }), _jsxs("td", { children: [LABEL_LICENCIA[v.licenciaEstado], v.licenciaNumero ? ` · ${v.licenciaNumero}` : ''] }), _jsx("td", { children: rotuloMotivo(v.motivo) || '—' }), _jsx("td", { children: rotuloAutor(v.actualizadoPor) })] }, v.id))) })] })] }))] }));
}
function Actividades({ proveedorId, actividades, municipales, puedeEditar, onCambio }) {
    const { actividades: catalogo } = useActividadesEconomicas();
    const [ciiu, setCiiu] = useState('');
    const [enteId, setEnteId] = useState('');
    const [ordenanza, setOrdenanza] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [principal, setPrincipal] = useState(false);
    const [trabajando, setTrabajando] = useState(false);
    const [conR4, setConR4] = useState(false);
    const [codigosEnte, setCodigosEnte] = useState([]);
    useEffect(() => { r4Disponible().then(setConR4).catch(() => setConR4(false)); }, []);
    useEffect(() => {
        let vivo = true;
        if (conR4 && enteId)
            codigosDeEnte(enteId).then((xs) => { if (vivo)
                setCodigosEnte(xs); }).catch(() => { if (vivo)
                setCodigosEnte([]); });
        else
            setCodigosEnte([]);
        return () => { vivo = false; };
    }, [conR4, enteId]);
    const opcionesEnte = useMemo(() => codigosEnte.map((c) => ({ value: c.codigo, label: `${c.codigo} · ${c.descripcion}` })), [codigosEnte]);
    function elegirCodigoEnte(codigo) {
        setOrdenanza(codigo);
        const c = codigosEnte.find((x) => x.codigo === codigo);
        if (c && !descripcion.trim())
            setDescripcion(c.descripcion);
    }
    const opciones = useMemo(() => catalogo.filter((a) => a.activa).map((a) => ({ value: a.codigo, label: etiquetaActividad(a) })), [catalogo]);
    const nombreCiiu = (c) => (c ? catalogo.find((a) => a.codigo === c)?.descripcion ?? '' : '');
    const nombreEnte = (id) => municipales.find((m) => m.id === id)?.nombre ?? '';
    const activas = actividades.filter((a) => a.activa);
    const nueva = { ciiuCodigo: ciiu, enteId: enteId || null, ordenanzaCodigo: ordenanza, descripcion, principal: principal || activas.length === 0 };
    const falta = faltaEnActividad(nueva);
    const pistaOrdenanza = pistaClave(ordenanza, normalizarCodigo(ordenanza));
    async function hacer(fn, ok) {
        setTrabajando(true);
        try {
            await fn();
            toast(ok, 'success');
            onCambio();
            return true;
        }
        catch (e) {
            toast(mensaje(e, 'No se pudo guardar.'), 'error');
            return false;
        }
        finally {
            setTrabajando(false);
        }
    }
    async function agregar() {
        const hecho = await hacer(() => agregarActividad(proveedorId, nueva), 'Actividad agregada.');
        if (hecho) {
            setCiiu('');
            setEnteId('');
            setOrdenanza('');
            setDescripcion('');
            setPrincipal(false);
        }
    }
    return (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "Actividades econ\u00F3micas" }), activas.length === 0 && _jsx("p", { className: "muted", style: { fontSize: '.82rem' }, children: "Sin actividades: el perfil queda incompleto." }), activas.map((a) => (_jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', padding: '.3rem 0', borderBottom: '1px solid var(--border)', fontSize: '.82rem' }, children: [_jsxs("div", { style: { flex: 1 }, children: [a.principal && _jsx("strong", { children: "Principal \u00B7 " }), a.ciiuCodigo && _jsx("span", { className: "mono", children: a.ciiuCodigo }), " ", nombreCiiu(a.ciiuCodigo), a.ordenanzaCodigo && _jsxs("span", { children: [" \u00B7 Ordenanza ", a.ordenanzaCodigo, a.enteId ? ` (${nombreEnte(a.enteId)})` : ''] }), a.descripcion && _jsx("div", { className: "muted", children: a.descripcion }), _jsxs("div", { className: "muted", style: { fontSize: '.74rem' }, children: ["Desde ", fechaCorta(a.desde)] })] }), puedeEditar && !a.principal && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: trabajando, onClick: () => void hacer(() => marcarPrincipal(proveedorId, a.id), 'Actividad principal cambiada.'), children: "Hacer principal" })), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: trabajando, onClick: () => { if (window.confirm('¿Dar de baja esta actividad desde hoy? Queda en el historial.'))
                            void hacer(() => bajaActividad(a.id), 'Actividad dada de baja.'); }, children: "Dar de baja" }))] }, a.id))), puedeEditar && (_jsxs("div", { style: { marginTop: '.5rem' }, children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '3 1 280px', margin: 0 }, children: [_jsx("label", { children: "Actividad CIIU" }), _jsx(SearchSelect, { value: ciiu, onChange: setCiiu, options: opciones, placeholder: "Buscar en el cat\u00E1logo de actividades\u2026" })] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { children: "Alcald\u00EDa (para el c\u00F3digo de su ordenanza)" }), _jsxs("select", { className: "select", value: enteId, onChange: (e) => setEnteId(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), municipales.map((m) => _jsx("option", { value: m.id, children: m.nombre }, m.id))] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { children: "C\u00F3digo de la ordenanza" }), opcionesEnte.length
                                        ? _jsx(SearchSelect, { value: ordenanza, onChange: elegirCodigoEnte, options: opcionesEnte, placeholder: "Buscar en la clasificaci\u00F3n de la alcald\u00EDa\u2026" })
                                        : _jsx("input", { className: "input mono", value: ordenanza, onChange: (e) => setOrdenanza(e.target.value) }), pistaOrdenanza && _jsx("small", { className: "hint muted", children: pistaOrdenanza })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: '.4rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '3 1 280px', margin: 0 }, children: [_jsx("label", { children: "Descripci\u00F3n" }), _jsx("input", { className: "input", value: descripcion, onChange: (e) => setDescripcion(e.target.value) })] }), _jsxs("label", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center', fontSize: '.84rem', minHeight: 36 }, children: [_jsx("input", { type: "checkbox", checked: principal || activas.length === 0, disabled: activas.length === 0, onChange: (e) => setPrincipal(e.target.checked) }), " Principal"] }), _jsx("button", { type: "button", className: "btn", onClick: () => void agregar(), disabled: !!falta || trabajando, children: "Agregar actividad" })] }), falta && _jsx("small", { className: "hint", style: { color: ciiu || ordenanza || enteId ? 'var(--warning)' : undefined }, children: falta })] }))] }));
}
