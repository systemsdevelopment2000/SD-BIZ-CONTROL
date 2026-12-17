import { supabase } from './../../../../../src/services/gtAdapter.js';
import { errorRetencion } from './erroresRetencion.js';
import { aFacturaResumen } from './facturasResumen.repository.js';
export const referenciaBuzon = (id) => `Procedente de Buzón Móvil (ID: ${id})`;
export async function documentosDeBuzon(ids) {
    const out = new Map();
    if (!ids.length)
        return out;
    for (let i = 0; i < ids.length; i += 40) {
        const grupo = ids.slice(i, i + 40);
        if (grupo.some((id) => !/^[a-zA-Z0-9-]+$/.test(id)))
            throw new Error('La referencia de la factura del buzón no es válida.');
        const { data: docs, error } = await supabase.from('retencion_documentos').select('id, nota')
            .eq('rol', 'practicada').or(grupo.map((id) => `nota.like."*${referenciaBuzon(id)}*"`).join(','));
        if (error)
            throw errorRetencion(error, 'No se pudieron leer los documentos del buzón.');
        if (!docs?.length)
            continue;
        const { data, error: err } = await supabase.from('retencion_facturas_resumen').select('*').in('documento_id', docs.map((d) => d.id));
        if (err)
            throw errorRetencion(err, 'No se pudieron leer las decisiones de las facturas del buzón.');
        for (const d of docs) {
            const id = grupo.find((id) => String(d.nota ?? '').includes(referenciaBuzon(id)));
            const resumen = data?.find((r) => r.documento_id === d.id);
            if (id && resumen)
                out.set(id, aFacturaResumen(resumen));
        }
    }
    return out;
}
