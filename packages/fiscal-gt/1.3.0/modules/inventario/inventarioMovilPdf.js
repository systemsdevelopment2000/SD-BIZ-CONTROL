import { num } from './../../shared/lib/format.js';
import { pendienteRetorno } from './salidasMina.js';
import { nombreDepositoChat } from './inventarioMovil.js';
import { extraerSolicitadoPorDeNota } from './solicitantesMovil.js';
export function costoProducto(p) {
    const pmp = Number(p?.precio_promedio);
    if (Number.isFinite(pmp) && pmp > 0)
        return pmp;
    const precio = Number(p?.precio);
    return Number.isFinite(precio) && precio > 0 ? precio : 0;
}
const base = (q, codigo, at, scope) => ({
    id: codigo,
    codigo,
    scope,
    tipo: 'material',
    estado: 'ejecutada',
    solicitante: q.nombre?.trim() || q.actor || '—',
    actor: q.actor ?? null,
    actor_name: q.nombre ?? null,
    historial: [],
    created_at: at,
    ejecutada_en: at,
});
export function docSalidaMovil(s, producto, almacen, q, opcionesExtra) {
    const sol = base({ actor: s.actor ?? q.actor, nombre: s.actor_name ?? q.nombre }, s.codigo, s.created_at, 'salida');
    sol.id = s.id;
    sol.almacen_origen = nombreDepositoChat(s.almacen || almacen);
    const matchUnidad = /(?:^|·\s*)Unidad:\s*([^·\n]+)/i.exec(s.motivo || '');
    const unidadFinal = opcionesExtra?.unidadSolicitante ?? (matchUnidad ? matchUnidad[1].trim() : null);
    sol.unidad_solicitante = unidadFinal || null;
    sol.motivo = [
        s.motivo?.trim(),
        s.retorna ? 'Retorna: SÍ (queda en «Por retornar»)' : 'Retorna: NO',
        s.fotos?.length ? `Fotos: ${s.fotos.length}` : '',
    ].filter(Boolean).join(' · ');
    sol.items = [{
            producto_id: s.producto_id,
            producto_nombre: s.producto_nombre,
            producto_sku: producto?.sku ?? null,
            unidad: s.unidad ?? producto?.unidad ?? null,
            cantidad: Number(s.cantidad) || 0,
            precio_unit: costoProducto(producto),
        }];
    return { sol, actor: sol.actor ?? null, opciones: { solicitadoPor: s.autorizado_por ?? null, unidadSolicitante: unidadFinal || null } };
}
export function docTrasladoMovil(t, precioUnit, q) {
    const sol = base(q, t.codigo, t.at, 'traslado');
    const { solicitadoPor, notaLimpia } = extraerSolicitadoPorDeNota(t.nota);
    sol.almacen_origen = nombreDepositoChat(t.origen);
    sol.almacen_destino = nombreDepositoChat(t.destino);
    sol.motivo = [
        notaLimpia,
        t.creado_en_destino ? `El producto se creó en ${nombreDepositoChat(t.destino)} (${t.sku_destino})` : '',
    ].filter(Boolean).join(' · ') || null;
    sol.items = [{
            producto_id: t.producto_origen_id,
            producto_nombre: t.nombre,
            producto_sku: t.sku_origen,
            unidad: t.unidad,
            cantidad: Number(t.cantidad) || 0,
            precio_unit: Number(precioUnit) || 0,
        }];
    return { sol, actor: sol.actor ?? null, opciones: { solicitadoPor: solicitadoPor ?? null } };
}
export const codigoEntradaMovil = (movId) => `ENT-${movId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
export function docEntradaMovil(e, q) {
    const sol = base(q, codigoEntradaMovil(e.movId), e.at, 'salida');
    sol.almacen_origen = nombreDepositoChat(e.almacen);
    sol.motivo = e.nota?.trim() || null;
    const precio = Number(e.precioUnit);
    sol.items = [{
            producto_id: e.producto.id,
            producto_nombre: e.producto.nombre,
            producto_sku: e.producto.sku,
            unidad: e.producto.unidad,
            cantidad: Number(e.cantidad) || 0,
            precio_unit: Number.isFinite(precio) && precio > 0 ? precio : costoProducto(e.producto),
        }];
    return {
        sol, actor: sol.actor ?? null,
        opciones: { titulo: 'ORDEN DE ENTRADA', subtitulo: 'Entrada de material', rotuloAlmacen: 'Almacén de entrada', autorizadoPor: null },
    };
}
export function docRetornoMovil(s, cantidad, nota, at, q) {
    const sol = base(q, s.codigo, at, 'salida');
    sol.id = s.id;
    sol.almacen_origen = nombreDepositoChat(s.almacen || 'Depósito Mina');
    const falta = pendienteRetorno(s);
    const u = s.unidad ? ` ${s.unidad}` : '';
    sol.motivo = [
        `Retorno de la salida ${s.codigo} (salió ${num(Number(s.cantidad) || 0)}${u})`,
        falta > 0 ? `Falta por retornar: ${num(falta)}${u}` : 'Retornó completo',
        nota?.trim(),
    ].filter(Boolean).join(' · ');
    sol.items = [{
            producto_id: s.producto_id,
            producto_nombre: s.producto_nombre,
            unidad: s.unidad,
            cantidad: Number(cantidad) || 0,
            precio_unit: 0,
        }];
    return {
        sol, actor: sol.actor ?? null,
        opciones: { titulo: 'ORDEN DE ENTRADA', subtitulo: 'Retorno de material', rotuloAlmacen: 'Almacén de entrada', solicitadoPor: s.autorizado_por ?? null },
    };
}
export const docSalidaPc = (sol) => ({ sol, actor: sol.actor ?? null, opciones: {} });
export async function verDocMovilPdf(d) {
    const [{ descargarOrdenSalidaPdf }, { resolverQuien }] = await Promise.all([
        import('./../salidas/salidaPdf.js'),
        import('#fiscal-producto'),
    ]);
    const quien = await resolverQuien().catch(() => null);
    await descargarOrdenSalidaPdf(d.sol, (email) => (email && quien ? quien(null, email) : email ?? ''), d.opciones);
}
export function docSalidasMovil(ss, producto, almacen, q, opcionesExtra) {
    const primero = docSalidaMovil(ss[0], producto(ss[0].producto_id) ?? null, almacen, q, opcionesExtra);
    if (ss.length === 1)
        return primero;
    const codigos = ss.map((s) => s.codigo);
    primero.sol.codigo = codigos.length <= 4 ? codigos.join(', ') : `${codigos[0]} … ${codigos[codigos.length - 1]}`;
    primero.sol.items = ss.map((s) => {
        const p = producto(s.producto_id) ?? null;
        return {
            producto_id: s.producto_id,
            producto_nombre: s.producto_nombre,
            producto_sku: p?.sku ?? null,
            unidad: s.unidad ?? p?.unidad ?? null,
            cantidad: Number(s.cantidad) || 0,
            precio_unit: costoProducto(p),
        };
    });
    return primero;
}
export function docTrasladosMovil(ts, precioUnit, q) {
    const primero = docTrasladoMovil(ts[0], precioUnit(ts[0].producto_origen_id), q);
    if (ts.length === 1)
        return primero;
    const codigos = ts.map((t) => t.codigo);
    primero.sol.codigo = codigos.length <= 4 ? codigos.join(', ') : `${codigos[0]} … ${codigos[codigos.length - 1]}`;
    const nuevos = ts.filter((t) => t.creado_en_destino).map((t) => `${t.nombre} (${t.sku_destino})`);
    const { solicitadoPor, notaLimpia } = extraerSolicitadoPorDeNota(ts[0].nota);
    primero.sol.motivo = [
        notaLimpia,
        nuevos.length ? `Se crearon en ${nombreDepositoChat(ts[0].destino)}: ${nuevos.join(', ')}` : '',
    ].filter(Boolean).join(' · ') || null;
    primero.opciones = { solicitadoPor: solicitadoPor ?? null };
    primero.sol.items = ts.map((t) => ({
        producto_id: t.producto_origen_id,
        producto_nombre: t.nombre,
        producto_sku: t.sku_origen,
        unidad: t.unidad,
        cantidad: Number(t.cantidad) || 0,
        precio_unit: Number(precioUnit(t.producto_origen_id)) || 0,
    }));
    return primero;
}
