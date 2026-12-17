import { supabase } from './../../../../../src/services/gtAdapter.js';
import { comprimirImagen } from './../../shared/lib/comprimirImagen.js';
import { errorStorage } from './../libroFiscal/erroresRetencion.js';
import { previewArchivo } from './../../../../../src/services/gtAdapter.js';
import { conEsperaOperacion } from './../../../../../src/services/gtAdapter.js';
export async function previsualizarAdjuntoBuzon(adj) {
    await conEsperaOperacion('Abriendo soporte de la factura…', async () => {
        const url = await obtenerUrlAdjunto(adj.path);
        const nombre = adj.nombreOriginal || adj.nombre || (adj.tipo === 'imagen' ? 'Soporte.jpg' : 'Soporte.pdf');
        previewArchivo(url, nombre);
    });
}
export const MAX_IMAGENES_FACTURA = 4;
export const MAX_PDFS_FACTURA = 2;
export const MAX_TOTAL_ADJUNTOS = 6;
export const MAX_TAMANO_BYTES = 12 * 1024 * 1024;
export const BUCKET_BUZON = 'sd-fiscal-externas';
export const REGLA_BUZON = {
    maxImagenes: MAX_IMAGENES_FACTURA,
    maxPdfs: MAX_PDFS_FACTURA,
    maxTotal: MAX_TOTAL_ADJUNTOS,
    maxBytesPorArchivo: MAX_TAMANO_BYTES,
};
export function esHeic(f) {
    return /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
}
const mensajeHeic = (nombre) => `La foto «${nombre}» está en formato HEIC/HEIF de iPhone y no se puede guardar directamente. `
    + 'En el iPhone, cambia Ajustes › Cámara › Formato a «Más compatible» (así salen en JPG), '
    + 'o abre la foto y súbela como captura de pantalla.';
export function clasificarArchivos(archivos) {
    const imagenes = [];
    const pdfs = [];
    const otros = [];
    for (const f of archivos) {
        if (f.type.startsWith('image/')) {
            imagenes.push(f);
        }
        else if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
            pdfs.push(f);
        }
        else {
            otros.push(f);
        }
    }
    return { imagenes, pdfs, otros };
}
export function validarArchivosFactura(archivosNuevos, imagenesExistentes = 0, pdfsExistentes = 0) {
    const { imagenes, pdfs, otros } = clasificarArchivos(archivosNuevos);
    for (const f of archivosNuevos) {
        if (f.size > MAX_TAMANO_BYTES) {
            return {
                imagenes: [],
                pdfs: [],
                valido: false,
                error: `El archivo «${f.name}» supera el tamaño máximo permitido de 12 MB.`,
            };
        }
    }
    if (otros.length > 0) {
        const heic = otros.find(esHeic);
        return {
            imagenes: [],
            pdfs: [],
            valido: false,
            error: heic
                ? mensajeHeic(heic.name)
                : `El archivo «${otros[0].name}» no es compatible. Solo se admiten imágenes (JPG/PNG) y documentos PDF.`,
        };
    }
    const totalImagenes = imagenesExistentes + imagenes.length;
    if (totalImagenes > MAX_IMAGENES_FACTURA) {
        return {
            imagenes: [],
            pdfs: [],
            valido: false,
            error: `Solo se admiten hasta ${MAX_IMAGENES_FACTURA} imágenes por factura (intentas cargar ${totalImagenes}).`,
        };
    }
    const totalPdfs = pdfsExistentes + pdfs.length;
    if (totalPdfs > MAX_PDFS_FACTURA) {
        return {
            imagenes: [],
            pdfs: [],
            valido: false,
            error: `Solo se admiten 1 o 2 documentos PDF por factura (intentas cargar ${totalPdfs}).`,
        };
    }
    return { imagenes, pdfs, error: null, valido: true };
}
export const validarAdjuntosBuzon = (archivos, imgExist = 0, pdfExist = 0) => validarArchivosFactura(archivos, imgExist, pdfExist);
export const TIPOS_GUARDABLES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export async function prepararImagenesParaSubida(imagenes) {
    const listas = [];
    for (const img of imagenes) {
        let lista = img;
        try {
            lista = await comprimirImagen(img, { maximo: 1920, calidad: 0.82 });
        }
        catch {
        }
        if (!TIPOS_GUARDABLES.includes(lista.type)) {
            throw new Error(esHeic(img)
                ? mensajeHeic(img.name)
                : `La foto «${img.name}» está en un formato que no se puede guardar (solo JPG, PNG o WEBP). Tómala de nuevo con la cámara en formato JPG o haz una captura de pantalla de ella.`);
        }
        listas.push(lista);
    }
    return listas;
}
export async function prepararAdjuntosBuzon(archivos) {
    const { imagenes, pdfs } = clasificarArchivos(archivos);
    const imgsListas = await prepararImagenesParaSubida(imagenes);
    return [...imgsListas, ...pdfs];
}
export async function subirArchivoBuzon(facturaId, archivo) {
    const tipo = archivo.type.startsWith('image/') ? 'imagen' : 'pdf';
    const safeName = archivo.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '.').slice(-150);
    const path = `${facturaId}/${Date.now()}_${safeName}`;
    const { data, error } = await supabase.storage.from(BUCKET_BUZON).upload(path, archivo, {
        upsert: false,
        contentType: archivo.type,
    });
    if (error)
        throw errorStorage(error, `el archivo «${archivo.name}»`);
    return {
        id: crypto.randomUUID(),
        facturaId,
        tipo,
        path: data?.path ?? path,
        nombreOriginal: archivo.name,
        nombre: archivo.name,
        tamanoBytes: archivo.size,
        size: archivo.size,
        mimeType: archivo.type,
        createdAt: new Date().toISOString(),
    };
}
export async function borrarArchivosBuzon(paths) {
    if (!paths.length)
        return;
    const { error } = await supabase.storage.from(BUCKET_BUZON).remove([...paths]);
    if (error)
        throw new Error('No se pudieron borrar los archivos de la factura. Vuelve a intentarlo.');
}
export const MINUTOS_ENLACE_ADJUNTO = 10;
export async function obtenerUrlAdjunto(path) {
    const { data, error } = await supabase.storage.from(BUCKET_BUZON).createSignedUrl(path, MINUTOS_ENLACE_ADJUNTO * 60);
    if (error || !data?.signedUrl)
        throw new Error('No se pudo abrir el archivo: sin permiso, o ya no está guardado.');
    return data.signedUrl;
}
