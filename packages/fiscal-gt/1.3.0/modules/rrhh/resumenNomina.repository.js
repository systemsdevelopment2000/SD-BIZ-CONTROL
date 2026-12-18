import { supabase } from '#fiscal-producto';
const SELECT = '*, periodo:nomina_periodos!nomina_renglones_periodo_id_fkey!inner(id, codigo, nombre, empresa, tipo, periodo_desde, periodo_hasta, tasa_bcv, created_at, eliminado_en)';
const PAGINA = 1000;
export async function listFilasResumen(f) {
    const filas = [];
    for (let desde = 0;; desde += PAGINA) {
        let q = supabase.from('nomina_renglones').select(SELECT).is('periodo.eliminado_en', null);
        if (f.periodoId)
            q = q.eq('periodo_id', f.periodoId);
        if (f.empresa)
            q = q.eq('periodo.empresa', f.empresa);
        const { data, error } = await q.order('created_at', { ascending: true }).order('id', { ascending: true })
            .range(desde, desde + PAGINA - 1);
        if (error)
            throw error;
        const lote = (data ?? []);
        filas.push(...lote);
        if (lote.length < PAGINA)
            break;
    }
    if (!filas.length)
        return filas;
    const idsPersonal = [...new Set(filas.map((x) => x.personal_id).filter((x) => !!x))];
    const idsCaja = [...new Set(filas.map((x) => x.caja_id).filter((x) => !!x))];
    const [ced, cajas] = await Promise.all([
        traerPorIds('personal', 'id, cedula', idsPersonal),
        traerPorIds('cajas', 'id, nombre', idsCaja),
    ]);
    const cedulaDe = new Map(ced.map((p) => [p.id, p.cedula]));
    const cajaDe = new Map(cajas.map((c) => [c.id, c.nombre]));
    return filas.map((x) => ({
        ...x,
        cedula: x.personal_id ? cedulaDe.get(x.personal_id) ?? null : null,
        caja_nombre: x.caja_id ? cajaDe.get(x.caja_id) ?? null : null,
    }));
}
async function traerPorIds(tabla, columnas, ids) {
    const out = [];
    for (let i = 0; i < ids.length; i += 200) {
        const { data, error } = await supabase.from(tabla).select(columnas).in('id', ids.slice(i, i + 200));
        if (error)
            throw error;
        out.push(...(data ?? []));
    }
    return out;
}
