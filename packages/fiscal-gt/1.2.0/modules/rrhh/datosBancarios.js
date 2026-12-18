import { labelBanco } from './../../shared/lib/bancos.js';
export function leerDatosBinanceCuenta(c) {
    const legado = (c.usuario ?? '').trim();
    const legadoEsCorreo = legado.includes('@');
    const legadoEsId = !legadoEsCorreo && /^\d{4,}$/.test(legado);
    const legadoEsAlias = !!legado && !legadoEsCorreo && !legadoEsId;
    const nombre = (c.binance_nombre ?? '').trim();
    const correo = (c.binance_correo ?? '').trim() || (legadoEsCorreo ? legado : '');
    const alias = (c.binance_alias ?? '').trim() || (legadoEsAlias ? legado : '');
    const id = (c.binance_id ?? '').trim() || (legadoEsId ? legado : '');
    const trc20 = (c.trc20 ?? '').trim() || (c.tipo === 'binance' ? (c.direccion ?? '').trim() : '');
    return { nombre, correo, alias, id, trc20 };
}
export function extraerDatosBinance(datosPago) {
    const cuentas = leerCuentas(datosPago);
    const binances = cuentas.filter((c) => c.tipo === 'binance');
    const principal = binances.find((c) => c.principal) ?? binances[0];
    const base = principal
        ? leerDatosBinanceCuenta(principal)
        : { nombre: '', correo: '', alias: '', id: '', trc20: '' };
    for (const b of binances) {
        if (b === principal)
            continue;
        const d = leerDatosBinanceCuenta(b);
        if (!base.nombre && d.nombre)
            base.nombre = d.nombre;
        if (!base.correo && d.correo)
            base.correo = d.correo;
        if (!base.alias && d.alias)
            base.alias = d.alias;
        if (!base.id && d.id)
            base.id = d.id;
        if (!base.trc20 && d.trc20)
            base.trc20 = d.trc20;
    }
    if (!base.trc20) {
        const trc = cuentas.find((c) => c.tipo === 'trc20' && c.direccion?.trim());
        if (trc?.direccion)
            base.trc20 = trc.direccion.trim();
    }
    return base;
}
export function tieneDatosBinance(datosPago) {
    const d = extraerDatosBinance(datosPago);
    return !!(d.nombre || d.correo || d.alias || d.id || d.trc20);
}
export const TIPOS_CUENTA = [
    { tipo: 'pago_movil', label: 'Pago móvil', moneda: 'Bs', icono: '📱' },
    { tipo: 'transferencia', label: 'Transferencia', moneda: 'Bs', icono: '🏦' },
    { tipo: 'binance', label: 'Binance', moneda: 'USDT', icono: '🟡' },
    { tipo: 'trc20', label: 'TRC20 (red TRON)', moneda: 'USDT', icono: '🔗' },
];
export const infoTipo = (t) => TIPOS_CUENTA.find((x) => x.tipo === t) ?? TIPOS_CUENTA[0];
const soloDigitos = (s) => (s ?? '').replace(/\D/g, '');
export function telefonoValido(t) {
    let d = soloDigitos(t);
    if (d.startsWith('58') && d.length === 12)
        d = `0${d.slice(2)}`;
    return /^04(12|14|16|24|26|22)\d{7}$/.test(d);
}
export function cuentaValida(cuenta, banco) {
    const d = soloDigitos(cuenta);
    if (d.length !== 20)
        return false;
    return !banco || d.startsWith(banco);
}
export function direccionTronValida(dir) {
    return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test((dir ?? '').trim());
}
export function cedulaValida(c) {
    return /^([VEJGP]-?)?\d{6,10}(-?\d)?$/i.test((c ?? '').replace(/[.\s]/g, ''));
}
export function errorCuenta(c) {
    switch (c.tipo) {
        case 'pago_movil':
            if (!c.banco)
                return 'Elige el banco del pago móvil.';
            if (!telefonoValido(c.telefono))
                return 'El teléfono debe ser 04xx-xxxxxxx.';
            if (!cedulaValida(c.cedula))
                return 'Indica la cédula del pago móvil (ej. V-12345678).';
            return null;
        case 'transferencia':
            if (!c.banco)
                return 'Elige el banco de la cuenta.';
            if (!cuentaValida(c.cuenta, c.banco))
                return 'La cuenta debe tener 20 dígitos y empezar por el código del banco.';
            if (!c.titular?.trim())
                return 'Indica el titular de la cuenta.';
            if (!cedulaValida(c.cedula))
                return 'Indica la cédula o RIF del titular.';
            return null;
        case 'binance': {
            const b = leerDatosBinanceCuenta(c);
            if (b.trc20 && !direccionTronValida(b.trc20)) {
                return 'La dirección TRC20 empieza por T y tiene 34 caracteres.';
            }
            if (!b.nombre && !b.correo && !b.alias && !b.id && !b.trc20) {
                return 'Indica al menos un dato de Binance (Nombre, Correo, Alias, ID o TRC20).';
            }
            return null;
        }
        case 'trc20':
            return direccionTronValida(c.direccion) ? null : 'La dirección TRC20 empieza por T y tiene 34 caracteres.';
        default:
            return 'Tipo de cuenta desconocido.';
    }
}
export function leerCuentas(datosPago) {
    const lista = datosPago?.cuentas;
    if (!Array.isArray(lista))
        return [];
    return lista.filter((x) => !!x && typeof x === 'object' && typeof x.tipo === 'string');
}
export function datosDeCuenta(c) {
    const out = [];
    const add = (etiqueta, valor) => { if (valor?.trim())
        out.push({ etiqueta, valor: valor.trim() }); };
    if (c.tipo === 'binance') {
        const b = leerDatosBinanceCuenta(c);
        add('Nombre', b.nombre);
        add('Correo', b.correo);
        add('Alias', b.alias);
        add('ID', b.id);
        add('TRC20', b.trc20);
        return out;
    }
    if (c.banco)
        add('Banco', labelBanco(c.banco));
    add('Teléfono', c.telefono);
    add('Cuenta', c.cuenta ? soloDigitos(c.cuenta) : null);
    add('Tipo de cuenta', c.tipo_cuenta === 'ahorro' ? 'Ahorro' : c.tipo_cuenta === 'corriente' ? 'Corriente' : null);
    add('Titular', c.titular);
    add(c.tipo === 'transferencia' ? 'Cédula/RIF del titular' : 'Cédula', c.cedula);
    add('Usuario / Binance ID', c.usuario);
    add('Dirección TRC20', c.direccion);
    return out;
}
export function textoCuenta(c, todasCuentas) {
    const i = infoTipo(c.tipo);
    if (c.tipo === 'binance' && todasCuentas?.length) {
        const propio = leerDatosBinanceCuenta(c);
        const consol = extraerDatosBinance({ cuentas: todasCuentas });
        const merged = {
            ...c,
            binance_nombre: propio.nombre || consol.nombre || null,
            binance_correo: propio.correo || consol.correo || null,
            binance_alias: propio.alias || consol.alias || null,
            binance_id: propio.id || consol.id || null,
            trc20: propio.trc20 || consol.trc20 || null,
        };
        return [`${i.label} (${i.moneda})`, ...datosDeCuenta(merged).map((d) => `${d.etiqueta}: ${d.valor}`)].join('\n');
    }
    return [`${i.label} (${i.moneda})`, ...datosDeCuenta(c).map((d) => `${d.etiqueta}: ${d.valor}`)].join('\n');
}
