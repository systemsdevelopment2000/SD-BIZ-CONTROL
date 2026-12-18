export const SUELDO_PCT_DEFECTO = 20;
export const DIAS_QUINCENA = 15;
function n(v) {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
}
export function r2(v) {
    return Math.round((n(v) + Number.EPSILON) * 100) / 100;
}
export function pctValido(pct) {
    const x = n(pct ?? SUELDO_PCT_DEFECTO);
    return Math.min(100, Math.max(0, x));
}
export function calcularQuincena(base) {
    const totalMes = Math.max(0, n(base.totalMesUsd));
    const pct = pctValido(base.sueldoPct);
    const tasa = Math.max(0, n(base.tasaBs));
    const sueldoMesUsd = r2((totalMes * pct) / 100);
    const bonoMesUsd = r2(totalMes - sueldoMesUsd);
    const sueldoQuincenaUsd = r2(sueldoMesUsd / 2);
    const bonoQuincenaUsd = r2(bonoMesUsd / 2);
    const totalQuincenaUsd = r2(sueldoQuincenaUsd + bonoQuincenaUsd);
    const sueldoQuincenaBs = r2(sueldoQuincenaUsd * tasa);
    const sueldoDiarioBs = sueldoQuincenaBs / DIAS_QUINCENA;
    const diasTrabajados = Math.max(0, n(base.diasTrabajados));
    const diasDescanso = Math.max(0, n(base.diasDescanso));
    const trabajadosBs = r2(sueldoDiarioBs * diasTrabajados);
    const descansoBs = r2(sueldoDiarioBs * diasDescanso);
    return {
        sueldoMesUsd, bonoMesUsd,
        sueldoQuincenaUsd, bonoQuincenaUsd, totalQuincenaUsd,
        sueldoQuincenaBs, sueldoDiarioBs,
        diasTrabajados, diasDescanso,
        trabajadosBs, descansoBs,
        devengadoBs: r2(trabajadosBs + descansoBs),
    };
}
export function aUsd(montoBs, tasaBs) {
    const tasa = n(tasaBs);
    if (!(tasa > 0))
        return 0;
    return r2(n(montoBs) / tasa);
}
export function aBs(montoUsd, tasaBs) {
    return r2(n(montoUsd) * Math.max(0, n(tasaBs)));
}
export function avisosQuincena(base) {
    const avisos = [];
    const dias = n(base.diasTrabajados) + n(base.diasDescanso);
    if (dias > DIAS_QUINCENA) {
        avisos.push(`Trabajados y descanso suman ${dias} días: la quincena tiene ${DIAS_QUINCENA}.`);
    }
    if (!(n(base.tasaBs) > 0)) {
        avisos.push('Sin tasa de cierre el recibo sale en cero bolívares.');
    }
    return avisos;
}
const pad2 = (v) => String(v).padStart(2, '0');
export function ultimoDiaDelMes(anio, mes) {
    return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}
export function quincenaDe(iso) {
    const [a, m, d] = (iso ?? '').split('-').map(Number);
    if (!a || !m || !d)
        return { desde: '', hasta: '' };
    const primera = d <= 15;
    return {
        desde: `${a}-${pad2(m)}-${primera ? '01' : '16'}`,
        hasta: `${a}-${pad2(m)}-${primera ? '15' : pad2(ultimoDiaDelMes(a, m))}`,
    };
}
export function diasDelPeriodo(desde, hasta) {
    const a = Date.parse(`${desde}T00:00:00Z`);
    const b = Date.parse(`${hasta}T00:00:00Z`);
    if (isNaN(a) || isNaN(b) || b < a)
        return 0;
    return Math.round((b - a) / 86400000) + 1;
}
export function diasSegunIngreso(ingreso, desde, hasta, diasBase, descansoBase) {
    const base = Math.max(0, Number(diasBase) || 0);
    const desc = Math.max(0, Number(descansoBase) || 0);
    const completa = { dias: base, descanso: desc, desdeIngreso: false };
    const ing = String(ingreso ?? '').slice(0, 10);
    if (ing.length !== 10 || !desde || !hasta || ing <= desde)
        return completa;
    if (ing > hasta)
        return { dias: 0, descanso: 0, desdeIngreso: true };
    const total = base + desc;
    const n = Math.min(diasDelPeriodo(ing, hasta), total);
    if (n >= total || total <= 0)
        return completa;
    const descanso = Math.round((n * desc) / total);
    return { dias: n - descanso, descanso, desdeIngreso: true };
}
export function descontarDelBono(disponibleUsd, deducciones) {
    let resta = r2(Math.max(0, Number(disponibleUsd) || 0));
    let pedido = 0;
    const aplicadas = [];
    for (const d of deducciones) {
        const m = r2(Math.max(0, Number(d.monto) || 0));
        pedido = r2(pedido + m);
        const usa = r2(Math.min(m, resta));
        if (usa > 0) {
            aplicadas.push({ ...d, monto: usa });
            resta = r2(resta - usa);
        }
    }
    const total = r2(aplicadas.reduce((a, d) => a + d.monto, 0));
    return { aplicadas, total, sinCubrir: r2(pedido - total), bonoNeto: resta };
}
export const MONEDAS_PAGO_NOMINA = ['USD', 'Bs', 'USDT', 'EUR'];
export function simboloMoneda(moneda) {
    switch ((moneda || '').trim().toUpperCase()) {
        case 'BS': return 'Bs';
        case 'USDT': return 'USDT';
        case 'EUR': return '€';
        case 'USD':
        default:
            return '$';
    }
}
export function etiquetaMonedaPago(moneda) {
    switch ((moneda || '').trim().toUpperCase()) {
        case 'BS': return 'Bolívares (Bs) al cambio';
        case 'USDT': return 'USDT (Cripto)';
        case 'EUR': return 'Euros (€)';
        case 'USD':
        default:
            return 'Divisas ($ USD)';
    }
}
export function calcularConversionMoneda(montoUsd, moneda, tasaBs) {
    const usd = r2(Math.max(0, Number(montoUsd) || 0));
    const m = (moneda || 'USD').trim() || 'USD';
    const tasa = Math.max(0, Number(tasaBs) || 0);
    const esOtra = m.toUpperCase() !== 'USD';
    if (m.toUpperCase() === 'BS') {
        const monto = tasa > 0 ? aBs(usd, tasa) : 0;
        return {
            moneda: 'Bs',
            simbolo: 'Bs',
            monto,
            esOtraMoneda: true,
            tasa,
            equivalenteUsd: usd,
        };
    }
    if (m.toUpperCase() === 'USDT') {
        return {
            moneda: 'USDT',
            simbolo: 'USDT',
            monto: usd,
            esOtraMoneda: true,
            tasa: 1,
            equivalenteUsd: usd,
        };
    }
    if (m.toUpperCase() === 'EUR') {
        return {
            moneda: 'EUR',
            simbolo: '€',
            monto: usd,
            esOtraMoneda: true,
            tasa: 1,
            equivalenteUsd: usd,
        };
    }
    return {
        moneda: 'USD',
        simbolo: '$',
        monto: usd,
        esOtraMoneda: esOtra,
        tasa: 1,
        equivalenteUsd: usd,
    };
}
