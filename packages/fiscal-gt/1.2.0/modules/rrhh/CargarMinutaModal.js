import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { hoyVE } from './minutaModelo.js';
import { errorArchivoAdjunto } from './minutaAdjuntos.repository.js';
import { crearMinutaCargada } from './minutas.repository.js';
export function CargarMinutaModal({ actor, onClose, onCargada }) {
    const [numero, setNumero] = useState('');
    const [fecha, setFecha] = useState(hoyVE());
    const [tema, setTema] = useState('');
    const [lugar, setLugar] = useState('');
    const [participantes, setParticipantes] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const [archivos, setArchivos] = useState([]);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    async function guardar(e) {
        e.preventDefault();
        setError(null);
        if (!fecha) {
            setError('Indica la fecha de la reunión.');
            return;
        }
        if (!tema.trim()) {
            setError('Indica el tema u objetivo de la minuta.');
            return;
        }
        if (!archivos.length) {
            setError('Adjunta el documento de la minuta (PDF o imagen).');
            return;
        }
        const malo = archivos.map((f) => errorArchivoAdjunto(f)).find(Boolean);
        if (malo) {
            setError(malo);
            return;
        }
        setGuardando(true);
        try {
            const m = await crearMinutaCargada({
                numero, fecha, objetivo: tema, lugar, observaciones,
                participantes: participantes.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean),
            }, archivos, actor);
            toast(`Minuta ${m.numero} cargada`, 'success');
            onCargada(m);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo cargar la minuta.');
            setGuardando(false);
        }
    }
    return (_jsx(Modal, { title: "\uD83D\uDCE4 Cargar una minuta ya hecha", size: "md", onClose: guardando ? () => { } : onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "submit", form: "form-cargar-minuta", className: "btn btn-primary", disabled: guardando, children: guardando ? 'Guardando…' : 'Cargar minuta' })] }), children: _jsxs("form", { id: "form-cargar-minuta", onSubmit: (e) => void guardar(e), children: [error && _jsx("div", { className: "badge danger", style: { display: 'block', padding: '.55rem .7rem', marginBottom: '.6rem' }, children: error }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "N.\u00BA de la minuta" }), _jsx("input", { className: "input mono", value: numero, onChange: (e) => setNumero(e.target.value), placeholder: "Vac\u00EDo = el siguiente (MIN-AAAA-####)" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha de la reuni\u00F3n *" }), _jsx("input", { className: "input", type: "date", value: fecha, onChange: (e) => setFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Tema / objetivo *" }), _jsx("input", { className: "input", value: tema, onChange: (e) => setTema(e.target.value), placeholder: "Ej.: Reuni\u00F3n de seguridad en mina" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Lugar" }), _jsx("input", { className: "input", value: lugar, onChange: (e) => setLugar(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Participantes" }), _jsx("input", { className: "input", value: participantes, onChange: (e) => setParticipantes(e.target.value), placeholder: "Separados por coma" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Observaciones" }), _jsx("textarea", { className: "input", rows: 2, value: observaciones, onChange: (e) => setObservaciones(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsxs("label", { children: ["Documento de la minuta * ", _jsx("span", { className: "muted", children: "(PDF o imagen; puedes subir varias hojas)" })] }), _jsx("input", { className: "input", type: "file", multiple: true, accept: "application/pdf,image/jpeg,image/png,image/webp", onChange: (e) => setArchivos(Array.from(e.target.files ?? [])) }), archivos.length > 0 && _jsx("small", { className: "muted", children: archivos.map((f) => f.name).join(' · ') })] })] })] }) }));
}
