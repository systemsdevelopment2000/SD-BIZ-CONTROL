import { previewPdf } from '#fiscal-producto';
import { pdfSafe } from './../../shared/lib/pdfSafe.js';
import { EMPRESA_CONTACTO, EMPRESA_RIF } from '#fiscal-producto';
import { anchoLogoPdf, dibujarLogoPdf } from '#fiscal-producto';
export const RENGLONES_HOJA = {
    ordenDia: 7, participantes: 20, acuerdos: 6, avances: 4, observaciones: 7,
    proximosPuntos: 7, otrosAsuntos: 7,
};
export const RENGLONES_EXTRA = 2;
export function filasConRenglones(filas, minimo, vacia) {
    const faltan = Math.max(0, minimo - filas.length);
    return [...filas, ...Array.from({ length: faltan }, vacia)];
}
export function minimoFilas(seccion, cargadas) {
    return Math.max(RENGLONES_HOJA[seccion], cargadas + RENGLONES_EXTRA);
}
const ALTO_RAYA = 18;
const dia = (f) => {
    const d = String(f ?? '').slice(0, 10);
    return d.length === 10 ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '';
};
const pct = (n) => (n === null || n === undefined ? '' : `${n}%`);
const INTERLINEADO = 12;
function campo(doc, x, y, ancho, etiqueta, valor = '') {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(105, 105, 105);
    doc.text(pdfSafe(etiqueta).toUpperCase(), x, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lineas = valor ? doc.splitTextToSize(pdfSafe(valor), ancho - 4) : [];
    const yRaya = y + 18 + Math.max(0, lineas.length - 1) * INTERLINEADO;
    if (lineas.length) {
        doc.setTextColor(20, 20, 20);
        doc.text(lineas, x + 2, y + 14, { lineHeightFactor: INTERLINEADO / 10 / 1.15 });
    }
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.6);
    doc.line(x, yRaya, x + ancho, yRaya);
    doc.setTextColor(20, 20, 20);
    return yRaya - y + 12;
}
function seccion(doc, x, y, texto) {
    doc.setFillColor(255, 138, 0);
    doc.rect(x, y - 10, 3, 13, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(20, 20, 20);
    doc.text(pdfSafe(texto).toUpperCase(), x + 9, y);
    return y + 14;
}
export async function generarMinutaPdf(m, opciones) {
    const doc = await construirMinutaPdf(m, opciones);
    previewPdf(doc, m ? `${m.numero}.pdf` : 'minuta-en-blanco.pdf');
}
export async function construirMinutaPdf(m, opciones) {
    const [{ jsPDF }, { default: autoTable }, { loadLogoPdfDataUrl }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable').then(m=>({default:m.default?.default??m.default})),
        import('#fiscal-producto'),
    ]);
    const logo = await loadLogoPdfDataUrl().catch(() => null);
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const MARGIN = 56.69;
    const ANCHO = W - MARGIN * 2;
    let y = MARGIN;
    const asegurar = (alto) => {
        if (y + alto > H - MARGIN) {
            doc.addPage();
            y = MARGIN;
        }
    };
    if (logo) {
        dibujarLogoPdf(doc, logo, MARGIN, y, 38);
    }
    const tx = logo ? MARGIN + anchoLogoPdf(38) + 12 : MARGIN;
    doc.setTextColor(20, 20, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(pdfSafe('SD-BIZ'), tx, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 90, 90);
    doc.text(pdfSafe(`RIF: ${EMPRESA_RIF}`), tx, y + 25);
    doc.text(pdfSafe(EMPRESA_CONTACTO), tx, y + 36);
    y += 46;
    doc.setDrawColor(255, 138, 0);
    doc.setLineWidth(1.5);
    doc.line(MARGIN, y, W - MARGIN, y);
    y += 20;
    doc.setTextColor(255, 138, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(pdfSafe('MINUTA DE REUNIÓN'), W / 2, y, { align: 'center' });
    y += 14;
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(pdfSafe(m ? `${m.numero}  ·  ${m.estado === 'finalizada' ? 'FINALIZADA' : 'BORRADOR'}` : 'N.º ________________'), W / 2, y, { align: 'center' });
    doc.setTextColor(20, 20, 20);
    y += 18;
    const MITAD = (ANCHO - 18) / 2;
    const lugarFecha = m ? [m.lugar?.trim(), dia(m.fecha)].filter(Boolean).join(', ') : '';
    const altoLugar = campo(doc, MARGIN, y, MITAD, 'Lugar y fecha', lugarFecha);
    const altoHora = campo(doc, MARGIN + MITAD + 18, y, MITAD, 'Hora de inicio', m?.hora_inicio?.slice(0, 5) ?? '');
    y += Math.max(altoLugar, altoHora) + 6;
    y += campo(doc, MARGIN, y, ANCHO, 'Objetivo', m?.objetivo?.trim() ?? '') + 10;
    const tabla = (head, body, columnStyles = {}, estilos = {}, estilosHead = {}) => {
        autoTable(doc, {
            startY: y,
            head: [head.map((h) => pdfSafe(h))],
            body,
            theme: 'grid',
            showHead: 'everyPage',
            styles: { fontSize: 9, cellPadding: 5, minCellHeight: 18, overflow: 'linebreak', ...estilos },
            headStyles: { fillColor: [255, 138, 0], textColor: [255, 255, 255], fontStyle: 'bold', ...estilosHead },
            columnStyles,
            margin: MARGIN,
        });
        y = (doc.lastAutoTable?.finalY ?? y) + 8;
    };
    const listaNumerada = (titulo, items, seccion) => {
        const filas = filasConRenglones(items, minimoFilas(seccion, items.length), () => '');
        tabla(['#', titulo], filas.map((t, i) => [String(i + 1), pdfSafe(t)]), { 0: { cellWidth: 28, halign: 'center' } }, { cellPadding: 4 });
    };
    listaNumerada('ORDEN DEL DÍA', m?.orden_dia ?? [], 'ordenDia');
    doc.addPage();
    y = MARGIN;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(pdfSafe(`MINUTA DE REUNIÓN  ·  ${m ? m.numero : 'N.º ________________'}`), MARGIN, y);
    doc.setTextColor(20, 20, 20);
    y += 12;
    tabla(['PARTICIPANTES', 'CARGO', 'FIRMA'], filasConRenglones(m?.participantes ?? [], minimoFilas('participantes', m?.participantes.length ?? 0), () => ({ personal_id: null, nombre: '', cargo: '' })).map((p) => [pdfSafe(p.nombre), pdfSafe(p.cargo), '']), { 1: { cellWidth: 130 }, 2: { cellWidth: 120 } }, { minCellHeight: 24 });
    doc.addPage();
    y = MARGIN;
    tabla(['RESPONSABLE', 'ACTIVIDAD', 'FECHA COMPROMISO'], filasConRenglones(m?.acuerdos ?? [], minimoFilas('acuerdos', m?.acuerdos.length ?? 0), () => ({ responsable: '', actividad: '', fecha_compromiso: null })).map((a) => [pdfSafe(a.responsable), pdfSafe(a.actividad), dia(a.fecha_compromiso)]), { 0: { cellWidth: 120 }, 2: { cellWidth: 90 } }, { cellPadding: 4 });
    y += 8;
    asegurar(40);
    y = seccion(doc, MARGIN, y, 'Otros asuntos');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lineasOtros = m?.otros_asuntos?.trim()
        ? doc.splitTextToSize(pdfSafe(m.otros_asuntos), ANCHO - 4)
        : [];
    const rayas = filasConRenglones(lineasOtros, minimoFilas('otrosAsuntos', lineasOtros.length), () => '');
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.6);
    for (const linea of rayas) {
        asegurar(ALTO_RAYA);
        y += ALTO_RAYA;
        if (linea) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(20, 20, 20);
            doc.text(linea, MARGIN + 2, y - 4);
        }
        doc.setDrawColor(150, 150, 150);
        doc.setLineWidth(0.6);
        doc.line(MARGIN, y, MARGIN + ANCHO, y);
    }
    y += 16;
    asegurar(44);
    y += campo(doc, MARGIN, y, MITAD, 'Fecha de la próxima reunión', dia(m?.proxima_fecha)) + 10;
    listaNumerada('PUNTOS A TRATAR EN LA PRÓXIMA REUNIÓN', m?.proximos_puntos ?? [], 'proximosPuntos');
    tabla(['ACTIVIDAD', 'RESPONSABLE', 'FECHA PROGRAMADA', 'REV. FECHA', 'REV. %', 'REVISIÓN FINAL', '% AVANCE'], filasConRenglones(m?.avances ?? [], minimoFilas('avances', m?.avances.length ?? 0), () => ({
        actividad: '', responsable: '', fecha_programada: null, revision_fecha: null,
        pct_inicial: null, revision_final: '', pct_avance: null,
    })).map((a) => [
        pdfSafe(a.actividad), pdfSafe(a.responsable), dia(a.fecha_programada), dia(a.revision_fecha),
        pct(a.pct_inicial), pdfSafe(a.revision_final), pct(a.pct_avance),
    ]), {
        0: { cellWidth: 184 }, 1: { cellWidth: 68 }, 2: { cellWidth: 68 }, 3: { cellWidth: 48 },
        4: { cellWidth: 34 }, 5: { cellWidth: 88 }, 6: { cellWidth: 42 },
    }, { fontSize: 8, cellPadding: 3 }, { fontSize: 8 });
    const obs = m?.observaciones?.trim() ? [pdfSafe(m.observaciones)] : [];
    tabla(['OBSERVACIONES'], filasConRenglones(obs, minimoFilas('observaciones', obs.length), () => '').map((t) => [t]), {}, { cellPadding: 4 });
    const adjuntos = opciones?.adjuntos ?? [];
    const pdfsAdjuntos = [];
    for (const a of adjuntos) {
        const mime = /^data:([^;,]+)/.exec(a.dataUrl ?? '')?.[1]?.toLowerCase() ?? '';
        if (a.dataUrl && (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/jpg')) {
            doc.addPage();
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(20, 20, 20);
            doc.text(pdfSafe(`ANEXO: ${a.nombre}`), MARGIN, MARGIN);
            try {
                const props = doc.getImageProperties(a.dataUrl);
                const maxW = W - MARGIN * 2;
                const maxH = H - MARGIN * 2 - 20;
                const k = Math.min(maxW / props.width, maxH / props.height, 1);
                doc.addImage(a.dataUrl, mime === 'image/png' ? 'PNG' : 'JPEG', MARGIN, MARGIN + 14, props.width * k, props.height * k);
            }
            catch {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.text(pdfSafe('No se pudo incluir la imagen.'), MARGIN, MARGIN + 18);
            }
        }
        else {
            pdfsAdjuntos.push(a.nombre);
        }
    }
    if (pdfsAdjuntos.length) {
        doc.addPage();
        y = MARGIN;
        tabla(['ARCHIVOS ADJUNTOS (NO INCLUIDOS EN ESTE DOCUMENTO)'], pdfsAdjuntos.map((n) => [pdfSafe(n)]));
    }
    return doc;
}
