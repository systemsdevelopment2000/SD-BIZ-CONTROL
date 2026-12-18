import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { money } from './../../shared/lib/format.js';
import { ajustarPorcentaje, claveCargo, filasDesdeCargos, leerMonto, loteParaGuardar, } from './tabulador.js';
import { guardarTabuladorLote } from './tabulador.repository.js';
import { etiquetaVariacion, variacionSueldo } from './sueldos.js';
const errMsg = (e, d) => (e instanceof Error ? e.message : d);
const texto = (n) => (n == null ? '' : String(n));
export function TabuladorLoteModal({ empresa, personal, tabulador, onClose, onGuardado }) {
    const [filas] = useState(() => filasDesdeCargos(personal, tabulador, empresa));
    const [nuevos, setNuevos] = useState(() => Object.fromEntries(filas.map((f) => [claveCargo(f.cargo), texto(f.anterior)])));
    const [fuera, setFuera] = useState(new Set());
    const [buscar, setBuscar] = useState('');
    const [pct, setPct] = useState('');
    const [motivo, setMotivo] = useState(tabulador.length ? 'Ajuste del tabulador' : 'Tabulador por cargo');
    const [confirmar, setConfirmar] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [ocupado, setOcupado] = useState(null);
    const [error, setError] = useState(null);
    const k = (cargo) => claveCargo(cargo);
    const visibles = useMemo(() => {
        const q = claveCargo(buscar);
        return q ? filas.filter((f) => k(f.cargo).includes(q)) : filas;
    }, [filas, buscar]);
    const entradas = filas.filter((f) => !fuera.has(k(f.cargo)))
        .map((f) => ({ fila: f, nuevo: leerMonto(nuevos[k(f.cargo)] ?? '') }));
    const lote = loteParaGuardar(entradas);
    const nuevosCargos = lote.guardar.filter((g) => !g.id).length;
    const reporte = entradas.map(({ fila, nuevo }) => ({
        cargo: fila.cargo, activos: fila.activos, anterior: fila.anterior,
        nuevo: nuevo != null && Number.isFinite(nuevo) ? Math.round(nuevo * 100) / 100 : (fila.anterior ?? 0),
        minHoy: fila.minHoy, maxHoy: fila.maxHoy, nota: fila.nota,
    }));
    function aplicarPct() {
        const p = leerMonto(pct);
        if (p == null || !Number.isFinite(p)) {
            toast('Escribe el porcentaje (ej.: 10 o -5).', 'warning');
            return;
        }
        setNuevos((prev) => {
            const n = { ...prev };
            for (const f of filas)
                if (!fuera.has(k(f.cargo)) && f.anterior != null)
                    n[k(f.cargo)] = String(ajustarPorcentaje(f.anterior, p));
            return n;
        });
    }
    function alternar(cargo) {
        setFuera((s) => { const n = new Set(s); if (n.has(k(cargo)))
            n.delete(k(cargo));
        else
            n.add(k(cargo)); return n; });
    }
    async function bajar(formato) {
        setOcupado(formato);
        try {
            const rep = await import('./tabuladorReportes.js');
            const o = { empresa, tipo: 'propuesta', motivo };
            if (formato === 'pdf')
                await rep.descargarTabuladorPdf(reporte, o);
            else
                await rep.descargarTabuladorExcel(reporte, o);
        }
        catch (e) {
            toast(errMsg(e, 'No se pudo generar el archivo'), 'error');
        }
        finally {
            setOcupado(null);
        }
    }
    async function guardar() {
        setConfirmar(false);
        if (lote.error) {
            setError(lote.error);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await guardarTabuladorLote(empresa, lote.guardar, motivo);
            toast(`Tabulador guardado: ${lote.guardar.length} cargo(s). Para que el personal cobre el sueldo nuevo, usa «Aplicar tabulador».`, 'success');
            onGuardado();
        }
        catch (e) {
            setError(errMsg(e, 'No se pudo guardar el tabulador'));
        }
        finally {
            setGuardando(false);
        }
    }
    return (_jsxs(Modal, { title: `Tabulador desde los cargos · Nómina ${empresa}`, size: "xl", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: "btn btn-ghost", disabled: !reporte.length || !!ocupado, onClick: () => void bajar('xlsx'), title: "La propuesta en Excel: sueldo anterior y nuevo de cada cargo", children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { className: "btn btn-ghost", disabled: !reporte.length || !!ocupado, onClick: () => void bajar('pdf'), title: "La propuesta en PDF: sueldo anterior y nuevo de cada cargo, con firmas", children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF' }), _jsx("button", { className: "btn btn-primary", disabled: guardando || !!lote.error || !motivo.trim(), onClick: () => setConfirmar(true), title: lote.error ?? 'Guardar estos sueldos en el tabulador', children: guardando ? 'Guardando…' : `Guardar en el tabulador${lote.guardar.length ? ` (${lote.guardar.length})` : ''}` })] }), children: [error && _jsxs("div", { className: "aviso danger sm", style: { marginBottom: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsx("div", { children: error })] }), _jsxs("p", { className: "muted", style: { marginTop: 0, fontSize: '.86rem' }, children: ["Est\u00E1n todos los cargos del ", _jsx("strong", { children: "personal activo" }), " de la n\u00F3mina y los que ya tiene el tabulador. Escribe el", _jsx("strong", { children: " sueldo nuevo" }), " de cada uno (o s\u00FAbelos todos en un %). El ", _jsx("strong", { children: "sueldo anterior" }), " es el del tabulador o, si el cargo no estaba, el que m\u00E1s se repite entre sus activos. Guardar no cambia el sueldo de nadie hasta usar ", _jsx("strong", { children: "\u2696 Aplicar tabulador" }), "."] }), _jsxs("div", { className: "form-grid", style: { marginBottom: '.6rem' }, children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tab-lote-buscar", children: "Buscar cargo" }), _jsx("input", { id: "tab-lote-buscar", className: "input", value: buscar, onChange: (e) => setBuscar(e.target.value), placeholder: "Ej. operador" })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { htmlFor: "tab-lote-pct", children: "Ajuste general (%)" }), _jsxs("div", { style: { display: 'flex', gap: '.35rem' }, children: [_jsx("input", { id: "tab-lote-pct", className: "input mono", inputMode: "decimal", value: pct, onChange: (e) => setPct(e.target.value), placeholder: "10 \u00B7 -5", style: { flex: 1 } }), _jsx("button", { type: "button", className: "btn btn-ghost btn-sm", onClick: aplicarPct, title: "Sueldo nuevo = sueldo anterior + el %, en todos los cargos marcados", children: "Aplicar a todos" })] })] }), _jsxs("div", { className: "form-row", style: { gridColumn: 'span 2' }, children: [_jsx("label", { htmlFor: "tab-lote-motivo", children: "Motivo (va al historial del tabulador) *" }), _jsx("input", { id: "tab-lote-motivo", className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value) })] })] }), !filas.length ? (_jsx(EmptyState, { icon: "\uD83D\uDCCA", message: "No hay personal activo con cargo en esta n\u00F3mina." })) : (_jsx("div", { className: "table-wrap", style: { maxHeight: 420, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { width: 30 }, children: _jsx("input", { type: "checkbox", "aria-label": "Marcar todos", checked: !fuera.size, onChange: () => setFuera(fuera.size ? new Set() : new Set(filas.map((f) => k(f.cargo)))) }) }), _jsx("th", { children: "Cargo" }), _jsx("th", { style: { textAlign: 'center' }, children: "Activos" }), _jsx("th", { style: { textAlign: 'right' }, children: "Sueldo anterior" }), _jsx("th", { style: { textAlign: 'right', minWidth: 130 }, children: "Sueldo nuevo (USD)" }), _jsx("th", { style: { textAlign: 'right' }, children: "Variaci\u00F3n" })] }) }), _jsx("tbody", { children: visibles.map((f) => {
                                const key = k(f.cargo);
                                const off = fuera.has(key);
                                const n = leerMonto(nuevos[key] ?? '');
                                const valido = n != null && Number.isFinite(n) && n >= 0;
                                const v = valido && f.anterior != null ? variacionSueldo(f.anterior, n) : null;
                                return (_jsxs("tr", { style: off ? { opacity: .5 } : undefined, children: [_jsx("td", { children: _jsx("input", { type: "checkbox", "aria-label": `Incluir ${f.cargo}`, checked: !off, onChange: () => alternar(f.cargo) }) }), _jsxs("td", { children: [_jsx("strong", { children: f.cargo }), !f.id && _jsx("span", { className: "badge", style: { marginLeft: '.4rem', color: 'var(--info, var(--accent))' }, children: "nuevo en el tabulador" })] }), _jsx("td", { className: "mono", style: { textAlign: 'center' }, children: f.activos }), _jsxs("td", { className: "mono", style: { textAlign: 'right' }, children: [f.anterior == null ? '—' : money(f.anterior), f.minHoy != null && f.maxHoy != null && f.minHoy !== f.maxHoy && (_jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: ["hoy: ", money(f.minHoy), " \u2013 ", money(f.maxHoy)] }))] }), _jsx("td", { style: { textAlign: 'right' }, children: _jsx("input", { className: "input mono", inputMode: "decimal", value: nuevos[key] ?? '', disabled: off, "aria-label": `Sueldo nuevo de ${f.cargo}`, style: { textAlign: 'right', maxWidth: 130, borderColor: !off && !valido ? 'var(--danger)' : undefined }, onChange: (e) => setNuevos((prev) => ({ ...prev, [key]: e.target.value })) }) }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: !v || v.sentido === 'igual' ? undefined : v.sentido === 'sube' ? 'var(--success)' : 'var(--warning)' }, children: v ? etiquetaVariacion(v) : '—' })] }, key));
                            }) })] }) })), _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.5rem' }, children: [entradas.length, " cargo(s) marcados \u00B7 ", lote.error ? lote.error : `${lote.guardar.length} se guardan (${nuevosCargos} nuevo(s) en el tabulador)`, ". Desmarca un cargo para dejarlo fuera del tabulador y del PDF."] }), confirmar && (_jsx(ConfirmDialog, { title: "Guardar en el tabulador", confirmText: `Sí, guardar ${lote.guardar.length} cargo(s)`, message: _jsxs(_Fragment, { children: ["Cada cargo queda en el historial del tabulador con el motivo. ", _jsx("strong", { children: "No cambia el sueldo de nadie" }), " hasta usar \u00ABAplicar tabulador\u00BB."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a guardar", children: [_jsxs(Dato, { label: "Cargos", children: [_jsx("span", { className: "mono", children: lote.guardar.length }), " (", nuevosCargos, " nuevo(s) \u00B7 ", lote.guardar.length - nuevosCargos, " con sueldo cambiado)"] }), _jsx(Dato, { label: "Motivo", children: motivo.trim() }), _jsx(Dato, { label: "Cu\u00E1les", children: _jsx("div", { style: { maxHeight: 160, overflow: 'auto', fontSize: '.8rem' }, children: lote.guardar.map((g) => {
                                    const f = filas.find((x) => k(x.cargo) === k(g.cargo));
                                    return _jsxs("div", { children: [g.cargo, ": ", _jsxs("span", { className: "mono", children: [f?.anterior == null ? '—' : money(f.anterior), " \u2192 ", _jsx("strong", { children: money(g.monto) })] })] }, g.cargo);
                                }) }) })] }), onConfirm: () => { void guardar(); }, onCancel: () => setConfirmar(false) }))] }));
}
