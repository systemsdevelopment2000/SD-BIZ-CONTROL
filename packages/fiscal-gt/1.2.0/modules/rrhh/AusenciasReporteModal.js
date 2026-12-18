import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date } from './../../shared/lib/format.js';
import { filasAusencias, nombrePersona, rangoDelMes, totalesAusencias, } from './ausenciasReporte.js';
export function AusenciasReporteModal({ tipo, empresa, items, personas, mes, onClose }) {
    const inicial = rangoDelMes(mes.y, mes.m);
    const [desde, setDesde] = useState(inicial.desde);
    const [hasta, setHasta] = useState(inicial.hasta);
    const [personalId, setPersonalId] = useState('');
    const [texto, setTexto] = useState('');
    const [ocupado, setOcupado] = useState(null);
    const filas = useMemo(() => filasAusencias(items, personas, { desde: desde || null, hasta: hasta || null, personalId: personalId || null, texto }), [items, personas, desde, hasta, personalId, texto]);
    const t = totalesAusencias(filas);
    const esVac = tipo === 'vacaciones';
    const persona = personas.find((p) => p.id === personalId) ?? null;
    async function bajar(formato) {
        setOcupado(formato);
        try {
            const m = await import('./ausenciasReporteArchivos.js');
            const meta = { tipo, empresa, desde: desde || null, hasta: hasta || null, persona: persona ? nombrePersona(persona) : null };
            if (formato === 'pdf')
                await m.descargarAusenciasPdf(filas, meta);
            else
                await m.descargarAusenciasExcel(filas, meta);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el archivo', 'error');
        }
        finally {
            setOcupado(null);
        }
    }
    function rangoRapido(r) {
        if (r === 'mes') {
            setDesde(inicial.desde);
            setHasta(inicial.hasta);
        }
        else if (r === 'anio') {
            setDesde(`${mes.y}-01-01`);
            setHasta(`${mes.y}-12-31`);
        }
        else {
            setDesde('');
            setHasta('');
        }
    }
    return (_jsxs(Modal, { title: esVac ? 'Reporte de vacaciones' : 'Reporte de descansos', size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", disabled: !filas.length || !!ocupado, onClick: () => void bajar('xlsx'), children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { className: "btn btn-primary", disabled: !filas.length || !!ocupado, onClick: () => void bajar('pdf'), children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF' })] }), children: [_jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "aus-desde", children: "Desde" }), _jsx("input", { id: "aus-desde", className: "input", type: "date", value: desde, onChange: (e) => setDesde(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "aus-hasta", children: "Hasta" }), _jsx("input", { id: "aus-hasta", className: "input", type: "date", value: hasta, onChange: (e) => setHasta(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Trabajador" }), _jsx(SearchSelect, { value: personalId, onChange: (v) => setPersonalId(v), options: [{ value: '', label: 'Todos' }, ...personas.map((p) => ({ value: p.id, label: `${nombrePersona(p)}${p.cedula ? ` · ${p.cedula}` : ''}` }))], placeholder: "Todos" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "aus-texto", children: "Buscar" }), _jsx("input", { id: "aus-texto", className: "input", value: texto, onChange: (e) => setTexto(e.target.value), placeholder: "Nombre, c\u00E9dula, cargo o departamento" })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', margin: '.5rem 0' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => rangoRapido('mes'), children: "Mes del calendario" }), _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => rangoRapido('anio'), children: ["A\u00F1o ", mes.y] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => rangoRapido('todo'), children: "Todas las fechas" })] }), _jsxs("div", { className: "muted", style: { margin: '.4rem 0 .6rem', fontSize: '.86rem' }, children: [t.registros, " registro(s) de ", t.personas, " persona(s) \u00B7 ", t.dias, " d\u00EDa(s)", esVac && _jsxs(_Fragment, { children: [" \u00B7 ", t.procesadas, " procesada(s), ", t.pendientes, " pendiente(s) \u00B7 ", money(t.monto)] })] }), !filas.length ? _jsx(EmptyState, { icon: esVac ? '🏖' : '🛌', message: "No hay registros con esos filtros." }) : (_jsx("div", { className: "table-wrap", style: { maxHeight: 340, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Departamento" }), _jsx("th", { children: "Desde" }), _jsx("th", { children: "Hasta" }), _jsx("th", { style: { textAlign: 'center' }, children: "D\u00EDas" }), _jsx("th", { children: esVac ? 'Estado' : 'Origen' }), esVac && _jsx("th", { style: { textAlign: 'right' }, children: "Monto" })] }) }), _jsx("tbody", { children: filas.map((f) => (_jsxs("tr", { children: [_jsxs("td", { children: [nombrePersona(f.persona), f.cruce && _jsx("span", { title: "Se cruza con alguien del mismo departamento", style: { color: 'var(--warning)' }, children: " \u26A0" })] }), _jsx("td", { className: "muted", children: f.persona?.departamento ?? '' }), _jsx("td", { className: "mono", children: date(f.desde) }), _jsx("td", { className: "mono", children: date(f.hasta) }), _jsx("td", { className: "mono", style: { textAlign: 'center' }, children: f.diasTotal }), _jsxs("td", { children: [f.estado, f.nota && _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: f.nota })] }), esVac && _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(Number(f.monto) || 0) })] }, f.id))) })] }) }))] }));
}
