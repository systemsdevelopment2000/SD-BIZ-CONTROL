import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { toast } from './../../shared/ui/Toast.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { cambiarEstadoPersonal } from './personal.repository.js';
const MOTIVOS_REACTIVAR = ['Reingreso a la empresa', 'La baja fue por error', 'Otro'];
const MOTIVOS_DESACTIVAR = ['Renuncia', 'Despido', 'Fin de contrato', 'Otro'];
export function EstadoPersonalModal({ persona, actor, actorName, onClose, onHecho }) {
    const reactivar = !persona.activo;
    const motivos = reactivar ? MOTIVOS_REACTIVAR : MOTIVOS_DESACTIVAR;
    const [motivo, setMotivo] = useState(motivos[0]);
    const [detalle, setDetalle] = useState('');
    const [fecha, setFecha] = useState(hoyVenezuela());
    const [actualizarIngreso, setActualizarIngreso] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const nombre = [persona.nombre, persona.apellido].filter(Boolean).join(' ');
    const esReingreso = reactivar && motivo === 'Reingreso a la empresa';
    const faltaDetalle = motivo === 'Otro' && !detalle.trim();
    async function guardar() {
        setGuardando(true);
        try {
            await cambiarEstadoPersonal(persona, {
                activo: reactivar, fecha, motivo, detalle, actualizarIngreso: esReingreso && actualizarIngreso,
            }, actor, actorName);
            toast(reactivar ? `${nombre} está activo de nuevo` : `${nombre} quedó inactivo`, 'success');
            onHecho();
            onClose();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cambiar el estado', 'error');
            onHecho();
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: reactivar ? `↩ Reactivar a ${nombre}` : `⏸ Desactivar a ${nombre}`, size: "md", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: `btn ${reactivar ? 'btn-success' : 'btn-danger'}`, onClick: () => void guardar(), disabled: guardando || !fecha || faltaDetalle, children: guardando ? 'Guardando…' : reactivar ? '↩ Reactivar' : '⏸ Desactivar' })] }), children: _jsxs("div", { style: { display: 'grid', gap: '.75rem' }, children: [_jsx("p", { className: "muted", style: { margin: 0, fontSize: '.85rem' }, children: reactivar
                        ? 'Vuelve a aparecer en la nómina, en las listas y en los carnets. Su histórico de pagos, préstamos y anticipos sigue igual.'
                        : 'Deja de aparecer en la nómina y en las listas de activos. No se borra nada: se puede reactivar cuando haga falta.' }), _jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { children: "Motivo" }), _jsx("div", { className: "flo-opt", role: "group", "aria-label": "Motivo", style: { display: 'flex', flexWrap: 'wrap', gap: '.4rem' }, children: motivos.map((m) => (_jsx("button", { type: "button", className: `btn btn-sm ${motivo === m ? 'btn-primary' : ''}`, "aria-pressed": motivo === m, onClick: () => setMotivo(m), children: m }, m))) })] }), _jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { htmlFor: "estado-pers-fecha", children: reactivar ? (esReingreso ? 'Fecha de reingreso' : 'Fecha') : 'Fecha de egreso' }), _jsx(FechaInput, { id: "estado-pers-fecha", value: fecha, onChange: setFecha })] }), esReingreso && (_jsxs("label", { style: { display: 'flex', gap: '.5rem', alignItems: 'flex-start', fontSize: '.86rem' }, children: [_jsx("input", { type: "checkbox", checked: actualizarIngreso, onChange: (e) => setActualizarIngreso(e.target.checked), style: { marginTop: '.2rem' } }), _jsxs("span", { children: ["Usar esta fecha como ", _jsx("strong", { children: "fecha de ingreso" }), " (la antig\u00FCedad cuenta desde el reingreso).", persona.fecha_ingreso && _jsxs("span", { className: "muted", children: [" Hoy tiene ", persona.fecha_ingreso.split('-').reverse().join('-'), "."] })] })] })), _jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsxs("label", { htmlFor: "estado-pers-detalle", children: ["Detalle ", motivo === 'Otro' ? '*' : _jsx("span", { className: "muted", style: { fontWeight: 400 }, children: "(opcional)" })] }), _jsx("textarea", { id: "estado-pers-detalle", className: "textarea", rows: 2, value: detalle, onChange: (e) => setDetalle(e.target.value), placeholder: reactivar ? 'Ej.: vuelve al mismo cargo en la mina' : 'Ej.: renuncia presentada el lunes' })] }), _jsx("small", { className: "muted", children: "Queda anotado en su historial laboral (RRHH \u2192 Administrativo \u2192 Nota / Historial)." })] }) }));
}
