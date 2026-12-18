import { loadLogoPdfEmpresa, anchoLogoPdf, dibujarLogoPdf } from '#fiscal-producto';
import { previewPdf } from '#fiscal-producto';
import { identidadEmpresa } from '#fiscal-producto';
import { SEGMENTOS_DOCUMENTOS } from './documentosAConsignar.js';
const ALTO_CAMPO = 25;
const ALTO_FILA = 19;
const TAM_DOC = 12;
const ALTO_DOC = 19;
function campo(doc, x, y, ancho, etiqueta) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(105, 105, 105);
    doc.text(etiqueta.toUpperCase(), x, y);
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.6);
    doc.line(x, y + ALTO_CAMPO - 9, x + ancho, y + ALTO_CAMPO - 9);
    doc.setTextColor(20, 20, 20);
}
function casilla(doc, x, y, texto, tamano = 9) {
    const lado = tamano >= 12 ? 11 : 8.5;
    doc.setDrawColor(110, 110, 110);
    doc.setLineWidth(0.7);
    doc.rect(x, y - lado + 1, lado, lado);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tamano);
    doc.setTextColor(20, 20, 20);
    doc.text(texto, x + lado + 5, y);
    return x + lado + 9 + doc.getTextWidth(texto);
}
function seccion(doc, x, y, texto) {
    doc.setFillColor(255, 138, 0);
    doc.rect(x, y - 10, 3, 13, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(20, 20, 20);
    doc.text(texto.toUpperCase(), x + 9, y);
    return y + 16;
}
function rotulo(doc, x, y, texto) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(105, 105, 105);
    doc.text(texto.toUpperCase(), x, y);
    doc.setTextColor(20, 20, 20);
}
function siNo(doc, x, y) {
    const fin = casilla(doc, x, y, 'Sí');
    return casilla(doc, fin + 10, y, 'No');
}
export async function descargarHojaIngresoPdf(empresa = 'SD') {
    const emp = identidadEmpresa(empresa);
    const [{ jsPDF }, logo] = await Promise.all([
        import('jspdf'),
        loadLogoPdfEmpresa(empresa).catch(() => null),
    ]);
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const PAGE_W = doc.internal.pageSize.getWidth();
    const PAGE_H = doc.internal.pageSize.getHeight();
    const MARGIN = 56.69;
    const ANCHO = PAGE_W - MARGIN * 2;
    const COL = (ANCHO - 18) / 2;
    const COL2_X = MARGIN + COL + 18;
    const TER = (ANCHO - 32) / 3;
    const TER2_X = MARGIN + TER + 16;
    const TER3_X = TER2_X + TER + 16;
    function membrete(y0) {
        let y = y0;
        if (logo) {
            dibujarLogoPdf(doc, logo, MARGIN, y, 44);
        }
        const tx = logo ? MARGIN + anchoLogoPdf(44) + 12 : MARGIN;
        doc.setTextColor(20, 20, 20);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(emp.nombre, tx, y + 16);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(90, 90, 90);
        doc.text(`RIF: ${emp.rif}`, tx, y + 30);
        doc.setFont('helvetica', 'normal');
        doc.text(emp.contacto, tx, y + 42);
        doc.setFontSize(7.5);
        const dom = doc.splitTextToSize(`Domicilio fiscal: ${emp.domicilio}`, PAGE_W - MARGIN - tx);
        doc.text(dom, tx, y + 53);
        doc.setTextColor(20, 20, 20);
        y += 52 + dom.length * 9;
        doc.setDrawColor(255, 138, 0);
        doc.setLineWidth(1.5);
        doc.line(MARGIN, y, PAGE_W - MARGIN, y);
        return y + 18;
    }
    function titulo(y0, texto, aclaracion) {
        let y = y0;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(texto, PAGE_W / 2, y, { align: 'center' });
        y += 14;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(105, 105, 105);
        const lineas = doc.splitTextToSize(aclaracion, PAGE_W - 2 * MARGIN);
        doc.text(lineas, PAGE_W / 2, y, { align: 'center' });
        doc.setTextColor(20, 20, 20);
        return y + 17 + (lineas.length - 1) * 10;
    }
    function tablaEnBlanco(cols, y0, filas) {
        doc.setFillColor(243, 244, 246);
        doc.rect(MARGIN, y0 - 10, ANCHO, 16, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(60, 60, 60);
        let colX = MARGIN;
        for (const c of cols) {
            doc.text(c.titulo.toUpperCase(), colX + 5, y0 + 1);
            colX += c.ancho;
        }
        doc.setTextColor(20, 20, 20);
        const arriba = y0 - 10;
        const primera = y0 + 6;
        doc.setDrawColor(170, 170, 170);
        doc.setLineWidth(0.5);
        for (let f = 0; f <= filas; f++)
            doc.line(MARGIN, primera + f * ALTO_FILA, MARGIN + ANCHO, primera + f * ALTO_FILA);
        const abajo = primera + filas * ALTO_FILA;
        colX = MARGIN;
        for (let c = 0; c <= cols.length; c++) {
            doc.line(colX, arriba, colX, abajo);
            if (c < cols.length)
                colX += cols[c].ancho;
        }
        doc.line(MARGIN, arriba, MARGIN + ANCHO, arriba);
        return abajo;
    }
    let y = membrete(MARGIN);
    y = titulo(y, 'HOJA DE INGRESO Y REGISTRO DE PERSONAL', 'Por favor, llene todos los campos de forma clara y con letra de molde.');
    y = seccion(doc, MARGIN, y, '1. Datos personales');
    campo(doc, MARGIN, y, COL, 'Primer apellido');
    campo(doc, COL2_X, y, COL, 'Segundo apellido');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, ANCHO, 'Nombres');
    y += ALTO_CAMPO;
    rotulo(doc, MARGIN, y, 'Fecha de nacimiento');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const HUECO_DIA = '____';
    const HUECO_ANIO = '________';
    const SEP = ' / ';
    doc.text(`${HUECO_DIA}${SEP}${HUECO_DIA}${SEP}${HUECO_ANIO}`, MARGIN, y + 16);
    const wDia = doc.getTextWidth(HUECO_DIA);
    const wAnio = doc.getTextWidth(HUECO_ANIO);
    const wSep = doc.getTextWidth(SEP);
    doc.setFontSize(6.5);
    doc.setTextColor(140, 140, 140);
    doc.text('día', MARGIN + wDia / 2, y + 25, { align: 'center' });
    doc.text('mes', MARGIN + wDia + wSep + wDia / 2, y + 25, { align: 'center' });
    doc.text('año', MARGIN + (wDia + wSep) * 2 + wAnio / 2, y + 25, { align: 'center' });
    doc.setTextColor(20, 20, 20);
    campo(doc, TER2_X, y, TER, 'Cédula de identidad');
    campo(doc, TER3_X, y, TER, 'RIF (J/V-00000000-0)');
    y += ALTO_CAMPO + 12;
    campo(doc, MARGIN, y, COL, 'Nacionalidad');
    campo(doc, COL2_X, y, COL, 'Tipo de sangre / RH');
    y += ALTO_CAMPO;
    rotulo(doc, MARGIN, y, 'Estado civil');
    let cx = MARGIN;
    for (const opcion of ['Soltero(a)', 'Casado(a)', 'Divorciado(a)', 'Viudo(a)', 'Concubinato']) {
        cx = casilla(doc, cx, y + 14, opcion) + 8;
    }
    y += ALTO_CAMPO;
    rotulo(doc, MARGIN, y, 'Género');
    cx = MARGIN;
    for (const opcion of ['Masculino', 'Femenino', 'Otro']) {
        cx = casilla(doc, cx, y + 14, opcion) + 10;
    }
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, ANCHO, 'Dirección de habitación');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, 'Ciudad / Municipio');
    campo(doc, COL2_X, y, COL, 'Estado');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, 'Teléfono celular');
    campo(doc, COL2_X, y, COL, 'Teléfono local');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, ANCHO, 'Correo electrónico');
    y += ALTO_CAMPO;
    y = seccion(doc, MARGIN, y, '2. Condiciones de salud');
    rotulo(doc, MARGIN, y, '¿Padece alguna alergia?');
    siNo(doc, MARGIN, y + 14);
    campo(doc, COL2_X, y, COL, '¿A qué? (medicamentos, alimentos, picaduras)');
    y += ALTO_CAMPO;
    rotulo(doc, MARGIN, y, '¿Padece alguna enfermedad?');
    siNo(doc, MARGIN, y + 14);
    campo(doc, COL2_X, y, COL, '¿Cuál? (indique tratamiento o medicación)');
    y += ALTO_CAMPO;
    y = seccion(doc, MARGIN, y, '3. Carga familiar y dependientes directos');
    const COLS = [
        { titulo: 'Nombre completo del dependiente', ancho: ANCHO * 0.40 },
        { titulo: 'Parentesco', ancho: ANCHO * 0.18 },
        { titulo: 'Fecha de nacimiento', ancho: ANCHO * 0.22 },
        { titulo: 'Cédula', ancho: ANCHO * 0.20 },
    ];
    const FILAS = 4;
    y = tablaEnBlanco(COLS, y, FILAS) + 14;
    y = seccion(doc, MARGIN, y, '4. Contacto en caso de emergencia');
    campo(doc, MARGIN, y, COL, 'Nombre completo');
    campo(doc, COL2_X, y, COL, 'Parentesco');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, 'Teléfono móvil');
    campo(doc, COL2_X, y, COL, 'Teléfono fijo / trabajo');
    y += ALTO_CAMPO + 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text('Continúa en la hoja siguiente: instrucción, experiencia laboral y firma.', MARGIN, y + 4);
    doc.setTextColor(20, 20, 20);
    doc.addPage();
    y = membrete(MARGIN);
    y = titulo(y, 'INSTRUCCIÓN Y EXPERIENCIA LABORAL', 'Marque su grado de instrucción e indique el título obtenido y su empleo anterior.');
    y = seccion(doc, MARGIN, y, '5. Grado de instrucción');
    rotulo(doc, MARGIN, y, 'Marque el grado alcanzado');
    let gx = MARGIN;
    for (const opcion of ['Primaria', 'Bachiller', 'Universitario']) {
        gx = casilla(doc, gx, y + 15, opcion, 10) + 16;
    }
    y += ALTO_CAMPO + 4;
    campo(doc, MARGIN, y, ANCHO, 'Título obtenido (escriba el nombre completo del título)');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, 'Institución donde estudió');
    campo(doc, COL2_X, y, COL, 'Año de egreso');
    y += ALTO_CAMPO + 6;
    y = seccion(doc, MARGIN, y, '6. Último trabajo');
    campo(doc, MARGIN, y, COL, '¿Dónde trabajó? (nombre de la empresa)');
    campo(doc, COL2_X, y, COL, 'Cargo que ocupaba');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, '¿Cuánto tiempo duró? (ej. 2 años y 3 meses)');
    campo(doc, COL2_X, y, COL, 'Último sueldo que cobró');
    y += ALTO_CAMPO;
    campo(doc, MARGIN, y, COL, 'Motivo de salida');
    campo(doc, COL2_X, y, COL, 'Teléfono de referencia');
    y += ALTO_CAMPO + 6;
    y = seccion(doc, MARGIN, y, '7. Otros trabajos anteriores (si los tuvo)');
    const COLS_TRABAJO = [
        { titulo: 'Empresa', ancho: ANCHO * 0.34 },
        { titulo: 'Cargo', ancho: ANCHO * 0.26 },
        { titulo: 'Tiempo que duró', ancho: ANCHO * 0.22 },
        { titulo: 'Último sueldo', ancho: ANCHO * 0.18 },
    ];
    y = tablaEnBlanco(COLS_TRABAJO, y, 4) + 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(60, 60, 60);
    const declaracion = 'Declaro bajo juramento que todos los datos aquí asentados —en esta hoja y en la anterior— '
        + 'son correctos, verídicos y actualizados, autorizando a la empresa a verificar su autenticidad si así lo requiere.';
    const lineas = doc.splitTextToSize(declaracion, ANCHO);
    doc.text(lineas, MARGIN, y);
    const finDeclaracion = y + lineas.length * 11;
    doc.setTextColor(20, 20, 20);
    const PISO = PAGE_H - MARGIN;
    const firmaY = PISO - 16;
    const HUECO_MIN = 36;
    if (firmaY - finDeclaracion < HUECO_MIN) {
        doc.addPage();
    }
    doc.setDrawColor(90, 90, 90);
    doc.setLineWidth(0.8);
    const firmaW = ANCHO * 0.46;
    doc.line(MARGIN, firmaY, MARGIN + firmaW, firmaY);
    doc.line(PAGE_W - MARGIN - firmaW * 0.7, firmaY, PAGE_W - MARGIN, firmaY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    doc.text('Firma del trabajador', MARGIN, firmaY + 12);
    doc.text('Fecha de entrega', PAGE_W - MARGIN - firmaW * 0.7, firmaY + 12);
    doc.setTextColor(20, 20, 20);
    doc.addPage();
    y = membrete(MARGIN);
    y = titulo(y, 'DOCUMENTOS A CONSIGNAR POR OFICINA', 'Solo se consignan COPIAS: los originales no se entregan, se los queda el trabajador. Marque cada copia recibida. Lo que dice «si aplica» se exige solo a quien le corresponda.');
    const PIE_DOCS = 118;
    const TOPE = PAGE_H - MARGIN - PIE_DOCS;
    const SANGRIA = 20;
    const ANCHO_TEXTO = ANCHO - SANGRIA;
    let yc = y;
    const trozosDe = (nombre) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(TAM_DOC);
        return doc.splitTextToSize(nombre, ANCHO_TEXTO);
    };
    const altoDe = (nombre) => ALTO_DOC + (trozosDe(nombre).length - 1) * (TAM_DOC + 2);
    const siguienteHoja = () => {
        doc.addPage();
        yc = membrete(MARGIN);
    };
    const RENGLON_LIBRE = 22;
    const ALTO_TITULO = 20;
    const BLOQUES = [
        ...SEGMENTOS_DOCUMENTOS.map((s) => ({ titulo: s.titulo, documentos: s.documentos, libres: 0 })),
        { titulo: 'Otros documentos (indique)', documentos: [], libres: 3 },
    ];
    const AIRE = 8;
    const altoBloque = (b) => ALTO_TITULO + b.documentos.reduce((n, d) => n + altoDe(d), 0) + b.libres * RENGLON_LIBRE;
    for (const bloque of BLOQUES) {
        if (yc + altoBloque(bloque) > TOPE)
            siguienteHoja();
        doc.setFillColor(255, 138, 0);
        doc.rect(MARGIN, yc - 10, 3, 13, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(TAM_DOC);
        doc.setTextColor(20, 20, 20);
        doc.text(bloque.titulo.toUpperCase(), MARGIN + 9, yc);
        yc += ALTO_TITULO;
        for (const nombre of bloque.documentos) {
            const trozos = trozosDe(nombre);
            casilla(doc, MARGIN, yc, trozos[0], TAM_DOC);
            for (let j = 1; j < trozos.length; j++) {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(TAM_DOC);
                doc.text(trozos[j], MARGIN + SANGRIA, yc + j * (TAM_DOC + 2));
            }
            yc += ALTO_DOC + (trozos.length - 1) * (TAM_DOC + 2);
        }
        for (let j = 0; j < bloque.libres; j++) {
            const lado = 11;
            doc.setDrawColor(110, 110, 110);
            doc.setLineWidth(0.7);
            doc.rect(MARGIN, yc - lado + 1, lado, lado);
            doc.setDrawColor(170, 170, 170);
            doc.setLineWidth(0.5);
            doc.line(MARGIN + SANGRIA, yc + 1, MARGIN + ANCHO, yc + 1);
            yc += RENGLON_LIBRE;
        }
        yc += AIRE;
    }
    const yPie = PAGE_H - MARGIN - PIE_DOCS + 14;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, yPie - 14, PAGE_W - MARGIN, yPie - 14);
    let yp = seccion(doc, MARGIN, yPie + 4, 'Uso de la oficina');
    campo(doc, MARGIN, yp, COL, 'Recibido por (nombre y apellido)');
    campo(doc, COL2_X, yp, COL, 'Cargo');
    yp += ALTO_CAMPO;
    campo(doc, MARGIN, yp, COL, 'Fecha de recepción');
    campo(doc, COL2_X, yp, COL, 'Firma y sello');
    yp += ALTO_CAMPO;
    campo(doc, MARGIN, yp, ANCHO, 'Observaciones / documentos pendientes');
    previewPdf(doc, 'hoja-ingreso-personal.pdf');
}
