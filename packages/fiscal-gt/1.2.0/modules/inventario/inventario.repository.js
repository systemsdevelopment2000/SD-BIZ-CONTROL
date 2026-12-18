import { supabase } from '#fiscal-producto';
import { esCategoriaReal, MENSAJE_CATEGORIA_OBLIGATORIA } from './categoriaReal.js';
import { ALMACEN_MINA, esDelDeposito } from './depositos.js';
import { filtrarParecidosDelDeposito } from './duplicadosDeposito.js';
export const CATEGORIAS_DEFAULT = [
    'Explosivos',
    'EPP',
    'Herramientas',
    'Maquinaria',
    'Lubricantes',
    'Reactivos',
    'Repuestos',
    'Logística',
];
export const CATEGORIAS = CATEGORIAS_DEFAULT;
export const UNIDADES_DEFAULT = ['und', 'kg', 'l', 'm', 'par', 'saco', 'tambor', 'caja'];
export const UNIDADES = UNIDADES_DEFAULT;
export function prefijoCategoria(categoria, productos = []) {
    const counts = new Map();
    productos
        .filter((p) => p.categoria === categoria && p.sku)
        .forEach((p) => {
        const m = String(p.sku).match(/^([A-Za-z]+)/);
        if (m) {
            const pre = m[1].toUpperCase();
            counts.set(pre, (counts.get(pre) ?? 0) + 1);
        }
    });
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top)
        return top[0];
    const norm = categoria
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z]/g, '')
        .toUpperCase();
    return norm.slice(0, 3) || 'GEN';
}
export function siguienteSku(categoria, productos = []) {
    const prefijo = prefijoCategoria(categoria, productos);
    const re = new RegExp(`^${prefijo}[-_]?(\\d+)$`, 'i');
    let max = 0;
    productos.forEach((p) => {
        const m = String(p.sku ?? '').match(re);
        if (m)
            max = Math.max(max, parseInt(m[1], 10));
    });
    return `${prefijo}-${String(max + 1).padStart(3, '0')}`;
}
const fmtSku = (prefijo, n) => `${prefijo}-${String(n).padStart(3, '0')}`;
async function prefijoDeCategoria(categoria, productos = []) {
    const { data, error } = await supabase.rpc('prefijo_categoria', { p_categoria: categoria });
    if (error || !data)
        return prefijoCategoria(categoria, productos);
    return String(data);
}
export async function peekSku(categoria, productos = []) {
    const prefijo = await prefijoDeCategoria(categoria, productos);
    const { data, error } = await supabase.rpc('peek_sku', { p_prefijo: prefijo });
    if (error)
        throw error;
    return fmtSku(prefijo, Number(data) || 1);
}
export async function nextSku(categoria, productos = []) {
    const prefijo = await prefijoDeCategoria(categoria, productos);
    const { data, error } = await supabase.rpc('next_sku', { p_prefijo: prefijo, p_n: 1 });
    if (error)
        throw error;
    return fmtSku(prefijo, Number(data) || 1);
}
export async function reservarSkus(categoria, n, productos = []) {
    if (n <= 0)
        return [];
    const prefijo = await prefijoDeCategoria(categoria, productos);
    const { data, error } = await supabase.rpc('next_sku', { p_prefijo: prefijo, p_n: n });
    if (error)
        throw error;
    const start = Number(data) || 1;
    return Array.from({ length: n }, (_, i) => fmtSku(prefijo, start + i));
}
import { addTaxonomia, deleteTaxonomia, listTaxonomia, renameTaxonomia } from './../../shared/lib/taxonomias.js';
export async function getCategorias(fromProductos = []) {
    const set = new Set();
    try {
        const extras = await listTaxonomia('inventario.categoria');
        extras.forEach((c) => set.add(c));
    }
    catch { }
    fromProductos.forEach((p) => p.categoria && set.add(p.categoria));
    if (set.size === 0)
        CATEGORIAS_DEFAULT.forEach((c) => set.add(c));
    return Array.from(set).filter(esCategoriaReal).sort((a, b) => a.localeCompare(b, 'es-VE'));
}
export async function addCategoria(nombre, actorEmail) {
    if (!esCategoriaReal(nombre))
        throw new Error(MENSAJE_CATEGORIA_OBLIGATORIA);
    return addTaxonomia('inventario.categoria', nombre, actorEmail);
}
export async function renombrarCategoria(oldNombre, newNombre, actorEmail) {
    const oldClean = oldNombre.trim();
    const newClean = newNombre.trim();
    if (!oldClean || !newClean)
        throw new Error('Nombres vacíos');
    if (oldClean === newClean)
        return 0;
    await renameTaxonomia('inventario.categoria', oldClean, newClean, actorEmail);
    await supabase.rpc('renombrar_prefijo_categoria', { p_old: oldClean, p_new: newClean });
    const { data, error } = await supabase
        .from('productos')
        .update({ categoria: newClean })
        .eq('categoria', oldClean)
        .select('id');
    if (error)
        throw error;
    return (data ?? []).length;
}
export async function eliminarCategoria(nombre) {
    const { count, error } = await supabase
        .from('productos')
        .select('id', { count: 'exact', head: true })
        .eq('categoria', nombre);
    if (error)
        throw error;
    if ((count ?? 0) > 0)
        throw new Error(`No se puede eliminar: ${count} producto(s) usan esta categoría`);
    await deleteTaxonomia('inventario.categoria', nombre);
}
export async function getUnidades(fromProductos = []) {
    const porClave = new Map();
    const agregar = (u) => {
        const v = (u ?? '').trim();
        if (!v)
            return;
        const k = v.toLowerCase();
        if (!porClave.has(k))
            porClave.set(k, v);
    };
    try {
        const extras = await listTaxonomia('inventario.unidad');
        extras.forEach(agregar);
    }
    catch { }
    if (fromProductos.length > 0) {
        fromProductos.forEach((p) => agregar(p.unidad));
    }
    else {
        try {
            const { data } = await supabase.from('productos').select('unidad');
            (data ?? []).forEach((r) => agregar(r.unidad));
        }
        catch { }
    }
    if (porClave.size === 0)
        UNIDADES_DEFAULT.forEach(agregar);
    return Array.from(porClave.values()).sort((a, b) => a.localeCompare(b, 'es-VE'));
}
export async function addUnidad(nombre, actorEmail) {
    return addTaxonomia('inventario.unidad', nombre, actorEmail);
}
export async function renombrarUnidad(oldNombre, newNombre, actorEmail) {
    const oldClean = oldNombre.trim();
    const newClean = newNombre.trim();
    if (!oldClean || !newClean)
        throw new Error('Nombres vacíos');
    if (oldClean === newClean)
        return 0;
    await renameTaxonomia('inventario.unidad', oldClean, newClean, actorEmail);
    const { data, error } = await supabase
        .from('productos')
        .update({ unidad: newClean })
        .eq('unidad', oldClean)
        .select('id');
    if (error)
        throw error;
    return (data ?? []).length;
}
export async function contarProductosPorCategoria() {
    const { data, error } = await supabase.from('productos').select('categoria');
    if (error)
        throw error;
    return (data ?? []).reduce((acc, row) => {
        const c = row.categoria;
        if (c)
            acc[c] = (acc[c] ?? 0) + 1;
        return acc;
    }, {});
}
export async function contarProductosPorUnidad() {
    const { data, error } = await supabase.from('productos').select('unidad');
    if (error)
        throw error;
    return (data ?? []).reduce((acc, row) => {
        const u = row.unidad;
        if (u)
            acc[u] = (acc[u] ?? 0) + 1;
        return acc;
    }, {});
}
export async function eliminarUnidad(nombre) {
    const { count, error } = await supabase
        .from('productos')
        .select('id', { count: 'exact', head: true })
        .eq('unidad', nombre);
    if (error)
        throw error;
    if ((count ?? 0) > 0)
        throw new Error(`No se puede eliminar: ${count} producto(s) usan esta medida`);
    await deleteTaxonomia('inventario.unidad', nombre);
}
export async function listProductosPorIds(ids) {
    const limpios = [...new Set(ids.filter(Boolean))];
    if (!limpios.length)
        return [];
    const { data, error } = await supabase.from('productos').select('*').in('id', limpios);
    if (error)
        throw error;
    return (data ?? []);
}
let productosEnCurso = null;
async function cargarProductos() {
    const LOTE = 1000;
    const todos = [];
    for (let desde = 0;; desde += LOTE) {
        const { data, error } = await supabase
            .from('productos')
            .select('*')
            .order('nombre', { ascending: true })
            .order('id', { ascending: true })
            .range(desde, desde + LOTE - 1);
        if (error)
            throw error;
        const pagina = (data ?? []);
        todos.push(...pagina);
        if (pagina.length < LOTE)
            break;
    }
    return todos.sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es', { sensitivity: 'base', numeric: true }));
}
export async function listProductosTodosLosDepositos() {
    return cargarProductos();
}
export function listProductos(deposito = 'general') {
    if (!productosEnCurso) {
        const pedido = cargarProductos();
        productosEnCurso = pedido;
        const soltar = () => { if (productosEnCurso === pedido)
            productosEnCurso = null; };
        pedido.then(soltar, soltar);
    }
    return productosEnCurso.then((ps) => ps.filter((p) => esDelDeposito(p, deposito)));
}
export async function findProducto(id) {
    const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('id', id)
        .maybeSingle();
    if (error)
        throw error;
    return (data ?? null);
}
export async function findBySku(sku) {
    const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('sku', sku)
        .maybeSingle();
    if (error)
        throw error;
    return (data ?? null);
}
export async function createProducto(input) {
    const { data, error } = await supabase
        .from('productos')
        .insert(input)
        .select('*')
        .single();
    if (error) {
        if (error.code === '23505' && /nombre_sin_acentos|nombre_unico_por_deposito/.test(error.message ?? '')) {
            const donde = input.almacen === ALMACEN_MINA ? 'el Depósito Mina' : 'el inventario';
            throw new Error(`Ya existe un producto llamado «${input.nombre}» en ${donde} (los acentos y las mayúsculas no cuentan: ` +
                `si está cargado como «PLÁTANO», no se puede crear «PLATANO»). Búscalo en ${donde} y usa ese.`);
        }
        throw error;
    }
    const prod = data;
    const almacen = (input.almacen ?? '').trim();
    if (almacen) {
        const { error: exErr } = await supabase
            .from('existencias')
            .upsert({
            producto_id: prod.id,
            almacen,
            stock: Math.max(0, Number(input.stock) || 0),
            costo_promedio: Math.max(0, Number(input.precio) || 0),
            updated_at: new Date().toISOString(),
        }, { onConflict: 'producto_id,almacen', ignoreDuplicates: true });
        if (exErr)
            throw exErr;
    }
    return prod;
}
export async function updateProducto(id, patch) {
    let precioAnterior = null;
    if (patch.precio !== undefined) {
        const { data: prev } = await supabase.from('productos').select('precio').eq('id', id).maybeSingle();
        precioAnterior = prev ? Number(prev.precio) : null;
    }
    const { data, error } = await supabase
        .from('productos')
        .update(patch)
        .eq('id', id)
        .select('*')
        .single();
    if (error)
        throw error;
    if (patch.precio !== undefined && Number.isFinite(Number(patch.precio)) && Number(patch.precio) !== precioAnterior) {
        const nuevoCosto = Math.round((Number(patch.precio) || 0) * 10000) / 10000;
        const almacenProd = data.almacen ?? 'General';
        const { error: eEx } = await supabase
            .from('existencias')
            .update({ costo_promedio: nuevoCosto, updated_at: new Date().toISOString() })
            .eq('producto_id', id)
            .eq('almacen', almacenProd);
        if (eEx)
            throw eEx;
    }
    return data;
}
export async function fijarCostoProducto(id, precio, actor, actorName) {
    const { data, error } = await supabase.rpc('fijar_costo_producto', {
        p_producto_id: id,
        p_precio: Math.round((Number(precio) || 0) * 100) / 100,
        p_actor: actor ?? null,
        p_actor_name: actorName ?? null,
    });
    if (error)
        throw error;
    return data;
}
export async function cambiarMedidaProducto(id, unidad) {
    const u = unidad.trim();
    if (!u)
        throw new Error('La medida no puede estar vacía');
    const { data, error } = await supabase
        .from('productos')
        .update({ unidad: u, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
    if (error)
        throw error;
    return data;
}
export async function setEstadoProducto(id, estado) {
    return updateProducto(id, { estado });
}
export async function _setStockRaw(id, nuevoStock) {
    const { error } = await supabase
        .from('productos')
        .update({ stock: nuevoStock })
        .eq('id', id);
    if (error)
        throw error;
}
export async function listRecepcionesFinalizadas() {
    const { data, error } = await supabase
        .from('sd_gt_ordenes')
        .select('*')
        .eq('estado', 'finalizada')
        .or('tipo.is.null,tipo.neq.servicio')
        .order('created_at', { ascending: false });
    if (error)
        throw error;
    return (data ?? []).filter((o) => o.tipo !== 'servicio' &&
        !(o.codigo || '').toUpperCase().startsWith('CS-') &&
        !(o.oc_codigo || '').toUpperCase().startsWith('CS-'));
}
export async function listRecepcionesPorMarcar() {
    const { data, error } = await supabase
        .from('sd_gt_ordenes')
        .select('*')
        .is('recibida_en', null)
        .in('estado', ['por_recibir', 'pagada'])
        .or('tipo.is.null,tipo.neq.servicio')
        .order('created_at', { ascending: true });
    if (error)
        throw error;
    return (data ?? []).filter((o) => o.tipo !== 'servicio' &&
        !(o.codigo || '').toUpperCase().startsWith('CS-') &&
        !(o.oc_codigo || '').toUpperCase().startsWith('CS-'));
}
export async function contarRecepcionesPorMarcar() {
    const { count, error } = await supabase
        .from('sd_gt_ordenes')
        .select('id', { count: 'exact', head: true })
        .is('recibida_en', null)
        .in('estado', ['por_recibir', 'pagada'])
        .or('tipo.is.null,tipo.neq.servicio');
    if (error)
        throw error;
    return count ?? 0;
}
export async function buscarProductosParecidos(nombre, categoria, opciones) {
    const n = (nombre ?? '').trim();
    if (n.length < 3)
        return [];
    const almacen = opciones?.almacen?.trim() || null;
    const { data, error } = await supabase.rpc('productos_parecidos', {
        p_nombre: n,
        p_categoria: categoria ?? null,
        p_limite: almacen ? 20 : 6,
    });
    if (error)
        return [];
    const filas = (data ?? []);
    const candidatos = almacen
        ? filtrarParecidosDelDeposito(filas, almacen)
        : filas.filter((r) => r.almacen !== ALMACEN_MINA);
    return candidatos.slice(0, 6).map((r) => ({
        ...r,
        stock: Number(r.stock) || 0,
        parecido: Number(r.parecido) || 0,
    }));
}
