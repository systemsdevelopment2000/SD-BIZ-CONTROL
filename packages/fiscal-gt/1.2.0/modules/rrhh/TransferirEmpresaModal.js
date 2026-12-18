import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Quien } from './../../shared/ui/Quien.js';
import { useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { date as fmtDate } from './../../shared/lib/format.js';
import { useEmpresasRrhh } from './../../shared/lib/empresasRrhh.js';
import { usePermissions } from '#fiscal-producto';
import { transferirEmpresa, listTransferencias } from './empresas.repository.js';
const hoyVE = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas' }).format(new Date());
export function TransferirEmpresaModal({ persona, onClose, onHecho }) {
    const actorName = usePermissions().appUser?.nombre ?? null;
    const empresas = useEmpresasRrhh();
    const destinos = empresas.filter((e) => e.activa && e.clave !== (persona.empresa || 'SD'));
    const [destino, setDestino] = useState(destinos.length === 1 ? destinos[0].clave : '');
    const [fecha, setFecha] = useState(hoyVE());
    const [ficha, setFicha] = useState(persona.ficha_nro ?? '');
    const [motivo, setMotivo] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [historial, setHistorial] = useState([]);
    useEffect(() => { listTransferencias(persona.id).then(setHistorial).catch(() => setHistorial([])); }, [persona.id]);
    const nombre = `${persona.nombre} ${persona.apellido ?? ''}`.trim();
    const dest = empresas.find((e) => e.clave === destino) ?? null;
    async function transferir() {
        setError(null);
        if (!destino) {
            setError('Elige la empresa de destino.');
            return;
        }
        if (motivo.trim().length < 3) {
            setError('Escribe el motivo de la transferencia.');
            return;
        }
        setSaving(true);
        try {
            const r = await transferirEmpresa({ personalId: persona.id, empresa: destino, fecha, fichaNro: ficha, motivo, actorName });
            toast(`${nombre} pasó a la nómina ${r.hacia}${r.ficha ? ` (ficha ${r.ficha})` : ''}.`, 'success');
            onHecho();
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo transferir');
            setSaving(false);
        }
    }
    return (_jsx(Modal, { title: `🔁 Transferir a otra empresa · ${nombre}`, onClose: () => !saving && onClose(), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", onClick: () => void transferir(), disabled: saving || !destino, children: saving ? 'Transfiriendo…' : `Transferir${destino ? ` a ${destino}` : ''}` })] }), children: _jsxs("div", { style: { display: 'grid', gap: '.7rem' }, children: [error && _jsxs("div", { className: "aviso danger sm", children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), !destinos.length ? (_jsxs("div", { className: "aviso info sm", children: [_jsx("span", { className: "aviso-icono", children: "\uD83C\uDFE2" }), _jsx("div", { children: "No hay otra empresa activa. Cr\u00E9ala en \u00AB\uD83C\uDFE2 Empresas\u00BB, en el encabezado de RRHH." })] })) : (_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tr-destino", children: "Pasa a la n\u00F3mina de" }), _jsx(SearchSelect, { id: "tr-destino", value: destino, onChange: setDestino, placeholder: "\uD83D\uDD0D Empresa\u2026", options: destinos.map((e) => ({ value: e.clave, label: `${e.icono} ${e.clave} · ${e.nombre}` })) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tr-fecha", children: "Desde el" }), _jsx("input", { id: "tr-fecha", className: "input", type: "date", value: fecha, onChange: (e) => setFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tr-ficha", children: "N\u00B0 de ficha en la nueva empresa" }), _jsx("input", { id: "tr-ficha", className: "input mono", value: ficha, onChange: (e) => setFicha(e.target.value), placeholder: "Si se repite en la otra n\u00F3mina, pon otro" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tr-motivo", children: "Motivo" }), _jsx("input", { id: "tr-motivo", className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: "Reasignaci\u00F3n, cambio de contrato\u2026" })] })] })), _jsxs(VistaPrevia, { titulo: "Qu\u00E9 pasa", children: [_jsx(Dato, { label: "Persona", children: `${nombre}${persona.cedula ? ` · ${persona.cedula}` : ''}` }), _jsx(Dato, { label: "De", children: `Nómina ${persona.empresa || 'SD'}` }), _jsx(Dato, { label: "A", children: dest ? `Nómina ${dest.clave} · ${dest.nombre}` : undefined }), _jsx(Dato, { label: "Lo anterior", children: "Las n\u00F3minas ya cargadas, sus recibos y sus pr\u00E9stamos quedan como est\u00E1n. Desde ahora sale en la n\u00F3mina nueva y sus papeles llevan el nombre y el logo de esa empresa." })] }), historial.length > 0 && (_jsxs("div", { children: [_jsx("strong", { style: { fontSize: '.85rem' }, children: "Transferencias anteriores" }), _jsx("ul", { style: { margin: '.3rem 0 0', paddingLeft: '1.1rem', fontSize: '.82rem' }, children: historial.map((h) => (_jsxs("li", { children: [fmtDate(h.fecha), " \u00B7 ", h.desde, " \u2192 ", h.hacia, h.ficha_nueva && h.ficha_nueva !== h.ficha_anterior ? ` · ficha ${h.ficha_anterior ?? '—'} → ${h.ficha_nueva}` : '', h.motivo ? ` · ${h.motivo}` : '', h.actor_name || h.actor ? _jsxs(_Fragment, { children: [" \u00B7 ", _jsx(Quien, { nombre: h.actor_name, correo: h.actor })] }) : ''] }, h.id))) })] }))] }) }));
}
