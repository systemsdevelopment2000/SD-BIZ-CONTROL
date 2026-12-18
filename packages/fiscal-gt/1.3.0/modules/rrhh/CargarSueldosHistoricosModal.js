import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date } from './../../shared/lib/format.js';
import { listPersonal } from './personal.repository.js';
import { cargarSueldosHistoricos } from './sueldos.repository.js';
import { MOTIVO_HISTORICO, analizarFilasHistorico } from './sueldosHistoricos.js';
const hoy = () => new Date().toISOString().slice(0, 10);
async function descargarPlantilla() {
    const XLSX = (await import('xlsx-js-style'));
    const { previewExcel } = await import('#fiscal-producto');
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
        ['Cédula', 'Fecha', 'Sueldo', 'Motivo', 'Nota'],
        ['12345678', '2021', 150, MOTIVO_HISTORICO, 'Ejemplo: solo el año → 01/01/2021 (borra esta fila)'],
        ['12345678', '01/06/2023', 220, 'Aumento', 'Ejemplo con fecha completa (borra esta fila)'],
    ]);
    ws['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 26 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Sueldos');
    await previewExcel(wb, 'plantilla-sueldos-historicos.xlsx');
}
export function CargarSueldosHistoricosModal({ onClose, onCargado }) {
    const [personal, setPersonal] = useState([]);
    const [archivo, setArchivo] = useState('');
    const [filas, setFilas] = useState([]);
    const [leyendo, setLeyendo] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [confirmar, setConfirmar] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        listPersonal(false).then(setPersonal).catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar el personal'));
    }, []);
    const validas = useMemo(() => filas.filter((f) => !f.error), [filas]);
    const conError = filas.length - validas.length;
    const personas = new Set(validas.map((f) => f.persona?.id)).size;
    async function leer(file) {
        setLeyendo(true);
        setError(null);
        setFilas([]);
        setArchivo(file.name);
        try {
            const XLSX = (await import('xlsx-js-style'));
            const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
            const hoja = wb.SheetNames.find((n) => /sueldo/i.test(n)) ?? wb.SheetNames[0];
            const rows = XLSX.utils.sheet_to_json(wb.Sheets[hoja], { defval: null, raw: true });
            if (!rows.length)
                throw new Error('La hoja está vacía.');
            const r = analizarFilasHistorico(rows, personal, hoy());
            if (!r.length)
                throw new Error('No se encontraron filas con cédula, fecha y sueldo. Usa la plantilla.');
            setFilas(r);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo leer el archivo');
        }
        finally {
            setLeyendo(false);
        }
    }
    async function cargar() {
        setConfirmar(false);
        setGuardando(true);
        setError(null);
        try {
            const n = await cargarSueldosHistoricos(validas.map((f) => ({
                fila: f.fila, personalId: f.persona.id, fecha: f.fecha, sueldo: f.sueldo, motivo: f.motivo, nota: f.nota || null,
            })));
            toast(`${n} sueldo(s) histórico(s) cargado(s). Los sueldos de hoy no cambiaron.`, 'success');
            onCargado();
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo cargar');
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: "Cargar sueldos hist\u00F3ricos desde Excel", size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", onClick: () => void descargarPlantilla().catch(() => toast('No se pudo generar la plantilla', 'error')), children: "\u2193 Plantilla" }), _jsx("button", { className: "btn btn-primary", disabled: !validas.length || conError > 0 || guardando, onClick: () => setConfirmar(true), title: conError ? 'Corrige las filas con error en el Excel y vuelve a subirlo' : undefined, children: guardando ? 'Cargando…' : `Cargar ${validas.length || ''} sueldo(s)` })] }), children: [_jsxs("div", { className: "aviso info sm", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\uD83D\uDCDC" }), _jsxs("div", { children: ["Una fila por sueldo: ", _jsx("strong", { children: "C\u00E9dula" }), ", ", _jsx("strong", { children: "Fecha" }), " (dd/mm/aaaa, mm/aaaa o solo el a\u00F1o),", _jsx("strong", { children: " Sueldo" }), " mensual en USD y, si quieres, ", _jsx("strong", { children: "Motivo" }), " y ", _jsx("strong", { children: "Nota" }), ". Cada fecha tiene que ser ", _jsx("strong", { children: "anterior al sueldo vigente" }), " de esa persona: esta carga", _jsx("strong", { children: " no cambia el sueldo de hoy" }), ". Entra todo o nada."] })] }), error && _jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Archivo Excel" }), _jsx("input", { id: "sueldos-historicos-archivo", className: "input", type: "file", accept: ".xlsx,.xls,.csv", disabled: leyendo || guardando || !personal.length, onChange: (e) => { const f = e.target.files?.[0]; if (f)
                            void leer(f); e.target.value = ''; } }), archivo && _jsx("small", { className: "muted", children: leyendo ? 'Leyendo…' : archivo })] }), !!filas.length && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "muted", style: { margin: '.6rem 0', fontSize: '.86rem' }, children: [validas.length, " fila(s) lista(s) de ", personas, " persona(s)", conError > 0 && _jsxs(_Fragment, { children: [" \u00B7 ", _jsxs("strong", { style: { color: 'var(--danger)' }, children: [conError, " con error"] }), " (corr\u00EDgelas en el Excel y vuelve a subirlo)"] })] }), _jsx("div", { className: "table-wrap", style: { maxHeight: 360, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fila" }), _jsx("th", { children: "Trabajador" }), _jsx("th", { children: "Desde" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo" }), _jsx("th", { children: "Motivo / nota" }), _jsx("th", { children: "Estado" })] }) }), _jsx("tbody", { children: filas.map((f) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", children: f.fila }), _jsx("td", { children: f.persona ? `${f.persona.nombre} ${f.persona.apellido ?? ''}`.trim() : _jsxs("span", { className: "muted", children: ["C.I. ", f.cedula || '—'] }) }), _jsx("td", { className: "mono", children: f.fecha ? date(f.fecha) : '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: f.sueldo != null ? money(f.sueldo) : '—' }), _jsxs("td", { children: [f.motivo, f.nota && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: f.nota })] }), _jsx("td", { style: { color: f.error ? 'var(--danger)' : 'var(--success)' }, children: f.error ?? '✓ Lista' })] }, f.fila))) })] }) })] })), confirmar && (_jsx(ConfirmDialog, { title: "Cargar sueldos hist\u00F3ricos", message: "Se agregan al historial de cada trabajador. Si alguna fila choca con lo que ya est\u00E1 cargado, no entra ninguna.", preview: _jsxs(VistaPrevia, { titulo: "Lo que se va a cargar", children: [_jsx(Dato, { label: "Sueldos a cargar", children: validas.length }), _jsx(Dato, { label: "Trabajadores", children: personas }), _jsx(Dato, { label: "Archivo", children: archivo }), _jsx(Dato, { label: "Sueldo de hoy", children: "No cambia" })] }), confirmText: "Cargar", onConfirm: () => void cargar(), onCancel: () => setConfirmar(false) }))] }));
}
