import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ResumenBuzonEmpresa } from './ResumenBuzonEmpresa.js';
import { listEmpresasReceptoras } from './empresasReceptoras.repository.js';
import { esEmpresaGt } from './empresaActual.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { listFacturasBuzon } from './facturasBuzon.repository.js';
import { facturasCargadasMes, tablaFacturasCargadas } from './facturasCargadasReporte.js';
import { mesCargaBuzon } from './mesesBuzon.js';
import { descargarCsv, reporteExcel, reportePdf } from './reportesRetencionesArchivos.js';
import { formatoMonto } from './reportesRetenciones.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { toast } from './../../shared/ui/Toast.js';
export function ReporteFacturasCargadas({ empresaId, empresaNombre, config, resumenGeneral = false }) {
    const [empresas, setEmpresas] = useState([]);
    const [mes, setMes] = useState(() => mesCargaBuzon(new Date().toISOString()));
    const [datos, setDatos] = useState(null);
    const [error, setError] = useState('');
    const [generando, setGenerando] = useState(false);
    const cargar = useCallback(async () => {
        try {
            const [facturas, receptoras] = await Promise.all([listFacturasBuzon(), listEmpresasReceptoras()]);
            setDatos(facturas);
            setEmpresas(receptoras);
            setError('');
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudieron leer las facturas cargadas.');
        }
    }, []);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retencion_facturas_externas'], () => { void cargar(); });
    const filas = useMemo(() => (!mes && !resumenGeneral ? [] : facturasCargadasMes(datos ?? [], resumenGeneral ? '' : mes, empresaId)), [datos, mes, empresaId, resumenGeneral]);
    const tabla = useMemo(() => tablaFacturasCargadas(filas), [filas]);
    const resumen = useMemo(() => {
        const montos = new Map();
        for (const f of filas)
            if (f.estatus !== 'descartada')
                montos.set(f.moneda, (montos.get(f.moneda) ?? 0) + f.montoTotal);
        return `Total facturas vigentes: ${[...montos].map(([m, n]) => `${m} ${formatoMonto(n)}`).join(' · ') || '0'} · Descartadas: ${filas.filter((f) => f.estatus === 'descartada').length}`;
    }, [filas]);
    async function exportar(tipo) {
        if (!/^\d{4}-\d{2}$/.test(mes))
            return;
        const [anio, numeroMes] = mes.split('-').map(Number);
        const hasta = `${mes}-${new Date(Date.UTC(anio, numeroMes, 0)).getUTCDate()}`;
        const cabecera = { titulo: `Facturas cargadas en Buzón Móvil · ${empresaNombre || 'Todas las empresas'}`,
            rango: { desde: `${mes}-01`, hasta }, filtros: 'Mes de carga en Venezuela · Incluye todos los estados · Más recientes primero',
            registros: filas.length, orientacion: 'horizontal', resumen, totales: { retenidoBs: 0, sinTasa: 0, porMoneda: [] } };
        setGenerando(true);
        try {
            if (tipo === 'pdf')
                await reportePdf(tabla, cabecera, config);
            else if (tipo === 'excel')
                await reporteExcel(tabla, cabecera, config);
            else
                descargarCsv(tabla, cabecera);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el reporte.', 'error');
        }
        finally {
            setGenerando(false);
        }
    }
    const empresa = empresas.find((e) => e.id === empresaId || (esEmpresaGt({ id: empresaId ?? '' }) && esEmpresaGt(e)));
    if (resumenGeneral)
        return _jsxs("section", { className: "lfv8-rep-constructor", style: { minWidth: 0 }, children: [_jsx("h2", { children: "Resumen del Buz\u00F3n por empresa" }), error && _jsxs("p", { role: "alert", children: [error, " ", _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !datos && !error && _jsx("p", { children: "Cargando resumen\u2026" }), empresa && datos && !error && _jsx(ResumenBuzonEmpresa, { empresa: empresa, facturas: filas }), !empresa && datos && !error && _jsx("p", { children: "Selecciona una empresa en la cabecera de Retenciones." })] });
    return _jsxs("section", { className: "lfv8-rep-constructor", style: { minWidth: 0 }, children: [_jsx("h2", { children: "Facturas cargadas en el mes \u00B7 Buz\u00F3n M\u00F3vil" }), _jsxs("p", { className: "muted", children: [empresaNombre || 'Todas las empresas', ". Incluye las facturas pendientes y retenidas, sin limitar la ciudad. El mes corresponde a su carga en el sistema, aunque la factura tenga otra fecha."] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsxs("label", { children: ["Mes de carga ", _jsx("input", { type: "month", className: "input", value: mes, onChange: (e) => setMes(e.target.value) })] }), ['pdf', 'excel', 'csv'].map((tipo) => _jsx("button", { type: "button", className: "btn btn-ghost", disabled: generando || !datos || !!error || !mes || !filas.length, onClick: () => void exportar(tipo), children: generando ? 'Preparando…' : tipo.toUpperCase() }, tipo))] }), error && _jsxs("p", { role: "alert", children: [error, " ", _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), !datos && !error && _jsx("p", { role: "status", children: "Cargando facturas\u2026" }), _jsxs("p", { children: [filas.length, " documento(s) \u00B7 ", resumen] }), _jsx("div", { className: "table-wrap", style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsx("tr", { children: tabla.encabezados.map((c) => _jsx("th", { children: c }, c)) }) }), _jsx("tbody", { children: tabla.filas.map((f, i) => _jsx("tr", { children: f.map((c, j) => _jsx("td", { children: typeof c === 'number' ? formatoMonto(c) : c }, j)) }, filas[i].id)) })] }) }), datos && !error && !filas.length && _jsx("p", { children: "Sin facturas cargadas en el mes elegido para esta empresa." })] });
}
