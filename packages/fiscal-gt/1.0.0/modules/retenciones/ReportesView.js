import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AuditoriaRetenciones } from './../libroFiscal/AuditoriaRetenciones.js';
import { ReporteFacturasCargadas } from './ReporteFacturasCargadas.js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { EMPRESA_RIF } from './../../../../../src/services/gtAdapter.js';
import { diaVE } from './../../../../../src/services/gtAdapter.js';
import { getConfigRetencion, listRetenciones, tipoDeGt } from './../libroFiscal/retencionesFiscal.repository.js';
import { listImpuestos } from './../libroFiscal/impuestos.repository.js';
import { razonSocialAgente } from './../libroFiscal/comprobanteRetencionPdf.js';
import { CONFIG_RETENCION_DEFECTO, configDesdeFicha } from './../libroFiscal/retencionesCalculo.js';
import { COLUMNAS_POR_DEFECTO, COLUMNAS_REPORTE, IMPUESTOS_REPORTE, impuestosReporteActivos, borrarPlantilla, filtrarReporte, formatoMonto, guardarPlantilla, leerPlantillas, ordenarReporte, rangoDePeriodo, tablaCruzada, tablaDeCruzada, tablaDetalle, totalesReporte, } from './reportesRetenciones.js';
import { descargarCsv, lineaTotales, reporteExcel, reportePdf } from './reportesRetencionesArchivos.js';
import { armarTxtIva, filasTxtIva } from './txtSeniatIva.js';
import { armarXmlIslr, bytesIso88591, filasXmlIslr } from './xmlSeniatIslr.js';
import { ReporteEstatusGeneralEmpresas } from './ReporteEstatusGeneralEmpresas.js';
import { BotonReporteDia } from './../../../../../src/services/gtAdapter.js';
const PLANTILLAS_SISTEMA = [
    { id: 'traza_auditoria', nombre: 'Traza de auditoría · CSV', titulo: 'Traza de auditoría' },
    { id: 'resumen_buzon', nombre: 'Resumen del Buzón por empresa', titulo: 'Resumen del Buzón por empresa' },
    { id: 'facturas_cargadas', nombre: 'Facturas cargadas en el mes · Buzón', titulo: 'Facturas cargadas en el mes' },
    { id: 'estatus_empresas', nombre: '📊 Estatus general de empresas', titulo: 'Estatus general y consolidado de empresas' },
    { id: 'relacion_iva', nombre: 'Relación quincenal de IVA', titulo: 'Relación quincenal de IVA' },
    { id: 'relacion_islr', nombre: 'Relación mensual de ISLR', titulo: 'Relación mensual de ISLR' },
    { id: 'relacion_isae', nombre: 'Relación mensual de ISAE', titulo: 'Relación mensual de ISAE' },
    { id: 'libro', nombre: 'Libro de retenciones', titulo: 'Libro de retenciones' },
    { id: 'por_proveedor', nombre: 'Retenciones por proveedor', titulo: 'Retenciones por proveedor' },
    { id: 'retenido_periodo', nombre: 'Retenido por proveedor y período', titulo: 'Retenido por proveedor y período' },
    { id: 'anual', nombre: 'Resumen anual', titulo: 'Resumen anual de retenciones' },
];
const SOLO = (k) => Object.fromEntries(IMPUESTOS_REPORTE.map((i) => [i.key, i.key === k]));
const TODOS = Object.fromEntries(IMPUESTOS_REPORTE.map((i) => [i.key, true]));
const MAX_VISTA = 500;
const PERIODOS = [
    { value: 'semana_actual', label: 'Esta semana', grupo: 'Atajos' },
    { value: 'semana_anterior', label: 'Semana anterior', grupo: 'Atajos' },
    { value: 'quincena_actual', label: 'Quincena actual', grupo: 'Atajos' },
    { value: 'quincena_anterior', label: 'Quincena anterior', grupo: 'Atajos' },
    { value: 'mes_actual', label: 'Mes actual', grupo: 'Atajos' },
    { value: 'mes_anterior', label: 'Mes anterior', grupo: 'Atajos' },
    { value: 'anio_actual', label: 'Año actual', grupo: 'Atajos' },
    { value: 'anio_anterior', label: 'Año anterior', grupo: 'Atajos' },
    { value: 'semana', label: 'Semana…', grupo: 'Elegir' },
    { value: 'quincena', label: 'Quincena…', grupo: 'Elegir' },
    { value: 'mes', label: 'Mes…', grupo: 'Elegir' },
    { value: 'anio', label: 'Año…', grupo: 'Elegir' },
    { value: 'rango', label: 'Rango de fechas…', grupo: 'Elegir' },
];
const fechaVe = (s) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
export function ReportesView({ actor, empresaId = null, empresaFicha = null, empresaNombre, esGt: _esGt = true, practicaClaves = null, esEspecial, onCambiarEmpresa, avisoReporteActivo = false, onAbrirReporteDia, onAbrirConfigAviso, }) {
    const hoy = diaVE(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
    const [datos, setDatos] = useState(null);
    const [errorCarga, setErrorCarga] = useState(null);
    const [config, setConfig] = useState(null);
    const retieneIva = esEspecial !== undefined
        ? esEspecial
        : (practicaClaves ? practicaClaves.has('IVA') : Boolean(config?.esAgenteRetencionIva));
    const [plantillaId, setPlantillaId] = useState(() => (retieneIva ? 'relacion_iva' : 'relacion_islr'));
    const [propiaId, setPropiaId] = useState(null);
    const [periodo, setPeriodo] = useState(() => (retieneIva ? 'quincena_anterior' : 'mes_anterior'));
    const [eleccion, setEleccion] = useState({});
    const [impuestos, setImpuestos] = useState(() => SOLO(retieneIva ? 'iva' : 'islr'));
    const [direccion, setDireccion] = useState('practicada');
    const [estado, setEstado] = useState('');
    const [moneda, setMoneda] = useState('');
    const [provQ, setProvQ] = useState('');
    const [agrupar, setAgrupar] = useState('ninguno');
    const [fBase, setFBase] = useState('factura');
    const [ordenRep, setOrdenRep] = useState('fecha');
    const [orientacion, setOrientacion] = useState('horizontal');
    const [colsActivas, setColsActivas] = useState(new Set(COLUMNAS_POR_DEFECTO));
    const [misPlantillas, setMisPlantillas] = useState(() => leerPlantillas(actor));
    const [nombrePlantilla, setNombrePlantilla] = useState('');
    const [generando, setGenerando] = useState(null);
    const [verTxt, setVerTxt] = useState(false);
    const [txtMes, setTxtMes] = useState('');
    const [txtCampo2, setTxtCampo2] = useState('operaciones');
    const [verXml, setVerXml] = useState(false);
    const [xmlMes, setXmlMes] = useState('');
    const [verArc, setVerArc] = useState(false);
    const [arcAnio, setArcAnio] = useState(() => new Date().getFullYear());
    const [arcProveedorRif, setArcProveedorRif] = useState('');
    useEffect(() => {
        if (plantillaId === 'relacion_iva' && !retieneIva) {
            setPlantillaId('relacion_islr');
            setPeriodo('mes_anterior');
            setImpuestos(SOLO('islr'));
        }
    }, [plantillaId, retieneIva]);
    const [impuestosActivos, setImpuestosActivos] = useState(null);
    const cargarImpuestosActivos = useCallback(() => {
        listImpuestos()
            .then((xs) => {
            const activos = xs.filter((i) => i.activo !== false);
            setImpuestosActivos(activos.length ? new Set(activos.map((i) => tipoDeGt(i.clave))) : null);
        })
            .catch(() => setImpuestosActivos(null));
    }, []);
    useEffect(() => { cargarImpuestosActivos(); }, [cargarImpuestosActivos]);
    const cargar = useCallback(async () => {
        try {
            const [filas, cfg] = await Promise.all([listRetenciones({ incluirAnuladas: true, empresaId: empresaId ?? undefined }), getConfigRetencion().catch(() => null)]);
            setDatos(filas);
            setConfig(cfg && empresaFicha ? configDesdeFicha(cfg, empresaFicha) : cfg);
            setErrorCarga(null);
        }
        catch (e) {
            setErrorCarga(e instanceof Error ? e.message : 'No se pudieron leer las retenciones.');
        }
    }, [empresaId, empresaFicha]);
    useEffect(() => { void cargar(); }, [cargar]);
    useRealtime(['retenciones'], () => { void cargar(); });
    useRealtime(['retencion_impuestos'], () => { cargarImpuestosActivos(); });
    const impuestosReporteVista = useMemo(() => {
        const lista = impuestosReporteActivos(impuestosActivos);
        if (!retieneIva) {
            return lista.filter((i) => i.key !== 'iva');
        }
        return lista;
    }, [impuestosActivos, retieneIva]);
    useEffect(() => { setMisPlantillas(leerPlantillas(actor)); }, [actor]);
    const plantillasSistemaVisibles = useMemo(() => {
        return PLANTILLAS_SISTEMA.filter((p) => {
            if (p.id === 'relacion_iva' && !retieneIva)
                return false;
            return true;
        });
    }, [retieneIva]);
    const proveedoresIslr = useMemo(() => {
        const mapa = new Map();
        for (const r of datos ?? []) {
            if (r.tipo === 'islr' && r.direccion === 'practicada' && !r.anulada && r.contraparteRif) {
                mapa.set(r.contraparteRif, r.contraparteNombre || r.contraparteRif);
            }
        }
        return [...mapa.entries()].map(([rif, nombre]) => ({ rif, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
    }, [datos]);
    async function descargarArcPdf() {
        if (!arcProveedorRif) {
            toast('Selecciona el proveedor para el comprobante ARC', 'error');
            return;
        }
        try {
            const { verComprobanteArcPdf } = await import('./../libroFiscal/comprobanteArcPdf.js');
            await verComprobanteArcPdf(arcAnio, arcProveedorRif, datos ?? [], config ?? CONFIG_RETENCION_DEFECTO);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el comprobante ARC', 'error');
        }
    }
    const plantilla = PLANTILLAS_SISTEMA.find((p) => p.id === plantillaId) ?? PLANTILLAS_SISTEMA[0];
    const propia = misPlantillas.find((p) => p.id === propiaId) ?? null;
    const titulo = propia?.nombre ?? plantilla.titulo;
    const esCruzada = plantillaId === 'retenido_periodo';
    function seleccionarPlantilla(id) {
        setPlantillaId(id);
        setPropiaId(null);
        if (id === 'estatus_empresas') { }
        else if (id === 'relacion_iva') {
            setPeriodo('quincena_anterior');
            setImpuestos(SOLO('iva'));
            setDireccion('practicada');
            setAgrupar('ninguno');
        }
        else if (id === 'relacion_islr') {
            setPeriodo('mes_anterior');
            setImpuestos(SOLO('islr'));
            setDireccion('practicada');
            setAgrupar('ninguno');
        }
        else if (id === 'relacion_isae') {
            setPeriodo('mes_anterior');
            setImpuestos(SOLO('isae'));
            setDireccion('practicada');
            setAgrupar('ninguno');
        }
        else if (id === 'libro') {
            setPeriodo('mes_actual');
            setImpuestos(TODOS);
            setDireccion('');
            setAgrupar('ninguno');
        }
        else if (id === 'por_proveedor') {
            setPeriodo('anio_actual');
            setImpuestos(TODOS);
            setDireccion('practicada');
            setAgrupar('proveedor');
            setOrdenRep('retenido');
        }
        else if (id === 'retenido_periodo') {
            setPeriodo('anio_actual');
            setImpuestos(TODOS);
            setDireccion('practicada');
            setAgrupar('mes');
        }
        else if (id === 'anual') {
            setPeriodo('anio_actual');
            setImpuestos(TODOS);
            setDireccion('practicada');
            setAgrupar('mes');
            setOrdenRep('fecha');
        }
    }
    function aplicarPropia(p) {
        setPlantillaId(p.base);
        setPropiaId(p.id);
        setPeriodo(p.periodo);
        setEleccion(p.eleccion ?? {});
        setImpuestos(p.filtro.impuestos);
        setDireccion(p.filtro.direccion);
        setEstado(p.filtro.estado);
        setMoneda(p.filtro.moneda);
        setProvQ(p.filtro.proveedor);
        setFBase(p.filtro.fechaBase);
        setAgrupar(p.agrupar);
        setOrdenRep(p.orden);
        setColsActivas(new Set(p.columnas));
        setOrientacion(p.orientacion);
    }
    const filtro = useMemo(() => ({
        impuestos, direccion, estado, moneda, proveedor: provQ, fechaBase: fBase,
    }), [impuestos, direccion, estado, moneda, provQ, fBase]);
    const rango = useMemo(() => rangoDePeriodo(periodo, hoy, eleccion), [periodo, hoy, eleccion]);
    const filas = useMemo(() => (datos && rango ? ordenarReporte(filtrarReporte(datos, filtro, rango), ordenRep, fBase) : []), [datos, rango, filtro, ordenRep, fBase]);
    const totales = useMemo(() => totalesReporte(filas), [filas]);
    const columnas = useMemo(() => COLUMNAS_REPORTE.filter((c) => colsActivas.has(c.id)).map((c) => c.id), [colsActivas]);
    const tabla = useMemo(() => {
        if (!filas.length)
            return null;
        if (esCruzada)
            return tablaDeCruzada(tablaCruzada(filas));
        return columnas.length ? tablaDetalle(filas, columnas, agrupar, fBase) : null;
    }, [filas, esCruzada, columnas, agrupar, fBase]);
    const textoFiltros = useMemo(() => {
        const imp = impuestosReporteVista.filter((i) => impuestos[i.key]).map((i) => i.label).join(', ') || 'ningún impuesto';
        const dir = direccion === 'practicada' ? 'a proveedores' : direccion === 'recibida' ? 'de clientes' : 'todas las direcciones';
        const est = { '': 'sin anuladas', ok: 'registradas', declarada: 'declaradas', anulada: 'anuladas', todas: 'con anuladas' }[estado];
        const partes = [imp, dir, est, moneda ? `en ${moneda === 'Bs' ? 'Bs' : '$'}` : '', provQ.trim() ? `proveedor «${provQ.trim()}»` : '',
            fBase === 'registro' ? 'por fecha de registro' : 'por fecha de la factura',
            ordenRep === 'comprobante' ? 'N° comprobante ascendente' : ordenRep === 'comprobante_desc' ? 'N° comprobante descendente' : `orden: ${ordenRep}`];
        return partes.filter(Boolean).join(' · ');
    }, [impuestos, direccion, estado, moneda, provQ, fBase, impuestosReporteVista, ordenRep]);
    const cabecera = () => (rango ? {
        titulo, rango, filtros: textoFiltros, totales, registros: filas.length, orientacion,
    } : null);
    async function exportar(tipo) {
        const c = cabecera();
        if (!c || !tabla) {
            toast(rango ? 'No hay filas que exportar con estos filtros.' : 'Completa el período del reporte.', 'error');
            return;
        }
        setGenerando(tipo);
        try {
            if (tipo === 'csv')
                descargarCsv(tabla, c);
            else if (tipo === 'excel')
                await reporteExcel(tabla, c, config);
            else
                await reportePdf(tabla, c, config);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el archivo.', 'error');
        }
        finally {
            setGenerando(null);
        }
    }
    function guardarComoPlantilla() {
        try {
            const lista = guardarPlantilla(actor, {
                nombre: nombrePlantilla, base: plantillaId, periodo, eleccion,
                filtro, agrupar, orden: ordenRep, columnas, orientacion,
            });
            setMisPlantillas(lista);
            const guardada = lista.find((p) => p.nombre.trim().toLowerCase() === nombrePlantilla.trim().toLowerCase());
            if (guardada)
                setPropiaId(guardada.id);
            setNombrePlantilla('');
            toast('Plantilla guardada en este navegador.', 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar la plantilla.', 'error');
        }
    }
    function quitarPlantilla(p) {
        if (!window.confirm(`¿Quitar la plantilla «${p.nombre}»?`))
            return;
        setMisPlantillas(borrarPlantilla(actor, p.id));
        if (propiaId === p.id)
            setPropiaId(null);
    }
    const mesTxt = txtMes || (rango ? rango.desde.slice(0, 7) : hoy.slice(0, 7));
    const txt = useMemo(() => {
        if (!datos)
            return null;
        return armarTxtIva({
            rifAgente: config?.rif || EMPRESA_RIF,
            razonSocial: config ? razonSocialAgente(config) : '',
            periodo: mesTxt.replace('-', ''),
            campo2: txtCampo2,
            filas: datos,
        });
    }, [datos, config, mesTxt, txtCampo2]);
    const txtFilas = useMemo(() => (datos ? filasTxtIva(datos, mesTxt.replace('-', '')).length : 0), [datos, mesTxt]);
    function descargarTxt() {
        if (!txt || txt.faltan.length)
            return;
        const blob = new Blob([txt.contenido], { type: 'text/plain;charset=us-ascii' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = txt.nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    const mesXml = xmlMes || (rango ? rango.desde.slice(0, 7) : hoy.slice(0, 7));
    const xml = useMemo(() => {
        if (!datos)
            return null;
        return armarXmlIslr({
            rifAgente: config?.rif || EMPRESA_RIF,
            razonSocial: config ? razonSocialAgente(config) : '',
            periodo: mesXml.replace('-', ''),
            filas: datos,
        });
    }, [datos, config, mesXml]);
    const xmlFilas = useMemo(() => (datos ? filasXmlIslr(datos, mesXml.replace('-', '')).length : 0), [datos, mesXml]);
    function descargarXml() {
        if (!xml || xml.faltan.length)
            return;
        const blob = new Blob([bytesIso88591(xml.contenido)], { type: 'application/xml;charset=iso-8859-1' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = xml.nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    const toggleCol = (id) => setColsActivas((prev) => { const next = new Set(prev); if (next.has(id))
        next.delete(id);
    else
        next.add(id); return next; });
    const toggleImp = (key) => setImpuestos((prev) => ({ ...prev, [key]: !prev[key] }));
    const setElec = (patch) => setEleccion((e) => ({ ...e, ...patch }));
    const cargando = datos == null && !errorCarga;
    const visibles = tabla ? tabla.filas.slice(0, MAX_VISTA) : [];
    return (_jsxs("div", { children: [onAbrirReporteDia && (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', marginBottom: '.65rem' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.8rem' }, children: "Reportes fiscales, consolidados multi-empresa y resumen diario para WhatsApp." }), _jsx(BotonReporteDia, { avisoActivo: avisoReporteActivo, onClick: onAbrirReporteDia, onConfigClick: onAbrirConfigAviso, sizeClass: "btn-sm" })] })), _jsxs("div", { className: "lfv8-rep-layout", children: [_jsxs("aside", { className: "lfv8-rep-plantillas", "aria-label": "Plantillas de reporte", children: [_jsx("h4", { children: "Plantillas del sistema" }), plantillasSistemaVisibles.map((p) => (_jsx("button", { className: "lfv8-rep-pl", "aria-current": !propiaId && plantillaId === p.id ? 'true' : undefined, onClick: () => seleccionarPlantilla(p.id), children: p.nombre }, p.id))), _jsx("h4", { children: "Mis plantillas" }), misPlantillas.length === 0 ? (_jsx("p", { className: "muted", style: { fontSize: '.78rem', padding: '.3rem .6rem' }, children: "Sin plantillas propias. Usar \u00ABGuardar como plantilla\u00BB." })) : misPlantillas.map((p) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.2rem' }, children: [_jsxs("button", { className: "lfv8-rep-pl", "aria-current": propiaId === p.id ? 'true' : undefined, onClick: () => aplicarPropia(p), children: [p.nombre, _jsx("small", { children: PLANTILLAS_SISTEMA.find((s) => s.id === p.base)?.nombre ?? '' })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", title: `Quitar «${p.nombre}»`, "aria-label": `Quitar la plantilla ${p.nombre}`, onClick: () => quitarPlantilla(p), children: "\u2715" })] }, p.id))), _jsx("p", { className: "muted", style: { fontSize: '.72rem', padding: '.2rem .6rem' }, children: "Se guardan solo en este navegador: no se ven desde otra computadora ni las ven otros usuarios." })] }), plantillaId === 'traza_auditoria' && !propiaId ? (_jsx("section", { className: "lfv8-rep-constructor", style: { minWidth: 0 }, children: _jsx(AuditoriaRetenciones, {}) })) : ['facturas_cargadas', 'resumen_buzon'].includes(plantillaId) && !propiaId ? (_jsx(ReporteFacturasCargadas, { resumenGeneral: plantillaId === 'resumen_buzon', empresaId: empresaId, empresaNombre: empresaNombre, config: config })) : plantillaId === 'estatus_empresas' && !propiaId ? (_jsx("section", { className: "lfv8-rep-constructor", style: { minWidth: 0 }, children: _jsx(ReporteEstatusGeneralEmpresas, { actor: actor, config: config, onSeleccionarEmpresa: onCambiarEmpresa }) })) : (_jsxs("section", { className: "lfv8-rep-constructor", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '.6rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsxs("div", { children: [_jsx("h2", { style: { margin: 0, fontSize: '1.1rem' }, children: titulo }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', marginTop: 4 }, children: [_jsxs("span", { style: { background: 'rgba(255, 138, 0, 0.12)', color: 'var(--primary)', border: '1px solid rgba(255, 138, 0, 0.25)', fontSize: '.76rem', padding: '1px 8px', borderRadius: 4, fontWeight: 600 }, children: ["\uD83C\uDFE2 ", empresaNombre || config?.razonSocial || 'SD-BIZ'] }), retieneIva ? (_jsx("span", { style: { fontSize: '.74rem', color: '#eab308', background: 'rgba(234, 179, 8, 0.12)', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }, children: "\u2B50 Agente de Retenci\u00F3n IVA (Especial)" })) : (_jsx("span", { style: { fontSize: '.74rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.12)', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }, children: "\uD83C\uDFE2 Contribuyente Ordinario (No retiene IVA)" }))] })] }), _jsx("span", { className: "muted", style: { fontSize: '.78rem' }, children: propia ? 'Plantilla propia' : 'Plantilla del sistema' })] }), _jsxs("div", { className: "lfv8-rep-filtros", children: [_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Per\u00EDodo del reporte" }), _jsx("select", { className: "lfv8-select", value: periodo, onChange: (e) => setPeriodo(e.target.value), children: ['Atajos', 'Elegir'].map((g) => (_jsx("optgroup", { label: g, children: PERIODOS.filter((p) => p.grupo === g).map((p) => _jsx("option", { value: p.value, children: p.label }, p.value)) }, g))) }), (periodo === 'semana' || periodo === 'quincena') && (_jsx("input", { className: "input", type: "date", "aria-label": "Un d\u00EDa del per\u00EDodo", value: eleccion.dia ?? '', onChange: (e) => setElec({ dia: e.target.value }) })), periodo === 'mes' && _jsx("input", { className: "input", type: "month", "aria-label": "Mes", value: eleccion.mes ?? '', onChange: (e) => setElec({ mes: e.target.value }) }), periodo === 'anio' && _jsx("input", { className: "input mono", inputMode: "numeric", placeholder: "AAAA", "aria-label": "A\u00F1o", value: eleccion.anio ?? '', onChange: (e) => setElec({ anio: e.target.value.replace(/\D/g, '').slice(0, 4) }) }), periodo === 'rango' && (_jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap' }, children: [_jsx("input", { className: "input", type: "date", "aria-label": "Desde", value: eleccion.desde ?? '', onChange: (e) => setElec({ desde: e.target.value }) }), _jsx("input", { className: "input", type: "date", "aria-label": "Hasta", value: eleccion.hasta ?? '', onChange: (e) => setElec({ hasta: e.target.value }) })] })), _jsx("small", { className: "muted", style: { fontSize: '.76rem' }, children: rango ? `Del ${fechaVe(rango.desde)} al ${fechaVe(rango.hasta)}` : 'Completa el período.' })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Impuestos" }), _jsx("div", { className: "lfv8-chips", children: impuestosReporteVista.map((i) => (_jsx("button", { type: "button", className: "lfv8-chip", "aria-pressed": !!impuestos[i.key], onClick: () => toggleImp(i.key), children: i.label }, i.key))) })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Direcci\u00F3n" }), _jsxs("select", { className: "lfv8-select", value: direccion, onChange: (e) => setDireccion(e.target.value), children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "practicada", children: "A proveedores" }), _jsx("option", { value: "recibida", children: "De clientes" })] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Estado" }), _jsxs("select", { className: "lfv8-select", value: estado, onChange: (e) => setEstado(e.target.value), children: [_jsx("option", { value: "", children: "Todos (sin anuladas)" }), _jsx("option", { value: "ok", children: "Registradas" }), _jsx("option", { value: "declarada", children: "Declaradas" }), _jsx("option", { value: "anulada", children: "Anuladas" }), _jsx("option", { value: "todas", children: "Todas (con anuladas)" })] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Moneda" }), _jsxs("select", { className: "lfv8-select", value: moneda, onChange: (e) => setMoneda(e.target.value), children: [_jsx("option", { value: "", children: "Todas" }), _jsx("option", { value: "Bs", children: "Bs" }), _jsx("option", { value: "USD", children: "$" })] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Proveedores" }), _jsx("input", { className: "lfv8-select", style: { border: '1px solid var(--border)', borderRadius: 'var(--r-md)' }, placeholder: "Proveedor o RIF", value: provQ, onChange: (e) => setProvQ(e.target.value) }), !provQ && _jsx("small", { className: "muted", style: { fontSize: '.76rem' }, children: "Todos los proveedores" })] }), !esCruzada && (_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Agrupar por" }), _jsxs("select", { className: "lfv8-select", value: agrupar, onChange: (e) => setAgrupar(e.target.value), children: [_jsx("option", { value: "ninguno", children: "Sin agrupar (detalle)" }), _jsx("option", { value: "proveedor", children: "Proveedor" }), _jsx("option", { value: "periodo", children: "Per\u00EDodo fiscal" }), _jsx("option", { value: "tipo", children: "Impuesto" }), _jsx("option", { value: "semana", children: "Semana" }), _jsx("option", { value: "quincena", children: "Quincena" }), _jsx("option", { value: "mes", children: "Mes" }), _jsx("option", { value: "anio", children: "A\u00F1o" })] })] })), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Fecha de referencia" }), _jsxs("select", { className: "lfv8-select", value: fBase, onChange: (e) => setFBase(e.target.value), children: [_jsx("option", { value: "factura", children: "Fecha de la factura" }), _jsx("option", { value: "registro", children: "Fecha de registro" })] })] }), !esCruzada && (_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Ordenar por" }), _jsxs("select", { className: "lfv8-select", value: ordenRep, onChange: (e) => setOrdenRep(e.target.value), children: [_jsx("option", { value: "fecha", children: "Fecha" }), _jsx("option", { value: "comprobante", children: "N\u00B0 comprobante (menor primero)" }), _jsx("option", { value: "comprobante_desc", children: "N\u00B0 comprobante (mayor primero)" }), _jsx("option", { value: "proveedor", children: "Proveedor" }), _jsx("option", { value: "retenido", children: "Monto retenido (mayor primero)" })] })] }))] }), !esCruzada && (_jsxs("details", { children: [_jsx("summary", { className: "muted", style: { cursor: 'pointer', fontSize: '.82rem' }, children: "Columnas del detalle" }), _jsx("div", { className: "lfv8-rep-columnas", children: COLUMNAS_REPORTE.map((c) => (_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: colsActivas.has(c.id), onChange: () => toggleCol(c.id) }), " ", c.label] }, c.id))) })] })), _jsxs("div", { className: "lfv8-rep-acciones", children: [_jsx("input", { className: "input", style: { maxWidth: 220 }, placeholder: "Nombre de la plantilla", "aria-label": "Nombre de la plantilla", value: nombrePlantilla, onChange: (e) => setNombrePlantilla(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter' && nombrePlantilla.trim())
                                            guardarComoPlantilla(); } }), _jsx("button", { className: "btn", onClick: guardarComoPlantilla, disabled: !nombrePlantilla.trim(), children: "Guardar como plantilla" }), _jsx("button", { className: "btn", onClick: () => void exportar('csv'), disabled: !tabla || !!generando, children: "Descargar CSV" }), _jsx("button", { className: "btn", onClick: () => void exportar('excel'), disabled: !tabla || !!generando, children: generando === 'excel' ? 'Generando…' : 'Descargar Excel' }), _jsx("button", { className: "btn", onClick: () => void exportar('pdf'), disabled: !tabla || !!generando, children: generando === 'pdf' ? 'Generando…' : 'Imprimir / PDF' }), retieneIva && (_jsx("button", { className: "btn", "aria-expanded": verTxt, onClick: () => { setVerTxt((v) => !v); setVerXml(false); setVerArc(false); }, children: "TXT para el SENIAT (IVA)" })), _jsx("button", { className: "btn", "aria-expanded": verXml, onClick: () => { setVerXml((v) => !v); setVerTxt(false); setVerArc(false); }, children: "XML para el SENIAT (ISLR)" }), _jsx("button", { className: "btn", "aria-expanded": verArc, onClick: () => { setVerArc((v) => !v); setVerTxt(false); setVerXml(false); }, title: "Comprobante de Retenci\u00F3n de ISLR Anual por Proveedor (Forma ARC - Art. 24 Decreto 1.808)", children: "Comprobante ARC (ISLR)" })] }), retieneIva && verTxt && (_jsxs("div", { className: "card", style: { margin: '.4rem 0', borderColor: 'var(--warning)' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "TXT de retenciones de IVA para el SENIAT" }), _jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: '.3rem 0' }, children: "Formato del instructivo de 2020: coteje la primera declaraci\u00F3n con el contador antes de presentarla." }), _jsxs("div", { style: { display: 'flex', gap: '.8rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Per\u00EDodo de las operaciones" }), _jsx("input", { className: "input", type: "month", value: mesTxt, onChange: (e) => setTxtMes(e.target.value) })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Per\u00EDodo que va en el archivo" }), _jsxs("select", { className: "lfv8-select", value: txtCampo2, onChange: (e) => setTxtCampo2(e.target.value), children: [_jsx("option", { value: "operaciones", children: "El de las operaciones" }), _jsx("option", { value: "siguiente", children: "El mes siguiente, como el otro sistema" })] })] }), _jsx("button", { className: "btn btn-primary", onClick: descargarTxt, disabled: !txt || txt.faltan.length > 0, children: "Descargar TXT" })] }), txt && (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.4rem' }, children: txtFilas
                                            ? `${txtFilas} retención(es) de IVA practicadas del período, sin anuladas · ${txt.nombre}`
                                            : `Sin retenciones de IVA practicadas en el período: va la línea de «sin operaciones» · ${txt.nombre}` })), txt && txt.faltan.length > 0 && (_jsxs("div", { style: { marginTop: '.4rem', color: 'var(--danger)', fontSize: '.8rem' }, children: [_jsx("strong", { children: "Antes de descargar, falta:" }), _jsx("ul", { style: { margin: '.2rem 0 0 1rem', padding: 0 }, children: txt.faltan.slice(0, 20).map((f, i) => _jsx("li", { children: f }, i)) }), txt.faltan.length > 20 && _jsxs("span", { children: ["\u2026y ", txt.faltan.length - 20, " m\u00E1s."] })] }))] })), verXml && (_jsxs("div", { className: "card", style: { margin: '.4rem 0', borderColor: 'var(--primary)' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "XML de retenciones de ISLR para el SENIAT" }), _jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: '.3rem 0' }, children: "Formato oficial seg\u00FAn Decreto 1.808 para la declaraci\u00F3n mensual de retenciones en el portal del SENIAT." }), _jsxs("div", { style: { display: 'flex', gap: '.8rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Per\u00EDodo de las operaciones" }), _jsx("input", { className: "input", type: "month", value: mesXml, onChange: (e) => setXmlMes(e.target.value) })] }), _jsx("button", { className: "btn btn-primary", onClick: descargarXml, disabled: !xml || xml.faltan.length > 0, children: "Descargar XML" })] }), xml && (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.4rem' }, children: xmlFilas
                                            ? `${xmlFilas} retención(es) de ISLR practicadas del período, sin anuladas · ${xml.nombre}`
                                            : `Sin retenciones de ISLR practicadas en el período: archivo vacío de declaración · ${xml.nombre}` })), xml && xml.faltan.length > 0 && (_jsxs("div", { style: { marginTop: '.4rem', color: 'var(--danger)', fontSize: '.8rem' }, children: [_jsx("strong", { children: "Antes de descargar, falta:" }), _jsx("ul", { style: { margin: '.2rem 0 0 1rem', padding: 0 }, children: xml.faltan.slice(0, 20).map((f, i) => _jsx("li", { children: f }, i)) }), xml.faltan.length > 20 && _jsxs("span", { children: ["\u2026y ", xml.faltan.length - 20, " m\u00E1s."] })] }))] })), verArc && (_jsxs("div", { className: "card", style: { margin: '.4rem 0', borderColor: 'var(--accent, #6366f1)' }, children: [_jsx("strong", { style: { fontSize: '.9rem' }, children: "Comprobante de Retenci\u00F3n Anual ARC (ISLR)" }), _jsx("p", { className: "muted", style: { fontSize: '.8rem', margin: '.3rem 0' }, children: "Relaci\u00F3n anual acumulada de enero a diciembre por proveedor seg\u00FAn el Art\u00EDculo 24 del Decreto N\u00B0 1.808 con verificaci\u00F3n digital." }), _jsxs("div", { style: { display: 'flex', gap: '.8rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Ejercicio Fiscal (A\u00F1o)" }), _jsx("input", { className: "input", type: "number", min: 2020, max: 2035, value: arcAnio, onChange: (e) => setArcAnio(Number(e.target.value) || new Date().getFullYear()) })] }), _jsxs("div", { className: "lfv8-campo", style: { minWidth: 260 }, children: [_jsx("span", { children: "Proveedor (Sujeto Retenido)" }), _jsxs("select", { className: "lfv8-select", value: arcProveedorRif, onChange: (e) => setArcProveedorRif(e.target.value), children: [_jsx("option", { value: "", children: "-- Seleccionar proveedor con ISLR --" }), proveedoresIslr.map((p) => (_jsx("option", { value: p.rif, children: p.nombre ? `${p.nombre} (${p.rif})` : p.rif }, p.rif)))] })] }), _jsx("button", { className: "btn btn-primary", onClick: descargarArcPdf, disabled: !arcProveedorRif, children: "Ver / Descargar ARC (PDF)" })] })] })), _jsxs("fieldset", { className: "lfv8-rep-orient", children: [_jsx("legend", { children: "Orientaci\u00F3n" }), _jsxs("label", { children: [_jsx("input", { type: "radio", name: "rep-orient", checked: orientacion === 'horizontal', onChange: () => setOrientacion('horizontal') }), " Horizontal"] }), _jsxs("label", { children: [_jsx("input", { type: "radio", name: "rep-orient", checked: orientacion === 'vertical', onChange: () => setOrientacion('vertical') }), " Vertical"] })] }), _jsxs("p", { className: "lfv8-rep-progreso", children: [errorCarga ? `No se pudieron leer las retenciones: ${errorCarga}`
                                        : cargando ? 'Leyendo las retenciones…'
                                            : !rango ? 'Completa el período del reporte.'
                                                : filas.length ? `${filas.length} registro(s) · ${textoFiltros}`
                                                    : 'Sin retenciones con estos filtros en el período.', errorCarga && _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void cargar(), children: "Reintentar" })] }), filas.length > 0 && (_jsxs("div", { style: { display: 'flex', gap: '1.2rem', flexWrap: 'wrap', alignItems: 'baseline', margin: '.2rem 0 .5rem' }, children: [_jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.72rem' }, children: "Retenido (Bs)" }), _jsxs("div", { className: "mono", style: { fontSize: '1.3rem', fontWeight: 700 }, children: ["Bs ", formatoMonto(totales.retenidoBs)] })] }), totales.porMoneda.map((m) => (_jsxs("div", { children: [_jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: ["En ", m.moneda === 'Bs' ? 'Bs' : '$', " \u00B7 ", m.registros, " reg."] }), _jsxs("div", { className: "mono", style: { fontSize: '.9rem' }, children: [m.moneda === 'Bs' ? 'Bs' : '$', " ", formatoMonto(m.retenido)] })] }, m.moneda))), totales.sinTasa > 0 && (_jsxs("small", { style: { color: 'var(--warning)' }, children: [totales.sinTasa, " en $ sin tasa: no suman en Bs."] }))] })), _jsx("div", { className: "lfv8-rep-vista", children: tabla ? (_jsxs(_Fragment, { children: [_jsxs("table", { className: "table", style: { fontSize: '.78rem', width: '100%' }, children: [_jsx("thead", { children: _jsx("tr", { children: tabla.encabezados.map((h, i) => _jsx("th", { style: { textAlign: tabla.numeros.includes(i) ? 'right' : 'left' }, children: h }, i)) }) }), _jsx("tbody", { children: visibles.map((f, ri) => {
                                                        const esTotal = tabla.totales.includes(ri);
                                                        return (_jsx("tr", { className: esTotal ? 'lfv8-rep-fila-total' : undefined, children: f.map((v, ci) => (_jsx("td", { className: tabla.numeros.includes(ci) ? 'mono' : undefined, style: { textAlign: tabla.numeros.includes(ci) ? 'right' : 'left' }, children: v == null ? '' : typeof v === 'number' && tabla.numeros.includes(ci) ? formatoMonto(v) : String(v) }, ci))) }, ri));
                                                    }) })] }), tabla.filas.length > MAX_VISTA && (_jsxs("p", { className: "muted", style: { fontSize: '.76rem', marginTop: '.4rem' }, children: ["Vista previa: las primeras ", MAX_VISTA, " de ", tabla.filas.length, " filas. Los archivos llevan todas."] })), _jsx("p", { className: "muted", style: { fontSize: '.74rem', marginTop: '.4rem' }, children: lineaTotales(totales) })] })) : (_jsx("p", { style: { textAlign: 'center', padding: '2rem 0', color: '#777' }, children: !esCruzada && !columnas.length ? 'Elige al menos una columna del detalle.' : 'Sin filas para mostrar con estos filtros.' })) })] }))] })] }));
}
