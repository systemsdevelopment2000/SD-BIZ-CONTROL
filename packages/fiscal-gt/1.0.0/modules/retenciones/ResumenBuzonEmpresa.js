import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { date, money } from './../../shared/lib/format.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { totalizarFacturasBuzon as totalizar } from './facturasCargadasReporte.js';
export function ResumenBuzonEmpresa({ empresa, facturas, }) {
    const totalesEmpresa = useMemo(() => {
        const montos = totalizar(facturas);
        const proveedores = new Set(facturas.filter((f) => f.estatus !== 'descartada' && f.proveedorNombre).map((f) => f.proveedorNombre));
        return {
            ...montos,
            recibidas: facturas.filter((f) => f.estatus === 'recibida').length,
            enRevision: facturas.filter((f) => f.estatus === 'en_revision').length,
            retenidas: facturas.filter((f) => f.estatus === 'retenida').length,
            descartadas: facturas.filter((f) => f.estatus === 'descartada').length,
            total: facturas.length,
            proveedoresCount: proveedores.size,
        };
    }, [facturas]);
    const textoReporte = useMemo(() => {
        const lineas = [
            `📊 *REPORTE DE FACTURAS DEL BUZÓN*`,
            `🏢 *Empresa:* ${empresa.nombre}`,
            `🆔 *RIF:* ${empresa.rif || 'Sin RIF'}`,
            empresa.municipio ? `📍 *Ubicación:* ${empresa.municipio}${empresa.estado ? `, ${empresa.estado}` : ''}` : '',
            `📅 *Fecha del reporte:* ${date(hoyVenezuela())}`,
            `────────────────────────`,
            `📦 *Facturas cargadas:* ${totalesEmpresa.total}`,
            `📥 *Por revisar:* ${totalesEmpresa.recibidas} | ⏳ *En revisión:* ${totalesEmpresa.enRevision}`,
            `✅ *Retención hecha:* ${totalesEmpresa.retenidas} | ✖ *Descartadas:* ${totalesEmpresa.descartadas}`,
            `👥 *Proveedores:* ${totalesEmpresa.proveedoresCount}`,
            `🇻🇪 *Monto total (sin descartadas):* ${money(totalesEmpresa.bs, 'Bs')}`,
            totalesEmpresa.usd != null && totalesEmpresa.vigentes > 0 ? `💵 *Equivalente:* ${money(totalesEmpresa.usd, 'USD')}` : '',
            `────────────────────────`,
            `_Módulo de Retenciones_`,
        ];
        return lineas.filter(Boolean).join('\n');
    }, [empresa, totalesEmpresa]);
    return (_jsx("section", { children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '0.85rem' }, children: [_jsxs("div", { style: { background: 'var(--surface-2)', padding: '0.85rem', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }, children: [_jsxs("div", { children: [_jsx("strong", { style: { fontSize: '1.05rem', display: 'block' }, children: empresa.nombre }), _jsxs("div", { style: { fontSize: '0.82rem', color: 'var(--text-muted)' }, children: ["RIF: ", empresa.rif || 'Sin RIF', " ", empresa.municipio ? `· ${empresa.municipio}` : ''] })] }), _jsx("span", { style: { color: empresa.colorBadge, fontSize: '1.5rem' }, children: "\u25CF" })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.75rem', paddingTop: '0.6rem', borderTop: '1px solid var(--border)' }, children: [_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "TOTAL FACTURADO (BS)" }), _jsx("strong", { style: { fontSize: '1.2rem', color: 'var(--primary-2)' }, children: money(totalesEmpresa.bs, 'Bs') }), _jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.72rem' }, children: "Sin las descartadas" })] }), totalesEmpresa.usd != null && totalesEmpresa.vigentes > 0 && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.75rem' }, children: "EQUIVALENTE ($)" }), _jsx("strong", { style: { fontSize: '1.2rem' }, children: money(totalesEmpresa.usd, 'USD') })] }))] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem', textAlign: 'center' }, children: [_jsxs("div", { style: { background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontSize: '1.2rem', fontWeight: 800 }, children: totalesEmpresa.total }), _jsx("small", { className: "muted", style: { fontSize: '0.75rem' }, children: "Facturas cargadas" })] }), _jsxs("div", { style: { background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#2563eb' }, children: totalesEmpresa.recibidas }), _jsx("small", { className: "muted", style: { fontSize: '0.75rem' }, children: "Por revisar" })] }), _jsxs("div", { style: { background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#d97706' }, children: totalesEmpresa.enRevision }), _jsx("small", { className: "muted", style: { fontSize: '0.75rem' }, children: "En revisi\u00F3n" })] }), _jsxs("div", { style: { background: 'var(--surface-1)', padding: '0.6rem', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }, children: [_jsx("div", { style: { fontSize: '1.2rem', fontWeight: 800, color: '#059669' }, children: totalesEmpresa.retenidas }), _jsx("small", { className: "muted", style: { fontSize: '0.75rem' }, children: "Retenci\u00F3n hecha" })] })] }), _jsxs("div", { style: { marginTop: '0.5rem' }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.35rem' }, children: "\uD83D\uDCF1 Enviar el resumen de la empresa por WhatsApp:" }), _jsx(CompartirWhatsapp, { texto: textoReporte })] })] }) }));
}
