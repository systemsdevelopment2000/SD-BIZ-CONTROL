import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { useRealtime } from '#fiscal-producto';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { ConfirmDialog } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { isoAVe } from './../../shared/lib/fechaVE.js';
import { GENEROS, PARENTESCOS, edad, labelGenero, labelParentesco } from './fichaPersonal.js';
import { agregarFamiliar, borrarFamiliar, listFamiliares, } from './familiares.repository.js';
const VACIO = {
    nombre: '', parentesco: 'hijo', fecha_nacimiento: '', cedula: '',
    genero: null, estudia: false, discapacidad: false, observacion: '',
};
export function CargaFamiliarPersona({ personalId, canWrite, pendientes, onPendientes, onCambio, }) {
    const [lista, setLista] = useState([]);
    const [form, setForm] = useState(VACIO);
    const [abierto, setAbierto] = useState(false);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState(null);
    const [porQuitar, setPorQuitar] = useState(null);
    const recargar = useCallback(async () => {
        if (!personalId) {
            setLista([]);
            return;
        }
        try {
            setLista(await listFamiliares(personalId));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar la carga familiar');
        }
    }, [personalId]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal_familiares'], () => { void recargar(); });
    async function agregar() {
        setError(null);
        if (!form.nombre.trim()) {
            setError('Indica el nombre del familiar.');
            return;
        }
        if (!personalId) {
            onPendientes?.([...(pendientes ?? []), { ...form }]);
            setForm(VACIO);
            setAbierto(false);
            return;
        }
        setOcupado(true);
        try {
            await agregarFamiliar(personalId, form);
            setForm(VACIO);
            setAbierto(false);
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo agregar');
        }
        finally {
            setOcupado(false);
        }
    }
    async function quitar(f) {
        setPorQuitar(null);
        setOcupado(true);
        try {
            await borrarFamiliar(f.id);
            await recargar();
            onCambio?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo quitar');
        }
        finally {
            setOcupado(false);
        }
    }
    function quitarPendiente(idx) {
        onPendientes?.((pendientes ?? []).filter((_, i) => i !== idx));
    }
    const hijos = [...lista, ...(pendientes ?? []).map((p) => ({ parentesco: p.parentesco }))]
        .filter((f) => f.parentesco === 'hijo').length;
    const totales = lista.length + (pendientes?.length ?? 0);
    return (_jsxs("div", { children: [error && (_jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '.5rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.82rem' }, children: totales ? `${totales} familiar(es)${hijos ? ` · ${hijos} hijo(s)` : ''}` : 'Sin carga familiar cargada.' }), canWrite && !abierto && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { setForm(VACIO); setAbierto(true); }, children: "+ Agregar familiar" }))] }), abierto && (_jsxs("div", { className: "card", style: { padding: '.7rem', marginBottom: '.6rem' }, children: [_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nombre y apellido *" }), _jsx("input", { className: "input", autoFocus: true, value: form.nombre, onChange: (e) => setForm((f) => ({ ...f, nombre: e.target.value.toUpperCase() })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Parentesco *" }), _jsx("select", { className: "input", value: form.parentesco, onChange: (e) => setForm((f) => ({ ...f, parentesco: e.target.value })), children: PARENTESCOS.map((p) => _jsx("option", { value: p.valor, children: p.label }, p.valor)) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha de nacimiento" }), _jsx(FechaInput, { value: form.fecha_nacimiento ?? '', max: new Date().toISOString().slice(0, 10), onChange: (iso) => setForm((f) => ({ ...f, fecha_nacimiento: iso })) }), _jsx("small", { className: "muted", children: "DD-MM-AAAA o con \uD83D\uDCC5. De aqu\u00ED sale la edad; no se guarda un n\u00FAmero que envejece." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "C\u00E9dula (si tiene)" }), _jsx("input", { className: "input", value: form.cedula ?? '', onChange: (e) => setForm((f) => ({ ...f, cedula: e.target.value.toUpperCase() })), placeholder: "V-12345678" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "G\u00E9nero" }), _jsxs("select", { className: "input", value: form.genero ?? '', onChange: (e) => setForm((f) => ({ ...f, genero: (e.target.value || null) })), children: [_jsx("option", { value: "", children: "Sin indicar" }), GENEROS.map((g) => _jsx("option", { value: g.valor, children: g.label }, g.valor))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Observaci\u00F3n" }), _jsx("input", { className: "input", value: form.observacion ?? '', onChange: (e) => setForm((f) => ({ ...f, observacion: e.target.value })), placeholder: "Opcional" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Marcas" }), _jsxs("div", { style: { display: 'flex', gap: '.9rem', flexWrap: 'wrap', paddingTop: '.35rem' }, children: [_jsxs("label", { style: { display: 'flex', gap: '.35rem', alignItems: 'center', fontSize: '.85rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: !!form.estudia, onChange: (e) => setForm((f) => ({ ...f, estudia: e.target.checked })) }), " Estudia"] }), _jsxs("label", { style: { display: 'flex', gap: '.35rem', alignItems: 'center', fontSize: '.85rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: !!form.discapacidad, onChange: (e) => setForm((f) => ({ ...f, discapacidad: e.target.checked })) }), " Discapacidad"] })] })] })] }), form.nombre.trim() && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsxs("div", { children: [_jsx("strong", { children: form.nombre.trim() }), " todav\u00EDa no est\u00E1 agregado. Toca ", _jsx("strong", { children: "Agregar" }), " o se pierde."] })] })), _jsxs("div", { style: { display: 'flex', gap: '.4rem', marginTop: '.5rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", disabled: ocupado, onClick: () => void agregar(), children: ocupado ? 'Guardando…' : 'Agregar' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => { setAbierto(false); setError(null); }, children: "Cancelar" })] })] })), (!!lista.length || !!pendientes?.length) && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nombre" }), _jsx("th", { children: "Parentesco" }), _jsx("th", { children: "Nacimiento" }), _jsx("th", { style: { textAlign: 'right' }, children: "Edad" }), _jsx("th", { children: "Marcas" }), canWrite && _jsx("th", {})] }) }), _jsxs("tbody", { children: [lista.map((f) => (_jsxs("tr", { children: [_jsxs("td", { children: [f.nombre, f.cedula ? _jsxs("span", { className: "muted", children: [" \u00B7 ", f.cedula] }) : null] }), _jsx("td", { children: labelParentesco(f.parentesco) }), _jsx("td", { className: "mono", children: isoAVe(f.fecha_nacimiento) || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: edad(f.fecha_nacimiento) ?? '—' }), _jsx("td", { className: "muted", style: { fontSize: '.76rem' }, children: [f.estudia ? 'estudia' : '', f.discapacidad ? 'discapacidad' : '', f.observacion]
                                                .filter(Boolean).join(' · ') || '—' }), canWrite && (_jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, disabled: ocupado, onClick: () => setPorQuitar(f), children: "\uD83D\uDDD1" }) }))] }, f.id))), (pendientes ?? []).map((f, i) => (_jsxs("tr", { style: { opacity: .75 }, children: [_jsxs("td", { children: [f.nombre, f.cedula ? _jsxs("span", { className: "muted", children: [" \u00B7 ", f.cedula] }) : null] }), _jsx("td", { children: labelParentesco(f.parentesco) }), _jsx("td", { className: "mono", children: isoAVe(f.fecha_nacimiento) || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: edad(f.fecha_nacimiento) ?? '—' }), _jsx("td", { className: "muted", style: { fontSize: '.76rem' }, children: "se guarda con el registro" }), canWrite && (_jsx("td", { style: { textAlign: 'center' }, children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, onClick: () => quitarPendiente(i), children: "\uD83D\uDDD1" }) }))] }, `p-${i}`)))] })] }) })), porQuitar && (_jsx(ConfirmDialog, { title: "Quitar de la carga familiar", danger: true, confirmText: "S\u00ED, quitar", message: _jsxs(_Fragment, { children: ["Se quita a ", _jsx("strong", { children: porQuitar.nombre }), " de la carga familiar de esta persona. Si estaba elegido como ", _jsx("strong", { children: "contacto de emergencia" }), ", va a haber que elegir otro."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a quitar", children: [_jsx(Dato, { label: "Nombre", children: porQuitar.nombre }), _jsx(Dato, { label: "Parentesco", children: labelParentesco(porQuitar.parentesco) }), _jsx(Dato, { label: "C\u00E9dula", children: porQuitar.cedula || undefined }), _jsx(Dato, { label: "Nacimiento", children: isoAVe(porQuitar.fecha_nacimiento) || undefined }), _jsx(Dato, { label: "Edad", children: edad(porQuitar.fecha_nacimiento) ?? undefined }), _jsx(Dato, { label: "G\u00E9nero", children: porQuitar.genero ? labelGenero(porQuitar.genero) : undefined })] }), onConfirm: () => { void quitar(porQuitar); }, onCancel: () => setPorQuitar(null) }))] }));
}
