import { rotuloCortoImpuesto, textoPago } from './estadoRetencion.js';
const montoVe = (n) => Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fechaCorta(f) {
    const d = String(f ?? '').slice(0, 10);
    if (d.length !== 10)
        return '—';
    const [y, m, dia] = d.split('-');
    return `${dia}/${m}/${y}`;
}
const sig = (m) => (m === 'Bs' ? 'Bs' : '$');
export function mensajeRetencion(d) {
    const lineas = [];
    lineas.push('🧾 *RETENCIÓN REGISTRADA*');
    lineas.push(`🏢 *Agente:* ${d.empresaAgente || 'Empresa'}`);
    lineas.push(`👤 *Proveedor:* ${d.proveedorNombre || '—'}`);
    if (d.proveedorRif)
        lineas.push(`🆔 *RIF:* ${d.proveedorRif}`);
    if (d.ocNumero)
        lineas.push(`📄 *N° de OC:* ${d.ocNumero}`);
    if (d.facturaNumero)
        lineas.push(`🧾 *N° Factura:* ${d.facturaNumero}`);
    if (d.facturaControl)
        lineas.push(`🔢 *N° Control:* ${d.facturaControl}`);
    if (d.facturaFecha)
        lineas.push(`📅 *Fecha factura:* ${fechaCorta(d.facturaFecha)}`);
    if (d.montoTotal != null)
        lineas.push(`💰 *Monto total:* ${sig(d.moneda)} ${montoVe(d.montoTotal)}`);
    const totalBs = d.aplicadas.reduce((s, a) => s + (a.montoBs ?? 0), 0);
    if (totalBs > 0) {
        lineas.push(`✂️ *Retenido (total):* Bs ${montoVe(totalBs)}`);
    }
    if (d.aplicadas.length) {
        lineas.push('✅ *Retenciones aplicadas:*');
        for (const a of d.aplicadas) {
            const enBs = a.montoBs != null && a.montoBs > 0;
            const monto = enBs ? `Bs ${montoVe(a.montoBs)}` : `${sig(a.moneda)} ${montoVe(a.montoRetenido)}`;
            lineas.push(`   • ${rotuloCortoImpuesto(a.tipo)}: ${monto}`);
        }
    }
    const noAplic = (d.noAplicadas ?? []).filter((t) => !d.aplicadas.some((a) => a.tipo === t));
    if (noAplic.length) {
        lineas.push(`🚫 *No aplicadas:* ${noAplic.map(rotuloCortoImpuesto).join(', ')}`);
    }
    lineas.push(`💵 *Tesorería:* ${textoPago({ pagada: !!d.pagada, montoPagado: d.montoPagado, monedaPago: d.monedaPago })}`);
    const tieneReintegro = Boolean(d.montoAReintegrar != null
        ? d.montoAReintegrar > 0
        : (d.esperaReintegro || d.pagada));
    if (tieneReintegro) {
        const totalBsRet = d.aplicadas.reduce((s, a) => s + (a.montoBs ?? 0), 0);
        const totalMonedaRet = d.aplicadas.reduce((s, a) => s + (a.montoRetenido ?? 0), 0);
        const montoBsCalc = d.montoAReintegrar != null ? d.montoAReintegrar : (totalBsRet > 0 ? totalBsRet : (d.moneda === 'Bs' ? totalMonedaRet : 0));
        const montoUsdCalc = d.montoAReintegrarUsd ?? (d.moneda === 'USD' ? (d.montoAReintegrar ?? totalMonedaRet) : null);
        let textoReintegro = '';
        if (montoBsCalc > 0 && montoUsdCalc && montoUsdCalc > 0) {
            textoReintegro = `Bs ${montoVe(montoBsCalc)} ($ ${montoVe(montoUsdCalc)})`;
        }
        else if (montoBsCalc > 0) {
            textoReintegro = `Bs ${montoVe(montoBsCalc)}`;
        }
        else if (montoUsdCalc && montoUsdCalc > 0) {
            textoReintegro = `$ ${montoVe(montoUsdCalc)}`;
        }
        else if (totalMonedaRet > 0) {
            textoReintegro = `${sig(d.moneda)} ${montoVe(totalMonedaRet)}`;
        }
        if (textoReintegro) {
            lineas.push(`🔄 *Monto a reintegrar:* ${textoReintegro}`);
        }
    }
    return lineas.join('\n');
}
export function datosMensajeDeRetenciones(lineas, extra) {
    const primera = lineas[0];
    const aplicadas = lineas.map((l) => ({
        tipo: l.tipo, montoRetenido: l.montoRetenido, montoBs: l.montoBs, moneda: l.moneda,
    }));
    const tiposAplicados = new Set(aplicadas.map((a) => a.tipo));
    const noAplicadas = (extra.aplicables ?? []).filter((t) => !tiposAplicados.has(t));
    return {
        empresaAgente: extra.empresaAgente,
        proveedorNombre: primera?.contraparteNombre ?? '—',
        proveedorRif: primera?.contraparteRif ?? null,
        ocNumero: primera?.docCodigo ?? null,
        facturaNumero: primera?.facturaNumero ?? null,
        facturaControl: primera?.facturaControl ?? null,
        facturaFecha: primera?.facturaFecha ?? null,
        moneda: primera?.moneda ?? 'Bs',
        montoTotal: primera?.facturaTotal ?? null,
        aplicadas,
        noAplicadas,
        pagada: extra.pagada,
        montoPagado: extra.montoPagado ?? null,
        monedaPago: extra.monedaPago ?? null,
        esperaReintegro: extra.esperaReintegro,
        montoAReintegrar: extra.montoAReintegrar,
        montoAReintegrarUsd: extra.montoAReintegrarUsd,
    };
}
