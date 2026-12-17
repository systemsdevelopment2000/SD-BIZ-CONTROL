import { urlFacturaDeOrigen } from './../libroFiscal/documentosOrigen.repository.js';
import { obtenerUrlAdjunto } from './adjuntosBuzon.js';
import { urlRetencion } from './retenciones.repository.js';
export function soporteDeItem(it) {
    return {
        origen: it.origen,
        archivoNombre: it.archivoNombre,
        archivoPath: it.archivoPath,
        rawFacturaOrigen: it.rawFacturaOrigen,
        rawBuzon: it.rawBuzon,
    };
}
export async function urlSoporteCola(s) {
    if (s.origen === 'buzon' && s.archivoPath)
        return obtenerUrlAdjunto(s.archivoPath);
    if (s.origen === 'compras_archivo' && s.rawFacturaOrigen)
        return urlFacturaDeOrigen(s.rawFacturaOrigen);
    if (s.origen === 'compras_orden' && s.archivoPath)
        return urlRetencion(s.archivoPath);
    throw new Error('No se encontró el archivo adjunto');
}
