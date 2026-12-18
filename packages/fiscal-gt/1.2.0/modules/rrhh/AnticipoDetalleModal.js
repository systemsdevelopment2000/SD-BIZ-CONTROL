import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Quien } from './../../shared/ui/Quien.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog, Modal } from './../../shared/ui/Modal.js';
import { VistaPrevia, Dato } from './../../shared/ui/VistaPrevia.js';
import { toast } from './../../shared/ui/Toast.js';
import { money, date, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { ETIQUETA_ORIGEN, ETIQUETA_TIPO, errorAbono, errorEdicionAbono, nombreCompleto, r2, extraerEntregasPrestamo, } from './anticiposResumen.js';
import { editarAbono, editarAnticipo, eliminarAbono, getAnticipo, listPagos, registrarAbono, } from './anticipos.repository.js';
import { descargarPrestamosPdf, nombreArchivo } from './prestamosPdf.js';
const hoy = () => new Date().toISOString().slice(0, 10);
const numOrNull = (s) => {
    const t = s.trim().replace(',', '.');
    if (!t)
        return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
};
export function AnticipoDetalleModal({ anticipo, persona, empresa, canWrite, actor, actorName, onClose, onActualizado, }) {
    const [actualAnticipo, setActualAnticipo] = useState(anticipo);
    const [pagos, setPagos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [modo, setModo] = useState('ver');
    const [porBorrar, setPorBorrar] = useState(null);
    const [abFecha, setAbFecha] = useState(hoy());
    const [abMonto, setAbMonto] = useState('');
    const [abNota, setAbNota] = useState('');
    const [edTipo, setEdTipo] = useState(anticipo.tipo);
    const [edFecha, setEdFecha] = useState(String(anticipo.fecha ?? '').slice(0, 10));
    const [edMonto, setEdMonto] = useState(String(anticipo.monto_total ?? ''));
    const [edCuota, setEdCuota] = useState(anticipo.cuota_sugerida != null ? String(anticipo.cuota_sugerida) : '');
    const [edMotivo, setEdMotivo] = useState(anticipo.motivo ?? '');
    const [editandoPago, setEditandoPago] = useState(null);
    const [edPagoFecha, setEdPagoFecha] = useState(hoy());
    const [edPagoMonto, setEdPagoMonto] = useState('');
    const [edPagoOrigen, setEdPagoOrigen] = useState('manual');
    const [edPagoNota, setEdPagoNota] = useState('');
    useEffect(() => {
        setActualAnticipo(anticipo);
        setEdTipo(anticipo.tipo);
        setEdFecha(String(anticipo.fecha ?? '').slice(0, 10));
        setEdMonto(String(anticipo.monto_total ?? ''));
        setEdCuota(anticipo.cuota_sugerida != null ? String(anticipo.cuota_sugerida) : '');
        setEdMotivo(anticipo.motivo ?? '');
    }, [anticipo]);
    const recargar = useCallback(async () => {
        try {
            const [nuevosPagos, antActualizado] = await Promise.all([
                listPagos(anticipo.id),
                getAnticipo(anticipo.id).catch(() => null),
            ]);
            setPagos(nuevosPagos);
            if (antActualizado)
                setActualAnticipo(antActualizado);
            setError(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudieron cargar los abonos');
        }
        finally {
            setCargando(false);
        }
    }, [anticipo.id]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['anticipos_pagos', 'anticipos_prestamos'], () => { void recargar(); });
    const pagado = useMemo(() => r2(pagos.reduce((acc, p) => acc + (Number(p.monto) || 0), 0)), [pagos]);
    const saldo = useMemo(() => Math.max(0, r2((Number(actualAnticipo.monto_total) || 0) - pagado)), [actualAnticipo.monto_total, pagado]);
    const activo = saldo > 0;
    const entregas = useMemo(() => extraerEntregasPrestamo(actualAnticipo), [actualAnticipo]);
    const abMontoNum = useMemo(() => numOrNull(abMonto), [abMonto]);
    const problemaAbono = modo === 'abonar'
        ? errorAbono(saldo, abMontoNum != null && Number.isFinite(abMontoNum) ? abMontoNum : null, abFecha, actualAnticipo.fecha)
        : null;
    const edMontoNum = numOrNull(edMonto);
    const edCuotaNum = numOrNull(edCuota);
    const problemaEdicion = modo === 'editar'
        ? (edMontoNum == null || !Number.isFinite(edMontoNum) || edMontoNum <= 0) ? 'Indica el monto total.'
            : r2(edMontoNum) < pagado ? `El total no puede ser menor que lo ya abonado (${money(pagado)}).`
                : !/^\d{4}-\d{2}-\d{2}$/.test(edFecha) ? 'Indica la fecha del préstamo.'
                    : (edCuotaNum != null && (Number.isNaN(edCuotaNum) || edCuotaNum < 0)) ? 'La cuota no puede ser negativa.'
                        : null
        : null;
    const otrosAbonos = useMemo(() => {
        if (!editandoPago)
            return 0;
        return r2(pagos.filter((p) => p.id !== editandoPago.id).reduce((acc, p) => acc + (Number(p.monto) || 0), 0));
    }, [pagos, editandoPago]);
    const maxMontoPermitido = useMemo(() => {
        return Math.max(0, r2((Number(actualAnticipo.monto_total) || 0) - otrosAbonos));
    }, [actualAnticipo.monto_total, otrosAbonos]);
    const edPagoMontoNum = useMemo(() => numOrNull(edPagoMonto), [edPagoMonto]);
    const problemaEdicionPago = modo === 'editar-pago' && editandoPago
        ? errorEdicionAbono(Number(actualAnticipo.monto_total) || 0, otrosAbonos, edPagoMontoNum != null && Number.isFinite(edPagoMontoNum) ? edPagoMontoNum : null, edPagoFecha, actualAnticipo.fecha)
        : null;
    function iniciarEdicionPago(p) {
        setEditandoPago(p);
        setEdPagoFecha(String(p.fecha ?? '').slice(0, 10));
        setEdPagoMonto(String(p.monto ?? ''));
        setEdPagoOrigen(p.origen);
        setEdPagoNota(p.nota ?? '');
        setModo('editar-pago');
        setError(null);
    }
    async function abonar() {
        if (problemaAbono) {
            setError(problemaAbono);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await registrarAbono(anticipo.id, { fecha: abFecha, monto: Number(abMontoNum), nota: abNota }, actor, actorName);
            toast('Abono registrado', 'success');
            setAbMonto('');
            setAbNota('');
            setAbFecha(hoy());
            setModo('ver');
            await recargar();
            onActualizado?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo registrar el abono');
        }
        finally {
            setGuardando(false);
        }
    }
    async function guardarEdicion() {
        if (problemaEdicion) {
            setError(problemaEdicion);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await editarAnticipo(anticipo.id, {
                tipo: edTipo, fecha: edFecha, monto_total: Number(edMontoNum),
                cuota_sugerida: edCuotaNum != null && Number.isFinite(edCuotaNum) ? edCuotaNum : null, motivo: edMotivo,
            });
            toast('Préstamo actualizado', 'success');
            setModo('ver');
            await recargar();
            onActualizado?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
        }
        finally {
            setGuardando(false);
        }
    }
    async function guardarEdicionPago() {
        if (problemaEdicionPago || !editandoPago || edPagoMontoNum == null) {
            if (problemaEdicionPago)
                setError(problemaEdicionPago);
            return;
        }
        setGuardando(true);
        setError(null);
        try {
            await editarAbono(editandoPago.id, {
                fecha: edPagoFecha,
                monto: Number(edPagoMontoNum),
                origen: edPagoOrigen,
                nota: edPagoNota,
            }, actor, actorName);
            toast('Abono actualizado y sincronizado', 'success');
            setModo('ver');
            setEditandoPago(null);
            await recargar();
            onActualizado?.();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo actualizar el abono');
        }
        finally {
            setGuardando(false);
        }
    }
    async function borrarAbono(p) {
        setPorBorrar(null);
        try {
            await eliminarAbono(p.id);
            toast('Abono eliminado: el saldo volvió a subir', 'success');
            await recargar();
            onActualizado?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar el abono', 'error');
        }
    }
    async function pdf() {
        if (!persona) {
            toast('No se encontró el trabajador de este préstamo', 'error');
            return;
        }
        try {
            await descargarPrestamosPdf({
                titulo: 'Estado de cuenta · ' + ETIQUETA_TIPO[actualAnticipo.tipo],
                empresa,
                detalle: `${nombreCompleto(persona)} · ${ETIQUETA_TIPO[actualAnticipo.tipo]} del ${date(actualAnticipo.fecha)}`,
                grupos: [{ persona, anticipos: [actualAnticipo], pagos }],
                archivo: nombreArchivo(`prestamo-${nombreCompleto(persona)}-${actualAnticipo.fecha}`),
            });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error');
        }
    }
    const nombre = nombreCompleto(persona);
    return (_jsxs(Modal, { title: `${ETIQUETA_TIPO[actualAnticipo.tipo]} · ${nombre}`, size: "lg", onClose: () => { if (!guardando)
            onClose(); }, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: guardando, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", onClick: () => void pdf(), title: "Estado de cuenta de este pr\u00E9stamo", children: "\u2193 PDF" }), canWrite && modo === 'ver' && (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => { setError(null); setModo('editar'); }, children: "\u270F Corregir pr\u00E9stamo" }), activo && _jsx("button", { className: "btn btn-primary", onClick: () => { setError(null); setModo('abonar'); }, children: "\uD83D\uDCB5 Registrar abono" })] })), canWrite && modo === 'abonar' && (_jsx("button", { className: "btn btn-primary", onClick: () => void abonar(), disabled: guardando || !!problemaAbono, children: guardando ? 'Guardando…' : 'Guardar el abono' })), canWrite && modo === 'editar' && (_jsx("button", { className: "btn btn-primary", onClick: () => void guardarEdicion(), disabled: guardando || !!problemaEdicion, children: guardando ? 'Guardando…' : 'Guardar los cambios' })), canWrite && modo === 'editar-pago' && (_jsx("button", { className: "btn btn-primary", onClick: () => void guardarEdicionPago(), disabled: guardando || !!problemaEdicionPago, children: guardando ? 'Guardando…' : 'Guardar cambios del abono' }))] }), children: [error && (_jsxs("div", { className: "aviso danger", style: { marginBottom: '.6rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26D4" }), _jsxs("div", { children: [_jsx("strong", { children: "Error:" }), " ", error] })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsxs("div", { className: "tira", style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Total del pr\u00E9stamo" }), _jsx("div", { className: "tira-valor mono", children: money(actualAnticipo.monto_total) })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Total pagado" }), _jsx("div", { className: "tira-valor mono", style: { color: 'var(--success)' }, children: money(pagado) })] }), _jsxs("div", { className: `tira${activo ? ' danger' : ''}`, style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Lo que debe" }), _jsx("div", { className: "tira-valor mono", children: money(saldo) })] }), _jsxs("div", { className: "tira", style: { flex: '1 1 140px' }, children: [_jsx("div", { className: "tira-titulo", children: "Estado" }), _jsx("div", { className: "tira-valor", style: { color: activo ? 'var(--warning)' : 'var(--success)' }, children: activo ? 'Activo' : 'Saldado' })] })] }), modo !== 'editar' && (_jsxs(VistaPrevia, { titulo: "Datos del pr\u00E9stamo", children: [_jsxs(Dato, { label: "Trabajador", children: [nombre, persona?.ficha_nro ? ` · Ficha ${persona.ficha_nro}` : '', persona?.cedula ? ` · C.I. ${persona.cedula}` : ''] }), _jsxs(Dato, { label: "Tipo", children: [ETIQUETA_TIPO[actualAnticipo.tipo], actualAnticipo.historico ? ' · cargado como histórico' : ''] }), _jsx(Dato, { label: "Fecha del pr\u00E9stamo", children: _jsx("span", { className: "mono", children: date(actualAnticipo.fecha) }) }), _jsx(Dato, { label: "Cuota sugerida por quincena", children: actualAnticipo.cuota_sugerida != null ? _jsx("span", { className: "mono", children: money(actualAnticipo.cuota_sugerida) }) : undefined }), _jsx(Dato, { label: "Motivo", children: actualAnticipo.motivo || undefined }), _jsxs(Dato, { label: "Registrado", children: [dateTime(actualAnticipo.created_at), actualAnticipo.actor_name || actualAnticipo.creado_por ? _jsxs(_Fragment, { children: [" \u00B7 ", _jsx(Quien, { nombre: actualAnticipo.actor_name, correo: actualAnticipo.creado_por })] }) : ''] })] })), modo === 'editar' && (_jsxs("div", { className: "card", style: { margin: '.6rem 0 .8rem', padding: '.8rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "Corregir el pr\u00E9stamo" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Tipo" }), _jsxs("select", { className: "select", value: edTipo, onChange: (e) => setEdTipo(e.target.value), children: [_jsx("option", { value: "prestamo", children: "Pr\u00E9stamo" }), _jsx("option", { value: "anticipo", children: "Anticipo" })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha del pr\u00E9stamo *" }), _jsx("input", { className: "input", type: "date", value: edFecha, onChange: (e) => setEdFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Monto total (USD) *" }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", value: edMonto, onChange: (e) => setEdMonto(e.target.value) }), _jsxs("small", { className: "muted", children: ["Ya abonado: ", money(pagado), ". El saldo se rehace solo."] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cuota sugerida por quincena" }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", value: edCuota, onChange: (e) => setEdCuota(e.target.value), placeholder: "0,00" })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Motivo" }), _jsx("input", { className: "input", value: edMotivo, onChange: (e) => setEdMotivo(e.target.value), placeholder: "Adelanto de quincena, pr\u00E9stamo personal\u2026" })] })] }), problemaEdicion && _jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problemaEdicion })] }), _jsx("button", { className: "btn btn-sm btn-ghost", style: { marginTop: '.5rem' }, onClick: () => { setModo('ver'); setError(null); }, disabled: guardando, children: "Cancelar" })] })), modo === 'abonar' && (_jsxs("div", { className: "card", style: { margin: '.6rem 0 .8rem', padding: '.8rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.5rem' }, children: "Registrar un abono a mano" }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Monto (USD) *" }), _jsx("input", { className: "input mono", type: "number", min: 0, step: "any", autoFocus: true, value: abMonto, onChange: (e) => setAbMonto(e.target.value), placeholder: "0,00" }), _jsxs("small", { className: "muted", children: ["Falta por pagar: ", money(saldo)] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha del abono *" }), _jsx("input", { className: "input", type: "date", value: abFecha, onChange: (e) => setAbFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Nota (opcional)" }), _jsx("input", { className: "input", value: abNota, onChange: (e) => setAbNota(e.target.value), placeholder: "Ej. pag\u00F3 en efectivo en la oficina" })] })] }), problemaAbono && _jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problemaAbono })] }), _jsx("small", { className: "muted", style: { display: 'block', marginTop: '.4rem' }, children: "Los descuentos de n\u00F3mina se registran solos al pagar la quincena; esto es para un pago por fuera." }), _jsx("button", { className: "btn btn-sm btn-ghost", style: { marginTop: '.5rem' }, onClick: () => { setModo('ver'); setError(null); }, disabled: guardando, children: "Cancelar" })] })), modo === 'editar-pago' && editandoPago && (_jsxs("div", { className: "card", style: { margin: '.6rem 0 .8rem', padding: '.8rem', border: '1px solid var(--accent, #f59e0b)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.5rem' }, children: [_jsx("div", { className: "card-title", style: { margin: 0 }, children: "\u270F Corregir movimiento de abono" }), _jsx("span", { className: "badge", children: ETIQUETA_ORIGEN[edPagoOrigen] ?? edPagoOrigen })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Fecha del abono *" }), _jsx("input", { className: "input", type: "date", value: edPagoFecha, onChange: (e) => setEdPagoFecha(e.target.value) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Monto (USD) *" }), _jsx("input", { className: "input mono", type: "number", min: 0.01, step: "any", autoFocus: true, value: edPagoMonto, onChange: (e) => setEdPagoMonto(e.target.value), placeholder: "0,00" }), _jsxs("small", { className: "muted", children: ["Anterior: ", money(editandoPago.monto), " \u00B7 M\u00E1x disponible: ", money(maxMontoPermitido)] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Origen del abono *" }), _jsxs("select", { className: "select", value: edPagoOrigen, onChange: (e) => setEdPagoOrigen(e.target.value), children: [_jsx("option", { value: "manual", children: "Abono manual" }), _jsx("option", { value: "historico", children: "Hist\u00F3rico" }), _jsx("option", { value: "nomina", children: "N\u00F3mina" })] })] }), _jsxs("div", { className: "form-row", style: { gridColumn: '1 / -1' }, children: [_jsx("label", { children: "Nota o concepto del abono" }), _jsx("input", { className: "input", value: edPagoNota, onChange: (e) => setEdPagoNota(e.target.value), placeholder: "Ej. SE DESCONTO DE SU NOMINA PARA ABONO A PRESTAMO" })] })] }), problemaEdicionPago && (_jsxs("div", { className: "aviso warning sm", style: { marginTop: '.5rem' }, children: [_jsx("span", { className: "aviso-icono", children: "\u26A0" }), _jsx("div", { children: problemaEdicionPago })] })), _jsxs("div", { style: { display: 'flex', gap: '.5rem', marginTop: '.6rem' }, children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => { setModo('ver'); setEditandoPago(null); setError(null); }, disabled: guardando, children: "Cancelar" }), _jsx("button", { className: "btn btn-sm btn-primary", onClick: () => void guardarEdicionPago(), disabled: guardando || !!problemaEdicionPago, children: guardando ? 'Guardando…' : 'Guardar cambios del abono' })] })] })), entregas.length > 1 && (_jsxs("div", { style: { marginTop: '.8rem', marginBottom: '.6rem' }, children: [_jsxs("div", { className: "card-title", style: { marginBottom: '.4rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsxs("span", { children: ["Historial de entregas del pr\u00E9stamo ", _jsx("span", { className: "badge", children: entregas.length })] }), _jsxs("span", { className: "mono", style: { fontSize: '.84rem', fontWeight: 600 }, children: ["Total: ", money(actualAnticipo.monto_total)] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha entrega" }), _jsx("th", { children: "Concepto / Motivo de la entrega" }), _jsx("th", { style: { textAlign: 'right' }, children: "Monto entregado" })] }) }), _jsx("tbody", { children: entregas.map((e, idx) => (_jsxs("tr", { children: [_jsx("td", { className: "mono", style: { whiteSpace: 'nowrap' }, children: date(e.fecha) }), _jsx("td", { className: "muted", children: e.motivo || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 600 }, children: money(e.monto) })] }, idx))) })] }) })] })), _jsxs("div", { className: "card-title", style: { margin: '.8rem 0 .4rem' }, children: ["Abonos ", _jsx("span", { className: "badge", children: pagos.length })] }), cargando && _jsx("p", { className: "muted", children: "Cargando\u2026" }), !cargando && !pagos.length && _jsx("p", { className: "muted", style: { fontSize: '.85rem' }, children: "Todav\u00EDa no tiene abonos." }), !cargando && !!pagos.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.84rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha" }), _jsx("th", { children: "Origen" }), _jsx("th", { children: "Nota" }), _jsx("th", { style: { textAlign: 'right' }, children: "Monto" }), _jsx("th", { children: "Cargado" }), canWrite && _jsx("th", { style: { textAlign: 'center' }, children: "Acciones" })] }) }), _jsx("tbody", { children: pagos.map((p) => {
                                const esElQueSeEdita = editandoPago?.id === p.id && modo === 'editar-pago';
                                return (_jsxs("tr", { style: esElQueSeEdita ? { background: 'rgba(245, 158, 11, 0.12)' } : undefined, children: [_jsx("td", { className: "mono", children: date(p.fecha) }), _jsx("td", { children: _jsx("span", { className: "badge", children: ETIQUETA_ORIGEN[p.origen] ?? p.origen }) }), _jsx("td", { className: "muted", children: p.nota || '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right', color: 'var(--success)' }, children: money(p.monto) }), _jsxs("td", { className: "muted", style: { fontSize: '.76rem' }, children: [dateTime(p.created_at), (p.actor_name || p.created_by) && _jsx("div", { children: _jsx(Quien, { nombre: p.actor_name, correo: p.created_by }) })] }), canWrite && (_jsxs("td", { style: { textAlign: 'center', whiteSpace: 'nowrap' }, children: [_jsx("button", { className: "btn btn-sm btn-ghost", title: "Editar este movimiento de abono", onClick: () => iniciarEdicionPago(p), disabled: guardando, style: { marginRight: '.25rem' }, children: "\u270F" }), _jsx("button", { className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)' }, title: "Eliminar este abono", onClick: () => setPorBorrar(p), disabled: guardando, children: "\uD83D\uDDD1" })] }))] }, p.id));
                            }) }), _jsx("tfoot", { children: _jsxs("tr", { children: [_jsx("td", { colSpan: 3, style: { textAlign: 'right', fontWeight: 600 }, children: "Total pagado" }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 700 }, children: money(pagado) }), _jsx("td", { colSpan: canWrite ? 2 : 1 })] }) })] }) })), _jsx("small", { className: "muted", style: { display: 'block', marginTop: '.6rem' }, children: "Puedes corregir cualquier movimiento de abono (fecha, monto, origen o nota) con el bot\u00F3n \u270F y el saldo se sincronizar\u00E1 autom\u00E1ticamente." }), porBorrar && (_jsx(ConfirmDialog, { title: "Eliminar abono", danger: true, confirmText: "S\u00ED, eliminar", message: _jsxs(_Fragment, { children: ["El saldo del pr\u00E9stamo ", _jsx("strong", { children: "vuelve a subir" }), " en el monto de este abono."] }), preview: _jsxs(VistaPrevia, { titulo: "Se va a eliminar", children: [_jsx(Dato, { label: "Fecha", children: _jsx("span", { className: "mono", children: date(porBorrar.fecha) }) }), _jsx(Dato, { label: "Origen", children: ETIQUETA_ORIGEN[porBorrar.origen] }), _jsx(Dato, { label: "Monto", children: _jsx("strong", { className: "mono", children: money(porBorrar.monto) }) }), _jsx(Dato, { label: "Nota", children: porBorrar.nota || undefined })] }), onConfirm: () => { void borrarAbono(porBorrar); }, onCancel: () => setPorBorrar(null) }))] }));
}
