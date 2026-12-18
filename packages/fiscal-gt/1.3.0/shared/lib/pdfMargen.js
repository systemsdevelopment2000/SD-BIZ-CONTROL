export const MARGEN_PDF = (2 * 72) / 2.54;
export const MARGENES_TABLA_PDF = {
    top: MARGEN_PDF, right: MARGEN_PDF, bottom: MARGEN_PDF, left: MARGEN_PDF,
};
export function limiteInferiorPdf(altoPagina) {
    return altoPagina - MARGEN_PDF;
}
export function anchoUtilPdf(anchoPagina) {
    return anchoPagina - 2 * MARGEN_PDF;
}
