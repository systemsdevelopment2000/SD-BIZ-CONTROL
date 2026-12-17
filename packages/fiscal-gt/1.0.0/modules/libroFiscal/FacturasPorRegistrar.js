import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { previewArchivo } from './../../../../../src/services/gtAdapter.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { dateTime } from './../../shared/lib/format.js';
import { p03Disponible } from './disponibilidad.js';
import { NOMBRE_ORIGEN, facturasPorRegistrar, urlFacturaDeOrigen } from './documentosOrigen.repository.js';
export function FacturasPorRegistrar({ origenIds, puedeRegistrar, onRegistrar, titulo = '🧾 Facturas de Compras sin cargar' }) {
    const [conP03, setConP03] = useState(false);
    const [lista, setLista] = useState([]);
    const [conViejas, setConViejas] = useState(false);
    const [cuantas, setCuantas] = useState(10);
    const clave = origenIds ? origenIds.join(',') : '*';
    useEffect(() => {
        let vivo = true;
        void p03Disponible().then((v) => { if (vivo)
            setConP03(v); });
        return () => { vivo = false; };
    }, []);
    const reload = useCallback(async () => {
        if (!conP03)
            return;
        try {
            setLista(await facturasPorRegistrar(clave === '*' ? undefined : clave.split(',').filter(Boolean)));
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron leer las facturas por registrar', 'error');
        }
    }, [conP03, clave]);
    useEffect(() => { void reload(); }, [reload]);
    useRealtime(['adjuntos_directos', 'retencion_documento_origenes'], () => { void reload(); }, { enabled: conP03 });
    async function abrir(f) {
        try {
            previewArchivo(await urlFacturaDeOrigen(f), f.nombre);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir la factura', 'error');
        }
    }
    const marcadas = lista.filter((f) => f.esFactura === true);
    const viejas = lista.filter((f) => f.esFactura !== true);
    const base = conViejas ? lista : marcadas;
    const mostradas = base.slice(0, cuantas);
    if (!conP03)
        return null;
    if (!lista.length) {
        return (_jsxs("div", { style: { padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }, children: [_jsx("p", { style: { margin: 0, fontSize: '.92rem' }, children: "No hay facturas de compras pendientes por registrar." }), _jsx("small", { children: "Los archivos de factura adjuntos a \u00F3rdenes de compra aparecer\u00E1n aqu\u00ED para cargarse en Retenciones." })] }));
    }
    return (_jsxs("details", { className: "card", style: { marginTop: '.6rem' }, children: [_jsxs("summary", { style: { cursor: 'pointer' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: titulo }), ' ', _jsx("span", { className: "badge", children: marcadas.length }), _jsx("small", { className: "muted", children: " \u00B7 archivos de factura que subi\u00F3 Compras y que todav\u00EDa no se cargan en Retenciones. Pulsa para verlos." })] }), viejas.length > 0 && (_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.8rem', marginTop: '.4rem' }, children: [_jsx("input", { type: "checkbox", checked: conViejas, onChange: (e) => { setConViejas(e.target.checked); setCuantas(10); } }), "Incluir ", viejas.length, " archivo(s) anteriores sin clasificar (pueden ser pagos u otros papeles, no solo facturas)"] })), !base.length && _jsx("p", { className: "muted", style: { fontSize: '.82rem', margin: '.4rem 0 0' }, children: "Ning\u00FAn archivo marcado como factura por cargar." }), _jsx("ul", { style: { listStyle: 'none', margin: '.4rem 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '.35rem' }, children: mostradas.map((f) => (_jsxs("li", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', justifyContent: 'space-between', flexWrap: 'wrap' }, children: [_jsxs("span", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', minWidth: 0 }, children: [_jsx("span", { children: (f.contentType ?? '').startsWith('image/') ? '🖼' : '📄' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, onClick: () => abrir(f), title: "Ver la factura", children: f.nombre }), _jsxs("small", { className: "muted", children: [NOMBRE_ORIGEN[f.origen.tipo], " \u00B7 subido el ", dateTime(f.subidoEn)] })] }), puedeRegistrar && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => onRegistrar(f), children: "Cargar en Retenciones" }))] }, f.adjuntoId))) }), base.length > mostradas.length && (_jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", style: { marginTop: '.4rem' }, onClick: () => setCuantas((c) => c + 10), children: ["Ver 10 m\u00E1s (", base.length - mostradas.length, " restantes)"] }))] }));
}
