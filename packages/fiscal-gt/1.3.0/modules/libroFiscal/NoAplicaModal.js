import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { hoyVE } from '#fiscal-producto';
import { motivosVigentes } from './motivosSupuestos.repository.js';
import { marcarNoAplica } from './noAplica.repository.js';
const MOTIVO_OTRO = '__otro__';
export function NoAplicaModal({ objetivo: o, actor, actorName, onClose, onHecho }) {
    const [motivos, setMotivos] = useState(null);
    const [motivoId, setMotivoId] = useState('');
    const [motivoTexto, setMotivoTexto] = useState('');
    const [detalle, setDetalle] = useState('');
    const [causa, setCausa] = useState('');
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [alcance, setAlcance] = useState(o.impuestos ? 'factura' : o.impuestoClave);
    const impuestos = o.impuestos ?? [{ clave: o.impuestoClave, nombre: o.impuestoNombre }];
    const fechaConsulta = (o.fechaDocumento || hoyVE()).slice(0, 10);
    useEffect(() => {
        let vivo = true;
        setMotivos(null);
        setMotivoId('');
        setMotivoTexto('');
        if (alcance === 'factura') {
            setMotivos([]);
            return;
        }
        motivosVigentes(alcance, fechaConsulta)
            .then((m) => { if (vivo)
            setMotivos(m); })
            .catch(() => { if (vivo)
            setMotivos([]); });
        return () => { vivo = false; };
    }, [alcance, fechaConsulta]);
    const esOtro = motivoId === MOTIVO_OTRO;
    const usaTexto = esOtro || !motivoId;
    const elegido = esOtro ? null : (motivos?.find((m) => m.id === motivoId) ?? null);
    async function guardar() {
        setError(null);
        if (usaTexto && !motivoTexto.trim()) {
            setError('Indica el motivo: por qué no corresponde retener.');
            return;
        }
        if (causa && !detalle.trim()) {
            setError('Detalla la naturaleza de la compra o el período histórico y el fundamento de la decisión.');
            return;
        }
        if (elegido?.requiereTexto && !detalle.trim()) {
            setError(`El motivo «${elegido.texto}» pide un detalle.`);
            return;
        }
        setGuardando(true);
        try {
            await marcarNoAplica({
                ordenId: o.ordenId, origenTipo: o.origenTipo, proveedorId: o.proveedorId, proveedorNombre: o.proveedorNombre,
                moneda: o.moneda, total: o.total, impuestoClave: alcance,
                impuestoClaves: alcance === 'factura' ? impuestos.map((i) => i.clave) : [alcance],
                buzon: o.buzon, empresaId: o.empresaId, fechaDocumento: o.fechaDocumento,
                motivoId: usaTexto ? null : motivoId, motivoTexto: usaTexto ? motivoTexto : null, detalle, actor, actorName,
            });
            toast(`${alcance === 'factura' ? 'Factura' : impuestos.find((i) => i.clave === alcance)?.nombre} de ${o.codigo}: marcado «no aplica».`, 'success');
            onHecho();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar.');
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: `No aplica · ${o.codigo}`, onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [error && _jsxs("small", { style: { color: 'var(--danger)', marginRight: 'auto', maxWidth: '60%' }, children: ["No se guard\u00F3: ", error] }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: guardando, children: guardando ? 'Guardando…' : 'Marcar «no aplica»' })] }), children: [_jsx("p", { className: "muted", style: { marginTop: 0, fontSize: '.85rem' }, children: "Indica si la factura no es retenible o si no corresponde un impuesto espec\u00EDfico. Se guarda el motivo sin emitir comprobantes ni consumir n\u00FAmeros. Las retenciones ya realizadas se conservan." }), o.impuestos && _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFQu\u00E9 no aplica?" }), _jsxs("select", { className: "select", value: alcance, onChange: (e) => { setAlcance(e.target.value); setCausa(''); }, disabled: guardando, children: [_jsx("option", { value: "factura", children: "La factura no es retenible (todos los impuestos pendientes)" }), impuestos.map((i) => _jsxs("option", { value: i.clave, children: ["Solo ", i.nombre] }, i.clave))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Casos frecuentes (elige y completa el motivo)" }), _jsxs("select", { className: "select", value: causa, disabled: guardando, onChange: (e) => {
                            const value = e.target.value;
                            setCausa(value);
                            setMotivoId(MOTIVO_OTRO);
                            setMotivoTexto(value === 'naturaleza' ? 'No corresponde retención por la naturaleza de la compra o servicio.' : value === 'historica' ? 'Registro histórico anterior al inicio de las retenciones mediante este sistema.' : '');
                        }, children: [_jsx("option", { value: "", children: "Seleccionar o escribir otro motivo" }), _jsx("option", { value: "naturaleza", children: "Naturaleza de la compra o servicio" }), _jsx("option", { value: "historica", children: "OC hist\u00F3rica anterior al uso del sistema" })] }), _jsx("small", { className: "muted", children: "La antig\u00FCedad no implica una exenci\u00F3n autom\u00E1tica. Confirma los impuestos afectados y deja el fundamento; las retenciones existentes se conservan." })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Motivo" }), motivos === null && _jsx("small", { className: "muted", children: "Leyendo los motivos\u2026" }), motivos && motivos.length > 0 && (_jsxs("select", { className: "select", value: motivoId, onChange: (e) => { setMotivoId(e.target.value); if (e.target.value !== MOTIVO_OTRO)
                            setCausa(''); }, children: [_jsx("option", { value: "", children: "\u2014 Elige el motivo \u2014" }), motivos.map((m) => _jsx("option", { value: m.id, children: m.texto }, m.id)), _jsx("option", { value: MOTIVO_OTRO, children: "Otro (escribirlo)" })] })), motivos && (motivos.length === 0 || usaTexto) && (_jsx("input", { className: "input", value: motivoTexto, onChange: (e) => setMotivoTexto(e.target.value), placeholder: "Ej.: no es documento fiscal (nota de entrega), proveedor exento\u2026", style: { marginTop: '.3rem' } })), motivos && motivos.length === 0 && alcance !== 'factura' && (_jsx("small", { className: "hint muted", children: "No hay motivos cargados para este impuesto. Se pueden cargar en Par\u00E1metros \u203A Motivos de \u00ABNo aplica\u00BB." }))] }), _jsxs("div", { className: "form-row", children: [_jsxs("label", { children: ["Detalle ", elegido?.requiereTexto || causa ? '(obligatorio)' : '(opcional)'] }), _jsx("textarea", { className: "input", rows: 2, value: detalle, onChange: (e) => setDetalle(e.target.value) })] })] }));
}
