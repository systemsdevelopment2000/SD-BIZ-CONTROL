import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { p03Disponible } from './disponibilidad.js';
import { NOMBRE_ORIGEN, cubrirOrigen, dejarDeCubrir, origenesDeDocumento, origenesDelProveedor, } from './documentosOrigen.repository.js';
const clave = (o) => `${o.tipo}:${o.id}`;
export function CubrirOtrasOrdenes({ documentoId, proveedorId, principal, puedeEditar }) {
    const [conP03, setConP03] = useState(false);
    const [enlaces, setEnlaces] = useState([]);
    const [delProveedor, setDelProveedor] = useState([]);
    const [elegido, setElegido] = useState('');
    const [guardando, setGuardando] = useState(false);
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
            const [es, ps] = await Promise.all([origenesDeDocumento(documentoId), proveedorId ? origenesDelProveedor(proveedorId) : Promise.resolve([])]);
            setEnlaces(es);
            setDelProveedor(ps);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo leer qué órdenes cubre la factura', 'error');
        }
    }, [conP03, documentoId, proveedorId]);
    useEffect(() => { void reload(); }, [reload]);
    const codigoDe = useMemo(() => new Map(delProveedor.map((p) => [clave(p.origen), p.codigo])), [delProveedor]);
    const cubiertos = useMemo(() => new Set(enlaces.map((e) => clave(e.origen))), [enlaces]);
    const opciones = delProveedor.filter((p) => !cubiertos.has(clave(p.origen)))
        .map((p) => ({ value: clave(p.origen), label: `${NOMBRE_ORIGEN[p.origen.tipo]} ${p.codigo ?? ''}`.trim() }));
    async function agregar() {
        const p = delProveedor.find((x) => clave(x.origen) === elegido);
        if (!p)
            return;
        setGuardando(true);
        try {
            await cubrirOrigen(documentoId, p.origen);
            setElegido('');
            toast('La factura también cubre esa orden', 'success');
            await reload();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo enlazar', 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    async function quitar(e) {
        try {
            await dejarDeCubrir(e, principal, e.origen);
            toast('Enlace quitado', 'success');
            await reload();
        }
        catch (err) {
            toast(err instanceof Error ? err.message : 'No se pudo quitar', 'error');
        }
    }
    if (!conP03)
        return null;
    return (_jsxs("div", { className: "card", style: { marginTop: '.6rem' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "\u00D3rdenes que cubre esta factura" }), _jsxs("ul", { style: { listStyle: 'none', margin: '.4rem 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.85rem' }, children: [enlaces.map((e) => {
                        const fija = !!e.adjuntoId || (principal && clave(principal) === clave(e.origen));
                        return (_jsxs("li", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem' }, children: [_jsxs("span", { children: [NOMBRE_ORIGEN[e.origen.tipo], " ", codigoDe.get(clave(e.origen)) ?? '', e.adjuntoId ? _jsx("small", { className: "muted", children: " \u00B7 del archivo de Compras" }) : fija ? _jsx("small", { className: "muted", children: " \u00B7 principal" }) : null] }), puedeEditar && !fija && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Quitar esta orden", onClick: () => quitar(e), children: "\u2715" }))] }, e.enlaceId));
                    }), !enlaces.length && _jsx("li", { className: "muted", children: "Sin \u00F3rdenes enlazadas." })] }), puedeEditar && proveedorId && opciones.length > 0 && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("div", { style: { flex: '1 1 240px' }, children: _jsx(SearchSelect, { value: elegido, onChange: setElegido, options: opciones, placeholder: "Otra orden, compra o servicio del proveedor\u2026" }) }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", disabled: !elegido || guardando, onClick: agregar, children: guardando ? 'Enlazando…' : 'Agregar' })] }))] }));
}
