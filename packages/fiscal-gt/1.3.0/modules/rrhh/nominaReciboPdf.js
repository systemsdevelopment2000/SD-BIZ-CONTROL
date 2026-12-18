import { loadLogoPdfEmpresa, anchoLogoPdf, dibujarLogoPdf } from '#fiscal-producto';
import { identidadEmpresa } from '#fiscal-producto';
import { date as fmtDate } from './../../shared/lib/format.js';
import { previewPdf } from '#fiscal-producto';
function usd(n) {
    return '$ ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function bsStr(n) {
    return 'Bs ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function reales(n) {
    return 'R$ ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function tasaRealTexto(t) {
    return Number(t).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}
export function fechaReciboSlash(iso) {
    if (!iso)
        return '';
    const s = String(iso).trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m)
        return `${m[3]}/${m[2]}/${m[1]}`;
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(s))
        return s;
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
        const f = new Intl.DateTimeFormat('es-VE', {
            timeZone: 'America/Caracas', day: '2-digit', month: '2-digit', year: 'numeric',
        });
        const p = {};
        for (const parte of f.formatToParts(d))
            p[parte.type] = parte.value;
        if (p.day && p.month && p.year)
            return `${p.day}/${p.month}/${p.year}`;
    }
    return s;
}
export function periodoReciboTexto(desde, hasta) {
    const fDesde = fechaReciboSlash(desde);
    if (!fDesde)
        return '—';
    const fHasta = fechaReciboSlash(hasta);
    return fHasta && fHasta !== fDesde ? `${fDesde} al ${fHasta}` : fDesde;
}
export const TIPOS_RECIBO = ['sueldo', 'bono'];
export function obtenerAnioPeriodo(meta) {
    const matchCod = meta.periodo.codigo?.match(/\b(20\d\d)\b/);
    if (matchCod)
        return matchCod[1];
    if (meta.periodo.periodo_desde) {
        const matchFecha = String(meta.periodo.periodo_desde).trim().match(/\b(20\d\d)\b/);
        if (matchFecha)
            return matchFecha[1];
    }
    return String(new Date().getFullYear());
}
export function correlativoBono(idx, meta) {
    const anio = obtenerAnioPeriodo(meta);
    const num = String(idx + 1).padStart(3, '0');
    return `BNS-${anio}-${num}`;
}
const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
function fmtMontoMoneda(n, simb) {
    const num = Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (simb === '$')
        return '$ ' + num;
    if (simb === 'Bs')
        return 'Bs ' + num;
    if (simb === 'USDT')
        return num + ' USDT';
    if (simb === '€')
        return '€ ' + num;
    return simb + ' ' + num;
}
export function montosRecibo(r, tasaPeriodo, monedaOverride, tasaBrlPeriodo) {
    const tasa = Number(r.tasa_bs) || Number(r.tasa_pago) || Number(tasaPeriodo) || 0;
    const enUsd = (bs) => (tasa > 0 ? r2(bs / tasa) : 0);
    const diasT = Number(r.dias_trabajados) || 0;
    const diasD = Number(r.dias_descanso) || 0;
    const sueldoBs = r2(Number(r.sueldo_quincena_bs) || 0);
    const diarioBs = diasT + diasD > 0 ? sueldoBs / (diasT + diasD) : 0;
    const trabajadosBs = diasT + diasD > 0 ? r2(diarioBs * diasT) : sueldoBs;
    const descansoBs = r2(sueldoBs - trabajadosBs);
    const netoBs = r2(trabajadosBs + descansoBs);
    const bonoUsd = r2(Number(r.bono_quincena_usd) || 0);
    const asignacionesUsd = r2(Number(r.asignaciones) || 0);
    const prestamosUsd = r2(Number(r.deduc_prestamos) || 0);
    const anticiposUsd = r2(Number(r.deduc_anticipos) || 0);
    const bonoBrutoUsd = r2(bonoUsd + asignacionesUsd);
    const bonoNetoUsd = r2(Math.max(0, bonoBrutoUsd - prestamosUsd - anticiposUsd));
    const netoBsEnUsd = enUsd(netoBs);
    const rawMoneda = (monedaOverride || r.moneda_pago || 'USD').trim() || 'USD';
    const esOtraMoneda = rawMoneda.toUpperCase() !== 'USD';
    let moneda = 'USD';
    let simbolo = '$';
    let bonoMonto = bonoUsd;
    let asignacionesMonto = asignacionesUsd;
    let prestamosMonto = prestamosUsd;
    let anticiposMonto = anticiposUsd;
    let bonoBrutoMonto = bonoBrutoUsd;
    let bonoNetoMonto = bonoNetoUsd;
    const equivalenteUsd = bonoNetoUsd;
    if (rawMoneda.toUpperCase() === 'BS') {
        moneda = 'Bs';
        simbolo = 'Bs';
        if (tasa > 0) {
            bonoMonto = r2(bonoUsd * tasa);
            asignacionesMonto = r2(asignacionesUsd * tasa);
            prestamosMonto = r2(prestamosUsd * tasa);
            anticiposMonto = r2(anticiposUsd * tasa);
            bonoBrutoMonto = r2(bonoMonto + asignacionesMonto);
            bonoNetoMonto = r2(Math.max(0, bonoBrutoMonto - prestamosMonto - anticiposMonto));
        }
    }
    else if (rawMoneda.toUpperCase() === 'USDT') {
        moneda = 'USDT';
        simbolo = 'USDT';
    }
    else if (rawMoneda.toUpperCase() === 'EUR') {
        moneda = 'EUR';
        simbolo = '€';
    }
    const tasaBrl = Number(tasaBrlPeriodo) > 0 ? Number(tasaBrlPeriodo) : 0;
    const esReal = tasaBrl > 0 && !esOtraMoneda;
    const aBrl = (usdMonto) => (esReal ? r2(usdMonto * tasaBrl) : 0);
    const bonoBrl = aBrl(bonoUsd);
    const asignacionesBrl = aBrl(asignacionesUsd);
    const prestamosBrl = aBrl(prestamosUsd);
    const anticiposBrl = aBrl(anticiposUsd);
    const bonoBrutoBrl = r2(bonoBrl + asignacionesBrl);
    const bonoNetoBrl = esReal ? r2(Math.max(0, bonoBrutoBrl - prestamosBrl - anticiposBrl)) : 0;
    return {
        tasa, diasT, diasD, sueldoBs, diarioBs: r2(diarioBs), trabajadosBs, descansoBs, netoBs, netoBsEnUsd,
        bonoUsd, asignacionesUsd, prestamosUsd, anticiposUsd, bonoBrutoUsd, bonoNetoUsd,
        totalUsd: r2(netoBsEnUsd + bonoNetoUsd),
        moneda,
        simbolo,
        esOtraMoneda,
        bonoMonto,
        asignacionesMonto,
        prestamosMonto,
        anticiposMonto,
        bonoBrutoMonto,
        bonoNetoMonto,
        equivalenteUsd,
        tasaBrl, esReal, bonoBrl, asignacionesBrl, prestamosBrl, anticiposBrl, bonoBrutoBrl, bonoNetoBrl,
    };
}
export async function construir(renglones, meta) {
    const [logoDataUrl, { jsPDF }, { default: autoTable }] = await Promise.all([
        loadLogoPdfEmpresa(meta.periodo.empresa).catch(() => null),
        import('jspdf'),
        import('jspdf-autotable').then(m=>({default:m.default?.default??m.default})),
    ]);
    const emp = identidadEmpresa(meta.periodo.empresa);
    const tipos = (meta.tipos?.length ? TIPOS_RECIBO.filter((t) => meta.tipos?.includes(t)) : TIPOS_RECIBO);
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const PAGE_W = doc.internal.pageSize.getWidth();
    const PAGE_H = doc.internal.pageSize.getHeight();
    const MARGIN = 56.69;
    let primera = true;
    for (const [idx, r] of renglones.entries()) {
        for (const tipo of tipos) {
            const prueba = new jsPDF({ unit: 'pt', format: 'letter' });
            const compacto = dibujar(prueba, r, tipo, idx, false);
            if (!primera)
                doc.addPage();
            primera = false;
            dibujar(doc, r, tipo, idx, compacto);
        }
    }
    function dibujar(doc, r, tipo, idx, compacto) {
        const pagina = doc.getNumberOfPages();
        const MT = compacto ? 34 : MARGIN;
        const MB = compacto ? 34 : MARGIN;
        const pad = (n) => (compacto ? Math.max(1.2, n * 0.55) : n);
        const fs = (n) => (compacto ? n - 1 : n);
        const gap = (n) => (compacto ? Math.round(n * 0.5) : n);
        const esBono = tipo === 'bono';
        const m = montosRecibo(r, meta.periodo.tasa_bcv, meta.moneda, meta.periodo.tasa_brl);
        let y = MT;
        const LOGO = compacto ? 42 : 56;
        if (logoDataUrl) {
            dibujarLogoPdf(doc, logoDataUrl, MARGIN, y, LOGO);
        }
        const tx = logoDataUrl ? MARGIN + anchoLogoPdf(LOGO) + 14 : MARGIN;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.text(emp.nombre, tx, y + 16);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`RIF ${emp.rif}  ·  ${esBono ? 'Beneficio Social de Carácter No Remunerativo' : 'Recibo de Pago de Nómina'}`, tx, y + 32);
        doc.setFontSize(7.5);
        doc.setTextColor(110);
        const domicilio = doc.splitTextToSize(`Domicilio fiscal: ${emp.domicilio}`, PAGE_W - MARGIN - tx - 130);
        const LINEA_DOM = 9;
        doc.text(domicilio, tx, y + 44, { lineHeightFactor: LINEA_DOM / 7.5 });
        const finDomicilio = 44 + (domicilio.length - 1) * LINEA_DOM + 3;
        doc.setTextColor(0);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        const codDoc = esBono ? correlativoBono(idx, meta) : (meta.periodo.codigo ?? '');
        doc.text(codDoc, PAGE_W - MARGIN, y + 16, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`Emitido: ${fmtDate(new Date().toISOString())}`, PAGE_W - MARGIN, y + 32, { align: 'right' });
        if (tipos.length > 1) {
            doc.setFontSize(8);
            doc.setTextColor(110);
            doc.text(`Recibo ${esBono ? 2 : 1} de 2`, PAGE_W - MARGIN, y + 44, { align: 'right' });
            doc.setTextColor(0);
        }
        y += Math.max(LOGO, finDomicilio) + (compacto ? 4 : 8);
        doc.setDrawColor(255, 138, 0);
        doc.setLineWidth(1.5);
        doc.line(MARGIN, y, PAGE_W - MARGIN, y);
        y += compacto ? 13 : 18;
        doc.setFont('helvetica', 'bold');
        const titulo = esBono
            ? 'RECIBO DE PAGO BENEFICIO SOCIAL DE CARACTER NO REMUNERATIVO'
            : 'RECIBO DE PAGO DE NOMINA';
        let fontSizeTitulo = esBono ? fs(11.5) : fs(13);
        doc.setFontSize(fontSizeTitulo);
        while (doc.getTextWidth(titulo) > PAGE_W - MARGIN * 2 && fontSizeTitulo > 8) {
            fontSizeTitulo -= 0.5;
            doc.setFontSize(fontSizeTitulo);
        }
        doc.text(titulo, MARGIN, y);
        y += compacto ? 9 : 18;
        const cedula = meta.cedulas?.[r.personal_id ?? ''] || '';
        const periodoStr = periodoReciboTexto(meta.periodo.periodo_desde, meta.periodo.periodo_hasta);
        const bodyDatos = esBono
            ? [
                ['Beneficiario', r.nombre, 'Cédula', cedula || '—'],
                ['Cargo', r.cargo || '—', 'Departamento', r.departamento || '—'],
                ['Período', { content: periodoStr, colSpan: 3 }],
                ...(m.esReal
                    ? [[
                            'Forma de pago',
                            'Divisas ($) y Real brasileño (R$)',
                            'Tasa de cambio',
                            `1 $ = R$ ${tasaRealTexto(m.tasaBrl)}${meta.periodo.tasa_brl_fecha ? ` (${fmtDate(meta.periodo.tasa_brl_fecha)})` : ''}`,
                        ]]
                    : m.esOtraMoneda
                        ? [[
                                'Forma de pago',
                                {
                                    content: m.moneda === 'Bs'
                                        ? `Bolívares (Bs)${m.tasa > 0 ? ` · Tasa: ${m.tasa.toLocaleString('es-VE', { minimumFractionDigits: 2 })}` : ''}`
                                        : m.moneda === 'USDT'
                                            ? 'Criptoactivo (USDT)'
                                            : 'Euros (€)',
                                    colSpan: 3,
                                },
                            ]]
                        : []),
            ]
            : [
                ['Trabajador', r.nombre, 'Cédula', cedula || '—'],
                ['Cargo', r.cargo || '—', 'Departamento', r.departamento || '—'],
                ['Período', periodoStr, 'Días', `${m.diasT} trabajados + ${m.diasD} de descanso`],
                ['Salario Quincenal', bsStr(m.sueldoBs), 'Salario Diario', bsStr(m.diarioBs)],
            ];
        autoTable(doc, {
            startY: y,
            body: bodyDatos,
            margin: { left: MARGIN, right: MARGIN, top: MT, bottom: MB },
            theme: 'grid',
            styles: { fontSize: fs(9), cellPadding: pad(3.5) },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 90 }, 2: { fontStyle: 'bold', cellWidth: 90 } },
        });
        y = (doc.lastAutoTable?.finalY ?? y) + gap(10);
        const der = (texto) => ({ content: texto, styles: { halign: 'right' } });
        let conformidad;
        if (!esBono) {
            const linea = (item, concepto, bs, columna) => [String(item), concepto, columna === 'devengado' ? bsStr(bs) : '', columna === 'deduccion' ? bsStr(bs) : ''];
            const footSueldo = [
                ['', 'TOTALES', der(bsStr(m.netoBs)), der(bsStr(0))],
                ['', 'NETO A RECIBIR EN BOLÍVARES', der(bsStr(m.netoBs)), ''],
            ];
            if (m.esOtraMoneda && m.moneda !== 'Bs' && m.tasa > 0) {
                footSueldo.push(['', 'CONVERSIÓN EN $ AL CAMBIO', der(usd(m.netoBsEnUsd)), '']);
            }
            autoTable(doc, {
                startY: y,
                head: [['#', 'CONCEPTO', 'DEVENGADO Bs', 'DEDUCCIÓN Bs']],
                body: [
                    linea(1, `Días trabajados (${m.diasT})`, m.trabajadosBs, 'devengado'),
                    linea(2, `Días de descanso (${m.diasD})`, m.descansoBs, 'devengado'),
                    linea(3, 'Viáticos', 0, 'devengado'),
                    linea(4, 'Seguro Social Obligatorio', 0, 'deduccion'),
                    linea(5, 'Rég. Prestacional de Empleo', 0, 'deduccion'),
                    linea(6, 'Rég. Prest. de Vivienda y Hábitat', 0, 'deduccion'),
                    linea(7, 'Sindicato', 0, 'deduccion'),
                    linea(8, 'Otros', 0, 'deduccion'),
                ],
                foot: footSueldo,
                margin: { left: MARGIN, right: MARGIN, top: MT, bottom: MB },
                theme: 'grid',
                styles: { fontSize: fs(8.5), cellPadding: pad(2.5) },
                headStyles: { fillColor: [255, 138, 0], textColor: 255, fontStyle: 'bold', halign: 'center' },
                footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
                columnStyles: {
                    0: { cellWidth: 18, halign: 'center' },
                    2: { halign: 'right', cellWidth: 110 },
                    3: { halign: 'right', cellWidth: 110 },
                },
                didParseCell: (data) => {
                    if (data.section === 'foot' && data.column.index >= 2) {
                        data.cell.styles.halign = 'right';
                    }
                },
            });
            y = (doc.lastAutoTable?.finalY ?? y) + gap(8);
            const periodoTexto = periodoStr !== '—' ? `al período del ${periodoStr}` : 'al período indicado';
            conformidad = `Certifico haber recibido la cantidad de ${bsStr(m.netoBs)}, conforme a la totalidad de mi salario ${periodoTexto}. Y firmo en señal de conformidad.`;
        }
        else {
            const simb = m.simbolo;
            const real = m.esReal;
            const colHeaderMonto = m.moneda === 'USD' ? 'MONTO ASIGNADO (USD)' : `MONTO ASIGNADO (${m.moneda})`;
            const footBono = real
                ? [
                    ['', 'TOTAL BENEFICIOS SOCIALES NO REMUNERATIVO DEL PERIODO', der(fmtMontoMoneda(m.bonoBrutoMonto, simb)), der(reales(m.bonoBrutoBrl))],
                ]
                : [
                    ['', 'TOTAL BENEFICIOS SOCIALES NO REMUNERATIVO DEL PERIODO', der(fmtMontoMoneda(m.bonoBrutoMonto, simb))],
                ];
            if (m.esOtraMoneda) {
                footBono.push(['', 'CONVERSIÓN EN $ AL CAMBIO', der(usd(m.bonoBrutoUsd))]);
            }
            if (real) {
                const fechaTasa = meta.periodo.tasa_brl_fecha ? ` (${fmtDate(meta.periodo.tasa_brl_fecha)})` : '';
                footBono.push(['', 'TASA DE CAMBIO', { content: `1 $ = R$ ${tasaRealTexto(m.tasaBrl)}${fechaTasa}`, colSpan: 2, styles: { halign: 'right' } }]);
            }
            autoTable(doc, {
                startY: y,
                head: [real
                        ? ['#', 'CONCEPTO', colHeaderMonto, 'MONTO ASIGNADO (R$)']
                        : ['#', 'CONCEPTO', colHeaderMonto]],
                body: [
                    real
                        ? ['1', 'Subsidio Asistencial de Alimentación y Sustento Familiar', fmtMontoMoneda(m.bonoBrutoMonto, simb), reales(m.bonoBrutoBrl)]
                        : ['1', 'Subsidio Asistencial de Alimentación y Sustento Familiar', fmtMontoMoneda(m.bonoBrutoMonto, simb)],
                ],
                foot: footBono,
                margin: { left: MARGIN, right: MARGIN, top: MT, bottom: MB },
                theme: 'grid',
                styles: { fontSize: fs(real ? 8 : 8.5), cellPadding: pad(3) },
                headStyles: { fillColor: [60, 60, 60], textColor: 255, fontStyle: 'bold', halign: 'center' },
                footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
                columnStyles: real
                    ? {
                        0: { cellWidth: 18, halign: 'center' },
                        2: { halign: 'right', cellWidth: 110 },
                        3: { halign: 'right', cellWidth: 110 },
                    }
                    : {
                        0: { cellWidth: 18, halign: 'center' },
                        2: { halign: 'right', cellWidth: 140 },
                    },
                didParseCell: (data) => {
                    if (data.section === 'foot' && data.column.index >= 2) {
                        data.cell.styles.halign = 'right';
                    }
                },
            });
            y = (doc.lastAutoTable?.finalY ?? y) + gap(6);
            if (m.esOtraMoneda) {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(fs(8));
                doc.setTextColor(30, 41, 59);
                const notaCambio = `Conversión en $ al cambio: Monto equivalente = ${usd(m.bonoBrutoUsd)}${m.moneda === 'Bs' && m.tasa > 0 ? ` · Tasa de cambio BCV: ${m.tasa.toLocaleString('es-VE', { minimumFractionDigits: 2 })} Bs/$` : ''}`;
                doc.text(notaCambio, MARGIN, y + 4);
                doc.setTextColor(0);
                y += 10;
            }
            const baseLegal = 'El beneficiario arriba identificado declara haber recibido de la entidad de trabajo, a su entera satisfacción, el monto neto indicado, por concepto exclusivo de BENEFICIO SOCIAL DE CARACTER NO REMUNERATIVO, otorgado de manera asistencial y liberal para coadyuvar a su bienestar socioeconómico y familiar. De conformidad con el artículo 105 de la LOTTT, ambas partes reconocen expresamente que esta asignación NO REVISTE CARACTER SALARIAL, no constituye contraprestación directa por el servicio prestado ni forma parte del salario normal o integral, por lo cual no genera incidencia alguna en el cálculo de prestaciones sociales, utilidades, vacaciones, bono vacacional, horas extras ni cotizaciones parafiscales.';
            conformidad = m.esReal
                ? `${baseLegal} Equivalente a ${reales(m.bonoBrutoBrl)} en Real brasileño, a la tasa de cambio de 1 $ = R$ ${tasaRealTexto(m.tasaBrl)}.`
                : baseLegal;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fs(8.5));
        const anchoTexto = PAGE_W - MARGIN * 2;
        const lineas = doc.splitTextToSize(conformidad, anchoTexto);
        doc.text(lineas, MARGIN, y + 10, { align: 'justify', maxWidth: anchoTexto });
        y += 10 + lineas.length * (compacto ? 9.5 : 11);
        if (esBono && r.seriales_billetes && r.seriales_billetes.length) {
            doc.setFontSize(8);
            const seriales = doc.splitTextToSize(`Seriales de billetes: ${r.seriales_billetes.join(', ')}`, PAGE_W - MARGIN * 2);
            doc.text(seriales, MARGIN, y + 8);
            y += 8 + seriales.length * 10;
        }
        const HUECO_FIRMA_MIN = 46;
        const BAJO_LA_RAYA = 24;
        const PISO = PAGE_H - MB - (compacto ? 4 : 20);
        const recibiY = y + 12;
        let fy = PISO - BAJO_LA_RAYA;
        if (doc.getNumberOfPages() > pagina || fy - recibiY < HUECO_FIRMA_MIN) {
            if (!compacto)
                return true;
            fy = Math.max(fy, recibiY + 30);
        }
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(90);
        doc.text(esBono ? 'Recibí conforme el beneficio social aquí detallado.' : 'Recibí conforme el pago aquí detallado.', MARGIN, recibiY);
        doc.setTextColor(0);
        const colW = (PAGE_W - MARGIN * 2 - 40) / 2;
        const cx = PAGE_W / 2;
        doc.setDrawColor(120);
        doc.setLineWidth(0.7);
        doc.line(cx - colW / 2, fy, cx + colW / 2, fy);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(esBono ? 'Firma del beneficiario' : 'Firma de la persona', cx, fy + 13, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(90);
        doc.text(`${r.nombre}${cedula ? ' · C.I. ' + cedula : ''}`, cx, fy + BAJO_LA_RAYA, { align: 'center' });
        doc.setTextColor(0);
        return doc.getNumberOfPages() > pagina;
    }
    return doc;
}
function nombreArchivo(renglones, meta) {
    const base = renglones.length === 1
        ? `recibos-${renglones[0].nombre}`
        : `recibos-${meta.periodo.codigo ?? 'nomina'}`;
    const sufijo = meta.tipos?.length === 1 ? (meta.tipos[0] === 'bono' ? '-beneficio-social' : '-sueldo-bs') : '';
    return (base + sufijo).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '.pdf';
}
export async function descargarNominaReciboPdf(renglones, meta) {
    if (!renglones.length)
        throw new Error('No hay renglones para el comprobante.');
    const doc = await construir(renglones, meta);
    previewPdf(doc, nombreArchivo(renglones, meta));
}
