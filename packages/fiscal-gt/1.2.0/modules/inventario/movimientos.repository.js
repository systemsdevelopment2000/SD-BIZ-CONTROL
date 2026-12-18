import { supabase } from '#fiscal-producto';
import { findProducto } from './inventario.repository.js';
export const TIPOS_MOVIMIENTO = {
    creacion: { label: 'Alta de producto', icon: '✨', color: 'info' },
    ajuste: { label: 'Ajuste manual', icon: '⚙', color: 'info' },
    entrada: { label: 'Entrada', icon: '⬇', color: 'success' },
    salida: { label: 'Salida', icon: '⬆', color: 'warning' },
    consumo: { label: 'Consumo en proceso', icon: '🔥', color: 'warning' },
    transferencia: { label: 'Transferencia', icon: '↔', color: 'info' },
    fundicion: { label: 'Inicio de producción', icon: '🔥', color: 'warning' },
    fin_fundicion: { label: 'Fin de producción', icon: '✓', color: 'success' },
};
export function calcularPMP(stockPrev, costoPrev, cantidad, precioCompra) {
    const totalQty = stockPrev + cantidad;
    if (totalQty <= 0)
        return precioCompra;
    const base = stockPrev * costoPrev + cantidad * precioCompra;
    return Math.round((base / totalQty) * 10000) / 10000;
}
export async function listMovimientosPorProducto(productoId) {
    const { data, error } = await supabase
        .from('movimientos')
        .select('*')
        .eq('producto_id', productoId)
        .order('at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []);
}
export async function lastMovimientoPorProducto(productoId) {
    const { data, error } = await supabase
        .from('movimientos')
        .select('*')
        .eq('producto_id', productoId)
        .order('at', { ascending: false })
        .limit(1)
        .maybeSingle();
    if (error)
        throw error;
    return (data ?? null);
}
export async function recomputeProductoAgg(productoId) {
    const { data, error } = await supabase
        .from('existencias')
        .select('stock, costo_promedio')
        .eq('producto_id', productoId);
    if (error)
        throw error;
    const rows = (data ?? []);
    const totalStock = rows.reduce((a, r) => a + (Number(r.stock) || 0), 0);
    const valor = rows.reduce((a, r) => a + (Number(r.stock) || 0) * (Number(r.costo_promedio) || 0), 0);
    const patch = { stock: totalStock };
    if (totalStock > 0 && valor > 0)
        patch.precio = Math.round((valor / totalStock) * 100) / 100;
    const { error: pErr } = await supabase.from('productos').update(patch).eq('id', productoId);
    if (pErr)
        throw pErr;
}
export async function registrarMovimiento(input) {
    const precioUnit = input.precio_unitario != null && Number.isFinite(Number(input.precio_unitario))
        ? Number(input.precio_unitario)
        : null;
    const p = {
        producto_id: input.producto_id,
        tipo: input.tipo,
        delta: Number(input.delta) || 0,
        almacen: (input.almacen || '').trim() || null,
        actor: input.actor,
        actor_name: input.actor_name ?? null,
        ref_tipo: input.ref_tipo ?? 'manual',
        ref_id: input.ref_id ?? null,
        ref_codigo: input.ref_codigo ?? null,
        proveedor_id: input.proveedor_id ?? null,
        detalle: input.detalle ?? null,
        destino: input.destino ?? null,
        solicitante: input.solicitante ?? null,
        nota_entrega: input.nota_entrega ?? null,
        fecha_entrega: input.fecha_entrega ?? null,
        precio_unitario: precioUnit,
        at: new Date().toISOString(),
    };
    const { data, error } = await supabase.rpc('registrar_movimiento_stock', { p });
    if (error)
        throw error;
    return data;
}
export async function transferir(input) {
    const cantidad = Math.abs(Number(input.cantidad) || 0);
    if (cantidad <= 0)
        throw new Error('La cantidad a transferir debe ser mayor que 0.');
    if (input.almacenOrigen === input.almacenDestino)
        throw new Error('El almacén de origen y destino deben ser distintos.');
    const { data: exOrigen } = await supabase
        .from('existencias')
        .select('stock, costo_promedio')
        .eq('producto_id', input.producto_id)
        .eq('almacen', input.almacenOrigen)
        .maybeSingle();
    const stockOrigen = Number(exOrigen?.stock) || 0;
    if (cantidad > stockOrigen)
        throw new Error(`Stock insuficiente en ${input.almacenOrigen}. Disponible: ${stockOrigen}.`);
    let costoOrigen = Number(exOrigen?.costo_promedio) || 0;
    if (costoOrigen <= 0) {
        const prod = await findProducto(input.producto_id);
        costoOrigen = Number(prod?.precio) || 0;
    }
    const extra = input.detalle ? ` · ${input.detalle}` : '';
    await registrarMovimiento({
        producto_id: input.producto_id,
        tipo: 'transferencia',
        delta: -cantidad,
        almacen: input.almacenOrigen,
        actor: input.actor,
        actor_name: input.actor_name ?? null,
        detalle: `Transferencia a ${input.almacenDestino}${extra}`,
    });
    await registrarMovimiento({
        producto_id: input.producto_id,
        tipo: 'transferencia',
        delta: cantidad,
        almacen: input.almacenDestino,
        precio_unitario: costoOrigen,
        actor: input.actor,
        actor_name: input.actor_name ?? null,
        detalle: `Transferencia desde ${input.almacenOrigen}${extra}`,
    });
}
export async function listMovimientosRecepcion(desde, hasta) {
    const { data, error } = await supabase
        .from('movimientos')
        .select('*')
        .in('ref_tipo', ['orden', 'compra_directa'])
        .gt('delta', 0)
        .gte('at', `${desde}T00:00:00`)
        .lte('at', `${hasta}T23:59:59`)
        .order('at', { ascending: false })
        .limit(1000);
    if (error)
        throw error;
    return (data ?? []);
}
