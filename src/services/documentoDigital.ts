import { jsPDF } from 'jspdf';
import plugin from 'jspdf-autotable';
import type { Empresa, FacturaVenta } from '../types';
import type { Estado } from './operaciones';
export function documentoDigital(e: Empresa, f: FacturaVenta, n?: Estado['notas'][number]) {
  const autoTable = typeof plugin === 'function' ? plugin : (plugin as { default: typeof plugin }).default;
  const doc = new jsPDF();
  const fmt = (v: number) => v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const rows = n
    ? n.detalles.map((l) => [l.descripcion, fmt(l.cantidad), fmt(l.base), fmt(l.iva), fmt(l.base + l.iva)])
    : f.detalles.map((l) => [
        l.descripcion + (l.lotes ? ' · ' + l.lotes : ''),
        fmt(l.cantidad),
        fmt(l.subtotalBrutoUSD),
        fmt(l.montoIVAUSD),
        fmt(l.subtotalNetoUSD),
      ]);
  const total = n?.total_nota_usd ?? f.totalFacturaUSD;
  const title = n ? 'Nota de crédito ' + n.numero_nota : 'Factura ' + f.serie + '-' + f.numeroFactura;
  doc.setProperties({ title });
  const head = [
    e.razonSocial + ' · ' + e.rif,
    e.domicilioFiscal,
    title + ' · ' + (n?.fecha_emision ?? f.fechaEmision),
    (n ? 'Factura afectada ' : 'Control ') + f.numeroControl + ' · Tasa BCV ' + f.tasaBCVAplicada,
    'Cliente ' + f.cliente.razonSocial + ' · ' + f.cliente.rifCedula,
    f.cliente.direccionFiscal,
    n?.motivo || f.condicionPago,
  ];
  autoTable(doc, {
    body: head.map((x) => [x]),
    theme: 'plain',
    styles: { fontSize: 11 },
    didParseCell: (c) => {
      if (c.row.index === 2) c.cell.styles.fontStyle = 'bold';
    },
  });
  autoTable(doc, {
    head: [['Descripción', 'Cantidad', 'Base USD', 'IVA USD', 'Total USD']],
    body: rows,
    showFoot: 'lastPage',
    foot: [
      ['IGTF USD', '', '', '', fmt(n?.monto_igtf_usd ?? f.montoIGTFUSD)],
      ['Total USD', '', '', '', fmt(total)],
      ['Total VES', '', '', '', fmt(n?.total_nota_ves ?? f.totalFacturaVES)],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: '#173659' },
    footStyles: { fillColor: '#173659' },
  });
  return doc;
}
