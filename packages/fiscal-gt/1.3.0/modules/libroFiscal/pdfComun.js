import { pdfSafe } from './../../shared/lib/pdfSafe.js';
export const MARGEN_PDF = 56.7;
export const MARGENES_TABLA_PDF = { top: MARGEN_PDF, right: MARGEN_PDF, bottom: MARGEN_PDF, left: MARGEN_PDF };
export const limiteInferiorPdf = (altoPagina) => altoPagina - MARGEN_PDF;
export const anchoUtilPdf = (anchoPagina) => anchoPagina - 2 * MARGEN_PDF;
export const textoPdf = (v) => pdfSafe(v == null ? '' : String(v));
export const filaPdf = (fila) => fila.map((c) => textoPdf(c));
export function montoPdf(n, moneda) {
    const v = Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return moneda === 'Bs' ? `Bs ${v}` : `$ ${v}`;
}
export function fechaPdf(iso) {
    const s = String(iso ?? '').slice(0, 10);
    const [y, m, d] = s.split('-');
    return y && m && d ? `${d}/${m}/${y}` : '—';
}
