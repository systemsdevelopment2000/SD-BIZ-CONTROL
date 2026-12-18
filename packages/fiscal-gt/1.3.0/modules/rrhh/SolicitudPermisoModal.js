import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { leerDuracionPermiso } from './ControlPermisos.js';
import { useRef, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { FechaVe } from './../../shared/ui/FechaVe.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { toast } from './../../shared/ui/Toast.js';
const iconoAdjunto = (a) => {
    const s = typeof a === 'string' ? a : (a.type || a.filename || '');
    return /pdf/i.test(s) ? '📄' : '🖼';
};
const pesoAdjunto = (n) => (n ? `${Math.round(n / 1024)} KB` : '');
const validarTandaAdjuntos = (nuevos, existentes) => {
    const todos = [...existentes, ...nuevos];
    let imgs = 0;
    let pdfs = 0;
    for (const item of todos) {
        const nombre = typeof item === 'object' && item !== null
            ? String(item.type || item.name || item.filename || '')
            : '';
        if (/pdf/i.test(nombre))
            pdfs++;
        else
            imgs++;
    }
    if (imgs > 6)
        return 'Máximo 6 imágenes por solicitud de permiso.';
    if (pdfs > 3)
        return 'Máximo 3 archivos PDF por solicitud de permiso.';
    return null;
};
import { COMPROMISO_TRABAJADOR, datosJefeDe, datosTrabajadorDe, diasInclusivePermiso, hayCambioFirmaEnEdicion, inicialSolicitudPermiso, validarSolicitudPermiso, } from './permisoLaboral.js';
import { agregarAdjuntosPermiso, guardarSolicitudPermiso, urlArchivoPermiso, } from './permisoLaboral.repository.js';
import { verSolicitudPermisoPdf } from './solicitudPermisoPdf.js';
const VACIO_TRABAJADOR = { nombre: '', apellido: '', cedula: '', cargo: '', departamento: '', telefono: '' };
export function SolicitudPermisoModal({ personal, personalId, empresa, actor, actorName, evento, onClose, onGuardado }) {
    const [form, setForm] = useState(() => inicialSolicitudPermiso(personal, personalId, empresa, evento));
    const [sinGoce, setSinGoce] = useState(evento?.control_permiso?.sinGoce ?? null);
    const duracion = leerDuracionPermiso(form.tiempo_solicitado);
    const [adjuntos, setAdjuntos] = useState([]);
    const [nuevos, setNuevos] = useState([]);
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const camara = useRef(null);
    const archivos = useRef(null);
    const edicion = !!evento;
    const opciones = personal.filter((p) => p.activo || p.id === form.personal_id).map((p) => ({
        value: p.id,
        label: `${p.nombre} ${p.apellido}`.trim(),
        hint: p.ficha_nro ? `Ficha ${p.ficha_nro}` : p.cedula ?? undefined,
        keywords: [p.cedula, p.cargo, p.departamento, p.telefono].filter((x) => !!x),
    }));
    const opcionesJefe = personal
        .filter((p) => p.activo || p.id === form.jefe_departamento?.personal_id)
        .map((p) => ({
        value: p.id,
        label: `${p.nombre} ${p.apellido}`.trim(),
        hint: p.cargo ? `${p.cargo}${p.departamento ? ` · ${p.departamento}` : ''}` : p.cedula ?? undefined,
        keywords: [p.cedula, p.cargo, p.departamento, p.telefono].filter((x) => !!x),
    }));
    function elegirTrabajador(id) {
        const p = personal.find((x) => x.id === id);
        setForm((f) => ({ ...f, personal_id: id, trabajador: p ? datosTrabajadorDe(p) : { ...VACIO_TRABAJADOR } }));
        setError(null);
    }
    function elegirJefe(id) {
        const p = personal.find((x) => x.id === id);
        setForm((f) => ({
            ...f,
            jefe_departamento: p ? datosJefeDe(p) : null,
        }));
        setError(null);
    }
    function cambiarFecha(campo, valor) {
        setForm((f) => {
            const next = { ...f, [campo]: valor };
            const dias = diasInclusivePermiso(next.fecha_inicio, next.fecha_fin);
            if (dias > 0 && leerDuracionPermiso(f.tiempo_solicitado)?.unidad !== 'horas')
                next.tiempo_solicitado = `${dias} día(s)`;
            return next;
        });
    }
    function agregarArchivos(lista) {
        if (!lista?.length)
            return;
        const existentes = adjuntos.map((a) => ({ path: a.path, filename: a.filename }));
        const mal = validarTandaAdjuntos([...nuevos, ...Array.from(lista)], existentes);
        if (mal) {
            setError(mal);
            return;
        }
        setNuevos((n) => [...n, ...Array.from(lista)]);
        setError(null);
        if (camara.current)
            camara.current.value = '';
        if (archivos.current)
            archivos.current.value = '';
    }
    async function verAdjunto(path) {
        try {
            window.open(await urlArchivoPermiso(path), '_blank', 'noopener,noreferrer');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir el archivo', 'error');
        }
    }
    async function verPdf() {
        setError(null);
        const mal = validarSolicitudPermiso(form);
        if (mal) {
            setError(mal);
            return;
        }
        try {
            await verSolicitudPermisoPdf(form, form.empresa);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo generar el PDF');
        }
    }
    async function guardar() {
        setError(null);
        const tiempoAnterior = inicialSolicitudPermiso(personal, personalId, empresa, evento).tiempo_solicitado;
        const cambioDuracion = !!evento && form.tiempo_solicitado !== tiempoAnterior;
        const cambioClasificacion = sinGoce !== (evento?.control_permiso?.sinGoce ?? null);
        const cambiaControl = !edicion || cambioDuracion || cambioClasificacion;
        if (cambiaControl && (!duracion || (duracion.unidad === 'dias' && sinGoce === null))) {
            setError('Indica la cantidad en días u horas y, para permisos por días, si es con goce o sin goce.');
            return;
        }
        const control = cambiaControl && duracion
            ? { ...duracion, sinGoce: duracion.unidad === 'dias' ? sinGoce : null }
            : undefined;
        const cambioFirma = edicion && hayCambioFirmaEnEdicion(evento, form);
        if (edicion && !nuevos.length && !cambioFirma && !cambiaControl) {
            setError('Agrega un soporte o modifica la firma o el control del permiso para guardar.');
            return;
        }
        if (form.requiere_firma_jefe && !form.jefe_departamento) {
            setError('Elegí el jefe de departamento para la firma.');
            return;
        }
        if (!edicion) {
            const mal = validarSolicitudPermiso(form);
            if (mal) {
                setError(mal);
                return;
            }
        }
        const existentes = adjuntos.map((a) => ({ path: a.path, filename: a.filename }));
        const malArchivos = validarTandaAdjuntos(nuevos, existentes);
        if (malArchivos) {
            setError(malArchivos);
            return;
        }
        setGuardando(true);
        try {
            if (evento) {
                await guardarSolicitudPermiso({
                    eventoId: evento.id,
                    personalId: evento.personal_id,
                    empresa,
                    solicitud: form,
                    control,
                    actor,
                    actorName,
                });
                if (nuevos.length) {
                    const todos = await agregarAdjuntosPermiso(evento.id, nuevos, adjuntos);
                    setAdjuntos(todos);
                }
                setNuevos([]);
                toast('Solicitud actualizada', 'success');
                if (cambioFirma)
                    void verSolicitudPermisoPdf(form, form.empresa);
            }
            else {
                const creado = await guardarSolicitudPermiso({
                    personalId: form.personal_id,
                    empresa,
                    solicitud: form,
                    control,
                    actor,
                    actorName,
                });
                const todos = nuevos.length
                    ? await agregarAdjuntosPermiso(creado.id, nuevos, [])
                    : (creado.adjuntos ?? []);
                setAdjuntos(todos);
                setNuevos([]);
                toast('Solicitud guardada con su PDF', 'success');
                void verSolicitudPermisoPdf(form, form.empresa);
            }
            onGuardado();
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar la solicitud.');
        }
        finally {
            setGuardando(false);
        }
    }
    const cupo = 4 - adjuntos.length - nuevos.length;
    return (_jsxs(Modal, { title: "SOLICITUD DE PERMISO LABORAL", size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: "btn", onClick: () => void verPdf(), disabled: guardando, children: "\uD83D\uDCC4 Vista previa del PDF" }), _jsx("button", { className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando, children: guardando ? 'Guardando…' : edicion ? '💾 Guardar cambios' : '💾 Guardar solicitud' })] }), children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.7rem' }, children: [_jsx("strong", { children: "Revis\u00E1:" }), " ", error] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { options: opciones, value: form.personal_id, onChange: elegirTrabajador, placeholder: "Buscar por nombre, c\u00E9dula, cargo\u2026", emptyText: "Sin trabajadores para esta empresa", disabled: edicion })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha de Solicitud" }), _jsx(FechaVe, { value: form.fecha_solicitud, onChange: (v) => setForm((f) => ({ ...f, fecha_solicitud: v })), disabled: edicion }), _jsx("span", { className: "muted", style: { fontSize: '.72rem' }, children: "Formato d/mm/aaaa" })] })] }), _jsx("h3", { style: { fontSize: '.85rem', margin: '1rem 0 .5rem', color: 'var(--primary, #ff8a00)' }, children: "DATOS DEL TRABAJADOR" }), _jsx("div", { className: "form-grid", children: [
                    ['Nombre y apellido', `${form.trabajador.nombre} ${form.trabajador.apellido}`.trim()],
                    ['Cédula', form.trabajador.cedula],
                    ['Cargo', form.trabajador.cargo],
                    ['Departamento', form.trabajador.departamento],
                    ['Teléfono', form.trabajador.telefono],
                ].map(([etiqueta, valor]) => (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: etiqueta }), _jsx("input", { className: "input", value: valor || '—', readOnly: true, style: { background: 'var(--surface-2, transparent)' } })] }, etiqueta))) }), _jsx("h3", { style: { fontSize: '.85rem', margin: '1rem 0 .5rem', color: 'var(--primary, #ff8a00)' }, children: "DETALLES DEL PERMISO" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha Inicio" }), _jsx(FechaVe, { value: form.fecha_inicio, onChange: (v) => cambiarFecha('fecha_inicio', v), disabled: edicion })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha fin" }), _jsx(FechaVe, { value: form.fecha_fin, onChange: (v) => cambiarFecha('fecha_fin', v), disabled: edicion })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tiempo solicitado" }), _jsx("input", { className: "input", value: form.tiempo_solicitado, onChange: (e) => setForm((f) => ({ ...f, tiempo_solicitado: e.target.value })), placeholder: "Ej. 3 d\u00EDas o 4 horas" })] }), duracion?.unidad === 'dias' && (_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "permiso-goce", children: "Remuneraci\u00F3n del permiso" }), _jsxs("select", { id: "permiso-goce", className: "select", value: sinGoce === null ? '' : sinGoce ? 'sin' : 'con', onChange: (e) => setSinGoce(e.target.value === '' ? null : e.target.value === 'sin'), children: [_jsx("option", { value: "", children: "Por clasificar" }), _jsx("option", { value: "sin", children: "Sin goce de sueldo" }), _jsx("option", { value: "con", children: "Con goce de sueldo" })] })] })), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Horario (si aplica)" }), _jsx("input", { className: "input", value: form.horario, onChange: (e) => setForm((f) => ({ ...f, horario: e.target.value })), readOnly: edicion, placeholder: "Ej. 08:00 a 12:00" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Motivo de la Ausencia" }), _jsx("textarea", { className: "input", rows: 3, value: form.motivo, onChange: (e) => setForm((f) => ({ ...f, motivo: e.target.value })), readOnly: edicion })] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem', marginTop: '.75rem', background: 'var(--surface-2, transparent)' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', cursor: 'pointer', fontWeight: 600, fontSize: '.85rem' }, children: [_jsx("input", { type: "checkbox", checked: !!form.requiere_firma_jefe, onChange: (e) => {
                                    const checked = e.target.checked;
                                    setForm((f) => ({
                                        ...f,
                                        requiere_firma_jefe: checked,
                                        jefe_departamento: checked ? f.jefe_departamento : null,
                                    }));
                                } }), _jsx("span", { children: "\u270D\uFE0F Incluir firma de jefe del departamento (opcional)" })] }), form.requiere_firma_jefe && (_jsxs("div", { style: { marginTop: '.6rem' }, children: [_jsx("label", { style: { fontSize: '.8rem', display: 'block', marginBottom: '.3rem' }, children: "Jefe de departamento *" }), _jsx(SearchSelect, { options: opcionesJefe, value: form.jefe_departamento?.personal_id ?? '', onChange: elegirJefe, placeholder: "Buscar por nombre, c\u00E9dula, cargo o departamento\u2026", emptyText: "Sin trabajadores disponibles" }), form.jefe_departamento && (_jsxs("div", { className: "muted", style: { fontSize: '.75rem', marginTop: '.35rem' }, children: ["Firma: ", _jsxs("strong", { children: [form.jefe_departamento.nombre, " ", form.jefe_departamento.apellido] }), form.jefe_departamento.cargo ? ` · ${form.jefe_departamento.cargo}` : '', form.jefe_departamento.departamento ? ` (${form.jefe_departamento.departamento})` : ''] }))] }))] }), _jsx("h3", { style: { fontSize: '.85rem', margin: '1rem 0 .5rem', color: 'var(--primary, #ff8a00)' }, children: "SOPORTES (PDF o im\u00E1genes, m\u00E1x. 4)" }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("input", { ref: camara, type: "file", accept: "image/*", capture: "environment", multiple: true, hidden: true, onChange: (e) => agregarArchivos(e.target.files) }), _jsx("input", { ref: archivos, type: "file", accept: "application/pdf,image/*", multiple: true, hidden: true, onChange: (e) => agregarArchivos(e.target.files) }), _jsx("button", { type: "button", className: "btn", style: { minHeight: 44 }, onClick: () => camara.current?.click(), children: "\uD83D\uDCF7 Tomar foto" }), _jsx("button", { type: "button", className: "btn", style: { minHeight: 44 }, onClick: () => archivos.current?.click(), children: "\uD83D\uDDBC Elegir PDF o imagen" }), _jsxs("span", { className: "muted", style: { alignSelf: 'center' }, children: [cupo, " cupo(s) disponible(s)"] })] }), (adjuntos.length > 0 || nuevos.length > 0) && (_jsxs("div", { style: { marginTop: '.6rem', display: 'grid', gap: '.35rem' }, children: [adjuntos.map((a) => (_jsxs("div", { className: "card", style: { padding: '.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem' }, children: [_jsxs("span", { children: [iconoAdjunto(a), " ", a.filename, " ", _jsxs("span", { className: "muted", children: ["(", pesoAdjunto(a.size ?? 0), ")"] })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void verAdjunto(a.path), children: "Ver" })] }, a.path))), nuevos.map((f, i) => (_jsxs("div", { className: "card", style: { padding: '.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem' }, children: [_jsxs("span", { children: [iconoAdjunto({ filename: f.name }), " ", f.name, " ", _jsxs("span", { className: "muted", children: ["(", pesoAdjunto(f.size), ")"] })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setNuevos((n) => n.filter((_, j) => j !== i)), children: "\u2715 Quitar" })] }, `${f.name}-${i}`)))] })), _jsxs("div", { className: "card", style: { padding: '.75rem', marginTop: '1rem', background: 'var(--surface-2, transparent)', borderLeft: '3px solid var(--primary, #ff8a00)' }, children: [_jsx("strong", { style: { fontSize: '.85rem', color: 'var(--primary, #ff8a00)' }, children: "COMPROMISO DEL TRABAJADOR:" }), _jsx("p", { style: { fontSize: '.85rem', marginBottom: 0, textAlign: 'justify', lineHeight: 1.45 }, children: COMPROMISO_TRABAJADOR })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: form.requiere_firma_jefe ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))', gap: form.requiere_firma_jefe ? '1rem' : '2rem', marginTop: '1.5rem', minWidth: 0 }, children: [_jsx("div", { style: { minWidth: 0 }, children: _jsxs("div", { style: { borderTop: '1px solid var(--border)', paddingTop: '.4rem', textAlign: 'center', fontSize: '.8rem', overflowWrap: 'anywhere' }, children: [_jsx("div", { style: { fontWeight: 700 }, children: "Firma del trabajador" }), (`${form.trabajador.nombre ?? ''} ${form.trabajador.apellido ?? ''}`.trim()) && (_jsx("div", { style: { fontSize: '.76rem', marginTop: '.2rem', fontWeight: 600, overflowWrap: 'anywhere' }, children: `${form.trabajador.nombre} ${form.trabajador.apellido}`.trim().toUpperCase() })), form.trabajador.cedula && (_jsxs("div", { className: "muted", style: { fontSize: '.72rem', overflowWrap: 'anywhere' }, children: ["C.I. ", form.trabajador.cedula] }))] }) }), form.requiere_firma_jefe && (_jsx("div", { style: { minWidth: 0 }, children: _jsxs("div", { style: { borderTop: '1px solid var(--border)', paddingTop: '.4rem', textAlign: 'center', fontSize: '.8rem', overflowWrap: 'anywhere' }, children: [_jsx("div", { style: { fontWeight: 700 }, children: "Firma Jefe de Depto." }), form.jefe_departamento ? (_jsxs(_Fragment, { children: [_jsx("div", { style: { fontSize: '.76rem', marginTop: '.2rem', fontWeight: 600, overflowWrap: 'anywhere' }, children: `${form.jefe_departamento.nombre} ${form.jefe_departamento.apellido}`.trim().toUpperCase() }), form.jefe_departamento.cargo && (_jsx("div", { className: "muted", style: { fontSize: '.72rem', overflowWrap: 'anywhere' }, children: form.jefe_departamento.cargo }))] })) : (_jsx("div", { className: "muted", style: { fontSize: '.72rem', fontStyle: 'italic', marginTop: '.2rem', overflowWrap: 'anywhere' }, children: "Pendiente por seleccionar" }))] }) })), _jsx("div", { style: { minWidth: 0 }, children: _jsxs("div", { style: { borderTop: '1px solid var(--border)', paddingTop: '.4rem', textAlign: 'center', fontSize: '.8rem', overflowWrap: 'anywhere' }, children: [_jsx("div", { style: { fontWeight: 700 }, children: "Firma de RRHH" }), _jsx("div", { style: { fontSize: '.76rem', marginTop: '.2rem', overflowWrap: 'anywhere' }, children: "Departamento de Recursos Humanos" })] }) })] })] }));
}
