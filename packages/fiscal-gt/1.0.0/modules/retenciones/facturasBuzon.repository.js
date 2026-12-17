import { referenciaBuzon } from './../libroFiscal/documentosBuzon.repository.js';
import { supabase } from './../../../../../src/services/gtAdapter.js';
import { todasLasFilas } from './../../shared/lib/todasLasFilas.js';
import { completarRif, formatearRif } from './../../shared/lib/rif.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { errorRetencion } from './../libroFiscal/erroresRetencion.js';
import { borrarArchivosBuzon, subirArchivoBuzon, validarAdjuntosBuzon } from './adjuntosBuzon.js';
export const TIPOS_DOCUMENTO_BUZON = [
    { valor: 'factura', etiqueta: 'Factura' },
    { valor: 'nota_debito', etiqueta: 'Nota de débito' },
    { valor: 'nota_credito', etiqueta: 'Nota de crédito' },
];
export const rotuloTipoDocumento = (t) => TIPOS_DOCUMENTO_BUZON.find((x) => x.valor === t)?.etiqueta ?? 'Factura';
export function rotuloNumeroFactura(numero) {
    return numero?.trim() ? `N° ${numero.trim()}` : '(sin número)';
}
export function numeralFactura(numero) {
    return numero?.trim() ? `#${numero.trim()}` : '(sin número)';
}
export function ultimaCreacionBuzon(facs) {
    return facs.reduce((max, f) => (f.createdAt > max ? f.createdAt : max), '');
}
const TABLA = 'retencion_facturas_externas';
const redondear = (n) => Math.round(n * 100) / 100;
function mapearFilaFactura(r) {
    const montoTotal = Number(r.monto_total ?? 0);
    const moneda = (r.moneda === 'USD' ? 'USD' : 'Bs');
    const tasa = r.tasa != null ? Number(r.tasa) : null;
    const montoBs = r.monto_bs != null ? Number(r.monto_bs) : (moneda === 'Bs' ? montoTotal : (tasa ? redondear(montoTotal * tasa) : 0));
    const montoUsd = r.monto_usd != null
        ? Number(r.monto_usd)
        : moneda === 'USD' ? montoTotal : (tasa && tasa > 0 ? redondear(montoTotal / tasa) : null);
    return {
        id: String(r.id),
        empresaId: String(r.empresa_id ?? ''),
        empresaNombre: String(r.empresa_nombre ?? ''),
        tipoDocumento: r.tipo_documento || 'factura',
        proveedorNombre: String(r.proveedor_nombre ?? ''),
        proveedorRif: String(r.proveedor_rif ?? ''),
        facturaNumero: String(r.factura_numero ?? ''),
        facturaControl: r.factura_control ? String(r.factura_control) : null,
        facturaFecha: String(r.factura_fecha ?? '').slice(0, 10),
        montoTotal,
        moneda,
        tasa,
        montoBs,
        montoUsd,
        descripcion: String(r.descripcion ?? ''),
        observaciones: r.observaciones ? String(r.observaciones) : null,
        estatus: r.estatus || 'recibida',
        adjuntos: Array.isArray(r.adjuntos) ? r.adjuntos : [],
        createdBy: r.created_by ? String(r.created_by) : null,
        createdByName: r.created_by_name ? String(r.created_by_name) : null,
        createdAt: String(r.created_at ?? ''),
        updatedAt: r.updated_at ? String(r.updated_at) : null,
    };
}
export async function listFacturasBuzon(filtro) {
    try {
        const data = await todasLasFilas((desde, hasta) => {
            let q = supabase.from(TABLA).select('*').order('created_at', { ascending: false }).order('id');
            if (filtro?.empresaId)
                q = q.eq('empresa_id', filtro.empresaId);
            if (filtro?.estatus)
                q = q.eq('estatus', filtro.estatus);
            return q.range(desde, hasta);
        });
        return filtrarPorTexto(data.map(mapearFilaFactura), filtro?.busqueda);
    }
    catch (error) {
        throw errorRetencion(error, 'No se pudieron leer las facturas del buzón.');
    }
}
export function filtrarPorTexto(xs, q) {
    if (!q?.trim())
        return xs;
    const s = q.trim().toLowerCase();
    return xs.filter((f) => f.proveedorNombre.toLowerCase().includes(s) ||
        f.proveedorRif.toLowerCase().includes(s) ||
        f.facturaNumero.toLowerCase().includes(s) ||
        (f.facturaControl && f.facturaControl.toLowerCase().includes(s)) ||
        f.empresaNombre.toLowerCase().includes(s) ||
        f.descripcion.toLowerCase().includes(s));
}
export function faltaEnFacturaBuzon(input, hoy = hoyVenezuela()) {
    if (!input.empresaId)
        return 'Elige la empresa que recibe la factura.';
    if (!input.proveedorNombre?.trim())
        return 'Indica el nombre del proveedor.';
    if (input.proveedorNombre.trim().length > 200)
        return 'El nombre del proveedor va hasta 200 caracteres.';
    if (!TIPOS_DOCUMENTO_BUZON.some((t) => t.valor === input.tipoDocumento))
        return 'Elige el tipo de documento.';
    if ((input.facturaNumero?.trim().length ?? 0) > 40 || (input.facturaControl?.trim().length ?? 0) > 40)
        return 'El número y el control de la factura van hasta 40 caracteres.';
    if (input.facturaFecha) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.facturaFecha))
            return 'La fecha de la factura no es válida.';
        if (input.facturaFecha > hoy)
            return 'La fecha de la factura no puede ser posterior a hoy.';
    }
    if (input.montoTotal != null && (!Number.isFinite(input.montoTotal) || input.montoTotal < 0))
        return 'El monto no puede ser negativo.';
    if (input.tasa != null && !(input.tasa > 0))
        return 'La tasa tiene que ser mayor que 0.';
    if ((input.descripcion?.trim().length ?? 0) > 1000)
        return 'La descripción va hasta 1000 caracteres.';
    if ((input.observaciones?.trim().length ?? 0) > 2000)
        return 'Las observaciones van hasta 2000 caracteres.';
    return null;
}
function datosFacturaBuzon(input) {
    const montoTotal = redondear(input.montoTotal ?? 0);
    const tasa = input.tasa != null ? input.tasa : null;
    const montoBs = input.moneda === 'Bs' ? montoTotal : redondear(montoTotal * (tasa ?? 0));
    const montoUsd = input.moneda === 'USD' ? montoTotal : (tasa && tasa > 0 ? redondear(montoTotal / tasa) : null);
    const rifCompleto = input.proveedorRif?.trim() ? completarRif(input.proveedorRif) : null;
    return {
        tipo_documento: input.tipoDocumento,
        proveedor_nombre: input.proveedorNombre.trim(),
        proveedor_rif: rifCompleto ? formatearRif(rifCompleto) : null,
        factura_numero: input.facturaNumero?.trim() || null,
        factura_control: input.facturaControl?.trim() || null,
        factura_fecha: input.facturaFecha || null,
        monto_total: montoTotal,
        moneda: input.moneda,
        tasa,
        monto_bs: montoBs,
        monto_usd: montoUsd,
        descripcion: input.descripcion?.trim() || null,
        observaciones: input.observaciones?.trim() || null,
    };
}
export async function crearFacturaBuzon(input, { id = crypto.randomUUID(), adjuntos = [] } = {}) {
    const falta = faltaEnFacturaBuzon(input);
    if (falta)
        throw new Error(falta);
    const { data, error } = await supabase.from(TABLA).insert({
        ...datosFacturaBuzon(input),
        id,
        empresa_id: input.empresaId,
        empresa_nombre: input.empresaNombre,
        estatus: 'recibida',
        adjuntos,
    }).select('*');
    if (error)
        throw errorRetencion(error, 'No se pudo guardar la factura.', { unico: 'Esa factura ya está cargada en el buzón.' });
    const fila = (data ?? [])[0];
    if (!fila)
        throw new Error('No se guardó la factura: sin permiso para cargar facturas en el buzón.');
    return mapearFilaFactura(fila);
}
export async function cargarFacturaBuzon(input, archivos, alAvanzar) {
    const falta = faltaEnFacturaBuzon(input);
    if (falta)
        throw new Error(falta);
    if (!archivos.length)
        throw new Error('Agrega al menos un soporte de la factura (una foto o un PDF).');
    const id = crypto.randomUUID();
    const subidos = [];
    try {
        for (let i = 0; i < archivos.length; i += 1) {
            alAvanzar?.(`Subiendo el soporte ${i + 1} de ${archivos.length}…`);
            subidos.push(await subirArchivoBuzon(id, archivos[i]));
        }
        alAvanzar?.('Guardando los datos de la factura…');
        return await crearFacturaBuzon(input, { id, adjuntos: subidos });
    }
    catch (e) {
        const motivo = e instanceof Error ? e.message : String(e);
        try {
            await borrarArchivosBuzon(subidos.map((a) => a.path));
        }
        catch { }
        throw new Error(`No se guardó la factura. ${motivo}`);
    }
}
export async function actualizarFacturaBuzon(original, cambios, opciones) {
    if (!['recibida', 'en_revision'].includes(original.estatus))
        throw new Error('Solo se editan facturas pendientes. Revisa las retenciones emitidas en Control de Retenciones.');
    const input = { ...cambios, empresaId: original.empresaId, empresaNombre: original.empresaNombre };
    const falta = faltaEnFacturaBuzon(input);
    if (falta)
        throw new Error(falta);
    if (input.moneda === 'USD' && (input.montoTotal ?? 0) > 0 && !(input.tasa && input.tasa > 0))
        throw new Error('Indica una tasa positiva para la factura en USD.');
    const conservados = opciones?.adjuntosConservados ? [...opciones.adjuntosConservados] : [...original.adjuntos];
    const archivosNuevos = opciones?.archivosNuevos ?? [];
    const gestionaAdjuntos = opciones?.adjuntosConservados !== undefined || archivosNuevos.length > 0;
    if (gestionaAdjuntos) {
        if (conservados.length + archivosNuevos.length === 0) {
            throw new Error('La factura debe conservar o cargar al menos un soporte (una foto o un PDF).');
        }
        const imgExist = conservados.filter((a) => a.tipo === 'imagen').length;
        const pdfExist = conservados.filter((a) => a.tipo === 'pdf').length;
        const val = validarAdjuntosBuzon(archivosNuevos, imgExist, pdfExist);
        if (!val.valido)
            throw new Error(val.error || 'Revisa los soportes adjuntos.');
    }
    const { data: documentos, error: errorDocumento } = await supabase.from('retencion_documentos').select('id')
        .eq('rol', 'practicada').like('nota', `%${referenciaBuzon(original.id)}%`).limit(1);
    if (errorDocumento)
        throw errorRetencion(errorDocumento, 'No se pudo verificar si la factura tiene retenciones.');
    if (documentos?.length)
        throw new Error('Esta factura ya tiene un documento fiscal asociado. Revisa su corrección en Control de Retenciones para mantener consistentes los comprobantes.');
    const clavesConservadas = new Set(conservados.map((a) => `${a.id}::${a.path}`));
    const removidos = original.adjuntos.filter((a) => !clavesConservadas.has(`${a.id}::${a.path}`));
    const subidos = [];
    try {
        for (let i = 0; i < archivosNuevos.length; i += 1) {
            opciones?.alAvanzar?.(`Subiendo el soporte nuevo ${i + 1} de ${archivosNuevos.length}…`);
            subidos.push(await subirArchivoBuzon(original.id, archivosNuevos[i]));
        }
        if (archivosNuevos.length > 0)
            opciones?.alAvanzar?.('Guardando corrección…');
        const cambioAdjuntos = removidos.length > 0 || subidos.length > 0;
        const payload = cambioAdjuntos
            ? { ...datosFacturaBuzon(input), adjuntos: [...conservados, ...subidos] }
            : datosFacturaBuzon(input);
        let q = supabase.from(TABLA).update(payload).eq('id', original.id).in('estatus', ['recibida', 'en_revision']);
        q = original.updatedAt ? q.eq('updated_at', original.updatedAt) : q.is('updated_at', null);
        const { data, error } = await q.select('*');
        if (error)
            throw errorRetencion(error, 'No se pudo corregir la factura.', { unico: 'Ya existe otra factura con esos datos.' });
        const fila = data?.[0];
        if (!fila)
            throw new Error('No se guardó la corrección: la factura cambió, ya no está pendiente o no tienes permiso de escritura. Actualiza el buzón antes de reintentar.');
        if (removidos.length > 0) {
            try {
                await borrarArchivosBuzon(removidos.map((a) => a.path).filter(Boolean));
            }
            catch {
            }
        }
        return mapearFilaFactura(fila);
    }
    catch (e) {
        if (subidos.length > 0) {
            try {
                await borrarArchivosBuzon(subidos.map((a) => a.path));
            }
            catch { }
        }
        throw e;
    }
}
export async function actualizarEstatusFacturaBuzon(id, nuevoEstatus) {
    const { data, error } = await supabase.from(TABLA)
        .update({ estatus: nuevoEstatus })
        .eq('id', id)
        .select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo cambiar el estado de la factura.');
    if (!data?.length)
        throw new Error('No se cambió el estado: sin permiso para modificar la factura, o ya no existe.');
}
export async function eliminarFacturaBuzon(factura) {
    const { data, error } = await supabase.from(TABLA).delete().eq('id', factura.id).select('id');
    if (error)
        throw errorRetencion(error, 'No se pudo borrar la factura.');
    if (!data?.length)
        throw new Error('No se borró la factura: sin permiso para borrarla, o ya no existe.');
    try {
        await borrarArchivosBuzon(factura.adjuntos.map((a) => a.path).filter(Boolean));
    }
    catch {
        throw new Error('La factura se borró, pero sus soportes no se pudieron quitar del almacenamiento.');
    }
}
