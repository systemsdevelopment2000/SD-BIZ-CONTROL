import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { mesCargaBuzon } from './mesesBuzon.js';
export function mesAnteriorCarga(actual) {
    const [anio, mes] = actual.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 2, 1)).toISOString().slice(0, 7);
}
export function FiltroMesCarga({ mes, onChange, desde = '', hasta = '', onDesdeChange, onHastaChange, campoFecha = 'carga', onCampoFechaChange, }) {
    const actual = mesCargaBuzon(new Date().toISOString());
    const opciones = [{ valor: actual, texto: 'Mes actual' }, { valor: mesAnteriorCarga(actual), texto: 'Mes anterior' }, { valor: '', texto: 'Todos los meses' }];
    const tieneRango = Boolean(desde || hasta);
    const seleccionarMes = (nuevoMes) => {
        onDesdeChange?.('');
        onHastaChange?.('');
        onChange(nuevoMes);
    };
    const cambiarDesde = (val) => {
        onDesdeChange?.(val);
        if (val)
            onChange('');
    };
    const cambiarHasta = (val) => {
        onHastaChange?.(val);
        if (val)
            onChange('');
    };
    const limpiarRango = () => {
        onDesdeChange?.('');
        onHastaChange?.('');
    };
    return _jsxs("div", { role: "group", "aria-label": "Filtrar por mes o rango de fechas", style: { display: 'flex', gap: '.6rem', alignItems: 'flex-end', flexWrap: 'wrap', padding: '.6rem 0' }, children: [onCampoFechaChange && (_jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { style: { fontSize: '.76rem', color: 'var(--text-muted)' }, children: "Filtrar fechas por" }), _jsxs("div", { role: "group", "aria-label": "Criterio de fecha", style: { display: 'inline-flex', gap: '.25rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${campoFecha === 'carga' ? 'btn-primary' : 'btn-ghost'}`, "aria-pressed": campoFecha === 'carga', onClick: () => onCampoFechaChange('carga'), children: "\uD83D\uDCE5 Fecha de carga" }), _jsx("button", { type: "button", className: `btn btn-sm ${campoFecha === 'factura' ? 'btn-primary' : 'btn-ghost'}`, "aria-pressed": campoFecha === 'factura', onClick: () => onCampoFechaChange('factura'), children: "\uD83E\uDDFE Fecha de factura" })] })] })), _jsx("div", { style: { display: 'inline-flex', gap: '.35rem', flexWrap: 'wrap', alignItems: 'center' }, children: opciones.map((op) => (_jsx("button", { type: "button", className: `btn btn-sm ${!tieneRango && mes === op.valor ? 'btn-primary' : 'btn-ghost'}`, "aria-pressed": !tieneRango && mes === op.valor, onClick: () => seleccionarMes(op.valor), children: op.texto }, op.texto))) }), _jsxs("label", { children: ["Elegir mes ", _jsx("input", { type: "month", className: "input", value: tieneRango ? '' : mes, onChange: (e) => seleccionarMes(e.target.value) })] }), (onDesdeChange || onHastaChange) && (_jsxs(_Fragment, { children: [_jsxs("label", { children: ["Desde ", _jsx("input", { type: "date", className: "input", "aria-label": "Fecha desde", value: desde, max: hasta || undefined, onChange: (e) => cambiarDesde(e.target.value) })] }), _jsxs("label", { children: ["Hasta ", _jsx("input", { type: "date", className: "input", "aria-label": "Fecha hasta", value: hasta, min: desde || undefined, onChange: (e) => cambiarHasta(e.target.value) })] }), tieneRango && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: limpiarRango, children: "Limpiar fechas" }))] })), _jsx("small", { className: "muted", style: { alignSelf: 'center' }, children: campoFecha === 'factura' ? 'Por fecha de factura, más recientes primero.' : 'Por fecha de carga, más recientes primero.' })] });
}
