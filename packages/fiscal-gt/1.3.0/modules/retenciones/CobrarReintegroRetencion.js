import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { dateTime } from './../../shared/lib/format.js';
import { supabase } from '#fiscal-producto';
import { listCajasActivas } from './../salidas/cajas.repository.js';
import { subirImagenOrden } from '#fiscal-producto';
import { numeroATexto } from './../libroFiscal/validarCarga.js';
import { hoyVE } from '#fiscal-producto';
import { montoReintegro } from './reintegrosRetenciones.js';
import { confirmarIngresoRetencion, ingresosParaVincular, vincularIngresoRetencion, revisarReintegroHistorico, originalesReintegro } from './reintegrosRetenciones.repository.js';
export function CobrarReintegroRetencion({ item, onClose, onSaved }) {
    const historico = item.estado === 'por_verificar';
    const [cajas, setCajas] = useState([]);
    const [caja, setCaja] = useState('');
    const [cuentas, setCuentas] = useState([]);
    const [cuenta, setCuenta] = useState('');
    const [referencia, setReferencia] = useState('');
    const esperado = item.moneda === 'USD' ? item.montoUsd ?? 0 : item.montoBs;
    const [monto, setMonto] = useState(numeroATexto(esperado));
    const [fecha, setFecha] = useState(hoyVE());
    const [archivo, setArchivo] = useState(null);
    const [ingresos, setIngresos] = useState([]);
    const [ingreso, setIngreso] = useState('');
    const [sinIngreso, setSinIngreso] = useState(false);
    const [motivoRevision, setMotivoRevision] = useState('');
    const [originales, setOriginales] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        let vivo = true;
        if (historico)
            void Promise.all([ingresosParaVincular(item), originalesReintegro(item.id)])
                .then(([ing, orig]) => { if (vivo) {
                setIngresos(ing);
                setOriginales(orig);
            } }).catch((e) => { if (vivo)
                setError(e.message); });
        else
            listCajasActivas().then((r) => { if (vivo)
                setCajas(r.filter((c) => !c.externo && c.moneda === item.moneda)); }).catch(() => { if (vivo)
                setError('No se pudieron leer las cajas de Tesorería.'); });
        return () => { vivo = false; };
    }, [historico, item]);
    useEffect(() => {
        let vivo = true;
        setCuentas([]);
        setCuenta('');
        if (caja)
            void Promise.resolve(supabase.from('caja_saldos').select('cuenta').eq('caja_id', caja).eq('moneda', item.moneda))
                .then(({ data, error: e }) => {
                if (!vivo)
                    return;
                if (e) {
                    setError('No se pudieron leer las cuentas de la caja.');
                    return;
                }
                const xs = data?.length ? data.map((r) => String(r.cuenta)) : ['general'];
                setCuentas(xs);
                setCuenta(xs[0]);
            }).catch(() => { if (vivo)
                setError('No se pudieron leer las cuentas de la caja.'); });
        return () => { vivo = false; };
    }, [caja, item.moneda]);
    async function guardar() {
        setError('');
        setSaving(true);
        try {
            if (historico) {
                if (sinIngreso) {
                    if (motivoRevision.trim().length < 10)
                        throw new Error('Explica la revisión realizada antes de devolver el histórico a pendientes.');
                    await revisarReintegroHistorico(item.id, montoReintegro(monto), motivoRevision.trim());
                }
                else {
                    if (!ingreso)
                        throw new Error('Selecciona el ingreso existente que corresponde a este reintegro.');
                    await vincularIngresoRetencion(item.id, ingreso);
                }
            }
            else {
                const valor = montoReintegro(monto);
                if (Math.abs(valor - esperado) > 0.001)
                    throw new Error('El monto debe coincidir con la deuda pendiente. Actualiza la lista si el importe cambió.');
                if (!caja || !cuenta || !referencia.trim() || !archivo)
                    throw new Error('Selecciona caja y cuenta, e indica referencia y comprobante.');
                if (!fecha || fecha > hoyVE())
                    throw new Error('Indica una fecha válida que no sea futura.');
                if (archivo.type !== 'application/pdf' && !archivo.type.startsWith('image/'))
                    throw new Error('El comprobante debe ser una imagen o un PDF.');
                const path = await subirImagenOrden(archivo);
                await confirmarIngresoRetencion(item.id, { cajaId: caja, cuenta, referencia: referencia.trim(), comprobantePath: path, monto: valor, moneda: item.moneda, fecha });
            }
            toast(historico ? sinIngreso ? 'Revisión guardada. El reintegro vuelve a pendientes; el saldo no cambió.' : 'Ingreso vinculado. El saldo no se acreditó otra vez.' : 'Ingreso registrado en Tesorería.', 'success');
            await onSaved();
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo confirmar el ingreso.');
        }
        finally {
            setSaving(false);
        }
    }
    return _jsxs(Modal, { title: historico ? 'Cotejar reintegro histórico' : 'Registrar ingreso por retención', onClose: () => { if (!saving)
            onClose(); }, children: [_jsxs("p", { children: [item.proveedor, " \u00B7 ", esperado.toLocaleString('es-VE', { minimumFractionDigits: 2 }), " ", item.moneda] }), error && _jsx("p", { role: "alert", style: { color: 'var(--danger)' }, children: error }), _jsx("form", { onSubmit: (e) => { e.preventDefault(); void guardar(); }, children: _jsxs("fieldset", { disabled: saving, style: { border: 0, padding: 0, display: 'grid', gap: '.7rem' }, children: [historico ? _jsxs(_Fragment, { children: [_jsx("p", { children: "Este registro ya dec\u00EDa \u00ABreintegrado\u00BB en un navegador o tiene importes distintos entre sus respaldos. Selecciona un ingreso existente de Tesorer\u00EDa para cotejarlo. Esta acci\u00F3n no aumenta el saldo." }), _jsxs("details", { children: [_jsxs("summary", { children: ["Registros originales conservados (", originales.length, ")"] }), originales.map((o, n) => _jsxs("div", { className: "card", style: { padding: '.6rem', marginTop: '.5rem' }, children: [_jsxs("p", { children: [String(o.proveedor || item.proveedor), " \u00B7 ", String(o.montoBs ?? '—'), " Bs ", o.montoUsd != null && `· ${String(o.montoUsd)} USD`] }), _jsxs("p", { children: ["Estado original: ", String(o.estado || 'Marcado como reintegrado'), " \u00B7 Fecha: ", String(o.fechaReintegro || o.fechaEmision || '—')] }), _jsxs("p", { children: ["Referencia: ", String(o.referencia || '—'), " \u00B7 Cuenta: ", String(o.cuentaBanco || '—')] }), o.nota != null && _jsx("p", { children: String(o.nota) })] }, n))] }), !sinIngreso && _jsxs("label", { children: ["Ingreso existente", _jsxs("select", { className: "select", value: ingreso, onChange: (e) => setIngreso(e.target.value), required: true, children: [_jsx("option", { value: "", children: "Seleccionar ingreso" }), ingresos.map((i) => _jsxs("option", { value: i.id, children: [dateTime(i.at), " \u00B7 ", i.motivo, " \u00B7 ", i.monto, " ", i.moneda] }, i.id))] })] }), !ingresos.length && _jsx("p", { children: "No se encontraron ingresos coincidentes. El hist\u00F3rico permanece conservado y pendiente de revisi\u00F3n." }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: sinIngreso, onChange: (e) => setSinIngreso(e.target.checked) }), " Revis\u00E9 los movimientos y confirm\u00E9 que este dinero a\u00FAn no ingres\u00F3."] }), sinIngreso && _jsxs(_Fragment, { children: [_jsxs("label", { children: ["Importe verificado (", item.moneda, ")", _jsx("input", { className: "input", inputMode: "decimal", required: true, value: monto, onChange: (e) => setMonto(e.target.value) })] }), _jsxs("label", { children: ["Resultado de la revisi\u00F3n", _jsx("textarea", { className: "input", required: true, minLength: 10, value: motivoRevision, onChange: (e) => setMotivoRevision(e.target.value) })] }), _jsx("p", { children: "Se conservar\u00E1 el hist\u00F3rico original. Esta revisi\u00F3n devuelve la deuda a pendientes y todav\u00EDa no acredita dinero." })] })] }) : _jsxs(_Fragment, { children: [_jsxs("label", { children: ["Caja receptora", _jsxs("select", { className: "select", required: true, value: caja, onChange: (e) => setCaja(e.target.value), children: [_jsx("option", { value: "", children: "Seleccionar caja" }), cajas.map((c) => _jsxs("option", { value: c.id, children: [c.nombre, " \u00B7 ", c.moneda] }, c.id))] })] }), _jsxs("label", { children: ["Cuenta", _jsxs("select", { className: "select", required: true, value: cuenta, onChange: (e) => setCuenta(e.target.value), children: [_jsx("option", { value: "", children: "Seleccionar cuenta" }), cuentas.map((c) => _jsx("option", { children: c }, c))] })] }), _jsxs("label", { children: ["Monto recibido (", item.moneda, ")", _jsx("input", { className: "input", inputMode: "decimal", required: true, value: monto, onChange: (e) => setMonto(e.target.value) })] }), _jsxs("label", { children: ["Fecha del ingreso", _jsx("input", { className: "input", type: "date", required: true, max: hoyVE(), value: fecha, onChange: (e) => setFecha(e.target.value) })] }), _jsxs("label", { children: ["Referencia bancaria o recibo", _jsx("input", { className: "input", required: true, value: referencia, onChange: (e) => setReferencia(e.target.value) })] }), _jsxs("label", { children: ["Comprobante del ingreso", _jsx("input", { className: "input", type: "file", required: true, accept: "image/*,application/pdf", onChange: (e) => setArchivo(e.target.files?.[0] ?? null) })] })] }), _jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.5rem', justifyContent: 'flex-end' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cancelar" }), _jsx("button", { type: "submit", className: "btn btn-primary", children: saving ? 'Confirmando…' : historico ? sinIngreso ? 'Guardar revisión y dejar pendiente' : 'Vincular ingreso existente' : 'Confirmar ingreso en Tesorería' })] })] }) })] });
}
