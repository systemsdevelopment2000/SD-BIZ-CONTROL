import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { empresasRrhh } from '#fiscal-producto';
import { useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { FechaInput } from './../../shared/ui/FechaInput.js';
import { date } from './../../shared/lib/format.js';
import { CAMPOS_BASICOS, CAMPOS_RESUMEN, armarResumen, fechasPeriodo, filtrarGeneral, orientacionResumen, } from './resumenNomina.js';
import { listFilasResumen } from './resumenNomina.repository.js';
import { descargarResumenExcel, descargarResumenPdf } from './resumenNominaReporte.js';
const CLAVE_LOCAL = 'rrhh.resumen-nomina.campos';
function seleccionGuardada() {
    try {
        const v = JSON.parse(localStorage.getItem(CLAVE_LOCAL) ?? 'null');
        if (Array.isArray(v) && v.every((x) => typeof x === 'string') && v.length)
            return v;
    }
    catch { }
    return CAMPOS_BASICOS;
}
function guardarSeleccion(claves) {
    try {
        localStorage.setItem(CLAVE_LOCAL, JSON.stringify(claves));
    }
    catch { }
}
const hoy = () => new Date().toISOString().slice(0, 10);
export function ResumenNominaModal({ empresa, nominas, onClose }) {
    const periodos = nominas.filter((p) => !p.eliminado_en);
    const [alcance, setAlcance] = useState('periodo');
    const [periodoId, setPeriodoId] = useState(periodos[0]?.id ?? '');
    const [desde, setDesde] = useState('');
    const [hasta, setHasta] = useState('');
    const [empresaFiltro, setEmpresaFiltro] = useState(empresa);
    const [agrupar, setAgrupar] = useState('periodo');
    const [conTotales, setConTotales] = useState(true);
    const [marcados, setMarcados] = useState(seleccionGuardada);
    const [orientacion, setOrientacion] = useState('auto');
    const [ocupado, setOcupado] = useState(null);
    const alternar = (clave) => setMarcados((m) => (m.includes(clave) ? m.filter((x) => x !== clave) : [...m, clave]));
    async function generar(formato) {
        setOcupado(formato);
        try {
            guardarSeleccion(marcados);
            let filas;
            let alcanceTxt;
            let empresaDoc;
            let archivo;
            if (alcance === 'periodo') {
                const p = periodos.find((x) => x.id === periodoId);
                if (!p)
                    throw new Error('Elige el período de nómina.');
                filas = await listFilasResumen({ periodoId: p.id });
                alcanceTxt = [p.codigo, p.nombre, fechasPeriodo(p)].filter(Boolean).join(' · ');
                empresaDoc = p.empresa || 'SD';
                archivo = `resumen-nomina-${p.codigo}`;
            }
            else {
                if (desde && hasta && desde > hasta)
                    throw new Error('La fecha «desde» es posterior a «hasta».');
                const todas = await listFilasResumen({ empresa: empresaFiltro === 'ambas' ? null : empresaFiltro });
                filas = filtrarGeneral(todas, { desde, hasta, empresa: empresaFiltro });
                const rango = desde || hasta ? `del ${desde ? date(desde) : 'inicio'} al ${hasta ? date(hasta) : 'día de hoy'}` : 'todas las fechas';
                const agr = agrupar === 'periodo' ? 'por período' : agrupar === 'trabajador' ? 'por trabajador' : 'sin agrupar';
                alcanceTxt = `Todas las nóminas · ${empresaFiltro === 'ambas' ? 'todas las empresas' : empresaFiltro} · ${rango} · ${agr}`;
                empresaDoc = empresaFiltro === 'ambas' ? 'SD' : empresaFiltro;
                archivo = `resumen-nomina-general-${empresaFiltro === 'ambas' ? 'todas' : empresaFiltro.toLowerCase()}-${hoy()}`;
            }
            const r = armarResumen(filas, marcados, { alcance, agrupar, totales: conTotales });
            const meta = { empresa: empresaDoc, alcance: alcanceTxt, claves: marcados, orientacion, archivo };
            if (formato === 'xlsx')
                await descargarResumenExcel(r, meta);
            else
                await descargarResumenPdf(r, meta);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el resumen', 'error');
        }
        finally {
            setOcupado(null);
        }
    }
    const nada = marcados.length === 0;
    const sinPeriodo = alcance === 'periodo' && !periodoId;
    const etiqueta = { fontSize: '.86rem', fontWeight: 600 };
    return (_jsxs(Modal, { title: "\uD83D\uDCD1 Resumen de n\u00F3mina", size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: !!ocupado, children: "Cerrar" }), _jsx("button", { className: "btn btn-ghost", onClick: () => void generar('xlsx'), disabled: nada || sinPeriodo || !!ocupado, children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { className: "btn btn-primary", onClick: () => void generar('pdf'), disabled: nada || sinPeriodo || !!ocupado, children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF (imprimir)' })] }), children: [_jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginBottom: '.7rem' }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${alcance === 'periodo' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setAlcance('periodo'), children: "Un per\u00EDodo de n\u00F3mina" }), _jsx("button", { type: "button", className: `btn btn-sm ${alcance === 'general' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setAlcance('general'), children: "General (todas las n\u00F3minas)" })] }), alcance === 'periodo' ? (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.8rem' }, children: [_jsxs("label", { htmlFor: "res-nom-periodo", style: etiqueta, children: ["Per\u00EDodo (", empresa, ")"] }), _jsxs("select", { id: "res-nom-periodo", className: "input", style: { width: 'auto', minWidth: 280 }, value: periodoId, onChange: (e) => setPeriodoId(e.target.value), children: [!periodos.length && _jsx("option", { value: "", children: "No hay n\u00F3minas cargadas" }), periodos.map((p) => (_jsx("option", { value: p.id, children: [p.codigo, p.nombre, fechasPeriodo(p)].filter(Boolean).join(' · ') }, p.id)))] }), _jsx("small", { className: "muted", children: "Las de la papelera no se listan." })] })) : (_jsxs("div", { style: { display: 'flex', alignItems: 'flex-end', gap: '.7rem', flexWrap: 'wrap', marginBottom: '.8rem' }, children: [_jsxs("div", { children: [_jsx("div", { style: etiqueta, children: "Desde" }), _jsx(FechaInput, { id: "res-nom-desde", value: desde, onChange: setDesde, max: hasta || undefined })] }), _jsxs("div", { children: [_jsx("div", { style: etiqueta, children: "Hasta" }), _jsx(FechaInput, { id: "res-nom-hasta", value: hasta, onChange: setHasta, min: desde || undefined })] }), _jsxs("div", { children: [_jsx("label", { htmlFor: "res-nom-empresa", style: { ...etiqueta, display: 'block' }, children: "Empresa" }), _jsxs("select", { id: "res-nom-empresa", className: "input", style: { width: 'auto' }, value: empresaFiltro, onChange: (e) => setEmpresaFiltro(e.target.value), children: [empresasRrhh().map((e) => _jsx("option", { value: e.clave, children: e.clave }, e.clave)), _jsx("option", { value: "ambas", children: "Todas" })] })] }), _jsxs("div", { children: [_jsx("label", { htmlFor: "res-nom-agrupar", style: { ...etiqueta, display: 'block' }, children: "Agrupar" }), _jsxs("select", { id: "res-nom-agrupar", className: "input", style: { width: 'auto' }, value: agrupar, onChange: (e) => setAgrupar(e.target.value), children: [_jsx("option", { value: "periodo", children: "Por per\u00EDodo (subtotal de cada n\u00F3mina)" }), _jsx("option", { value: "trabajador", children: "Por trabajador (lo pagado a cada uno)" }), _jsx("option", { value: "ninguno", children: "Sin agrupar" })] })] }), _jsx("small", { className: "muted", style: { flexBasis: '100%' }, children: "Sin fechas salen todas. Entra cada n\u00F3mina cuyo per\u00EDodo se cruce con el rango; las de la papelera nunca entran." })] })), _jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: '0 0 .4rem' }, children: "Marca las columnas que quieres que salgan." }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginBottom: '.6rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setMarcados(CAMPOS_BASICOS), children: "Lo b\u00E1sico" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setMarcados(CAMPOS_RESUMEN.map((c) => c.clave)), children: "Marcar todos" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setMarcados([]), children: "Ninguno" })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '.3rem .8rem' }, children: CAMPOS_RESUMEN.map((c) => (_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.86rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", id: `res-nom-${c.clave}`, checked: marcados.includes(c.clave), onChange: () => alternar(c.clave) }), c.etiqueta] }, c.clave))) }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.86rem', cursor: 'pointer', marginTop: '.7rem', fontWeight: 600 }, children: [_jsx("input", { type: "checkbox", id: "res-nom-totales", checked: conTotales, onChange: (e) => setConTotales(e.target.checked) }), "Fila TOTAL y bloque de totales (neto pagado / por pagar, bono neto, recibos en Bs, lo que sali\u00F3 de caja por moneda)"] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap', marginTop: '.9rem' }, children: [_jsx("label", { htmlFor: "res-nom-orientacion", style: etiqueta, children: "Hoja" }), _jsxs("select", { id: "res-nom-orientacion", className: "input", style: { width: 'auto' }, value: orientacion, onChange: (e) => setOrientacion(e.target.value), children: [_jsx("option", { value: "auto", children: "Autom\u00E1tica (seg\u00FAn las columnas)" }), _jsx("option", { value: "vertical", children: "Vertical" }), _jsx("option", { value: "horizontal", children: "Horizontal" })] }), _jsxs("small", { className: "muted", children: ["Sale en ", orientacionResumen(marcados, orientacion) === 'portrait' ? 'vertical' : 'horizontal', ". Al imprimir, elige la misma orientaci\u00F3n."] })] }), nada && _jsx("p", { className: "muted", style: { fontSize: '.78rem', color: 'var(--warning)' }, children: "Marca al menos una columna." })] }));
}
