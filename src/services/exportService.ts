// ============================================================================
// SD-BIZ-CONTROL — SERVICIO UNIVERSAL DE EXPORTACIÓN (EXCEL / CSV / PDF)
// Estándar corporativo Golden Touch: UTF-8 con BOM para apertura perfecta en Excel
// ============================================================================

/**
 * Exporta datos a CSV con BOM UTF-8 y delimitador punto y coma (;)
 * Compatible al 100% con Microsoft Excel en Windows sin caracteres extraños
 */
export function exportarACSV(nombreArchivo: string, columnas: string[], filas: (string | number)[][]): void {
  // BOM UTF-8 (\uFEFF) para forzar a Excel a leerlo como UTF-8
  const BOM = '\uFEFF';
  
  const lineaEncabezados = columnas.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';');
  const lineasFilas = filas.map(fila => 
    fila.map(valor => `"${String(valor ?? '').replace(/"/g, '""')}"`).join(';')
  ).join('\r\n');

  const contenido = BOM + lineaEncabezados + '\r\n' + lineasFilas;
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${nombreArchivo.replace(/\.csv$/, '')}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exportación a formato estructurado HTML compatible con Excel (.xls / .xlsx)
 */
export function exportarAExcelSimple(
  nombreArchivo: string, 
  titulo: string, 
  columnas: string[], 
  filas: (string | number)[][],
  resumen?: { label: string; valor: string | number }[]
): void {
  let html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>${titulo.slice(0, 31)}</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        body { font-family: Arial, sans-serif; }
        .titulo { font-size: 16pt; font-weight: bold; color: #002b49; text-align: center; }
        .subtitulo { font-size: 10pt; color: #555555; text-align: center; }
        th { background-color: #0b2545; color: #ffffff; font-weight: bold; text-align: center; border: 1px solid #cccccc; }
        td { border: 1px solid #e0e0e0; }
        .total { font-weight: bold; background-color: #f0f7ff; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="${columnas.length}" class="titulo">${titulo}</td></tr>
        <tr><td colspan="${columnas.length}" class="subtitulo">Generado por SD BIZ CONTROL el ${new Date().toLocaleString('es-VE')}</td></tr>
        <tr></tr>
  `;

  if (resumen && resumen.length > 0) {
    resumen.forEach(r => {
      html += `<tr><td colspan="2" style="font-weight:bold;">${r.label}:</td><td colspan="${columnas.length - 2}">${r.valor}</td></tr>`;
    });
    html += '<tr></tr>';
  }

  html += '<tr>';
  columnas.forEach(col => {
    html += `<th>${col}</th>`;
  });
  html += '</tr>';

  filas.forEach(fila => {
    html += '<tr>';
    fila.forEach(val => {
      const esNumero = typeof val === 'number';
      html += `<td style="${esNumero ? 'text-align:right;' : ''}">${val}</td>`;
    });
    html += '</tr>';
  });

  html += `
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${nombreArchivo.replace(/\.xls[x]?$/, '')}_${new Date().toISOString().slice(0, 10)}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
