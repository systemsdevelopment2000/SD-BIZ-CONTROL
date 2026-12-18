import { quienSync } from '#fiscal-producto';
import { previewPdf } from '#fiscal-producto';
import { anchoLogoPdf, dibujarLogoPdf } from '#fiscal-producto';
import { accionDe } from './historicoSolicitudes.js';
const invLabel = (a) => (a && a.trim().toLowerCase() === 'general' ? 'Inventario General' : (a || '—'));
async function nuevoDoc(titulo) {
    const [{ jsPDF }, { default: autoTable }, fmt, { loadLogoPdfDataUrl }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable').then(m=>({default:m.default?.default??m.default})),
        import('./../../shared/lib/format.js'),
        import('#fiscal-producto'),
    ]);
    const logo = await loadLogoPdfDataUrl().catch(() => null);
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const MARGIN = 56.69;
    let y = MARGIN;
    if (logo) {
        dibujarLogoPdf(doc, logo, MARGIN, y, 46);
    }
    const tx = logo ? MARGIN + anchoLogoPdf(46) + 12 : MARGIN;
    const anchoTit = doc.internal.pageSize.getWidth() - MARGIN - tx;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    const linTit = doc.splitTextToSize(titulo, anchoTit);
    doc.text(linTit, tx, y + 18);
    const ySub = y + 18 + (linTit.length - 1) * 17 + 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`SD-BIZ · ${fmt.dateTime(new Date().toISOString())}`, tx, ySub);
    y = Math.max(y + 60, ySub + 16);
    return { doc, autoTable, fmt, MARGIN, y };
}
export async function descargarSalidaMaterialPdf(mov, esTraslado) {
    const { doc, autoTable, fmt, MARGIN, y } = await nuevoDoc(esTraslado ? 'Comprobante de Traslado' : 'Comprobante de Salida');
    const prod = mov.producto;
    const cant = Math.abs(Number(mov.delta) || 0);
    const precio = Number(mov.precio_unitario) || 0;
    const ficha = [
        ['Producto', prod ? `${prod.sku} — ${prod.nombre}` : '—'],
        ['Almacén origen', invLabel(mov.almacen)],
        [esTraslado ? 'Almacén destino' : 'Dirigido a', mov.destino || '—'],
        ['Cantidad', `${fmt.num(cant)} ${prod?.unidad ?? ''}`.trim()],
        ['Precio unitario', precio ? fmt.money(precio) : '—'],
        ['Precio total', precio ? fmt.money(precio * cant) : '—'],
        ['Fecha de entrega', mov.fecha_entrega ? fmt.date(mov.fecha_entrega) : '—'],
        ['Motivo / detalle', mov.detalle || '—'],
        ...(mov.nota_entrega ? [['Nota de entrega', mov.nota_entrega]] : []),
        ['Registrado por', quienSync(mov.actor_name, mov.actor)],
        ['Fecha de registro', fmt.dateTime(mov.at)],
    ];
    autoTable(doc, {
        startY: y, body: ficha, theme: 'plain',
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 150 } },
        margin: MARGIN,
    });
    return previewPdf(doc, `${esTraslado ? 'traslado' : 'salida'}-${(prod?.sku ?? 'material')}-${mov.id.slice(0, 8)}.pdf`);
}
export async function obtenerSalidaMaterialPdfBase64(mov, esTraslado) {
    const { doc, autoTable, fmt, MARGIN, y } = await nuevoDoc(esTraslado ? 'Comprobante de Traslado' : 'Comprobante de Salida');
    const prod = mov.producto;
    const cant = Math.abs(Number(mov.delta) || 0);
    const precio = Number(mov.precio_unitario) || 0;
    const ficha = [
        ['Producto', prod ? `${prod.sku} — ${prod.nombre}` : '—'],
        ['Almacén origen', invLabel(mov.almacen)],
        [esTraslado ? 'Almacén destino' : 'Dirigido a', mov.destino || '—'],
        ['Cantidad', `${fmt.num(cant)} ${prod?.unidad ?? ''}`.trim()],
        ['Precio unitario', precio ? fmt.money(precio) : '—'],
        ['Precio total', precio ? fmt.money(precio * cant) : '—'],
        ['Fecha de entrega', mov.fecha_entrega ? fmt.date(mov.fecha_entrega) : '—'],
        ['Motivo / detalle', mov.detalle || '—'],
        ...(mov.nota_entrega ? [['Nota de entrega', mov.nota_entrega]] : []),
        ['Registrado por', quienSync(mov.actor_name, mov.actor)],
        ['Fecha de registro', fmt.dateTime(mov.at)],
    ];
    autoTable(doc, {
        startY: y, body: ficha, theme: 'plain',
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 150 } },
        margin: MARGIN,
    });
    const dataUri = doc.output('datauristring');
    const base64 = dataUri.split(',')[1] ?? '';
    return { base64, filename: `${esTraslado ? 'traslado' : 'salida'}-${(prod?.sku ?? 'material')}-${mov.id.slice(0, 8)}.pdf` };
}
export async function descargarSalidaDineroPdf(mov) {
    const { doc, autoTable, fmt, MARGIN, y } = await nuevoDoc('Comprobante de Salida de Dinero');
    const ficha = [
        ['Caja', mov.caja ? `${mov.caja.nombre} (${mov.caja.moneda})` : '—'],
        ['Dirigido a', mov.destino || '—'],
        ['Motivo', mov.motivo || '—'],
        ['Monto', `${fmt.money(Number(mov.monto) || 0)} ${mov.moneda}`],
        ['Estado', mov.estado_mineral === 'conciliada' ? 'Conciliada con mineral' : 'Pendiente de recepción'],
        ['Registrado por', quienSync(mov.actor_name, mov.actor)],
        ['Fecha', fmt.dateTime(mov.at)],
    ];
    if (mov.estado_mineral === 'conciliada') {
        ficha.push(['— Mineral recibido —', ''], ['Mineral', mov.mineral_producto_nombre || '—'], ['Total entrante', `${fmt.num(Number(mov.mineral_cantidad) || 0)} ${mov.mineral_unidad ?? ''}`.trim()], ['Costo por unidad', mov.mineral_costo_unit != null ? fmt.money(Number(mov.mineral_costo_unit)) : '—'], ['Descripción', mov.mineral_descripcion || '—']);
    }
    autoTable(doc, {
        startY: y, body: ficha, theme: 'plain',
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 160 } },
        margin: MARGIN,
    });
    return previewPdf(doc, `salida-dinero-${mov.id.slice(0, 8)}.pdf`);
}
export async function descargarTrasladoDineroPdf(mov) {
    const { doc, autoTable, fmt, MARGIN, y } = await nuevoDoc('Comprobante de Traslado de Dinero');
    const ficha = [
        ['Caja origen', mov.caja ? `${mov.caja.nombre} (${mov.caja.moneda})` : '—'],
        ['Caja destino', mov.destino || '—'],
        ['Monto', `${fmt.money(Number(mov.monto) || 0)} ${mov.moneda}`],
        ['Motivo', mov.motivo || '—'],
        ...(mov.nota_entrega ? [['Nota de entrega', mov.nota_entrega]] : []),
        ['Registrado por', quienSync(mov.actor_name, mov.actor)],
        ['Fecha', fmt.dateTime(mov.at)],
    ];
    autoTable(doc, {
        startY: y, body: ficha, theme: 'plain',
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 160 } },
        margin: MARGIN,
    });
    return previewPdf(doc, `traslado-dinero-${mov.id.slice(0, 8)}.pdf`);
}
export async function descargarOrdenSalidaPdf(sol, resolverNombre, opciones, logoSD) {
    const [{ jsPDF }, { default: autoTable }, fmt, { loadLogoPdfDataUrl, loadFirma2DataUrl }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable').then(m=>({default:m.default?.default??m.default})),
        import('./../../shared/lib/format.js'),
        import('#fiscal-producto'),
    ]);
    const logo = logoSD;
    const esTraslado = sol.scope === 'traslado';
    const cant = Number(sol.cantidad) || 0;
    const precio = Number(sol.precio_unit) || 0;
    const nombre = (email, fecha) => {
        if (!email)
            return '';
        const r = resolverNombre?.(email, fecha);
        return r && r !== email ? r : email;
    };
    const AUTORIZADOR_SALIDAS = sol.aprobada_por || '';
    const aprobada = !!(sol.aprobada_en || sol.aprobada_por || sol.ejecutada_en || sol.ejecutada_por);
    const esSolicitadoMovil = opciones?.solicitadoPor !== undefined;
    const solicitoMovil = opciones?.solicitadoPor?.trim() || null;
    const autorizoDado = opciones?.autorizadoPor !== undefined || esSolicitadoMovil;
    const firmaCargadaDe = async () => null;
    const firmaPropia = (!autorizoDado && aprobada && sol.aprobada_por) ? await firmaCargadaDe(sol.aprobada_por).catch(() => null) : null;
    const autorizo = opciones?.autorizadoPor !== undefined
        ? (opciones?.autorizadoPor?.trim() || null)
        : esSolicitadoMovil
            ? solicitoMovil
            : !aprobada
                ? null
                : firmaPropia
                    ? (nombre(sol.aprobada_por, sol.aprobada_en) || AUTORIZADOR_SALIDAS)
                    : AUTORIZADOR_SALIDAS;
    const firma2 = autorizoDado ? null : firmaPropia ?? (aprobada ? await loadFirma2DataUrl().catch(() => null) : null);
    const creoResuelto = nombre(sol.actor, sol.created_at);
    const creo = (creoResuelto && creoResuelto !== sol.actor) ? creoResuelto : (sol.solicitante || sol.actor_name || sol.actor);
    const items = (sol.items && sol.items.length)
        ? sol.items
        : [{ producto_nombre: sol.producto_nombre || '—', producto_sku: null, unidad: null, cantidad: cant, precio_unit: precio, almacen: sol.almacen_origen ?? null, observacion: null }];
    const total = items.reduce((a, it) => a + (Number(it.cantidad) || 0) * (Number(it.precio_unit) || 0), 0);
    const esVale = (it) => !!it.vale_cocina;
    const conVale = items.some(esVale);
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
    const tituloTxt = opciones?.titulo || (esTraslado ? 'ORDEN DE TRASLADO' : 'ORDEN DE SALIDA');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    const lineasTitulo = doc.splitTextToSize(tituloTxt, anchoEncabezado);
    doc.text(lineasTitulo, TX, y + 20);
    const ySub = y + 20 + (lineasTitulo.length - 1) * 22 + 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const subtituloTxt = opciones?.subtitulo
        || (esTraslado ? 'Traslado de material' : (conVale ? 'Salida de material · Vale de entrega a Cocina' : 'Salida de material'));
    const textoIzq = `N° ${sol.codigo}  ·  ${subtituloTxt}`;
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
    const chofer = [sol.chofer_nombre, sol.chofer_cedula ? `C.I. ${sol.chofer_cedula}` : ''].filter(Boolean).join(' · ');
    const vehiculo = [sol.vehiculo_descripcion, sol.vehiculo_placa].filter(Boolean).join(' · ');
    const solicitanteNombre = esSolicitadoMovil ? (solicitoMovil || '—') : (sol.solicitante?.trim() || creo || '—');
    const izquierda = [
        ['SD-BIZ', ''],
        ['Sistema de Gestión de Inventarios', ''],
        ['Solicitado por', solicitanteNombre],
        ...((creo && creo !== solicitanteNombre && !esSolicitadoMovil) ? [['Registrado por', creo]] : []),
        ...(esSolicitadoMovil ? [['Registrado por', creo || '—']] : []),
        ...(opciones?.unidadSolicitante || sol.unidad_solicitante ? [['Unidad solicitante', (opciones?.unidadSolicitante || sol.unidad_solicitante)]] : []),
        [opciones?.rotuloAlmacen || (esTraslado ? 'Almacén origen' : 'Almacén de salida'), invLabel(sol.almacen_origen)],
        ...(esTraslado ? [['Almacén destino', sol.almacen_destino || '—']] : []),
        ...(sol.consumo_interno ? [['Tipo', 'CONSUMO INTERNO']] : []),
        ...(chofer ? [['Chofer / responsable', chofer]] : []),
        ...(vehiculo ? [['Vehículo', vehiculo]] : []),
    ];
    const derecha = [
        ['Fecha de solicitud', fmt.dateTime(sol.created_at)],
        ...(sol.fecha_entrega ? [['Fecha de entrega', fmt.date(sol.fecha_entrega)]] : []),
        ...(sol.direccion_despacho ? [['Dirección de despacho', sol.direccion_despacho]] : []),
        ...(sol.direccion_destino ? [['Dirección de destino', sol.direccion_destino]] : []),
        ['Autorizado por', autorizo || '— (pendiente) —'],
        ...(sol.aprobada_en ? [['Aprobada el', fmt.dateTime(sol.aprobada_en)]] : []),
        ...(sol.ejecutada_en ? [['Ejecutada el', fmt.dateTime(sol.ejecutada_en)]] : []),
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
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 95 }, 1: { cellWidth: 'auto' } },
        margin: { left: MARGIN + HALF + COLGAP, right: MARGIN }, tableWidth: HALF,
    });
    y = Math.max(izqFin, lastY()) + 16;
    const conAlmacen = !esTraslado && items.some((it) => it.almacen);
    const conObs = items.some((it) => (it.observacion ?? '').trim());
    const head = ['#', 'Producto'];
    if (conAlmacen)
        head.push('Almacén');
    if (conObs)
        head.push('Observación');
    head.push('Cantidad', 'Precio USD', 'Total USD');
    const body = items.map((it, i) => {
        const row = [String(i + 1), `${it.producto_nombre}${it.producto_sku ? ` · ${it.producto_sku}` : ''}${esVale(it) ? ' · VALE (no descuenta stock)' : ''}`];
        if (conAlmacen)
            row.push(invLabel(it.almacen ?? sol.almacen_origen));
        if (conObs)
            row.push((it.observacion ?? '').trim() || '—');
        row.push(`${fmt.num(Number(it.cantidad) || 0)} ${it.unidad ?? ''}`.trim(), fmt.money(Number(it.precio_unit) || 0), fmt.money((Number(it.cantidad) || 0) * (Number(it.precio_unit) || 0)));
        return row;
    });
    const footRow = head.map(() => '');
    footRow[head.length - 2] = 'TOTAL';
    footRow[head.length - 1] = fmt.money(total);
    const numCols = head.length;
    const colStyles = { 0: { halign: 'center', cellWidth: 22 } };
    colStyles[numCols - 3] = { halign: 'right' };
    colStyles[numCols - 2] = { halign: 'right' };
    colStyles[numCols - 1] = { halign: 'right' };
    autoTable(doc, {
        startY: y,
        head: [head],
        body,
        foot: [footRow],
        theme: 'grid',
        headStyles: { fillColor: [255, 138, 0], textColor: 255, fontStyle: 'bold' },
        footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
        styles: { fontSize: 9.5, cellPadding: 5 },
        columnStyles: colStyles,
        margin: MARGIN,
    });
    y = lastY() + 18;
    const cancel = sol.estado === 'cancelada' ? accionDe(sol) : null;
    const notaCancel = cancel
        ? `CANCELADA${cancel.actor ? ` por ${resolverNombre ? resolverNombre(cancel.actor, cancel.at) : cancel.actor}` : ''} el ${fmt.dateTime(cancel.at)} · Motivo: ${cancel.motivo?.trim() || 'sin indicar'}`
        : '';
    const notas = [
        notaCancel, sol.motivo?.trim(), sol.nota_entrega?.trim(),
        conVale ? 'Vale de entrega a Cocina: los alimentos de esta salida no descuentan inventario; el consumo lo registra Distribución de comidas al servir el plato.' : '',
    ].filter(Boolean).join(' · ') || '—';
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
    const maxW = 260, maxH = 110;
    const ratio = firma2 ? Math.min(maxW / firma2.w, maxH / firma2.h) : 0;
    const sw = firma2 ? firma2.w * ratio : 0;
    const sh = firma2 ? firma2.h * ratio : 0;
    let fy = Math.max(PAGE_H - MARGIN - 50, notasFin + sh + 16);
    if (fy + 40 > PAGE_H - MARGIN) {
        doc.addPage();
        fy = MARGIN + sh + 24;
    }
    if (firma2) {
        const cx = MARGIN + colW + 40 + colW / 2;
        const sx = Math.max(MARGIN, Math.min(cx - sw / 2, PAGE_W - MARGIN - sw));
        doc.addImage(firma2.dataUrl, 'PNG', sx, fy - sh - 1, sw, sh);
    }
    doc.setDrawColor(120);
    doc.setLineWidth(0.7);
    doc.line(MARGIN, fy, MARGIN + colW, fy);
    doc.line(MARGIN + colW + 40, fy, MARGIN + colW * 2 + 40, fy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Solicitado por', MARGIN + colW / 2, fy + 14, { align: 'center' });
    doc.text(esSolicitadoMovil ? 'Registrado por' : 'Autorizado por', MARGIN + colW + 40 + colW / 2, fy + 14, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(solicitanteNombre, MARGIN + colW / 2, fy + 27, { align: 'center', maxWidth: colW });
    doc.text((esSolicitadoMovil ? creo : autorizo) || '—', MARGIN + colW + 40 + colW / 2, fy + 27, { align: 'center', maxWidth: colW });
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Documento auto-generado · ${sol.codigo} · ${fmt.dateTime(new Date().toISOString())}`, MARGIN, PAGE_H - 24, { maxWidth: PAGE_W - MARGIN * 2 });
    if (cancel) {
        const paginas = doc.getNumberOfPages();
        for (let p = 1; p <= paginas; p++) {
            doc.setPage(p);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(64);
            doc.setTextColor(220, 60, 60);
            doc.text('CANCELADA', PAGE_W / 2, PAGE_H / 2, { align: 'center', angle: 30 });
        }
    }
    return previewPdf(doc, `orden-${esTraslado ? 'traslado' : 'salida'}-${sol.codigo}.pdf`);
}
