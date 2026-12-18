import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { useDescartar } from './../libroFiscal/confirmarDescartar.js';
import { rotuloNumeroFactura } from './facturasBuzon.repository.js';
import { FormularioFacturaBuzon } from './FormularioFacturaBuzon.js';
export function EditarFacturaBuzon({ factura, onClose, onGuardada, }) {
    const formId = useId();
    const [guardando, setGuardando] = useState(false);
    const [progresoMsg, setProgresoMsg] = useState('');
    const { marcarSucio, pedirCierre, dialogo } = useDescartar(onClose, guardando);
    return (_jsxs(_Fragment, { children: [_jsx(Modal, { title: `Editar factura · ${rotuloNumeroFactura(factura.facturaNumero)}`, size: "lg", onClose: pedirCierre, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", disabled: guardando, onClick: pedirCierre, children: "Cancelar" }), _jsx("button", { type: "submit", form: formId, className: "btn btn-primary", disabled: guardando, children: guardando ? (progresoMsg || 'Guardando corrección…') : 'Guardar corrección' })] }), children: _jsx(FormularioFacturaBuzon, { modo: "editar", factura: factura, formId: formId, onDirtyChange: marcarSucio, onSavingChange: setGuardando, onProgresoChange: setProgresoMsg, onCancelar: pedirCierre, onGuardada: onGuardada }) }), dialogo] }));
}
