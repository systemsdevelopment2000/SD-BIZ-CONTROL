import { supabase } from '#fiscal-producto';
import { round2 } from '#fiscal-producto';
import { DIAS_QUINCENA, calcularQuincena, descontarDelBono, pctValido } from './nominaCalculo.js';
const BUCKET = 'nomina-comprobantes';
const LIBRO = 'movimientos_caja';
const CAJAS = 'cajas';
const SALDOS = 'caja_saldos';
export function labelMotivoNomina(tipo) {
    switch (tipo) {
        case 'vacaciones': return 'Vacaciones';
        case 'liquidacion': return 'Liquidación';
        case 'quincena': return 'Sueldo (quincena)';
        default: return 'Sueldo';
    }
}
export function calcularRenglon(input) {
    const q = calcularQuincena({
        totalMesUsd: Number(input.sueldo_base_mensual) || 0,
        sueldoPct: input.sueldo_pct,
        tasaBs: input.tasa_bs,
        diasTrabajados: input.dias_trabajados,
        diasDescanso: input.dias_descanso ?? 0,
    });
    const dias = Math.max(0, Number(input.dias_trabajados) || 0) + Math.max(0, Number(input.dias_descanso) || 0);
    const factor = dias / DIAS_QUINCENA;
    const sueldo_quincena_usd = round2(q.sueldoQuincenaUsd * factor);
    const bono_quincena_usd = round2(q.bonoQuincenaUsd * factor);
    const salario_bruto = round2(sueldo_quincena_usd + bono_quincena_usd);
    const sueldo_quincena_bs = q.devengadoBs;
    const asignaciones = round2(Number(input.asignaciones) || 0);
    const desc = descontarDelBono(bono_quincena_usd + asignaciones, input.deducciones ?? []);
    const deducs = desc.aplicadas;
    const deduc_anticipos = round2(deducs.filter((d) => d.tipo === 'anticipo').reduce((a, d) => a + d.monto, 0));
    const deduc_prestamos = round2(deducs.filter((d) => d.tipo === 'prestamo').reduce((a, d) => a + d.monto, 0));
    const neto_usd = round2(salario_bruto + asignaciones - deduc_anticipos - deduc_prestamos);
    return {
        salario_bruto, sueldo_quincena_usd, bono_quincena_usd, sueldo_quincena_bs,
        deduc_anticipos, deduc_prestamos, asignaciones, neto_usd,
        deducciones_aplicadas: deducs, bono_neto_usd: desc.bonoNeto, deduccion_sin_cubrir: desc.sinCubrir,
    };
}
async function nextCodigoNomina(empresa) {
    const year = new Date().getFullYear();
    const { data, error } = await supabase.from('nomina_periodos').select('codigo').eq('empresa', empresa);
    if (error)
        throw error;
    const usados = (data ?? [])
        .map((x) => Number(/(\d+)\s*$/.exec(x.codigo ?? '')?.[1] ?? 0))
        .filter((x) => Number.isFinite(x));
    const n = String(Math.max(usados.length, ...usados, 0) + 1).padStart(4, '0');
    return empresa && empresa !== 'SD' ? `NOM-${empresa}-${year}-${n}` : `NOM-${year}-${n}`;
}
export async function cargarNomina(input) {
    const renglones = (input.renglones ?? []).filter((r) => r.personal_id);
    if (!renglones.length)
        throw new Error('No hay personal para cargar en la nómina.');
    const calculados = renglones.map((r) => ({ r, c: calcularRenglon(r) }));
    const total = round2(calculados.reduce((a, x) => a + x.c.neto_usd, 0));
    const empresa = input.empresa ?? 'SD';
    if ((input.tipo || 'quincena') === 'quincena') {
        const abierta = await quincenaAbiertaDe(empresa);
        if (abierta)
            throw new Error(`No se puede cargar otra nómina: la ${abierta.codigo}${abierta.nombre ? ` (${abierta.nombre})` : ''} todavía no está cerrada. Termina de pagarla o elimínala primero.`);
    }
    const codigo = await nextCodigoNomina(empresa);
    const { data: per, error: pErr } = await supabase.from('nomina_periodos').insert({
        codigo,
        empresa,
        nombre: input.nombre?.trim() || null,
        tipo: input.tipo || 'quincena',
        periodo_desde: input.periodo_desde || null,
        periodo_hasta: input.periodo_hasta || null,
        dias_base: input.dias_base ?? 15,
        sueldo_pct: pctValido(input.sueldo_pct),
        tasa_bcv: input.tasa_bcv ?? null,
        tasa_brl: input.tasa_brl && input.tasa_brl > 0 ? input.tasa_brl : null,
        tasa_brl_fecha: input.tasa_brl && input.tasa_brl > 0 ? (input.tasa_brl_fecha ?? null) : null,
        estado: 'cargada',
        total_usd: total,
        notas: input.notas?.trim() || null,
        creada_por: input.actorEmail,
        actor_name: input.actorName ?? null,
    }).select('*').single();
    if (pErr)
        throw pErr;
    const periodo = per;
    const filas = calculados.map(({ r, c }) => ({
        periodo_id: periodo.id,
        personal_id: r.personal_id,
        nombre: r.nombre,
        cargo: r.cargo ?? null,
        departamento: r.departamento ?? null,
        sueldo_base_mensual: round2(Number(r.sueldo_base_mensual) || 0),
        dias_trabajados: Number(r.dias_trabajados) || 0,
        dias_descanso: Number(r.dias_descanso) || 0,
        sueldo_pct: pctValido(r.sueldo_pct ?? input.sueldo_pct),
        tasa_bs: r.tasa_bs ?? input.tasa_bcv ?? null,
        sueldo_quincena_usd: c.sueldo_quincena_usd,
        bono_quincena_usd: c.bono_quincena_usd,
        sueldo_quincena_bs: c.sueldo_quincena_bs,
        salario_bruto: c.salario_bruto,
        asignaciones: c.asignaciones,
        deduc_anticipos: c.deduc_anticipos,
        deduc_prestamos: c.deduc_prestamos,
        deducciones: c.deducciones_aplicadas,
        neto_usd: c.neto_usd,
        estado: 'por_pagar',
    }));
    const { error: rErr } = await supabase.from('nomina_renglones').insert(filas);
    if (rErr) {
        await supabase.from('nomina_periodos').delete().eq('id', periodo.id);
        throw rErr;
    }
    return periodo;
}
export async function listNominas(empresa, opts = {}) {
    let q = supabase.from('nomina_periodos').select('*');
    q = opts.papelera
        ? q.not('eliminado_en', 'is', null).order('eliminado_en', { ascending: false })
        : q.is('eliminado_en', null).order('created_at', { ascending: false });
    if (empresa)
        q = q.eq('empresa', empresa);
    const { data: pers, error } = await q;
    if (error)
        throw error;
    const periodos = (pers ?? []);
    if (!periodos.length)
        return [];
    const { data: regs, error: rErr } = await supabase.from('nomina_renglones').select('periodo_id, estado')
        .in('periodo_id', periodos.map((p) => p.id));
    if (rErr)
        throw rErr;
    const rows = (regs ?? []);
    return periodos.map((p) => {
        const mios = rows.filter((r) => r.periodo_id === p.id);
        const pagados = mios.filter((r) => r.estado === 'pagada').length;
        return { ...p, total_renglones: mios.length, pagados, pendientes: mios.length - pagados };
    });
}
export async function listRenglones(periodoId) {
    const { data, error } = await supabase.from('nomina_renglones').select('*').eq('periodo_id', periodoId).order('nombre', { ascending: true });
    if (error)
        throw error;
    return (data ?? []);
}
export async function listRenglonesPorPagar() {
    const { data, error } = await supabase
        .from('nomina_renglones')
        .select('*, periodo:nomina_periodos!nomina_renglones_periodo_id_fkey!inner(codigo, empresa, tipo, periodo_desde, periodo_hasta, tasa_bcv, eliminado_en)')
        .eq('estado', 'por_pagar')
        .is('periodo.eliminado_en', null)
        .order('created_at', { ascending: true });
    if (error)
        throw error;
    return (data ?? []);
}
export async function getRenglonById(id) {
    const { data, error } = await supabase
        .from('nomina_renglones')
        .select('*, periodo:nomina_periodos!nomina_renglones_periodo_id_fkey(codigo, empresa, tipo, periodo_desde, periodo_hasta, tasa_bcv)')
        .eq('id', id)
        .maybeSingle();
    if (error)
        throw error;
    return (data ?? null);
}
export async function countRenglonesPorPagar() {
    const { count, error } = await supabase.from('nomina_renglones')
        .select('id, periodo:nomina_periodos!nomina_renglones_periodo_id_fkey!inner(eliminado_en)', { count: 'exact', head: true })
        .eq('estado', 'por_pagar')
        .is('periodo.eliminado_en', null);
    if (error)
        throw error;
    return count ?? 0;
}
export async function listHistoricoPersona(personalId) {
    const { data, error } = await supabase
        .from('nomina_renglones')
        .select('*, periodo:nomina_periodos!nomina_renglones_periodo_id_fkey(codigo, tipo, periodo_desde, periodo_hasta, tasa_bcv)')
        .eq('personal_id', personalId)
        .order('created_at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function subirComprobanteNomina(renglonId, file) {
    const safe = file.name.replace(/[^\w.-]+/g, '_');
    const path = `${renglonId}/${safe}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true, contentType: file.type || 'application/pdf' });
    if (error)
        throw error;
    return path;
}
export async function urlComprobanteNomina(path) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
    if (error)
        throw error;
    return data.signedUrl;
}
function limpiarSeriales(seriales) {
    const out = [];
    for (const s of seriales ?? []) {
        const v = String(s ?? '').trim();
        if (v && !out.includes(v))
            out.push(v);
    }
    return out;
}
export async function eliminarNomina(periodoId, motivo, actorEmail, actorName) {
    const m = (motivo ?? '').trim();
    if (!m)
        throw new Error('Indica el motivo para eliminar la nómina.');
    const { data: regs, error } = await supabase.from('nomina_renglones').select('estado').eq('periodo_id', periodoId);
    if (error)
        throw error;
    if ((regs ?? []).some((r) => r.estado === 'pagada')) {
        throw new Error('No se puede eliminar: ya tiene pagos realizados.');
    }
    const { data, error: uErr } = await supabase.from('nomina_periodos').update({
        eliminado_en: new Date().toISOString(),
        eliminado_por: actorEmail,
        eliminado_por_nombre: actorName ?? null,
        eliminado_motivo: m,
    }).eq('id', periodoId).is('eliminado_en', null).select('id');
    if (uErr)
        throw uErr;
    if (!data?.length)
        throw new Error('No se pudo enviar la nómina a la papelera. Revisa si sigue activa y tienes permiso.');
}
export async function recuperarNomina(periodoId) {
    const { data, error } = await supabase.from('nomina_periodos')
        .update({ eliminado_en: null }).eq('id', periodoId).select('id');
    if (error)
        throw error;
    if (!data?.length)
        throw new Error('No se pudo recuperar la nómina (¿sin permiso?).');
}
export async function vaciarPapeleraNomina(ids) {
    if (!ids.length)
        return 0;
    const { data, error } = await supabase.rpc('nomina_vaciar_papelera', { p_ids: ids });
    if (error)
        throw new Error(error.message);
    return Number(data) || 0;
}
export async function quincenaAbiertaDe(empresa) {
    const { data, error } = await supabase.from('nomina_periodos').select('*')
        .eq('empresa', empresa).eq('tipo', 'quincena').neq('estado', 'pagada').is('eliminado_en', null)
        .order('created_at', { ascending: true }).limit(1);
    if (error)
        throw error;
    return ((data ?? [])[0] ?? null);
}
export function montoVacacion(sueldoMensual, dias) {
    return round2(((Number(sueldoMensual) || 0) / 30) * (Number(dias) || 0));
}
export async function procesarVacacion(input) {
    const dias = Number(input.dias) || 0;
    if (dias <= 0)
        throw new Error('Indica los días de vacaciones.');
    const sueldo = Number(input.persona.sueldo_base) || 0;
    if (sueldo <= 0)
        throw new Error('El trabajador no tiene sueldo base cargado.');
    const c = calcularRenglon({ sueldo_base_mensual: sueldo, dias_trabajados: dias });
    const empresa = input.persona.empresa ?? 'SD';
    const codigo = await nextCodigoNomina(empresa);
    const notas = `Vacaciones ${input.persona.nombre} ${input.persona.apellido}`.trim() + (input.desde ? ` (${input.desde}${input.hasta ? ` → ${input.hasta}` : ''})` : '');
    const { data: per, error: pErr } = await supabase.from('nomina_periodos').insert({
        codigo, empresa, tipo: 'vacaciones', periodo_desde: input.desde || null, periodo_hasta: input.hasta || null,
        dias_base: dias, estado: 'cargada', total_usd: c.neto_usd, notas,
        creada_por: input.actorEmail, actor_name: input.actorName ?? null,
    }).select('id').single();
    if (pErr)
        throw pErr;
    const periodoId = per.id;
    const { data: ren, error: rErr } = await supabase.from('nomina_renglones').insert({
        periodo_id: periodoId,
        personal_id: input.persona.id,
        nombre: `${input.persona.nombre} ${input.persona.apellido}`.trim(),
        cargo: input.persona.cargo ?? null, departamento: input.persona.departamento ?? null,
        sueldo_base_mensual: round2(sueldo), dias_trabajados: dias,
        salario_bruto: c.salario_bruto, neto_usd: c.neto_usd, estado: 'por_pagar',
    }).select('id').single();
    if (rErr) {
        await supabase.from('nomina_periodos').delete().eq('id', periodoId);
        throw rErr;
    }
    return { renglonId: ren.id, periodoId, neto: c.neto_usd };
}
