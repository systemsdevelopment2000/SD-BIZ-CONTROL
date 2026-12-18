import { norm } from './../../shared/lib/texto.js';
import { depositoDe, resolverDeposito } from './depositos.js';
const CONECTORES = new Set(['a', 'al', 'de', 'del', 'el', 'la', 'las', 'los', 'para', 'por', 'y']);
export function tokensBusquedaProducto(texto) {
    const tokens = norm(texto).split(/\s+/).filter(Boolean);
    const utiles = tokens.filter((t) => !CONECTORES.has(t));
    return utiles.length ? utiles : tokens;
}
export function textoBusquedaProducto(p) {
    return [
        p.sku, p.nombre, p.nombre_busqueda, p.nombre_busq, p.marca, p.modelo,
        p.serial, p.codigo, p.numero, p.unidad, p.categoria, p.descripcion, p.ubicacion,
        ...(p.sku_anteriores ?? []),
    ].map((campo) => norm(String(campo ?? ''))).join(' ');
}
export function coincideBusquedaProducto(p, busqueda) {
    const tokens = tokensBusquedaProducto(busqueda);
    if (!tokens.length)
        return true;
    const texto = textoBusquedaProducto(p);
    return tokens.every((token) => texto.includes(token));
}
export function rutaDetalleProducto(p) {
    const deposito = resolverDeposito(depositoDe(p));
    return `${deposito.ruta}?detalle=${encodeURIComponent(p.id)}`;
}
