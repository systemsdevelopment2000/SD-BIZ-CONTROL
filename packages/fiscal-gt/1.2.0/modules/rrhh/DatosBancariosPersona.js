import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { ConfirmDialog } from './../../shared/ui/Modal.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { useRealtime } from '#fiscal-producto';
import { BANCOS_VE } from './../../shared/lib/bancos.js';
import { TIPOS_CUENTA, datosDeCuenta, errorCuenta, infoTipo, leerDatosBinanceCuenta, textoCuenta } from './datosBancarios.js';
import { guardarCuentasPago, listCuentasPago } from './personal.repository.js';
const nuevoId = () => Math.random().toString(36).slice(2, 10);
async function copiar(texto) {
    try {
        await navigator.clipboard.writeText(texto);
        toast('Copiado', 'success');
    }
    catch {
        toast('No se pudo copiar', 'error');
    }
}
export function DatosBancariosPersona({ personalId, canWrite }) {
    const [cuentas, setCuentas] = useState([]);
    const [form, setForm] = useState(null);
    const [borrar, setBorrar] = useState(null);
    const [ocupado, setOcupado] = useState(false);
    const recargar = useCallback(async () => {
        if (!personalId) {
            setCuentas([]);
            return;
        }
        setCuentas(await listCuentasPago(personalId).catch(() => []));
    }, [personalId]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal'], () => { void recargar(); });
    async function guardarLista(lista, aviso) {
        if (!personalId)
            return;
        setOcupado(true);
        try {
            await guardarCuentasPago(personalId, lista);
            setCuentas(lista);
            toast(aviso, 'success');
            return true;
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron guardar los datos bancarios', 'error');
            return false;
        }
        finally {
            setOcupado(false);
        }
    }
    async function guardarForm() {
        if (!form)
            return;
        const mal = errorCuenta(form);
        if (mal) {
            toast(mal, 'warning');
            return;
        }
        let normalized = form;
        if (form.tipo === 'binance') {
            const b = leerDatosBinanceCuenta(form);
            normalized = {
                ...form,
                binance_nombre: b.nombre || null,
                binance_correo: b.correo || null,
                binance_alias: b.alias || null,
                binance_id: b.id || null,
                trc20: b.trc20 || null,
                usuario: b.correo || b.id || b.alias || b.nombre || null,
            };
        }
        const existe = cuentas.some((c) => c.id === normalized.id);
        let lista = existe ? cuentas.map((c) => (c.id === normalized.id ? normalized : c)) : [...cuentas, normalized];
        if (normalized.principal)
            lista = lista.map((c) => ({ ...c, principal: c.id === normalized.id }));
        else if (!lista.some((c) => c.principal))
            lista = lista.map((c, i) => ({ ...c, principal: i === 0 }));
        if (await guardarLista(lista, existe ? 'Datos bancarios actualizados' : 'Forma de pago agregada'))
            setForm(null);
    }
    if (!personalId) {
        return _jsx("small", { className: "muted", children: "Guarda primero la ficha; despu\u00E9s se cargan aqu\u00ED el pago m\u00F3vil, la transferencia, Binance o TRC20." });
    }
    const set = (cambio) => setForm((f) => (f ? { ...f, ...cambio } : f));
    const campo = (label, valor, onChange, extra) => (_jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { children: label }), _jsx("input", { className: `input${extra?.mono ? ' mono' : ''}`, value: valor ?? '', placeholder: extra?.placeholder, inputMode: extra?.inputMode, "data-no-upper": extra?.noUpper ? '' : undefined, onChange: (e) => onChange(e.target.value), autoComplete: "off", onKeyDown: (e) => { if (e.key === 'Enter')
                    e.preventDefault(); } })] }));
    return (_jsxs("div", { children: [!cuentas.length && !form && _jsx("small", { className: "muted", style: { display: 'block', marginBottom: '.5rem' }, children: "Sin datos bancarios cargados." }), _jsx("div", { style: { display: 'grid', gap: '.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }, children: cuentas.map((c) => {
                    const i = infoTipo(c.tipo);
                    return (_jsxs("div", { className: "card", style: { margin: 0, padding: '.6rem .75rem', borderColor: c.principal ? 'var(--brand, #ff8a00)' : undefined }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem', marginBottom: '.35rem' }, children: [_jsxs("strong", { children: [i.icono, " ", i.label, " ", _jsxs("span", { className: "muted", style: { fontWeight: 400 }, children: ["\u00B7 ", i.moneda] })] }), c.principal && _jsx("span", { className: "badge warning", children: "Principal" })] }), datosDeCuenta(c).map((d) => (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem', fontSize: '.85rem' }, children: [_jsxs("span", { style: { minWidth: 0, overflowWrap: 'anywhere' }, children: [_jsxs("span", { className: "muted", children: [d.etiqueta, ":"] }), " ", _jsx("span", { className: "mono", children: d.valor })] }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", title: `Copiar ${d.etiqueta}`, onClick: () => void copiar(d.valor), children: "\uD83D\uDCCB" })] }, d.etiqueta))), _jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', marginTop: '.45rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => void copiar(textoCuenta(c, cuentas)), children: "\uD83D\uDCCB Copiar todo" }), canWrite && _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", disabled: ocupado, onClick: () => {
                                                    if (c.tipo === 'binance') {
                                                        const b = leerDatosBinanceCuenta(c);
                                                        setForm({
                                                            ...c,
                                                            binance_nombre: b.nombre || null,
                                                            binance_correo: b.correo || null,
                                                            binance_alias: b.alias || null,
                                                            binance_id: b.id || null,
                                                            trc20: b.trc20 || null,
                                                            usuario: null,
                                                        });
                                                    }
                                                    else {
                                                        setForm({ ...c });
                                                    }
                                                }, children: "\u270E Editar" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", disabled: ocupado, onClick: () => setBorrar(c), children: "\uD83D\uDDD1 Quitar" })] })] })] }, c.id));
                }) }), canWrite && !form && (_jsx("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap', marginTop: '.55rem' }, children: TIPOS_CUENTA.map((t) => (_jsxs("button", { type: "button", className: "btn btn-ghost btn-sm", disabled: ocupado, onClick: () => setForm({ id: nuevoId(), tipo: t.tipo, principal: !cuentas.length }), children: ["\uFF0B ", t.icono, " ", t.label, " ", _jsxs("span", { className: "muted", children: ["(", t.moneda, ")"] })] }, t.tipo))) })), form && (_jsxs("div", { className: "card", style: { marginTop: '.6rem', padding: '.7rem .85rem' }, children: [_jsxs("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: [infoTipo(form.tipo).icono, " ", infoTipo(form.tipo).label, " \u00B7 ", infoTipo(form.tipo).moneda] }), _jsxs("div", { style: { display: 'grid', gap: '.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }, children: [(form.tipo === 'pago_movil' || form.tipo === 'transferencia') && (_jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { children: "Banco" }), _jsx(SearchSelect, { value: form.banco ?? '', onChange: (v) => set({ banco: v || null }), placeholder: "\uD83D\uDD0D Busca el banco\u2026", options: BANCOS_VE.map((b) => ({ value: b.codigo, label: `${b.codigo} · ${b.nombre}` })) })] })), form.tipo === 'pago_movil' && _jsxs(_Fragment, { children: [campo('Teléfono', form.telefono, (v) => set({ telefono: v }), { placeholder: '0414-1234567', inputMode: 'tel' }), campo('Cédula', form.cedula, (v) => set({ cedula: v }), { placeholder: 'V-12345678' })] }), form.tipo === 'transferencia' && _jsxs(_Fragment, { children: [campo('Número de cuenta (20 dígitos)', form.cuenta, (v) => set({ cuenta: v }), { placeholder: '0134-0000-00-0000000000', mono: true, inputMode: 'numeric' }), _jsxs("div", { className: "form-row", style: { marginBottom: 0 }, children: [_jsx("label", { children: "Tipo de cuenta" }), _jsxs("select", { className: "select", value: form.tipo_cuenta ?? 'corriente', onChange: (e) => set({ tipo_cuenta: e.target.value }), children: [_jsx("option", { value: "corriente", children: "Corriente" }), _jsx("option", { value: "ahorro", children: "Ahorro" })] })] }), campo('Titular', form.titular, (v) => set({ titular: v })), campo('Cédula / RIF del titular', form.cedula, (v) => set({ cedula: v }), { placeholder: 'V-12345678' })] }), form.tipo === 'binance' && _jsxs(_Fragment, { children: [campo('Nombre', form.binance_nombre, (v) => set({ binance_nombre: v }), { placeholder: 'Nombre del titular en Binance' }), campo('Correo', form.binance_correo, (v) => set({ binance_correo: v }), { placeholder: 'correo@ejemplo.com' }), campo('Alias', form.binance_alias, (v) => set({ binance_alias: v }), { placeholder: 'Alias / usuario' }), campo('ID', form.binance_id, (v) => set({ binance_id: v.trim() }), { placeholder: 'Binance ID (ej. 123456789)', mono: true }), campo('TRC20', form.trc20, (v) => set({ trc20: v.trim() }), { placeholder: 'T… (dirección red TRON, 34 caracteres)', mono: true, noUpper: true })] }), form.tipo === 'trc20' && campo('Dirección de billetera TRC20 (TRON)', form.direccion, (v) => set({ direccion: v.trim() }), { placeholder: 'T…', mono: true, noUpper: true })] }), _jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.4rem', marginTop: '.5rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: !!form.principal, onChange: (e) => set({ principal: e.target.checked }) }), " Forma de pago principal"] }), errorCuenta(form) && _jsxs("small", { className: "muted", style: { display: 'block', marginTop: '.3rem' }, children: ["\u26A0 ", errorCuenta(form)] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', justifyContent: 'flex-end', marginTop: '.55rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost", disabled: ocupado, onClick: () => setForm(null), children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", disabled: ocupado || !!errorCuenta(form), onClick: () => void guardarForm(), children: ocupado ? 'Guardando…' : '✓ Guardar' })] })] })), borrar && (_jsx(ConfirmDialog, { title: "Quitar forma de pago", message: `¿Quitar «${infoTipo(borrar.tipo).label}» de los datos bancarios?`, confirmText: "Quitar", danger: true, onCancel: () => setBorrar(null), onConfirm: async () => {
                    const lista = cuentas.filter((c) => c.id !== borrar.id);
                    if (lista.length && !lista.some((c) => c.principal))
                        lista[0] = { ...lista[0], principal: true };
                    await guardarLista(lista, 'Forma de pago quitada');
                    setBorrar(null);
                } }))] }));
}
