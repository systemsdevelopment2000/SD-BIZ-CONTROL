import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { diaVE, hoyVE } from '#fiscal-producto';
import { listRetenciones } from './../libroFiscal/retencionesFiscal.repository.js';
import { listEmpresasReceptoras } from './empresasReceptoras.repository.js';
import { esEmpresaGt } from './empresaActual.js';
import { rangoDePeriodo, formatoMonto, retenidoBs } from './reportesRetenciones.js';
import { previewExcelArchivo, previewPdf } from '#fiscal-producto';
import { MARGEN_PDF, textoPdf } from './../libroFiscal/pdfComun.js';
const PERIODOS_ESTATUS = [
    { value: 'mes_actual', label: 'Mes actual' },
    { value: 'mes_anterior', label: 'Mes anterior' },
    { value: 'anio_actual', label: 'Año actual' },
    { value: 'anio_anterior', label: 'Año anterior' },
    { value: 'quincena_actual', label: 'Quincena actual' },
    { value: 'quincena_anterior', label: 'Quincena anterior' },
    { value: 'mes', label: 'Mes específico…' },
    { value: 'anio', label: 'Año específico…' },
    { value: 'rango', label: 'Rango de fechas…' },
];
export function ReporteEstatusGeneralEmpresas({ actor: _actor, config, onSeleccionarEmpresa, }) {
    const hoy = diaVE(new Date().toISOString()) || hoyVE();
    const [periodo, setPeriodo] = useState('mes_actual');
    const [eleccion, setEleccion] = useState({});
    const [busqueda, setBusqueda] = useState('');
    const [filtroRegimen, setFiltroRegimen] = useState('todos');
    const [generando, setGenerando] = useState(null);
    const [empresas, setEmpresas] = useState([]);
    const [retenciones, setRetenciones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const cargarDatos = useCallback(async () => {
        setCargando(true);
        setError(null);
        try {
            const [emps, rets] = await Promise.all([
                listEmpresasReceptoras().catch(() => []),
                listRetenciones({ incluirAnuladas: false, direccion: 'practicada' }),
            ]);
            setEmpresas(emps);
            setRetenciones(rets);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Error al cargar los datos del consolidado.');
        }
        finally {
            setCargando(false);
        }
    }, []);
    useEffect(() => {
        void cargarDatos();
    }, [cargarDatos]);
    const rango = useMemo(() => rangoDePeriodo(periodo, hoy, eleccion), [periodo, hoy, eleccion]);
    const retencionesEnPeriodo = useMemo(() => {
        if (!rango)
            return [];
        return retenciones.filter((r) => {
            const f = r.facturaFecha || r.fecha || (r.periodo ? `${r.periodo.slice(0, 4)}-${r.periodo.slice(4, 6)}-01` : '');
            if (!f)
                return false;
            return f >= rango.desde && f <= rango.hasta;
        });
    }, [retenciones, rango]);
    const todasEmpresas = useMemo(() => {
        const list = [...empresas];
        const tieneGt = list.some((e) => esEmpresaGt(e));
        if (!tieneGt) {
            list.unshift({
                id: empresaPrincipal().id,
                clave: 'GT',
                nombre: 'SD-BIZ, C.A.',
                nombreCorto: 'SD-BIZ',
                rif: 'S/RIF',
                colorBadge: '#ff8a00',
                activo: true,
                orden: 0,
                esContribuyenteEspecial: config?.esContribuyenteEspecial === true,
            });
        }
        return list;
    }, [empresas, config]);
    const filasCalculadas = useMemo(() => {
        const mapa = new Map();
        for (const emp of todasEmpresas) {
            const esEspecial = esEmpresaGt(emp)
                ? (config?.esContribuyenteEspecial === true)
                : Boolean(emp.esContribuyenteEspecial);
            mapa.set(emp.id, {
                empresaId: emp.id,
                nombre: emp.nombre,
                nombreCorto: emp.nombreCorto,
                rif: emp.rif,
                esEspecial,
                totalRetenciones: 0,
                totalRetenidoBs: 0,
                totalRetenidoUsd: 0,
                islrCount: 0,
                islrMontoBs: 0,
                isaeCount: 0,
                isaeMontoBs: 0,
                ivaCount: 0,
                ivaMontoBs: 0,
                otrosCount: 0,
                otrosMontoBs: 0,
                declaradas: 0,
                registradas: 0,
            });
        }
        const gtEntry = [...mapa.entries()].find(([_, val]) => esEmpresaGt(val));
        const gtId = gtEntry ? gtEntry[0] : empresaPrincipal().id;
        for (const r of retencionesEnPeriodo) {
            let targetId = r.empresaId;
            if (!targetId || !mapa.has(targetId)) {
                if (!targetId || targetId === empresaPrincipal().id || targetId === 'gt-default' || targetId === '1') {
                    targetId = gtId;
                }
            }
            let fila = mapa.get(targetId ?? '');
            if (!fila) {
                fila = mapa.get(gtId);
            }
            if (!fila)
                continue;
            const montoBs = retenidoBs(r) ?? (String(r.moneda).toUpperCase() === 'BS' ? r.montoRetenido : 0);
            const montoUsd = String(r.moneda).toUpperCase() === 'USD' ? r.montoRetenido : (r.tasa && r.tasa > 0 ? r.montoRetenido / r.tasa : 0);
            fila.totalRetenciones += 1;
            fila.totalRetenidoBs += montoBs;
            fila.totalRetenidoUsd += montoUsd;
            if (r.estado === 'declarada') {
                fila.declaradas += 1;
            }
            else {
                fila.registradas += 1;
            }
            if (r.tipo === 'islr') {
                fila.islrCount += 1;
                fila.islrMontoBs += montoBs;
            }
            else if (r.tipo === 'municipal') {
                fila.isaeCount += 1;
                fila.isaeMontoBs += montoBs;
            }
            else if (r.tipo === 'iva') {
                fila.ivaCount += 1;
                fila.ivaMontoBs += montoBs;
            }
            else {
                fila.otrosCount += 1;
                fila.otrosMontoBs += montoBs;
            }
        }
        return Array.from(mapa.values());
    }, [todasEmpresas, retencionesEnPeriodo, config]);
    const filasFiltradas = useMemo(() => {
        let res = filasCalculadas;
        const q = busqueda.trim().toLowerCase();
        if (q) {
            res = res.filter((f) => f.nombre.toLowerCase().includes(q) ||
                (f.nombreCorto && f.nombreCorto.toLowerCase().includes(q)) ||
                f.rif.toLowerCase().includes(q));
        }
        if (filtroRegimen === 'especiales') {
            res = res.filter((f) => f.esEspecial);
        }
        else if (filtroRegimen === 'ordinarios') {
            res = res.filter((f) => !f.esEspecial);
        }
        return res;
    }, [filasCalculadas, busqueda, filtroRegimen]);
    const totalesConsolidados = useMemo(() => {
        let retenciones = 0;
        let retenidoBs = 0;
        let retenidoUsd = 0;
        let islrBs = 0;
        let islrCount = 0;
        let isaeBs = 0;
        let isaeCount = 0;
        let ivaBs = 0;
        let ivaCount = 0;
        let declaradas = 0;
        let registradas = 0;
        let conMovimiento = 0;
        for (const f of filasFiltradas) {
            retenciones += f.totalRetenciones;
            retenidoBs += f.totalRetenidoBs;
            retenidoUsd += f.totalRetenidoUsd;
            islrBs += f.islrMontoBs;
            islrCount += f.islrCount;
            isaeBs += f.isaeMontoBs;
            isaeCount += f.isaeCount;
            ivaBs += f.ivaMontoBs;
            ivaCount += f.ivaCount;
            declaradas += f.declaradas;
            registradas += f.registradas;
            if (f.totalRetenciones > 0)
                conMovimiento += 1;
        }
        return {
            empresasTotal: filasFiltradas.length,
            empresasConMovimiento: conMovimiento,
            retenciones,
            retenidoBs,
            retenidoUsd,
            islrBs,
            islrCount,
            isaeBs,
            isaeCount,
            ivaBs,
            ivaCount,
            declaradas,
            registradas,
        };
    }, [filasFiltradas]);
    function exportarCsv() {
        if (!rango)
            return;
        const encabezados = [
            'Empresa',
            'RIF',
            'Regimen',
            'Retenciones Totales',
            'Total Retenido Bs',
            'Total Retenido USD equiv',
            'ISLR N°',
            'ISLR Bs',
            'ISAE N°',
            'ISAE Bs',
            'IVA N°',
            'IVA Bs',
            'Declaradas',
            'Registradas (Por declarar)',
        ];
        const escape = (val) => `"${String(val).replace(/"/g, '""')}"`;
        const lineas = [
            encabezados.map(escape).join(','),
            ...filasFiltradas.map((f) => [
                escape(f.nombreCorto || f.nombre),
                escape(f.rif),
                escape(f.esEspecial ? 'Especial' : 'Ordinario'),
                f.totalRetenciones,
                f.totalRetenidoBs.toFixed(2),
                f.totalRetenidoUsd.toFixed(2),
                f.islrCount,
                f.islrMontoBs.toFixed(2),
                f.isaeCount,
                f.isaeMontoBs.toFixed(2),
                f.esEspecial ? f.ivaCount : 'N/A',
                f.esEspecial ? f.ivaMontoBs.toFixed(2) : 'N/A',
                f.declaradas,
                f.registradas,
            ].join(',')),
            [
                escape('TOTAL CONSOLIDADO'),
                escape(''),
                escape(''),
                totalesConsolidados.retenciones,
                totalesConsolidados.retenidoBs.toFixed(2),
                totalesConsolidados.retenidoUsd.toFixed(2),
                totalesConsolidados.islrCount,
                totalesConsolidados.islrBs.toFixed(2),
                totalesConsolidados.isaeCount,
                totalesConsolidados.isaeBs.toFixed(2),
                totalesConsolidados.ivaCount,
                totalesConsolidados.ivaBs.toFixed(2),
                totalesConsolidados.declaradas,
                totalesConsolidados.registradas,
            ].join(','),
        ];
        const blob = new Blob(['\uFEFF', lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `estatus-general-empresas-${rango.desde}-al-${rango.hasta}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('CSV consolidado descargado.', 'success');
    }
    async function exportarExcel() {
        if (!rango)
            return;
        setGenerando('excel');
        try {
            const { default: ExcelJS } = await import('exceljs');
            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet('Estatus Empresas', {
                pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
                views: [{ state: 'frozen', ySplit: 5 }],
            });
            ws.columns = [
                { width: 28 },
                { width: 15 },
                { width: 14 },
                { width: 16 },
                { width: 18 },
                { width: 18 },
                { width: 12 },
                { width: 16 },
                { width: 12 },
                { width: 16 },
                { width: 12 },
                { width: 16 },
                { width: 14 },
                { width: 16 },
            ];
            const borde = { style: 'thin', color: { argb: 'FFBFC5CC' } };
            const bordes = { top: borde, left: borde, bottom: borde, right: borde };
            const linea = (fila, texto, tam, color, negrita = false) => {
                ws.mergeCells(fila, 1, fila, 14);
                const cel = ws.getCell(fila, 1);
                cel.value = texto;
                cel.font = { name: 'Arial', size: tam, bold: negrita, color: { argb: color } };
                cel.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            };
            linea(1, 'ESTATUS GENERAL CONSOLIDADO DE EMPRESAS · RETENCIONES FISCALES', 13, 'FFFF8A00', true);
            linea(2, `Período: Del ${rango.desde} al ${rango.hasta} · Generado el ${hoy}`, 10, 'FF5C6673');
            linea(3, `Consolidado: ${totalesConsolidados.retenciones} retenciones · Bs ${formatoMonto(totalesConsolidados.retenidoBs)} ($ ${formatoMonto(totalesConsolidados.retenidoUsd)}) · Declaradas: ${totalesConsolidados.declaradas} · Por declarar: ${totalesConsolidados.registradas}`, 10, 'FF1F2328', true);
            const encabezados = [
                'Razón Social / Empresa',
                'RIF',
                'Régimen',
                'N° Retenciones',
                'Total Retenido (Bs)',
                'Total Equiv. ($)',
                'ISLR (N°)',
                'ISLR (Bs)',
                'ISAE (N°)',
                'ISAE (Bs)',
                'IVA (N°)',
                'IVA (Bs)',
                'Declaradas',
                'Por declarar',
            ];
            const cab = ws.getRow(5);
            cab.values = encabezados;
            cab.height = 24;
            cab.eachCell((cel) => {
                cel.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF8A00' } };
                cel.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cel.border = bordes;
            });
            filasFiltradas.forEach((f, idx) => {
                const r = ws.getRow(6 + idx);
                r.values = [
                    f.nombreCorto || f.nombre,
                    f.rif,
                    f.esEspecial ? 'Especial' : 'Ordinario',
                    f.totalRetenciones,
                    f.totalRetenidoBs,
                    f.totalRetenidoUsd,
                    f.islrCount,
                    f.islrMontoBs,
                    f.isaeCount,
                    f.isaeMontoBs,
                    f.esEspecial ? f.ivaCount : 'N/A',
                    f.esEspecial ? f.ivaMontoBs : 'N/A',
                    f.declaradas,
                    f.registradas,
                ];
                for (let col = 1; col <= 14; col += 1) {
                    const cel = r.getCell(col);
                    cel.font = { name: 'Arial', size: 9 };
                    cel.border = bordes;
                    cel.alignment = { vertical: 'middle', horizontal: col <= 3 ? 'left' : 'right' };
                    if (idx % 2 === 1) {
                        cel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
                    }
                    if ([4, 5, 6, 8, 10, 12].includes(col) && typeof cel.value === 'number') {
                        cel.numFmt = '#,##0.00';
                    }
                }
            });
            const filaTot = ws.getRow(6 + filasFiltradas.length);
            filaTot.values = [
                'TOTAL GENERAL',
                `${totalesConsolidados.empresasConMovimiento} activas`,
                '',
                totalesConsolidados.retenciones,
                totalesConsolidados.retenidoBs,
                totalesConsolidados.retenidoUsd,
                totalesConsolidados.islrCount,
                totalesConsolidados.islrBs,
                totalesConsolidados.isaeCount,
                totalesConsolidados.isaeBs,
                totalesConsolidados.ivaCount,
                totalesConsolidados.ivaBs,
                totalesConsolidados.declaradas,
                totalesConsolidados.registradas,
            ];
            filaTot.height = 22;
            for (let col = 1; col <= 14; col += 1) {
                const cel = filaTot.getCell(col);
                cel.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF111827' } };
                cel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1DE' } };
                cel.border = bordes;
                cel.alignment = { vertical: 'middle', horizontal: col <= 3 ? 'left' : 'right' };
                if ([4, 5, 6, 8, 10, 12].includes(col) && typeof cel.value === 'number') {
                    cel.numFmt = '#,##0.00';
                }
            }
            const buf = (await wb.xlsx.writeBuffer());
            await previewExcelArchivo(buf, `estatus-general-empresas-${rango.desde}-al-${rango.hasta}.xlsx`);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al generar el Excel.', 'error');
        }
        finally {
            setGenerando(null);
        }
    }
    async function exportarPdf() {
        if (!rango)
            return;
        setGenerando('pdf');
        try {
            const { default: jsPDF } = await import('jspdf');
            const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
            const margen = MARGEN_PDF;
            let y = margen + 20;
            doc.setFontSize(14);
            doc.setTextColor(255, 138, 0);
            doc.setFont('helvetica', 'bold');
            doc.text('Estatus General Consolidado de Empresas · Retenciones Fiscales', margen, y);
            y += 16;
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.setFont('helvetica', 'normal');
            doc.text(`Período: Del ${rango.desde} al ${rango.hasta} · Generado el ${hoy}`, margen, y);
            y += 14;
            doc.setFontSize(9);
            doc.setTextColor(30, 41, 59);
            doc.setFont('helvetica', 'bold');
            doc.text(`Total consolidado: ${totalesConsolidados.retenciones} retenciones · Bs ${formatoMonto(totalesConsolidados.retenidoBs)} ($ ${formatoMonto(totalesConsolidados.retenidoUsd)}) | Declaradas: ${totalesConsolidados.declaradas} · Por declarar: ${totalesConsolidados.registradas}`, margen, y);
            y += 18;
            const cols = [
                { title: 'Empresa', width: 140 },
                { title: 'RIF', width: 75 },
                { title: 'Régimen', width: 60 },
                { title: 'N° Rets', width: 45 },
                { title: 'Total Bs', width: 75 },
                { title: 'Total $', width: 60 },
                { title: 'ISLR Bs', width: 70 },
                { title: 'ISAE Bs', width: 70 },
                { title: 'IVA Bs', width: 70 },
                { title: 'Decl.', width: 40 },
                { title: 'Reg.', width: 40 },
            ];
            doc.setFillColor(255, 138, 0);
            doc.rect(margen, y, 792 - margen * 2, 18, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(8);
            doc.setFont('helvetica', 'bold');
            let x = margen + 4;
            for (const c of cols) {
                doc.text(c.title, x, y + 12);
                x += c.width;
            }
            y += 18;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            for (let i = 0; i < filasFiltradas.length; i += 1) {
                const f = filasFiltradas[i];
                if (y > 550) {
                    doc.addPage();
                    y = margen + 20;
                }
                if (i % 2 === 1) {
                    doc.setFillColor(248, 250, 252);
                    doc.rect(margen, y, 792 - margen * 2, 16, 'F');
                }
                doc.setTextColor(30, 41, 59);
                x = margen + 4;
                doc.text(textoPdf((f.nombreCorto || f.nombre).slice(0, 25)), x, y + 11);
                x += 140;
                doc.text(f.rif, x, y + 11);
                x += 75;
                doc.text(f.esEspecial ? 'Especial' : 'Ordinario', x, y + 11);
                x += 60;
                doc.text(String(f.totalRetenciones), x, y + 11);
                x += 45;
                doc.text(formatoMonto(f.totalRetenidoBs), x, y + 11);
                x += 75;
                doc.text(formatoMonto(f.totalRetenidoUsd), x, y + 11);
                x += 60;
                doc.text(formatoMonto(f.islrMontoBs), x, y + 11);
                x += 70;
                doc.text(formatoMonto(f.isaeMontoBs), x, y + 11);
                x += 70;
                doc.text(f.esEspecial ? formatoMonto(f.ivaMontoBs) : '—', x, y + 11);
                x += 70;
                doc.text(String(f.declaradas), x, y + 11);
                x += 40;
                doc.text(String(f.registradas), x, y + 11);
                y += 16;
            }
            doc.setFillColor(255, 241, 222);
            doc.rect(margen, y, 792 - margen * 2, 18, 'F');
            doc.setTextColor(17, 24, 39);
            doc.setFont('helvetica', 'bold');
            x = margen + 4;
            doc.text('TOTAL CONSOLIDADO', x, y + 12);
            x += 140;
            doc.text(`${totalesConsolidados.empresasConMovimiento} activas`, x, y + 12);
            x += 75;
            x += 60;
            doc.text(String(totalesConsolidados.retenciones), x, y + 12);
            x += 45;
            doc.text(formatoMonto(totalesConsolidados.retenidoBs), x, y + 12);
            x += 75;
            doc.text(formatoMonto(totalesConsolidados.retenidoUsd), x, y + 12);
            x += 60;
            doc.text(formatoMonto(totalesConsolidados.islrBs), x, y + 12);
            x += 70;
            doc.text(formatoMonto(totalesConsolidados.isaeBs), x, y + 12);
            x += 70;
            doc.text(formatoMonto(totalesConsolidados.ivaBs), x, y + 12);
            x += 70;
            doc.text(String(totalesConsolidados.declaradas), x, y + 12);
            x += 40;
            doc.text(String(totalesConsolidados.registradas), x, y + 12);
            await previewPdf(doc, `estatus-general-empresas-${rango.desde}-al-${rango.hasta}.pdf`);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al generar el PDF.', 'error');
        }
        finally {
            setGenerando(null);
        }
    }
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.8rem' }, children: [_jsxs("div", { children: [_jsxs("h2", { style: { margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { children: "\uD83D\uDCCA Estatus General de Empresas" }), _jsx("span", { style: { fontSize: '.75rem', background: 'rgba(255, 138, 0, 0.15)', color: 'var(--primary)', padding: '2px 8px', borderRadius: 999, fontWeight: 700 }, children: "Consolidado Multi-Empresa" })] }), _jsx("p", { className: "muted", style: { margin: '.2rem 0 0', fontSize: '.84rem' }, children: "Resumen comparativo, montos retenidos y estado de cumplimiento fiscal de cada raz\u00F3n social." })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("button", { className: "btn btn-sm", onClick: exportarCsv, disabled: cargando || !filasFiltradas.length, children: "Descargar CSV" }), _jsx("button", { className: "btn btn-sm", onClick: () => void exportarExcel(), disabled: cargando || !filasFiltradas.length || !!generando, children: generando === 'excel' ? 'Generando Excel…' : 'Descargar Excel' }), _jsx("button", { className: "btn btn-sm", onClick: () => void exportarPdf(), disabled: cargando || !filasFiltradas.length || !!generando, children: generando === 'pdf' ? 'Generando PDF…' : 'Imprimir / PDF' })] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', background: 'var(--surface, #1e232b)' }, children: [_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem' }, children: [_jsx("span", { style: { fontSize: '.75rem', fontWeight: 600, color: 'var(--text-muted)' }, children: "PER\u00CDODO FISCAL" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("select", { className: "select select-sm", value: periodo, onChange: (e) => setPeriodo(e.target.value), style: { minWidth: 150 }, children: PERIODOS_ESTATUS.map((p) => (_jsx("option", { value: p.value, children: p.label }, p.value))) }), periodo === 'mes' && (_jsx("input", { className: "input input-sm", type: "month", value: eleccion.mes ?? '', onChange: (e) => setEleccion((prev) => ({ ...prev, mes: e.target.value })) })), periodo === 'anio' && (_jsx("input", { className: "input input-sm mono", placeholder: "AAAA", value: eleccion.anio ?? '', onChange: (e) => setEleccion((prev) => ({ ...prev, anio: e.target.value.slice(0, 4) })), style: { width: 70 } })), periodo === 'rango' && (_jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [_jsx("input", { className: "input input-sm", type: "date", value: eleccion.desde ?? '', onChange: (e) => setEleccion((prev) => ({ ...prev, desde: e.target.value })) }), _jsx("span", { className: "muted", style: { fontSize: '.8rem' }, children: "a" }), _jsx("input", { className: "input input-sm", type: "date", value: eleccion.hasta ?? '', onChange: (e) => setEleccion((prev) => ({ ...prev, hasta: e.target.value })) })] }))] })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem' }, children: [_jsx("span", { style: { fontSize: '.75rem', fontWeight: 600, color: 'var(--text-muted)' }, children: "R\u00C9GIMEN SENIAT" }), _jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-sm ${filtroRegimen === 'todos' ? 'btn-primary' : ''}`, onClick: () => setFiltroRegimen('todos'), children: ["Todas (", filasCalculadas.length, ")"] }), _jsxs("button", { type: "button", className: `btn btn-sm ${filtroRegimen === 'ordinarios' ? 'btn-primary' : ''}`, onClick: () => setFiltroRegimen('ordinarios'), children: ["\uD83C\uDFE2 Ordinarias (", filasCalculadas.filter((f) => !f.esEspecial).length, ")"] }), _jsxs("button", { type: "button", className: `btn btn-sm ${filtroRegimen === 'especiales' ? 'btn-primary' : ''}`, onClick: () => setFiltroRegimen('especiales'), children: ["\u2B50 Especiales (", filasCalculadas.filter((f) => f.esEspecial).length, ")"] })] })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', flex: '1 1 200px' }, children: [_jsx("span", { style: { fontSize: '.75rem', fontWeight: 600, color: 'var(--text-muted)' }, children: "BUSCAR EMPRESA" }), _jsx("input", { className: "input input-sm", placeholder: "Filtrar por nombre o RIF\u2026", value: busqueda, onChange: (e) => setBusqueda(e.target.value) })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '.75rem' }, children: [_jsxs("div", { className: "card", style: { padding: '.75rem 1rem', borderLeft: '4px solid var(--primary)' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.5px' }, children: "Total Retenido Consolidado" }), _jsxs("div", { style: { fontSize: '1.35rem', fontWeight: 700, color: 'var(--primary)', marginTop: 2 }, children: ["Bs ", formatoMonto(totalesConsolidados.retenidoBs)] }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginTop: 2 }, children: ["\u2248 $ ", formatoMonto(totalesConsolidados.retenidoUsd), " en divisas"] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem 1rem', borderLeft: '4px solid var(--success)' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.5px' }, children: "Retenciones Practicadas" }), _jsxs("div", { style: { fontSize: '1.35rem', fontWeight: 700, color: 'var(--text)', marginTop: 2 }, children: [totalesConsolidados.retenciones, _jsxs("span", { style: { fontSize: '.85rem', fontWeight: 400, marginLeft: 6, color: 'var(--text-muted)' }, children: ["en ", totalesConsolidados.empresasConMovimiento, " de ", totalesConsolidados.empresasTotal, " empresas"] })] }), _jsxs("div", { style: { fontSize: '.78rem', color: 'var(--success)', marginTop: 2 }, children: ["\uD83D\uDD12 ", totalesConsolidados.declaradas, " declaradas \u00B7 ", _jsxs("span", { style: { color: 'var(--warning)' }, children: ["\u23F3 ", totalesConsolidados.registradas, " por declarar"] })] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem 1rem', borderLeft: '4px solid #38bdf8' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.5px' }, children: "Desglose ISLR (Decreto 1.808)" }), _jsxs("div", { style: { fontSize: '1.15rem', fontWeight: 700, color: '#38bdf8', marginTop: 2 }, children: ["Bs ", formatoMonto(totalesConsolidados.islrBs)] }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginTop: 2 }, children: [totalesConsolidados.islrCount, " retenciones de ISLR"] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem 1rem', borderLeft: '4px solid #a855f7' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.5px' }, children: "Desglose ISAE Municipal" }), _jsxs("div", { style: { fontSize: '1.15rem', fontWeight: 700, color: '#a855f7', marginTop: 2 }, children: ["Bs ", formatoMonto(totalesConsolidados.isaeBs)] }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginTop: 2 }, children: [totalesConsolidados.isaeCount, " retenciones municipales"] })] }), _jsxs("div", { className: "card", style: { padding: '.75rem 1rem', borderLeft: '4px solid #f59e0b' }, children: [_jsx("div", { className: "muted", style: { fontSize: '.76rem', textTransform: 'uppercase', letterSpacing: '.5px' }, children: "Desglose IVA (Solo Especiales)" }), _jsxs("div", { style: { fontSize: '1.15rem', fontWeight: 700, color: '#f59e0b', marginTop: 2 }, children: ["Bs ", formatoMonto(totalesConsolidados.ivaBs)] }), _jsxs("div", { className: "muted", style: { fontSize: '.78rem', marginTop: 2 }, children: [totalesConsolidados.ivaCount, " retenciones de IVA"] })] })] }), _jsx("div", { className: "card", style: { padding: 0, overflow: 'hidden' }, children: cargando ? (_jsx("div", { style: { padding: '2rem', textAlign: 'center' }, className: "muted", children: "Cargando estatus de empresas y retenciones\u2026" })) : error ? (_jsx("div", { style: { padding: '1.5rem', color: 'var(--danger)' }, children: error })) : filasFiltradas.length === 0 ? (_jsx("div", { style: { padding: '2rem', textAlign: 'center' }, className: "muted", children: "No se encontraron empresas con los filtros aplicados." })) : (_jsx("div", { style: { overflowX: 'auto' }, children: _jsxs("table", { className: "table", style: { width: '100%', fontSize: '.84rem', margin: 0 }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'rgba(255, 255, 255, 0.03)' }, children: [_jsx("th", { style: { padding: '.65rem .85rem' }, children: "Empresa" }), _jsx("th", { style: { padding: '.65rem .85rem' }, children: "R\u00E9gimen Fiscal" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "N\u00B0 Retenciones" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "Total Retenido (Bs)" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "Equiv. ($)" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "ISLR (Bs)" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "ISAE (Bs)" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'right' }, children: "IVA (Bs)" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'center' }, children: "Cumplimiento" }), _jsx("th", { style: { padding: '.65rem .85rem', textAlign: 'center' }, children: "Acciones" })] }) }), _jsx("tbody", { children: filasFiltradas.map((f) => (_jsxs("tr", { style: { borderBottom: '1px solid var(--border)' }, children: [_jsxs("td", { style: { padding: '.6rem .85rem' }, children: [_jsx("div", { style: { fontWeight: 600, color: 'var(--text)' }, children: f.nombreCorto || f.nombre }), _jsx("div", { className: "muted mono", style: { fontSize: '.75rem' }, children: f.rif })] }), _jsx("td", { style: { padding: '.6rem .85rem' }, children: f.esEspecial ? (_jsx("span", { style: { background: 'rgba(234, 179, 8, 0.15)', color: '#eab308', padding: '2px 8px', borderRadius: 4, fontWeight: 600, fontSize: '.76rem' }, children: "\u2B50 Especial" })) : (_jsx("span", { style: { background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', padding: '2px 8px', borderRadius: 4, fontWeight: 600, fontSize: '.76rem' }, children: "\uD83C\uDFE2 Ordinario" })) }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'right', fontWeight: 600 }, children: f.totalRetenciones > 0 ? (_jsx("span", { style: { color: 'var(--text)' }, children: f.totalRetenciones })) : (_jsx("span", { className: "muted", children: "0" })) }), _jsxs("td", { style: { padding: '.6rem .85rem', textAlign: 'right', fontWeight: 700, color: f.totalRetenidoBs > 0 ? 'var(--primary)' : 'var(--text-muted)' }, children: ["Bs ", formatoMonto(f.totalRetenidoBs)] }), _jsxs("td", { style: { padding: '.6rem .85rem', textAlign: 'right', color: 'var(--text-muted)' }, children: ["$ ", formatoMonto(f.totalRetenidoUsd)] }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'right' }, children: f.islrCount > 0 ? (_jsxs("div", { children: [_jsxs("span", { style: { fontWeight: 600 }, children: ["Bs ", formatoMonto(f.islrMontoBs)] }), _jsxs("span", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: ["(", f.islrCount, ")"] })] })) : (_jsx("span", { className: "muted", children: "\u2014" })) }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'right' }, children: f.isaeCount > 0 ? (_jsxs("div", { children: [_jsxs("span", { style: { fontWeight: 600 }, children: ["Bs ", formatoMonto(f.isaeMontoBs)] }), _jsxs("span", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: ["(", f.isaeCount, ")"] })] })) : (_jsx("span", { className: "muted", children: "\u2014" })) }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'right' }, children: f.esEspecial ? (f.ivaCount > 0 ? (_jsxs("div", { children: [_jsxs("span", { style: { fontWeight: 600, color: '#f59e0b' }, children: ["Bs ", formatoMonto(f.ivaMontoBs)] }), _jsxs("span", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: ["(", f.ivaCount, ")"] })] })) : (_jsx("span", { className: "muted", children: "Bs 0,00" }))) : (_jsx("span", { className: "muted", style: { fontSize: '.74rem', fontStyle: 'italic' }, children: "No retiene (Ordinario)" })) }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'center' }, children: f.totalRetenciones > 0 ? (_jsxs("div", { style: { display: 'inline-flex', gap: '.3rem', alignItems: 'center' }, children: [f.declaradas > 0 && (_jsxs("span", { style: { background: 'rgba(34, 197, 94, 0.15)', color: 'var(--success)', padding: '1px 6px', borderRadius: 4, fontSize: '.72rem', fontWeight: 600 }, title: `${f.declaradas} declaradas`, children: ["\u2713 ", f.declaradas] })), f.registradas > 0 && (_jsxs("span", { style: { background: 'rgba(234, 179, 8, 0.15)', color: 'var(--warning)', padding: '1px 6px', borderRadius: 4, fontSize: '.72rem', fontWeight: 600 }, title: `${f.registradas} pendientes por declarar`, children: ["\u23F3 ", f.registradas] }))] })) : (_jsx("span", { className: "muted", style: { fontSize: '.75rem' }, children: "Al d\u00EDa" })) }), _jsx("td", { style: { padding: '.6rem .85rem', textAlign: 'center' }, children: onSeleccionarEmpresa && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.76rem', padding: '2px 8px' }, title: `Ver retenciones de ${f.nombreCorto || f.nombre}`, onClick: () => onSeleccionarEmpresa(f.empresaId), children: "Ver empresa \u2192" })) })] }, f.empresaId))) }), _jsx("tfoot", { children: _jsxs("tr", { style: { background: 'rgba(255, 138, 0, 0.08)', fontWeight: 700, borderTop: '2px solid var(--border)' }, children: [_jsx("td", { style: { padding: '.75rem .85rem' }, children: "TOTAL CONSOLIDADO" }), _jsxs("td", { style: { padding: '.75rem .85rem', color: 'var(--text-muted)' }, children: [totalesConsolidados.empresasConMovimiento, " activas de ", totalesConsolidados.empresasTotal] }), _jsx("td", { style: { padding: '.75rem .85rem', textAlign: 'right' }, children: totalesConsolidados.retenciones }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'right', color: 'var(--primary)' }, children: ["Bs ", formatoMonto(totalesConsolidados.retenidoBs)] }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'right', color: 'var(--text-muted)' }, children: ["$ ", formatoMonto(totalesConsolidados.retenidoUsd)] }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'right' }, children: ["Bs ", formatoMonto(totalesConsolidados.islrBs)] }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'right' }, children: ["Bs ", formatoMonto(totalesConsolidados.isaeBs)] }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'right', color: '#f59e0b' }, children: ["Bs ", formatoMonto(totalesConsolidados.ivaBs)] }), _jsxs("td", { style: { padding: '.75rem .85rem', textAlign: 'center' }, children: [_jsxs("span", { style: { color: 'var(--success)', marginRight: 4 }, children: ["\u2713 ", totalesConsolidados.declaradas] }), _jsxs("span", { style: { color: 'var(--warning)' }, children: ["\u23F3 ", totalesConsolidados.registradas] })] }), _jsx("td", { style: { padding: '.75rem .85rem' } })] }) })] }) })) })] }));
}
