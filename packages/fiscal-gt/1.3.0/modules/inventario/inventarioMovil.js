import { num } from './../../shared/lib/format.js';
import { fechaHoraVE } from './salidasMina.js';
import { extraerSolicitadoPorDeNota } from './solicitantesMovil.js';
export function nombreDepositoChat(almacen) {
    if (!almacen || almacen === 'General')
        return 'Inventario General';
    return almacen;
}
const pie = (deposito, quien, cuando) => {
    const l = [];
    if (quien)
        l.push(`👷 *Registrado por:* ${quien}`);
    const f = fechaHoraVE(cuando ?? new Date().toISOString());
    if (f)
        l.push(`🕒 ${f}`);
    l.push('', `🏢 SD-BIZ · ${deposito}`);
    return l;
};
const conUnidad = (n, unidad) => `${num(n)}${unidad ? ` ${unidad}` : ''}`;
export function mensajeProductoNuevo(a, quien, cuando) {
    const l = [
        `🆕 *PRODUCTO NUEVO · ${a.deposito.toUpperCase()}*`,
        `🔖 *SKU:* ${a.sku}`,
        '',
        `📦 *Producto:* ${a.nombre}`,
        `🏷 *Categoría:* ${a.categoria}`,
        `🔢 *Cantidad inicial:* ${conUnidad(a.cantidad, a.unidad)}`,
    ];
    if (a.costo && a.costo > 0)
        l.push(`💵 *Costo c/u:* $${num(a.costo)}`);
    if (a.ubicacion?.trim())
        l.push(`📍 *Ubicación:* ${a.ubicacion.trim()}`);
    l.push('', ...pie(a.deposito, quien, cuando));
    return l.join('\n');
}
export function mensajeEntrada(a, quien, cuando) {
    const l = [
        `📥 *ENTRADA · ${a.deposito.toUpperCase()}*`,
        '',
        `📦 *Producto:* ${a.nombre} (${a.sku})`,
        `➕ *Entró:* ${conUnidad(a.cantidad, a.unidad)}`,
        `📊 *Queda en existencia:* ${conUnidad(a.queda, a.unidad)}`,
    ];
    if (a.nota?.trim())
        l.push(`📝 *Nota:* ${a.nota.trim()}`);
    l.push('', ...pie(a.deposito, quien, cuando));
    return l.join('\n');
}
export function mensajeTraslado(t, quien) {
    const o = nombreDepositoChat(t.origen);
    const d = nombreDepositoChat(t.destino);
    const { solicitadoPor, notaLimpia } = extraerSolicitadoPorDeNota(t.nota);
    const l = [
        '🔁 *TRASLADO ENTRE ALMACENES*',
        `🔖 *N°:* ${t.codigo}`,
        '',
        `📦 *Producto:* ${t.nombre}`,
        `🔢 *Cantidad:* ${conUnidad(Number(t.cantidad), t.unidad)}`,
        `📤 *Sale de:* ${o} (${t.sku_origen})`,
        `📥 *Entra a:* ${d} (${t.sku_destino})${t.creado_en_destino ? ' · producto nuevo en ese almacén' : ''}`,
    ];
    if (solicitadoPor || notaLimpia)
        l.push('');
    if (solicitadoPor)
        l.push(`👤 *Solicitado por:* ${solicitadoPor}`);
    if (notaLimpia)
        l.push(`📝 *Nota:* ${notaLimpia}`);
    l.push('', ...pie(o, quien, t.at));
    return l.join('\n');
}
export function mensajeTraslados(ts, quien) {
    if (ts.length === 1)
        return mensajeTraslado(ts[0], quien);
    const t = ts[0];
    const o = nombreDepositoChat(t.origen);
    const d = nombreDepositoChat(t.destino);
    const codigos = ts.map((x) => x.codigo);
    const { solicitadoPor, notaLimpia } = extraerSolicitadoPorDeNota(t.nota);
    const l = [
        '🔁 *TRASLADO ENTRE ALMACENES*',
        `🔖 *N°:* ${codigos.length <= 4 ? codigos.join(', ') : `${codigos[0]} … ${codigos[codigos.length - 1]} (${codigos.length})`}`,
        '',
        `📤 *Sale de:* ${o}`,
        `📥 *Entra a:* ${d}`,
        '',
        `📦 *Productos (${ts.length}):*`,
    ];
    ts.forEach((x, i) => {
        l.push(`${i + 1}. ${x.nombre} — *${conUnidad(Number(x.cantidad), x.unidad)}*${x.creado_en_destino ? ' · nuevo en ese almacén' : ''}`);
    });
    if (solicitadoPor || notaLimpia)
        l.push('');
    if (solicitadoPor)
        l.push(`👤 *Solicitado por:* ${solicitadoPor}`);
    if (notaLimpia)
        l.push(`📝 *Nota:* ${notaLimpia}`);
    l.push('', ...pie(o, quien, t.at));
    return l.join('\n');
}
