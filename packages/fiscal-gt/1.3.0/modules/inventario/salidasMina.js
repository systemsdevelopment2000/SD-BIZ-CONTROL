import { quienSync } from '#fiscal-producto';
import { norm } from './../../shared/lib/texto.js';
export const MAX_FOTOS_SALIDA_MINA = 4;
export const ETIQUETA_ESTADO_SALIDA_MINA = {
    sin_retorno: 'No retorna',
    por_retornar: 'Por retornar',
    retornada: 'Retornó',
};
const r4 = (v) => Math.round(v * 10000) / 10000;
export function leerCantidad(t) {
    const n = Number(String(t ?? '').trim().replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
}
export function pendienteRetorno(s) {
    if (!s.retorna)
        return 0;
    return Math.max(0, r4(Number(s.cantidad) - Number(s.retornado)));
}
export function errorSalidaMina(d) {
    if (!d.productoId)
        return 'Elige el material.';
    if (!(d.cantidad > 0))
        return 'Escribe cuánto sale.';
    if (d.cantidad > d.stock)
        return `No alcanza: en el depósito hay ${num(d.stock)}.`;
    if (d.motivo.trim().length < 3)
        return 'Escribe el motivo de la salida.';
    if (!d.autorizado.trim())
        return 'Indica quién solicitó la salida.';
    if (d.retorna === null)
        return '¿Retorna? Marca SÍ o NO.';
    return null;
}
export function errorRetornoMina(s, cantidad) {
    const falta = pendienteRetorno(s);
    if (!s.retorna)
        return 'Esa salida no retorna.';
    if (falta <= 0)
        return 'Esa salida ya retornó completa.';
    if (!(cantidad > 0))
        return 'Escribe cuánto retorna.';
    if (cantidad > falta)
        return `Solo faltan ${num(falta)} por retornar.`;
    return null;
}
export function errorFotosSalidaMina(archivos, yaHay = 0) {
    if (yaHay + archivos.length > MAX_FOTOS_SALIDA_MINA)
        return `Se pueden adjuntar hasta ${MAX_FOTOS_SALIDA_MINA} fotos.`;
    const mala = archivos.find((f) => !/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name));
    return mala ? `«${mala.name}» no es una imagen.` : null;
}
export const num = (n) => Number(n ?? 0).toLocaleString('es-VE', { maximumFractionDigits: 4 });
export function textoBuscableSalidaMina(s) {
    const f = fechaHoraVE(s.created_at);
    return norm([
        s.producto_nombre, s.codigo, s.motivo, s.autorizado_por, s.actor_name, s.unidad,
        String(s.cantidad), String(pendienteRetorno(s)), f, f.replace(/\//g, '-'),
    ].filter(Boolean).join(' '));
}
export function filtrarPorRetornar(salidas, buscar) {
    const palabras = norm(buscar).split(/\s+/).filter(Boolean);
    if (!palabras.length)
        return salidas;
    return salidas.filter((s) => { const t = textoBuscableSalidaMina(s); return palabras.every((p) => t.includes(p)); });
}
export function fechaHoraVE(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime()))
        return '';
    const f = new Intl.DateTimeFormat('es-VE', {
        timeZone: 'America/Caracas', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(d);
    const v = (t) => f.find((x) => x.type === t)?.value ?? '';
    return `${v('day')}/${v('month')}/${v('year')} ${v('hour')}:${v('minute')}`;
}
export const esSalidaGeneral = (s) => s.almacen === 'General';
const pie = (quien, cuando, general = false) => {
    const l = [];
    if (quien)
        l.push(`👷 *Registrado por:* ${quien}`);
    const f = fechaHoraVE(cuando);
    if (f)
        l.push(`🕒 ${f}`);
    l.push('', `🏢 SD-BIZ · ${general ? 'Inventario General' : 'Depósito Mina'}`);
    return l;
};
export function mensajeSalidaMina(s, quien) {
    const u = s.unidad ? ` ${s.unidad}` : '';
    const general = esSalidaGeneral(s);
    const lineas = [
        general ? '📤 *SALIDA DE INVENTARIO LOS PINOS*' : '📤 *SALIDA DE DEPÓSITO*',
        `🔖 *N°:* ${s.codigo}`,
        '',
        `📦 *Material:* ${s.producto_nombre}`,
        `🔢 *Cantidad:* ${num(s.cantidad)}${u}`,
        `📝 *Motivo:* ${s.motivo}`,
    ];
    if (s.autorizado_por)
        lineas.push(`👤 *Solicitado por:* ${s.autorizado_por}`);
    lineas.push(s.retorna ? '🔄 *Retorna:* SÍ' : '❌ *Retorna:* NO');
    if (s.fotos.length)
        lineas.push(`📷 *Fotos:* ${s.fotos.length}`);
    lineas.push('', ...pie(quien ?? quienSync(s.actor_name, s.actor), s.created_at, general));
    return lineas.join('\n');
}
export function mensajeRetornoMina(s, cantidad, nota, quien, cuando) {
    const u = s.unidad ? ` ${s.unidad}` : '';
    const falta = pendienteRetorno(s);
    const general = esSalidaGeneral(s);
    const lineas = [
        general ? '📥 *RETORNO AL INVENTARIO GENERAL*' : '📥 *RETORNO AL DEPÓSITO*',
        `🔖 *Salida:* ${s.codigo}`,
        '',
        `📦 *Material:* ${s.producto_nombre}`,
        `🔢 *Retorna:* ${num(cantidad)}${u} de ${num(s.cantidad)}${u}`,
        falta > 0 ? `⏳ *Falta por retornar:* ${num(falta)}${u}` : '✅ *Retornó completo*',
    ];
    if (nota?.trim())
        lineas.push(`📝 *Nota:* ${nota.trim()}`);
    lineas.push('', ...pie(quien, cuando ?? new Date().toISOString(), general));
    return lineas.join('\n');
}
export const MAX_ITEMS_LOTE_MOVIL = 30;
export function rangoCodigos(codigos) {
    if (codigos.length <= 4)
        return codigos.join(', ');
    return `${codigos[0]} … ${codigos[codigos.length - 1]} (${codigos.length})`;
}
export function errorItemsLote(items) {
    if (!items.length)
        return 'Agrega al menos un producto.';
    if (items.length > MAX_ITEMS_LOTE_MOVIL)
        return `Máximo ${MAX_ITEMS_LOTE_MOVIL} productos por vez.`;
    for (const it of items) {
        if (!(it.cantidad > 0))
            return `Escribe la cantidad de ${it.nombre}.`;
        if (it.cantidad > it.stock)
            return `No alcanza ${it.nombre}: hay ${num(it.stock)}${it.unidad ? ` ${it.unidad}` : ''}.`;
    }
    return null;
}
export function mensajeSalidasMina(ss, quien) {
    if (ss.length === 1)
        return mensajeSalidaMina(ss[0], quien);
    const s = ss[0];
    const general = esSalidaGeneral(s);
    const lineas = [
        general ? '📤 *SALIDA DE INVENTARIO LOS PINOS*' : '📤 *SALIDA DE DEPÓSITO*',
        `🔖 *N°:* ${rangoCodigos(ss.map((x) => x.codigo))}`,
        '',
        `📦 *Materiales (${ss.length}):*`,
        ...ss.map((x, i) => `${i + 1}. ${x.producto_nombre} — *${num(x.cantidad)}${x.unidad ? ` ${x.unidad}` : ''}*`),
        '',
        `📝 *Motivo:* ${s.motivo}`,
    ];
    if (s.autorizado_por)
        lineas.push(`👤 *Solicitado por:* ${s.autorizado_por}`);
    lineas.push(s.retorna ? '🔄 *Retorna:* SÍ' : '❌ *Retorna:* NO');
    if (s.fotos.length)
        lineas.push(`📷 *Fotos:* ${s.fotos.length}`);
    lineas.push('', ...pie(quien ?? quienSync(s.actor_name, s.actor), s.created_at, general));
    return lineas.join('\n');
}
