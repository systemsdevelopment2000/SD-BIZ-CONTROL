import { supabase } from '#fiscal-producto';
import { registrarMovimiento } from './../inventario/movimientos.repository.js';
import { createProducto, findBySku } from './../inventario/inventario.repository.js';
const TABLE = 'cajas';
const LIBRO = 'movimientos_caja';
function round2(n) { return Math.round(n * 100) / 100; }
async function conSaldoVivo(cajas) {
    if (!cajas.length)
        return cajas;
    const { data, error } = await supabase.from('caja_saldos').select('caja_id, moneda, saldo').in('caja_id', cajas.map((c) => c.id));
    if (error || !data)
        return cajas;
    const suma = new Map();
    for (const r of data) {
        const k = `${r.caja_id}|${r.moneda}`;
        suma.set(k, round2((suma.get(k) ?? 0) + (Number(r.saldo) || 0)));
    }
    return cajas.map((c) => {
        const k = `${c.id}|${c.moneda}`;
        return suma.has(k) ? { ...c, saldo: suma.get(k) } : c;
    });
}
export async function listCajas() {
    const { data, error } = await supabase.from(TABLE).select('*').order('nombre', { ascending: true });
    if (error)
        throw error;
    return conSaldoVivo((data ?? []));
}
export async function listCajasActivas() {
    const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .eq('estado', 'activo')
        .or('tipo.is.null,tipo.neq.centro_acopio')
        .order('nombre', { ascending: true });
    if (error)
        throw error;
    return conSaldoVivo((data ?? []));
}
export async function listCentrosAcopio() {
    const { data, error } = await supabase.from(TABLE).select('*').eq('estado', 'activo').eq('tipo', 'centro_acopio').order('nombre', { ascending: true });
    if (error)
        throw error;
    return (data ?? []);
}
export async function asegurarCentroExternoMgg(actorEmail) {
    const actuales = await listCentrosAcopio();
    if (actuales.some((c) => c.externo && c.empresa_codigo === 'mineral-group')) {
        return actuales;
    }
    try {
        const { data, error } = await supabase
            .from(TABLE)
            .insert({
            nombre: 'MGG · Mineral Group Guayana',
            moneda: 'USD',
            saldo: 0,
            tipo: 'centro_acopio',
            externo: true,
            empresa_codigo: 'mineral-group',
            estado: 'activo',
            created_by: actorEmail ?? null,
        })
            .select('*')
            .single();
        if (!error && data)
            return [...actuales, data].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }
    catch { }
    return listCentrosAcopio().catch(() => actuales);
}
export async function crearCaja(input, actorEmail) {
    const nombre = input.nombre.trim();
    if (!nombre)
        throw new Error('El nombre de la caja es obligatorio');
    const saldo = round2(Number(input.saldoInicial) || 0);
    const { data, error } = await supabase
        .from(TABLE)
        .insert({ nombre, moneda: input.moneda, saldo, tipo: 'caja', created_by: actorEmail ?? null })
        .select('*')
        .single();
    if (error) {
        if (error.code === '23505')
            throw new Error('Ya existe una caja con ese nombre y moneda');
        throw error;
    }
    return data;
}
export async function renombrarCaja(id, nombre) {
    const limpio = nombre.trim();
    if (!limpio)
        throw new Error('El nombre no puede estar vacío');
    const { data, error } = await supabase
        .from(TABLE)
        .update({ nombre: limpio, updated_at: new Date().toISOString() })
        .eq('id', id).select('*').single();
    if (error) {
        if (error.code === '23505')
            throw new Error('Ya existe una caja con ese nombre y moneda');
        throw error;
    }
    return data;
}
export async function deshabilitarCaja(id) {
    const { error } = await supabase.from(TABLE).update({ estado: 'inactivo', updated_at: new Date().toISOString() }).eq('id', id);
    if (error)
        throw error;
}
export async function habilitarCaja(id) {
    const { error } = await supabase.from(TABLE).update({ estado: 'activo', updated_at: new Date().toISOString() }).eq('id', id);
    if (error)
        throw error;
}
async function getCaja(id) {
    const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
    if (error)
        throw error;
    if (!data)
        throw new Error('Caja no encontrada');
    return data;
}
async function aplicarSaldoCaja(cajaId, delta, permitirNegativo) {
    const { data, error } = await supabase.rpc('aplicar_saldo_caja', {
        p_caja_id: cajaId, p_delta: delta, p_permitir_negativo: permitirNegativo,
    });
    if (error)
        throw new Error(error.message || 'No se pudo actualizar el saldo de la caja.');
    const r = data;
    return { saldoAntes: Number(r.saldo_antes) || 0, saldoDespues: Number(r.saldo_despues) || 0, moneda: r.moneda, nombre: r.nombre };
}
async function espejarSaldoGeneral(cajaId, moneda, delta) {
    if (!delta)
        return null;
    const { data } = await supabase.from('caja_saldos')
        .select('id, cuenta, saldo').eq('caja_id', cajaId).eq('moneda', moneda);
    const filas = (data ?? []);
    if (!filas.length)
        return null;
    const elegida = filas.find((f) => f.cuenta === 'general') ??
        (moneda === 'Bs' ? filas.find((f) => f.cuenta === 'juridica') : undefined) ??
        [...filas].sort((a, b) => (Number(b.saldo) || 0) - (Number(a.saldo) || 0))[0];
    const cuenta = String(elegida.cuenta);
    const { data: r, error } = await supabase.rpc('aplicar_saldo_divisa', {
        p_caja_id: cajaId, p_cuenta: cuenta, p_moneda: moneda, p_delta: delta, p_permitir_negativo: true,
    });
    if (error)
        throw new Error(error.message || 'No se pudo espejar el saldo multimoneda.');
    const res = r;
    return {
        cuenta,
        saldoAntes: Number(res.saldo_antes) || 0,
        saldoDespues: Number(res.saldo_despues) || 0,
    };
}
export async function ajustarSaldo(id, nuevoSaldo, motivo, actor, actorName) {
    const caja = await getCaja(id);
    const { data: filasSaldos } = await supabase.from('caja_saldos')
        .select('cuenta, saldo').eq('caja_id', id).eq('moneda', caja.moneda);
    const vivos = (filasSaldos ?? []);
    const saldoAntes = vivos.length
        ? round2(vivos.reduce((acc, r) => acc + (Number(r.saldo) || 0), 0))
        : Number(caja.saldo) || 0;
    const saldoDespues = round2(Number(nuevoSaldo) || 0);
    const delta = round2(saldoDespues - saldoAntes);
    let cuentaMov = null;
    if (vivos.length && delta !== 0) {
        const esp = await espejarSaldoGeneral(id, caja.moneda, delta);
        cuentaMov = esp?.cuenta ?? null;
    }
    await supabase.from(LIBRO).insert({
        caja_id: id, tipo: 'ajuste', monto: Math.abs(delta), moneda: caja.moneda,
        saldo_antes: saldoAntes, saldo_despues: saldoDespues,
        ...(cuentaMov ? { cuenta: cuentaMov } : {}),
        motivo: motivo || 'Ajuste de saldo', actor, actor_name: actorName ?? null,
    });
    const { error } = await supabase.from(TABLE).update({ saldo: saldoDespues, updated_at: new Date().toISOString() }).eq('id', id);
    if (error)
        throw error;
}
export async function ingresarDinero(id, monto, motivo, actor, actorName) {
    const m = round2(Number(monto) || 0);
    if (m <= 0)
        throw new Error('El monto a ingresar debe ser mayor que 0.');
    const { saldoAntes, saldoDespues, moneda } = await aplicarSaldoCaja(id, m, true);
    const esp = await espejarSaldoGeneral(id, moneda, m);
    await supabase.from(LIBRO).insert({
        caja_id: id, tipo: 'ingreso', monto: m, moneda,
        saldo_antes: esp ? esp.saldoAntes : saldoAntes,
        saldo_despues: esp ? esp.saldoDespues : saldoDespues,
        ...(esp ? { cuenta: esp.cuenta } : {}),
        motivo: motivo || 'Ingreso de dinero', actor, actor_name: actorName ?? null,
    });
}
export async function egresarGastoCaja(input) {
    const monto = round2(Number(input.monto) || 0);
    if (monto <= 0)
        throw new Error('El monto debe ser mayor que 0.');
    if (!input.concepto.trim())
        throw new Error('Indica el concepto del gasto.');
    const caja = await getCaja(input.cajaId);
    const { data: filasRaw } = await supabase.from('caja_saldos')
        .select('cuenta, saldo').eq('caja_id', input.cajaId).eq('moneda', caja.moneda);
    const todas = (filasRaw ?? []);
    if (todas.length > 0) {
        const positivas = todas
            .filter((s) => (Number(s.saldo) || 0) > 0)
            .sort((a, b) => (Number(b.saldo) || 0) - (Number(a.saldo) || 0));
        const candidata = positivas.find((s) => s.cuenta === 'general' && (Number(s.saldo) || 0) >= monto - 0.005) ??
            positivas.find((s) => (Number(s.saldo) || 0) >= monto - 0.005) ??
            positivas[0] ??
            todas[0];
        const cuenta = String(candidata.cuenta);
        const { data: r, error: eDiv } = await supabase.rpc('aplicar_saldo_divisa', {
            p_caja_id: input.cajaId, p_cuenta: cuenta, p_moneda: caja.moneda, p_delta: -monto, p_permitir_negativo: false,
        });
        if (eDiv)
            throw new Error(eDiv.message || `Saldo insuficiente en ${caja.nombre}.`);
        const res = r;
        const saldoAntes = Number(res.saldo_antes) || 0;
        const saldoDespues = Number(res.saldo_despues) || 0;
        const { data, error } = await supabase.from(LIBRO).insert({
            caja_id: input.cajaId, tipo: 'salida', monto, moneda: caja.moneda, cuenta,
            saldo_antes: saldoAntes, saldo_despues: saldoDespues,
            motivo: input.concepto.trim(), categoria: input.categoria ?? 'gasto',
            gasto_categoria: input.gastoCategoria?.trim() || null,
            gasto_subcategoria: input.gastoSubcategoria?.trim() || null,
            actor: input.actor, actor_name: input.actorName ?? null,
        }).select('*').single();
        if (error) {
            await supabase.rpc('aplicar_saldo_divisa', {
                p_caja_id: input.cajaId, p_cuenta: cuenta, p_moneda: caja.moneda, p_delta: monto, p_permitir_negativo: true,
            });
            throw error;
        }
        await aplicarSaldoCaja(input.cajaId, -monto, true).catch(() => undefined);
        return data;
    }
    const { saldoAntes, saldoDespues, moneda } = await aplicarSaldoCaja(input.cajaId, -monto, false);
    const { data, error } = await supabase.from(LIBRO).insert({
        caja_id: input.cajaId, tipo: 'salida', monto, moneda,
        saldo_antes: saldoAntes, saldo_despues: saldoDespues,
        motivo: input.concepto.trim(), categoria: input.categoria ?? 'gasto',
        gasto_categoria: input.gastoCategoria?.trim() || null,
        gasto_subcategoria: input.gastoSubcategoria?.trim() || null,
        actor: input.actor, actor_name: input.actorName ?? null,
    }).select('*').single();
    if (error) {
        await aplicarSaldoCaja(input.cajaId, monto, true).catch(() => undefined);
        throw error;
    }
    return data;
}
export async function ingresarDineroCaja(input) {
    const monto = round2(Number(input.monto) || 0);
    if (monto <= 0)
        throw new Error('El monto debe ser mayor que 0.');
    if (!input.concepto.trim())
        throw new Error('Indica el concepto del ingreso.');
    const { saldoAntes, saldoDespues, moneda } = await aplicarSaldoCaja(input.cajaId, monto, true);
    const esp = await espejarSaldoGeneral(input.cajaId, moneda, monto);
    const { data, error } = await supabase.from(LIBRO).insert({
        caja_id: input.cajaId, tipo: 'ingreso', monto, moneda,
        saldo_antes: esp ? esp.saldoAntes : saldoAntes,
        saldo_despues: esp ? esp.saldoDespues : saldoDespues,
        ...(esp ? { cuenta: esp.cuenta } : {}),
        motivo: input.concepto.trim(), categoria: input.categoria ?? 'ingreso',
        actor: input.actor, actor_name: input.actorName ?? null,
    }).select('*').single();
    if (error)
        throw error;
    return data;
}
const CATEGORIAS_VINCULADAS = new Set(['pago_oc', 'reembolso_oc', 'traslado', 'conversion', 'compra_directa', 'servicio_directo', 'reembolso_compra_directa', 'reembolso_servicio_directo', 'reverso', 'conciliacion']);
export function esMovimientoEditable(m) {
    if (!['salida', 'ingreso', 'ajuste'].includes(m.tipo))
        return false;
    const r = m;
    if (r.ref_orden_id || r.ref_caja_id || r.estado_mineral || r.mineral_mov_id)
        return false;
    if (m.categoria && CATEGORIAS_VINCULADAS.has(m.categoria))
        return false;
    return true;
}
function efectoMov(m) {
    return round2(Number(m.saldo_despues) - Number(m.saldo_antes));
}
async function aplicarDeltaSaldo(m, delta) {
    if (!delta)
        return;
    const r = m;
    const cuenta = r.cuenta || null;
    if (cuenta) {
        const { error } = await supabase.rpc('aplicar_saldo_divisa', {
            p_caja_id: m.caja_id, p_cuenta: cuenta, p_moneda: m.moneda, p_delta: delta, p_permitir_negativo: true,
        });
        if (error)
            throw new Error(error.message || 'No se pudo ajustar el saldo multimoneda.');
        return;
    }
    const { moneda } = await aplicarSaldoCaja(m.caja_id, delta, true);
    await espejarSaldoGeneral(m.caja_id, moneda, delta);
}
export async function editarMovimientoCajaManual(input) {
    const m = input.mov;
    if (!esMovimientoEditable(m))
        throw new Error('Este movimiento está vinculado y no se edita aquí: anulalo desde su módulo.');
    const montoNuevo = round2(Number(input.monto) || 0);
    if (m.tipo !== 'ajuste' && montoNuevo <= 0)
        throw new Error('El monto debe ser mayor que 0.');
    const efectoViejo = efectoMov(m);
    let efectoNuevo = efectoViejo;
    if (m.tipo === 'salida')
        efectoNuevo = -montoNuevo;
    else if (m.tipo === 'ingreso')
        efectoNuevo = montoNuevo;
    const diff = round2(efectoNuevo - efectoViejo);
    if (diff !== 0)
        await aplicarDeltaSaldo(m, diff);
    const patch = {
        monto: m.tipo === 'ajuste' ? m.monto : montoNuevo,
        saldo_despues: round2(Number(m.saldo_antes) + efectoNuevo),
        motivo: input.motivo?.trim() || m.motivo,
        gasto_categoria: input.gastoCategoria?.trim() || null,
        gasto_subcategoria: input.gastoSubcategoria?.trim() || null,
    };
    if (input.fecha)
        patch.at = input.fecha;
    const { error } = await supabase.from(LIBRO).update(patch).eq('id', m.id);
    if (error)
        throw error;
}
export async function editarFechaMovimiento(mov, fechaIso) {
    if (!fechaIso)
        throw new Error('Indica la fecha del movimiento.');
    const { error } = await supabase.from(LIBRO).update({ at: fechaIso }).eq('id', mov.id);
    if (error)
        throw error;
    const r = mov;
    const refOrden = r.ref_orden_id;
    const refNomina = r.ref_nomina_renglon_id;
    const tareas = [
        supabase.from('sd_gt_compras').update({ pagada_at: fechaIso }).eq('caja_mov_id', mov.id),
        supabase.from('sd_gt_servicios').update({ pagada_at: fechaIso }).eq('caja_mov_id', mov.id),
        refNomina
            ? supabase.from('nomina_renglones').update({ pagada_en: fechaIso }).eq('id', refNomina)
            : supabase.from('nomina_renglones').update({ pagada_en: fechaIso }).eq('caja_mov_id', mov.id),
    ];
    if (refOrden)
        tareas.push(supabase.from('sd_gt_ordenes').update({ pagada_en: fechaIso }).eq('id', refOrden));
    await Promise.allSettled(tareas);
}
export async function salidaDinero(input) {
    const monto = round2(Number(input.monto) || 0);
    if (monto <= 0)
        throw new Error('El monto debe ser mayor que 0.');
    const { saldoAntes, saldoDespues, moneda } = await aplicarSaldoCaja(input.cajaId, -monto, false);
    const { data, error } = await supabase.from(LIBRO).insert({
        caja_id: input.cajaId, tipo: 'salida', monto, moneda,
        saldo_antes: saldoAntes, saldo_despues: saldoDespues,
        motivo: input.motivo || null, destino: input.destino || null,
        estado_mineral: 'pendiente',
        actor: input.actor, actor_name: input.actorName ?? null,
    }).select('*').single();
    if (error)
        throw error;
    return data;
}
export async function trasladoDinero(input) {
    const monto = round2(Number(input.monto) || 0);
    if (monto <= 0)
        throw new Error('El monto debe ser mayor que 0.');
    if (input.origenId === input.destinoId)
        throw new Error('La caja origen y destino deben ser distintas.');
    const [origen, destino] = await Promise.all([getCaja(input.origenId), getCaja(input.destinoId)]);
    if (origen.moneda !== destino.moneda)
        throw new Error('El traslado debe ser entre cajas de la misma moneda.');
    const o = await aplicarSaldoCaja(input.origenId, -monto, false);
    const d = await aplicarSaldoCaja(input.destinoId, monto, true);
    const motivo = input.motivo?.trim() || null;
    const notaEntrega = input.notaEntrega?.trim() || null;
    const { data: movs, error: e1 } = await supabase.from(LIBRO).insert([
        {
            caja_id: input.origenId, tipo: 'traslado_salida', monto, moneda: origen.moneda,
            saldo_antes: o.saldoAntes, saldo_despues: o.saldoDespues,
            motivo, nota_entrega: notaEntrega, destino: destino.nombre, ref_caja_id: input.destinoId,
            actor: input.actor, actor_name: input.actorName ?? null,
        },
        {
            caja_id: input.destinoId, tipo: 'traslado_entrada', monto, moneda: destino.moneda,
            saldo_antes: d.saldoAntes, saldo_despues: d.saldoDespues,
            motivo, nota_entrega: notaEntrega, destino: origen.nombre, ref_caja_id: input.origenId,
            actor: input.actor, actor_name: input.actorName ?? null,
        },
    ]).select('*');
    if (e1)
        throw e1;
    const ladoSalida = (movs ?? []).find((m) => m.tipo === 'traslado_salida');
    return (ladoSalida ?? (movs ?? [])[0]);
}
function slugSku(nombre) {
    const base = nombre.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16);
    const suf = Math.floor(performance.now() % 100000).toString(36).toUpperCase();
    return `MIN-${base || 'MINERAL'}-${suf}`;
}
export async function conciliarConMineral(input) {
    const cantidad = Number(input.cantidad) || 0;
    if (cantidad <= 0)
        throw new Error('El total de mineral debe ser mayor que 0.');
    const costo = Number(input.costoUnit) || 0;
    let productoId = input.productoId;
    let productoNombre = '';
    if (!productoId) {
        if (!input.productoNuevo?.nombre.trim())
            throw new Error('Indica el mineral recibido.');
        const nombre = input.productoNuevo.nombre.trim().toUpperCase();
        const sku = slugSku(nombre);
        if (await findBySku(sku))
            throw new Error(`Ya existe un producto con el SKU ${sku}.`);
        const prod = await createProducto({
            sku, nombre, categoria: 'MINERALES', unidad: input.productoNuevo.unidad,
            stock: 0, stock_min: 0, precio: costo, almacen: input.almacen, estado: 'activo',
        });
        productoId = prod.id;
        productoNombre = prod.nombre;
    }
    const mov = await registrarMovimiento({
        producto_id: productoId,
        tipo: 'entrada',
        delta: cantidad,
        almacen: input.almacen,
        actor: input.actor,
        actor_name: input.actorName ?? null,
        ref_tipo: 'conciliacion_mineral',
        ref_id: input.movId,
        detalle: `Recepción de mineral por anticipo · ${input.descripcion || ''}`.trim(),
        precio_unitario: costo,
    });
    const { error } = await supabase.from(LIBRO).update({
        estado_mineral: 'conciliada',
        mineral_producto_id: productoId,
        mineral_producto_nombre: productoNombre || null,
        mineral_cantidad: cantidad,
        mineral_unidad: input.unidad,
        mineral_costo_unit: costo,
        mineral_descripcion: input.descripcion || null,
        mineral_mov_id: mov.id,
        conciliada_at: new Date().toISOString(),
    }).eq('id', input.movId);
    if (error)
        throw error;
}
export async function listMovimientosCaja() {
    const { data, error } = await supabase
        .from(LIBRO)
        .select('*, caja:cajas!movimientos_caja_caja_id_fkey(nombre, moneda)')
        .order('at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function listSalidasDinero() {
    const { data, error } = await supabase
        .from(LIBRO)
        .select('*, caja:cajas!movimientos_caja_caja_id_fkey(nombre, moneda)')
        .eq('tipo', 'salida')
        .not('estado_mineral', 'is', null)
        .order('at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function listTrasladosDinero() {
    const { data, error } = await supabase
        .from(LIBRO)
        .select('*, caja:cajas!movimientos_caja_caja_id_fkey(nombre, moneda)')
        .eq('tipo', 'traslado_salida')
        .order('at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
