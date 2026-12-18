import { previewPdf } from '#fiscal-producto';
import { formatDuracion } from './salidasTemporales.repository.js';
import { anchoLogoPdf, dibujarLogoPdf } from '#fiscal-producto';
const invLabel = (a) => (a && a.trim().toLowerCase() === 'general' ? 'Inventario General' : (a || '—'));
export async function descargarSalidaTemporalPdf(s, resolverNombre, logoSD) {
    const [{ jsPDF }, { default: autoTable }, fmt, { loadLogoPdfDataUrl, loadFirmaDataUrl, loadFirma2DataUrl }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable').then(m=>({default:m.default?.default??m.default})),
        import('./../../shared/lib/format.js'),
        import('#fiscal-producto'),
    ]);
    const logo = logoSD;
    const nombre = (email) => {
        if (!email)
            return '';
        const r = resolverNombre?.(email);
        return r && r !== email ? r : email;
    };
    const estadoTxt = s.estado === 'finalizada' ? 'Finalizada'
        : s.estado === 'en_transito' ? 'En tránsito' : 'Pendiente';
    const aprobada = !!(s.aprobada_en || s.firma);
    const firmaCargadaDe = async () => null;
    const firmaPropia = (aprobada && s.aprobada_por) ? await firmaCargadaDe(s.aprobada_por).catch(() => null) : null;
    const autorizo = s.aprobada_por ? nombre(s.aprobada_por) : firmaPropia ? (s.aprobada_por_nombre || nombre(s.aprobada_por))
        : s.firma === 'leydis' ? 'Administración'
            : s.firma === 'gerente' ? 'Gerencia'
                : '— (pendiente) —';
    const firma2 = firmaPropia ?? ((aprobada && s.firma === 'leydis') ? await loadFirma2DataUrl().catch(() => null) : null);
    const firmaGerente = (!firmaPropia && aprobada && s.firma === 'gerente') ? await loadFirmaDataUrl().catch(() => null) : null;
    const creoResuelto = nombre(s.actor);
    const creo = s.solicitante || (creoResuelto && creoResuelto !== s.actor ? creoResuelto : (s.actor_name || s.actor)) || '—';
    const items = s.items ?? [];
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const PAGE_W = doc.internal.pageSize.getWidth();
    const PAGE_H = doc.internal.pageSize.getHeight();
    const MARGIN = 56.69;
    const lastY = () => doc.lastAutoTable?.finalY ?? MARGIN;
    let y = MARGIN;
    const LOGO = 60;
    const TX = logo ? MARGIN + anchoLogoPdf(LOGO) + 14 : MARGIN;
    const anchoEncabezado = PAGE_W - MARGIN - TX;
    if (logo) {
        dibujarLogoPdf(doc, logo, MARGIN, y, LOGO);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    const lineasTitulo = doc.splitTextToSize('ORDEN DE SALIDA TEMPORAL', anchoEncabezado);
    doc.text(lineasTitulo, TX, y + 20);
    const ySub = y + 20 + (lineasTitulo.length - 1) * 22 + 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const textoIzq = `N° ${s.codigo}  ·  Material a mantenimiento`;
    const emitidaTxt = `Emitida: ${fmt.dateTime(new Date().toISOString())}`;
    const anchoDispIzq = anchoEncabezado - doc.getTextWidth(emitidaTxt) - 16;
    if (doc.getTextWidth(textoIzq) <= anchoDispIzq) {
        doc.text(textoIzq, TX, ySub);
        doc.text(emitidaTxt, PAGE_W - MARGIN, ySub, { align: 'right' });
        y = Math.max(y + LOGO, ySub + 6) + 8;
    }
    else {
        const lineasIzq = doc.splitTextToSize(textoIzq, anchoEncabezado);
        doc.text(lineasIzq, TX, ySub);
        const yEmitida = ySub + (lineasIzq.length - 1) * 12 + 14;
        doc.setFontSize(9);
        doc.setTextColor(95);
        doc.text(emitidaTxt, TX, yEmitida);
        doc.setFontSize(10);
        doc.setTextColor(0);
        y = Math.max(y + LOGO, yEmitida + 6) + 8;
    }
    doc.setDrawColor(255, 138, 0);
    doc.setLineWidth(1.5);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 16;
    doc.setLineWidth(0.5);
    doc.setDrawColor(180);
    const COLGAP = 22;
    const HALF = (PAGE_W - MARGIN * 2 - COLGAP) / 2;
    const infoY = y;
    const chofer = [s.chofer_nombre, s.chofer_cedula ? `C.I. ${s.chofer_cedula}` : ''].filter(Boolean).join(' · ');
    const vehiculo = [s.vehiculo_descripcion, s.vehiculo_placa].filter(Boolean).join(' · ');
    const izquierda = [
        ['SD-BIZ', ''],
        ['Sistema de Gestión de Inventarios', ''],
        ['Solicitado por', s.solicitante || creo || '—'],
        ...(s.unidad_solicitante ? [['Unidad solicitante', s.unidad_solicitante]] : []),
        ...(chofer ? [['Responsable', chofer]] : []),
        ...(vehiculo ? [['Vehículo', vehiculo]] : []),
    ];
    let tiempoTxt = null;
    if (s.estado === 'finalizada' || s.duracion_min != null) {
        tiempoTxt = formatDuracion(s.duracion_min);
    }
    else if (s.estado === 'en_transito' && s.en_transito_en) {
        const transcurridoMin = Math.max(0, Math.round((Date.now() - new Date(s.en_transito_en).getTime()) / 60000));
        tiempoTxt = formatDuracion(transcurridoMin);
    }
    const derecha = [
        ['Fecha de solicitud', s.fecha ? fmt.date(s.fecha) : fmt.dateTime(s.created_at)],
        ...(s.direccion_despacho ? [['Dirección de despacho', s.direccion_despacho]] : []),
        ...(s.direccion_destino ? [['Dirección de destino', s.direccion_destino]] : []),
        ['Estado', estadoTxt],
        ['Autorizado por', autorizo],
        ...(s.aprobada_en ? [['Aprobada el', fmt.dateTime(s.aprobada_en)]] : []),
        ...(s.en_transito_en ? [['En tránsito desde', fmt.dateTime(s.en_transito_en)]] : []),
        ...(s.finalizada_en ? [['Finalizada el', fmt.dateTime(s.finalizada_en)]] : []),
        ...(tiempoTxt ? [['Tiempo en tránsito/mantenimiento', tiempoTxt]] : []),
    ];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(120);
    doc.text('EMISOR / SOLICITUD', MARGIN, infoY);
    doc.text('DOCUMENTO', MARGIN + HALF + COLGAP, infoY);
    doc.setTextColor(20);
    autoTable(doc, {
        startY: infoY + 6, body: izquierda, theme: 'plain',
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { cellWidth: 'auto' } },
        margin: { left: MARGIN, right: MARGIN }, tableWidth: HALF,
    });
    const izqFin = lastY();
    autoTable(doc, {
        startY: infoY + 6, body: derecha, theme: 'plain',
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { cellWidth: 'auto' } },
        margin: { left: MARGIN + HALF + COLGAP, right: MARGIN }, tableWidth: HALF,
    });
    y = Math.max(izqFin, lastY()) + 16;
    const conObs = items.some((it) => (it.observacion ?? '').trim());
    const head = ['#', 'Material', 'Almacén', 'Cantidad'];
    if (conObs)
        head.push('Observación');
    const body = items.map((it, i) => {
        const row = [
            String(i + 1),
            `${it.producto_nombre}${it.producto_sku ? ` · ${it.producto_sku}` : ''}`,
            invLabel(it.almacen),
            `${fmt.num(Number(it.cantidad) || 0)} ${it.unidad ?? ''}`.trim(),
        ];
        if (conObs)
            row.push((it.observacion ?? '').trim() || '—');
        return row;
    });
    autoTable(doc, {
        startY: y,
        head: [head],
        body,
        theme: 'grid',
        headStyles: { fillColor: [255, 138, 0], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9.5, cellPadding: 5 },
        columnStyles: { 0: { halign: 'center', cellWidth: 22 }, 3: { halign: 'right' } },
        margin: MARGIN,
    });
    y = lastY() + 18;
    const notas = s.motivo?.trim() || '—';
    const notasWrap = doc.splitTextToSize(notas, PAGE_W - MARGIN * 2);
    if (y + 15 + notasWrap.length * 12 > PAGE_H - MARGIN - 60) {
        doc.addPage();
        y = MARGIN;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(120);
    doc.text('OBSERVACIONES / NOTAS', MARGIN, y);
    doc.setTextColor(20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(notasWrap, MARGIN, y + 15);
    const notasFin = y + 15 + notasWrap.length * 12;
    const colW = (PAGE_W - MARGIN * 2 - 40) / 2;
    const cx = MARGIN + colW + 40 + colW / 2;
    const maxW = 260, maxH = 110;
    const ratio = firma2 ? Math.min(maxW / firma2.w, maxH / firma2.h) : 0;
    const sw2 = firma2 ? firma2.w * ratio : 0;
    const sh2 = firma2 ? firma2.h * ratio : (firmaGerente ? 67 : 0);
    let fy = Math.max(PAGE_H - MARGIN - 50, notasFin + sh2 + 16);
    if (fy + 40 > PAGE_H - MARGIN) {
        doc.addPage();
        fy = MARGIN + sh2 + 24;
    }
    if (firma2) {
        const sx = Math.max(MARGIN, Math.min(cx - sw2 / 2, PAGE_W - MARGIN - sw2));
        doc.addImage(firma2.dataUrl, 'PNG', sx, fy - sh2 - 1, sw2, sh2);
    }
    else if (firmaGerente) {
        const sw = 150, sh = 67;
        const sx = Math.max(MARGIN, Math.min(cx - sw / 2, PAGE_W - MARGIN - sw));
        try {
            doc.addImage(firmaGerente, 'PNG', sx, fy - sh + 6, sw, sh);
        }
        catch { }
    }
    doc.setDrawColor(120);
    doc.setLineWidth(0.7);
    doc.line(MARGIN, fy, MARGIN + colW, fy);
    doc.line(MARGIN + colW + 40, fy, MARGIN + colW * 2 + 40, fy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Solicitado / Creado por', MARGIN + colW / 2, fy + 14, { align: 'center' });
    doc.text('Autorizado por', cx, fy + 14, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(creo || '—', MARGIN + colW / 2, fy + 27, { align: 'center' });
    doc.text(aprobada ? autorizo : '—', cx, fy + 27, { align: 'center' });
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Documento auto-generado · ${s.codigo} · ${fmt.dateTime(new Date().toISOString())}`, MARGIN, PAGE_H - 24);
    return previewPdf(doc, `salida-temporal-${s.codigo}.pdf`);
}
