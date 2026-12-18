import { previewPdf } from '#fiscal-producto';
export const CARNET_MM = { ancho: 54, alto: 86 };
export async function descargarCarnetPdf(frente, reverso, nombreArchivo) {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'mm', format: [CARNET_MM.ancho, CARNET_MM.alto], orientation: 'portrait' });
    doc.addImage(frente, 'PNG', 0, 0, CARNET_MM.ancho, CARNET_MM.alto);
    if (reverso) {
        doc.addPage([CARNET_MM.ancho, CARNET_MM.alto], 'portrait');
        doc.addImage(reverso, 'PNG', 0, 0, CARNET_MM.ancho, CARNET_MM.alto);
    }
    previewPdf(doc, nombreArchivo);
}
