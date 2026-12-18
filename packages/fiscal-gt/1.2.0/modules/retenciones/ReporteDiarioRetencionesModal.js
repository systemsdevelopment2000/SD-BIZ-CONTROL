import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { fechaEnCaracas } from './../../shared/lib/recordatorioJornada.js';
import { WhatsappReporteEjecutivoModal } from './../../shared/ui/WhatsappReporteEjecutivoModal.js';
import { listRetenciones } from './../libroFiscal/retencionesFiscal.repository.js';
import { listEmpresasReceptoras } from './empresasReceptoras.repository.js';
import { cargarResumenReintegrosPendientes } from './ReintegrosPendientesView.js';
import { armarEstatusConsolidadoWhatsappRetenciones, armarReintegrosPendientesWhatsapp, armarReporteDiarioRetenciones, filtrarRetencionesDeJornada, normalizarEmpresasRetencion, } from './reporteDiarioRetenciones.js';
const OPCIONES_RET = [
    { id: 'diario', label: '📲 Reporte del día', title: 'Actividad de retenciones cargadas en la fecha' },
    { id: 'consolidado', label: '📊 Estatus Consolidado', title: 'Consolidado del mes por empresa y estatus de declaración' },
    { id: 'reintegros', label: '🔄 Reintegros Pendientes', title: 'Totales cuantitativos de reintegros por cobrar' },
];
export function ReporteDiarioRetencionesModal({ onAccionWhatsapp, onAbrirConfig, onClose, }) {
    const [vista, setVista] = useState('diario');
    const [fechaVe, setFechaVe] = useState(() => fechaEnCaracas(new Date()));
    const [cargando, setCargando] = useState(true);
    const [empresas, setEmpresas] = useState([]);
    const [retenciones, setRetenciones] = useState([]);
    const [reintegros, setReintegros] = useState([]);
    const [seleccionadas, setSeleccionadas] = useState(null);
    const cargar = useCallback(async () => {
        setCargando(true);
        try {
            const [emps, rets, reint] = await Promise.all([
                listEmpresasReceptoras().catch(() => []),
                listRetenciones({ incluirAnuladas: false, direccion: 'practicada' }),
                cargarResumenReintegrosPendientes().catch(() => []),
            ]);
            setEmpresas(emps);
            setRetenciones(rets);
            setReintegros(reint);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar la información del reporte.', 'error');
        }
        finally {
            setCargando(false);
        }
    }, []);
    useEffect(() => {
        void cargar();
    }, [cargar]);
    const deHoy = useMemo(() => filtrarRetencionesDeJornada(retenciones, fechaVe), [retenciones, fechaVe]);
    const { empresasLista } = useMemo(() => normalizarEmpresasRetencion(empresas, deHoy), [empresas, deHoy]);
    useEffect(() => {
        if (cargando)
            return;
        const conActividad = empresasLista.filter((e) => e.retencionesHoyCount > 0).map((e) => e.id);
        setSeleccionadas(new Set(conActividad.length > 0 ? conActividad : empresasLista.map((e) => e.id)));
    }, [cargando, fechaVe, empresasLista]);
    const setActivo = seleccionadas ?? new Set();
    const resultadoDiario = useMemo(() => armarReporteDiarioRetenciones({
        fechaVe,
        empresas,
        empresasSeleccionadas: setActivo,
        retenciones,
        reintegrosPendientes: reintegros,
    }), [fechaVe, empresas, setActivo, retenciones, reintegros]);
    const textoFinal = useMemo(() => {
        if (vista === 'consolidado') {
            return armarEstatusConsolidadoWhatsappRetenciones({
                fechaVe,
                empresas,
                empresasSeleccionadas: setActivo,
                retenciones,
                reintegrosPendientes: reintegros,
            });
        }
        if (vista === 'reintegros') {
            return armarReintegrosPendientesWhatsapp({
                fechaVe,
                empresas,
                empresasSeleccionadas: setActivo,
                reintegrosPendientes: reintegros,
            });
        }
        return resultadoDiario.texto;
    }, [vista, resultadoDiario.texto, fechaVe, empresas, setActivo, retenciones, reintegros]);
    const toggleEmpresa = (id) => {
        setSeleccionadas((prev) => {
            const next = new Set(prev ?? []);
            if (next.has(id))
                next.delete(id);
            else
                next.add(id);
            return next;
        });
    };
    const seleccionarTodas = () => setSeleccionadas(new Set(empresasLista.map((e) => e.id)));
    const seleccionarNinguna = () => setSeleccionadas(new Set());
    const controles = (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.4rem', fontSize: '.82rem' }, children: [_jsx("span", { className: "muted", children: "Jornada:" }), _jsx("input", { type: "date", className: "input", style: { padding: '.25rem .45rem', fontSize: '.82rem' }, value: fechaVe, onChange: (e) => { if (e.target.value)
                                    setFechaVe(e.target.value); } })] }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', alignItems: 'center' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem' }, children: "Empresas:" }), _jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: seleccionarTodas, children: "Todas" }), _jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: seleccionarNinguna, children: "Ninguna" })] })] }), _jsx("div", { className: "wsp-empresas-grid", children: empresasLista.map((emp) => {
                    const checked = setActivo.has(emp.id);
                    return (_jsxs("label", { className: `wsp-emp-chip ${checked ? 'checked' : ''}`, children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggleEmpresa(emp.id) }), _jsx("span", { children: emp.nombre }), _jsxs("span", { className: "muted", style: { fontSize: '.72rem' }, children: ["(", emp.retencionesHoyCount > 0 ? `${emp.retencionesHoyCount} hoy` : '0 hoy', ")"] })] }, emp.id));
                }) })] }));
    const sugerencia = vista === 'diario' && !cargando && resultadoDiario.totalRetencionesHoy === 0 && setActivo.size > 0 ? (_jsxs(_Fragment, { children: [_jsx("span", { children: "\uD83D\uDCA1 Hoy no hubo retenciones cargadas en las empresas elegidas. \u00BFDeseas enviar un reporte de estado complementario?" }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: () => setVista('consolidado'), children: "Ver \uD83D\uDCCA Estatus Consolidado" }), resultadoDiario.totalReintegrosPendientes > 0 && (_jsxs("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: () => setVista('reintegros'), children: ["Ver \uD83D\uDD04 Reintegros (", resultadoDiario.totalReintegrosPendientes, ")"] }))] })] })) : null;
    return (_jsx(WhatsappReporteEjecutivoModal, { titulo: vista === 'consolidado'
            ? 'Retenciones · Estatus Consolidado'
            : vista === 'reintegros'
                ? 'Retenciones · Reintegros Pendientes'
                : 'Retenciones · Reporte del día', subtitulo: "Selecciona las empresas activas y env\u00EDa el resumen directo al grupo de WhatsApp.", icono: vista === 'consolidado' ? '📊' : vista === 'reintegros' ? '🔄' : '📲', texto: textoFinal, cargando: cargando, opciones: OPCIONES_RET, opcionActiva: vista, onCambiarOpcion: (id) => setVista(id), controles: controles, sugerencia: sugerencia, accionHeader: onAbrirConfig && (_jsx("button", { type: "button", className: "btn btn-xs btn-ghost", onClick: onAbrirConfig, title: "Configurar horario y probar aviso Push", children: "\u2699 Aviso" })), onAccionWhatsapp: onAccionWhatsapp, onClose: onClose }));
}
