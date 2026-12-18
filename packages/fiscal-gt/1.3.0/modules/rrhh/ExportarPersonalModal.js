import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { useEmpresasRrhh } from './../../shared/lib/empresasRrhh.js';
import { listFamiliaresDeTodos } from './familiares.repository.js';
import { listPersonal } from './personal.repository.js';
import { listTodosCambiosSueldo } from './sueldos.repository.js';
import { listTodosCambiosCargo } from './cargos.repository.js';
import { getTasaHoy } from '#fiscal-producto';
import { CAMPOS_BINANCE_PERSONAL, CAMPOS_DISPONIBLES_BINANCE, CAMPOS_POR_DEFECTO_POR_MODO, CAMPOS_POR_DEFECTO_POR_AMBITO, CAMPOS_PRINCIPALES_PERSONAL, CAMPOS_REPORTE_PERSONAL, calcularKpisCabeceraDinamicos, filtrarFilasPersonal, formatearBs, normalizarPersonal, normalizarHistoricoSalarial, normalizarHistoricoCargos, obtenerMetricasFichaPersonal, procesarFilasReportePersonal, sueldosEnBs, } from './personalMoldeable.js';
import { descargarPersonalCsv, descargarPersonalExcel, descargarPersonalPdf, descargarPersonalTxt, } from './exportarPersonalReporte.js';
import { CONFIG_CARGA_MASIVA_DEFECTO, buscarCuentaBancoTesoro, formatearCorrelativo7, formatearReferenciaHoja1, generarLoteCargaMasivaNomina, } from './cargaMasivaNomina.js';
import { descargarCargaMasivaCsv, descargarCargaMasivaExcel, descargarCargaMasivaPdf, descargarCargaMasivaTxt, } from './cargaMasivaNominaExport.js';
import { CargaMasivaNominaPanel } from './CargaMasivaNominaPanel.js';
const CLAVE_LOCAL_CAMPOS = 'sd.rrhh.reporte.campos';
const CLAVE_LOCAL_AGRUPACION = 'sd.rrhh.reporte.agrupacion';
const CLAVE_LOCAL_FORMATO = 'sd.rrhh.reporte.formato';
const CLAVE_LOCAL_ORIENTACION = 'sd.rrhh.reporte.orientacion';
const CLAVE_LOCAL_ORDEN = 'sd.rrhh.reporte.orden';
const CLAVE_LOCAL_RESUMEN = 'sd.rrhh.reporte.resumen';
const CLAVE_LOCAL_CARGA_MASIVA = 'sd.rrhh.cargaMasiva.config';
const MODOS_AGRUPACION = [
    { id: 'departamento', icon: '🏢', label: 'Por Departamento' },
    { id: 'cargo', icon: '💼', label: 'Por Cargo' },
    { id: 'empresa', icon: '🏛️', label: 'Por Empresa' },
    { id: 'estado', icon: '🟢', label: 'Por Estado' },
    { id: 'genero', icon: '👤', label: 'Por Género' },
    { id: 'hijos', icon: '👶', label: 'Por Carga Familiar' },
    { id: 'antiguedad', icon: '⏳', label: 'Por Antigüedad' },
    { id: 'grado_instruccion', icon: '🎓', label: 'Por Instrucción' },
    { id: 'detallado', icon: '📋', label: 'Detallado' },
];
export function ExportarPersonalModal({ personas: personasIniciales, total, titulo = 'Reporte de Personal', empresa: empresaProp, familiaresMap: familiaresProp, onClose, }) {
    const catalogoEmpresas = useEmpresasRrhh();
    const [ambito, setAmbito] = useState('directorio');
    const [pestanaActiva, setPestanaActiva] = useState('directorio');
    const esCargaMasiva = pestanaActiva === 'carga_masiva_nomina';
    const esDatosBinance = pestanaActiva === 'datos_binance';
    const [soloConBinance, setSoloConBinance] = useState(true);
    const [personalCompleto, setPersonalCompleto] = useState(personasIniciales);
    const [familiaresMap, setFamiliaresMap] = useState(familiaresProp || new Map());
    const [tasaBs, setTasaBs] = useState(null);
    const [tasaBsFecha, setTasaBsFecha] = useState(null);
    const [cambiosSueldo, setCambiosSueldo] = useState(null);
    const [cambiosCargo, setCambiosCargo] = useState(null);
    const [cargandoHistorico, setCargandoHistorico] = useState(false);
    const [agrupacion, setAgrupacion] = useState(() => {
        try {
            const v = localStorage.getItem(CLAVE_LOCAL_AGRUPACION);
            if (v && MODOS_AGRUPACION.some((m) => m.id === v))
                return v;
        }
        catch { }
        return 'departamento';
    });
    const [formatoPresentacion, setFormatoPresentacion] = useState(() => {
        try {
            const v = localStorage.getItem(CLAVE_LOCAL_FORMATO);
            if (v === 'fichas' || v === 'tabla')
                return v;
        }
        catch { }
        return 'fichas';
    });
    const [orientacion, setOrientacion] = useState(() => {
        try {
            const v = localStorage.getItem(CLAVE_LOCAL_ORIENTACION);
            if (v === 'vertical' || v === 'horizontal')
                return v;
        }
        catch { }
        return 'vertical';
    });
    const [orden, setOrden] = useState(() => {
        try {
            const v = localStorage.getItem(CLAVE_LOCAL_ORDEN);
            if (v)
                return v;
        }
        catch { }
        return 'sueldo_desc';
    });
    const [incluirResumen, setIncluirResumen] = useState(() => {
        try {
            const v = localStorage.getItem(CLAVE_LOCAL_RESUMEN);
            if (v != null)
                return v === 'true';
        }
        catch { }
        return true;
    });
    const [marcados, setMarcados] = useState(() => {
        try {
            const v = JSON.parse(localStorage.getItem(CLAVE_LOCAL_CAMPOS) ?? 'null');
            if (Array.isArray(v) && v.length)
                return v;
        }
        catch { }
        return CAMPOS_POR_DEFECTO_POR_MODO[agrupacion] || CAMPOS_PRINCIPALES_PERSONAL;
    });
    const [seccionFiltro, setSeccionFiltro] = useState('empresas');
    const [empresasSel, setEmpresasSel] = useState(() => {
        if (empresaProp)
            return [empresaProp];
        return [];
    });
    const [departamentosSel, setDepartamentosSel] = useState([]);
    const [cargosSel, setCargosSel] = useState([]);
    const [estadosSel, setEstadosSel] = useState(['activos']);
    const [generosSel, setGenerosSel] = useState([]);
    const [hijosFiltro, setHijosFiltro] = useState('todos');
    const [busquedaPrevia, setBusquedaPrevia] = useState('');
    const [ocupado, setOcupado] = useState(null);
    const [configCargaMasiva, setConfigCargaMasiva] = useState(() => {
        try {
            const guardado = JSON.parse(localStorage.getItem(CLAVE_LOCAL_CARGA_MASIVA) ?? 'null');
            if (guardado && typeof guardado === 'object') {
                return { ...CONFIG_CARGA_MASIVA_DEFECTO, ...guardado };
            }
        }
        catch { }
        return CONFIG_CARGA_MASIVA_DEFECTO;
    });
    const [filtroCuenta0163, setFiltroCuenta0163] = useState('todos');
    const [excluidosCargaMasiva, setExcluidosCargaMasiva] = useState(() => new Set());
    const [busquedaCargaMasiva, setBusquedaCargaMasiva] = useState('');
    const actualizarConfigCargaMasiva = (parcial) => {
        setConfigCargaMasiva((prev) => {
            const nuevo = { ...prev, ...parcial };
            try {
                localStorage.setItem(CLAVE_LOCAL_CARGA_MASIVA, JSON.stringify({ ...nuevo, tasaBs: 0 }));
            }
            catch { }
            return nuevo;
        });
    };
    useEffect(() => {
        if (!familiaresProp || familiaresProp.size === 0) {
            listFamiliaresDeTodos()
                .then(setFamiliaresMap)
                .catch(() => setFamiliaresMap(new Map()));
        }
    }, [familiaresProp]);
    useEffect(() => {
        let vivo = true;
        getTasaHoy()
            .then((t) => {
            if (!vivo)
                return;
            const usd = Number(t?.usd);
            if (Number.isFinite(usd) && usd > 0) {
                setTasaBs(usd);
                setConfigCargaMasiva((prev) => (prev.tasaBs > 0 ? prev : { ...prev, tasaBs: usd }));
            }
            setTasaBsFecha(t?.fecha ?? null);
        })
            .catch(() => { });
        return () => { vivo = false; };
    }, []);
    useEffect(() => {
        if (ambito === 'historico_salarial' && cambiosSueldo === null) {
            setCargandoHistorico(true);
            listTodosCambiosSueldo()
                .then(setCambiosSueldo)
                .catch((err) => {
                console.error(err);
                toast('No se pudo cargar el histórico salarial', 'error');
            })
                .finally(() => setCargandoHistorico(false));
        }
        else if (ambito === 'historico_cargos' && cambiosCargo === null) {
            setCargandoHistorico(true);
            listTodosCambiosCargo()
                .then(setCambiosCargo)
                .catch((err) => {
                console.error(err);
                toast('No se pudo cargar el histórico de cargos', 'error');
            })
                .finally(() => setCargandoHistorico(false));
        }
    }, [ambito, cambiosSueldo, cambiosCargo]);
    useEffect(() => {
        if (empresasSel.length === 0 || empresasSel.length > 1 || (empresasSel.length === 1 && empresasSel[0] !== empresaProp)) {
            listPersonal(false)
                .then(setPersonalCompleto)
                .catch(() => { });
        }
    }, [empresasSel, empresaProp]);
    useEffect(() => {
        try {
            localStorage.setItem(CLAVE_LOCAL_AGRUPACION, agrupacion);
            localStorage.setItem(CLAVE_LOCAL_FORMATO, formatoPresentacion);
            localStorage.setItem(CLAVE_LOCAL_ORIENTACION, orientacion);
            localStorage.setItem(CLAVE_LOCAL_ORDEN, orden);
            localStorage.setItem(CLAVE_LOCAL_RESUMEN, String(incluirResumen));
            localStorage.setItem(CLAVE_LOCAL_CAMPOS, JSON.stringify(marcados));
        }
        catch { }
    }, [agrupacion, formatoPresentacion, orientacion, orden, incluirResumen, marcados]);
    const catalogosDetectados = useMemo(() => {
        const deptos = new Set();
        const cargos = new Set();
        const empresas = new Map();
        personalCompleto.forEach((p) => {
            if (p.departamento)
                deptos.add(p.departamento.trim());
            if (p.cargo)
                cargos.add(p.cargo.trim());
            const e = p.empresa || 'SD';
            empresas.set(e, (empresas.get(e) || 0) + 1);
        });
        return {
            departamentos: Array.from(deptos).sort((a, b) => a.localeCompare(b, 'es')),
            cargos: Array.from(cargos).sort((a, b) => a.localeCompare(b, 'es')),
            empresas: catalogoEmpresas.map((emp) => ({
                clave: emp.clave,
                nombre: emp.nombre,
                icono: emp.icono,
                conteo: empresas.get(emp.clave) || 0,
            })),
        };
    }, [personalCompleto, catalogoEmpresas]);
    const personasMap = useMemo(() => {
        return new Map(personalCompleto.map((p) => [p.id, p]));
    }, [personalCompleto]);
    const filasNormalizadas = useMemo(() => {
        let base;
        if (!esCargaMasiva && ambito === 'historico_salarial') {
            if (!cambiosSueldo)
                return [];
            base = normalizarHistoricoSalarial(cambiosSueldo, personasMap, familiaresMap);
        }
        else if (!esCargaMasiva && ambito === 'historico_cargos') {
            if (!cambiosCargo)
                return [];
            base = normalizarHistoricoCargos(cambiosCargo, personasMap, familiaresMap);
        }
        else {
            base = personalCompleto.map((p) => normalizarPersonal(p, familiaresMap, ambito === 'datos_binance' ? 'datos_binance' : 'directorio'));
        }
        return base.map((f) => {
            const bs = sueldosEnBs(f.sueldo_base, tasaBs ?? 0);
            return {
                ...f,
                sueldo_bs_20: bs.p20,
                sueldo_bs_80: bs.p80,
                sueldo_bs_100: bs.p100,
                tasa_bs: tasaBs,
                tasa_bs_fecha: tasaBsFecha,
            };
        });
    }, [esCargaMasiva, ambito, cambiosSueldo, cambiosCargo, personalCompleto, personasMap, familiaresMap, tasaBs, tasaBsFecha]);
    const filasFiltradas = useMemo(() => {
        return filtrarFilasPersonal(filasNormalizadas, {
            empresasSel,
            departamentosSel,
            cargosSel,
            estadosSel,
            generosSel,
            hijosFiltro,
            soloConBinance: esDatosBinance ? soloConBinance : false,
        });
    }, [filasNormalizadas, empresasSel, departamentosSel, cargosSel, estadosSel, generosSel, hijosFiltro, esDatosBinance, soloConBinance]);
    const resultado = useMemo(() => {
        return procesarFilasReportePersonal(filasFiltradas, agrupacion, orden);
    }, [filasFiltradas, agrupacion, orden]);
    const datosCargaMasiva = useMemo(() => {
        const vistos = new Set();
        const personasOrdenadas = [];
        for (const f of resultado.filasPlanasyOrdenadas) {
            if (vistos.has(f.id))
                continue;
            const p = personasMap.get(f.id);
            if (!p)
                continue;
            vistos.add(f.id);
            personasOrdenadas.push(p);
        }
        let conteoCon0163 = 0;
        let conteoSin0163 = 0;
        personasOrdenadas.forEach((p) => {
            if (buscarCuentaBancoTesoro(p.datos_pago))
                conteoCon0163 += 1;
            else
                conteoSin0163 += 1;
        });
        const candidatos = personasOrdenadas.filter((p) => {
            if (filtroCuenta0163 === 'todos')
                return true;
            const tiene = Boolean(buscarCuentaBancoTesoro(p.datos_pago));
            return filtroCuenta0163 === 'con_0163' ? tiene : !tiene;
        });
        const loteBase = generarLoteCargaMasivaNomina(candidatos, familiaresMap, configCargaMasiva);
        let corrActual = Math.max(1, Math.floor(configCargaMasiva.correlativoInicial || 1));
        const filasConCorrelativo = loteBase.map((fila) => {
            if (excluidosCargaMasiva.has(fila.personalId)) {
                const celdasExcl = [...fila.celdas];
                celdasExcl[1] = '-------';
                return {
                    ...fila,
                    campos: { ...fila.campos, correlativo_cliente: '-------' },
                    celdas: celdasExcl,
                    resumenTxt: { ...fila.resumenTxt, referencia10: '----------' },
                };
            }
            const seq = corrActual++;
            const corrStr = formatearCorrelativo7(seq);
            const ref10 = formatearReferenciaHoja1(configCargaMasiva.numeroBanco, seq);
            const celdasIncl = [...fila.celdas];
            celdasIncl[1] = corrStr;
            return {
                ...fila,
                campos: { ...fila.campos, correlativo_cliente: corrStr },
                celdas: celdasIncl,
                resumenTxt: { ...fila.resumenTxt, referencia10: ref10 },
            };
        });
        const filasSeleccionadas = filasConCorrelativo.filter((f) => !excluidosCargaMasiva.has(f.personalId));
        const masaBsSeleccionada = filasSeleccionadas.reduce((acc, f) => acc + f.montoBs, 0);
        return {
            totalCandidatos: candidatos.length,
            conteoCon0163,
            conteoSin0163,
            filasTabla: filasConCorrelativo,
            filasSeleccionadas,
            masaBsSeleccionada,
        };
    }, [
        resultado.filasPlanasyOrdenadas,
        personasMap,
        filtroCuenta0163,
        familiaresMap,
        configCargaMasiva,
        excluidosCargaMasiva,
    ]);
    const filasParaPreview = useMemo(() => {
        if (!busquedaPrevia.trim())
            return resultado.filasPlanasyOrdenadas;
        const q = busquedaPrevia.toLowerCase().trim();
        return resultado.filasPlanasyOrdenadas.filter((f) => f.nombre_completo.toLowerCase().includes(q) ||
            f.cedula.toLowerCase().includes(q) ||
            f.rif.toLowerCase().includes(q) ||
            f.ficha_nro.toLowerCase().includes(q) ||
            f.correo.toLowerCase().includes(q) ||
            f.cargo.toLowerCase().includes(q) ||
            f.departamento.toLowerCase().includes(q) ||
            f.binance_nombre.toLowerCase().includes(q) ||
            f.binance_correo.toLowerCase().includes(q) ||
            f.binance_alias.toLowerCase().includes(q) ||
            f.binance_id.toLowerCase().includes(q) ||
            f.binance_trc20.toLowerCase().includes(q));
    }, [resultado.filasPlanasyOrdenadas, busquedaPrevia]);
    const alternarColumna = (clave) => {
        setMarcados((prev) => (prev.includes(clave) ? prev.filter((x) => x !== clave) : [...prev, clave]));
    };
    const seleccionarPrincipalesColumnas = () => {
        setMarcados(CAMPOS_PRINCIPALES_PERSONAL);
    };
    const seleccionarTodasColumnas = () => {
        setMarcados(CAMPOS_REPORTE_PERSONAL.map((c) => c.clave));
    };
    const limpiarColumnas = () => {
        setMarcados([]);
    };
    const cambiarAmbito = (nuevoAmbito) => {
        setPestanaActiva(nuevoAmbito);
        setAmbito(nuevoAmbito);
        if (nuevoAmbito === 'datos_binance') {
            setAgrupacion('detallado');
            setFormatoPresentacion('tabla');
            setSoloConBinance(true);
            setMarcados([...CAMPOS_BINANCE_PERSONAL]);
            if (orden === 'sueldo_desc' || orden === 'sueldo_asc')
                setOrden('alfabetico');
            return;
        }
        const sugeridas = CAMPOS_POR_DEFECTO_POR_AMBITO[nuevoAmbito];
        if (sugeridas && sugeridas.length > 0) {
            setMarcados(sugeridas);
        }
    };
    const activarCargaMasiva = () => {
        setPestanaActiva('carga_masiva_nomina');
        if (orden === 'sueldo_desc') {
            setOrden('alfabetico');
        }
    };
    const alternarTrabajadorCargaMasiva = (personalId) => {
        setExcluidosCargaMasiva((prev) => {
            const next = new Set(prev);
            if (next.has(personalId))
                next.delete(personalId);
            else
                next.add(personalId);
            return next;
        });
    };
    const seleccionarTodosCargaMasiva = () => {
        setExcluidosCargaMasiva(new Set());
    };
    const limpiarSeleccionCargaMasiva = () => {
        setExcluidosCargaMasiva(new Set(datosCargaMasiva.filasTabla.map((f) => f.personalId)));
    };
    const cambiarModoAgrupacion = (modo) => {
        setAgrupacion(modo);
        const sugeridas = CAMPOS_POR_DEFECTO_POR_MODO[modo];
        if (sugeridas)
            setMarcados(sugeridas);
    };
    const alternarChip = (array, setArray, valor) => {
        if (array.includes('__ninguno__')) {
            setArray([valor]);
            return;
        }
        if (array.includes(valor)) {
            const nuevo = array.filter((x) => x !== valor);
            setArray(nuevo);
        }
        else {
            setArray([...array, valor]);
        }
    };
    const armarMetadatosFiltrosComunes = () => {
        const empresaUnica = empresasSel.length === 1
            ? empresasSel[0]
            : empresasSel.length === 0 && catalogoEmpresas.length === 1
                ? catalogoEmpresas[0].clave
                : null;
        const partesSubtitulo = [];
        if (empresaUnica)
            partesSubtitulo.push(`Empresa: ${empresaUnica}`);
        else if (empresasSel.length > 1)
            partesSubtitulo.push(`Empresas: ${empresasSel.join(', ')}`);
        if (departamentosSel.length)
            partesSubtitulo.push(`Deptos: ${departamentosSel.join(', ')}`);
        if (hijosFiltro === 'si')
            partesSubtitulo.push('Solo con hijos');
        if (hijosFiltro === 'no')
            partesSubtitulo.push('Sin hijos');
        return { empresaUnica, partesSubtitulo };
    };
    const descargarCargaMasiva = async (tipo) => {
        const lote = datosCargaMasiva.filasSeleccionadas;
        if (lote.length === 0) {
            toast('Selecciona al menos un trabajador para exportar la carga masiva.', 'warning');
            return;
        }
        setOcupado(tipo);
        try {
            const { empresaUnica, partesSubtitulo } = armarMetadatosFiltrosComunes();
            if (filtroCuenta0163 === 'sin_0163')
                partesSubtitulo.push('Sin cuenta 0163');
            if (filtroCuenta0163 === 'con_0163')
                partesSubtitulo.push('Con cuenta 0163');
            if (configCargaMasiva.tasaBs > 0 && configCargaMasiva.porcionSueldo !== 'monto_fijo_bs') {
                partesSubtitulo.push(`Tasa BCV: ${formatearBs(configCargaMasiva.tasaBs)}/USD`);
            }
            const metaExport = {
                empresaPrincipal: empresaUnica,
                tasaBsFecha,
                subtituloFiltros: partesSubtitulo.join(' · ') || undefined,
            };
            if (tipo === 'xlsx') {
                await descargarCargaMasivaExcel(lote, configCargaMasiva, metaExport);
            }
            else if (tipo === 'pdf') {
                await descargarCargaMasivaPdf(lote, configCargaMasiva, metaExport);
            }
            else if (tipo === 'csv') {
                descargarCargaMasivaCsv(lote, configCargaMasiva, metaExport);
                toast(`CSV de Carga Masiva descargado (${lote.length} registros)`, 'success');
            }
            else {
                descargarCargaMasivaTxt(lote, configCargaMasiva, metaExport);
                toast(`TXT de Carga Masiva descargado (${lote.length} registros)`, 'success');
            }
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al exportar Carga Masiva - Nómina', 'error');
        }
        finally {
            setOcupado(null);
        }
    };
    const descargar = async (tipo) => {
        if (marcados.length === 0) {
            toast('Selecciona al menos una columna para exportar.', 'warning');
            return;
        }
        if (filasFiltradas.length === 0) {
            toast('No hay personas para exportar con los filtros seleccionados.', 'warning');
            return;
        }
        setOcupado(tipo);
        try {
            const { empresaUnica, partesSubtitulo } = armarMetadatosFiltrosComunes();
            if (marcados.some((c) => c === 'sueldo_bs_20' || c === 'sueldo_bs_80' || c === 'sueldo_bs_100')) {
                partesSubtitulo.push(tasaBs && tasaBs > 0
                    ? `Tasa BCV ${tasaBsFecha ?? 'del día'}: ${formatearBs(tasaBs)}/USD`
                    : 'Tasa BCV del día no disponible');
            }
            const meta = {
                ambito,
                agrupacion: esDatosBinance ? 'detallado' : agrupacion,
                formatoPresentacion: esDatosBinance ? 'tabla' : formatoPresentacion,
                orientacion,
                empresaPrincipal: empresaUnica,
                subtituloFiltros: partesSubtitulo.join(' · ') || undefined,
                incluirResumen: esDatosBinance ? false : incluirResumen,
            };
            const filasExportar = filasParaPreview;
            const resultadoExportar = busquedaPrevia.trim()
                ? procesarFilasReportePersonal(filasExportar, agrupacion, orden)
                : resultado;
            if (tipo === 'xlsx') {
                await descargarPersonalExcel(filasExportar, resultadoExportar.resumen, resultadoExportar.grupos, marcados, meta);
            }
            else if (tipo === 'pdf') {
                await descargarPersonalPdf(filasExportar, resultadoExportar.resumen, resultadoExportar.grupos, marcados, meta);
            }
            else if (tipo === 'txt') {
                descargarPersonalTxt(filasExportar, marcados, meta);
                toast(`TXT descargado (${filasExportar.length} registros)`, 'success');
            }
            else {
                descargarPersonalCsv(filasExportar, marcados, meta);
            }
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al generar el reporte', 'error');
        }
        finally {
            setOcupado(null);
        }
    };
    return (_jsx(Modal, { title: titulo ? `📊 ${titulo}` : '📊 Reporte Dinámico de Personal · Nómina', size: "xl", onClose: onClose, footer: esCargaMasiva ? (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.84rem', color: 'var(--text-muted, #94a3b8)', flexWrap: 'wrap' }, children: [_jsxs("span", { children: ["En lote: ", _jsx("strong", { children: datosCargaMasiva.filasSeleccionadas.length }), " de ", datosCargaMasiva.totalCandidatos] }), _jsx("span", { children: "\u00B7" }), _jsxs("span", { children: ["Masa salarial Bs:", ' ', _jsx("strong", { style: { color: '#22c55e' }, children: formatearBs(datosCargaMasiva.masaBsSeleccionada) })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.45rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: !!ocupado, children: "Cerrar" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargarCargaMasiva('txt'), disabled: !!ocupado || datosCargaMasiva.filasSeleccionadas.length === 0, children: ocupado === 'txt' ? 'Generando…' : '📝 TXT' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargarCargaMasiva('csv'), disabled: !!ocupado || datosCargaMasiva.filasSeleccionadas.length === 0, children: ocupado === 'csv' ? 'Generando…' : '📋 CSV' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargarCargaMasiva('xlsx'), disabled: !!ocupado || datosCargaMasiva.filasSeleccionadas.length === 0, children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void descargarCargaMasiva('pdf'), disabled: !!ocupado || datosCargaMasiva.filasSeleccionadas.length === 0, children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF (Imprimir)' })] })] })) : (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.84rem', color: 'var(--text-muted, #94a3b8)' }, children: [_jsxs("span", { children: [esDatosBinance ? 'Registros Binance:' : 'Registros:', " ", _jsx("strong", { children: filasFiltradas.length }), " de ", personalCompleto.length] }), !esDatosBinance && (_jsxs(_Fragment, { children: [_jsx("span", { children: "\u00B7" }), _jsxs("span", { children: ["Masa salarial: ", _jsxs("strong", { style: { color: '#22c55e' }, children: ["$", resultado.resumen.masaSalarialTotalUsd.toLocaleString('es-VE')] })] })] }))] }), _jsxs("div", { style: { display: 'flex', gap: '.45rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, disabled: !!ocupado, children: "Cerrar" }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargar('txt'), disabled: !!ocupado || !filasFiltradas.length || !marcados.length, children: ocupado === 'txt' ? 'Generando…' : '📝 TXT' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargar('csv'), disabled: !!ocupado || !filasFiltradas.length || !marcados.length, children: ocupado === 'csv' ? 'Generando…' : '📋 CSV' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: () => void descargar('xlsx'), disabled: !!ocupado || !filasFiltradas.length || !marcados.length, children: ocupado === 'xlsx' ? 'Generando…' : '📊 Excel' }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void descargar('pdf'), disabled: !!ocupado || !filasFiltradas.length || !marcados.length, children: ocupado === 'pdf' ? 'Generando…' : '📄 PDF (Imprimir)' })] })] })), children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.85rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.5rem .8rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.82rem', fontWeight: 600 }, children: "\u00C1mbito:" }), _jsx("button", { type: "button", className: `btn btn-xs ${pestanaActiva === 'directorio' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => cambiarAmbito('directorio'), children: "\uD83D\uDC65 Directorio Activo" }), _jsx("button", { type: "button", className: `btn btn-xs ${esDatosBinance ? 'btn-primary' : 'btn-ghost'}`, onClick: () => cambiarAmbito('datos_binance'), title: "Imprime \u00FAnicamente Datos Binance (Nombre, Correo, Alias, ID, TRC20) seleccionando con check cada campo", children: "\uD83D\uDFE1 Datos Binance" }), _jsxs("button", { type: "button", className: `btn btn-xs ${pestanaActiva === 'historico_salarial' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => cambiarAmbito('historico_salarial'), title: "Hist\u00F3rico de aumentos, variaciones salariales y motivos", children: ["\uD83D\uDCC8 Hist\u00F3rico Salarial ", cambiosSueldo ? `(${cambiosSueldo.length})` : ''] }), _jsxs("button", { type: "button", className: `btn btn-xs ${pestanaActiva === 'historico_cargos' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => cambiarAmbito('historico_cargos'), title: "Hist\u00F3rico de cargos, promociones y ascensos", children: ["\uD83C\uDF96\uFE0F Hist\u00F3rico de Cargos ", cambiosCargo ? `(${cambiosCargo.length})` : ''] }), _jsx("button", { type: "button", className: `btn btn-xs ${esCargaMasiva ? 'btn-primary' : 'btn-ghost'}`, onClick: activarCargaMasiva, title: "Formato oficial bancario de Carga Masiva - N\u00F3mina (44 columnas con correlativos y c\u00F3digos)", children: "\uD83C\uDFE6 CARGA MASIVA - NOMINA" }), cargandoHistorico && !esCargaMasiva && (_jsx("span", { className: "muted", style: { fontSize: '.74rem', marginLeft: '.4rem' }, children: "\u23F3 Cargando datos\u2026" }))] }), _jsx("span", { className: "muted", style: { fontSize: '.76rem' }, children: esCargaMasiva
                                ? `${datosCargaMasiva.filasSeleccionadas.length} en lote bancario`
                                : esDatosBinance
                                    ? `${filasFiltradas.length} persona(s) con datos Binance`
                                    : pestanaActiva === 'directorio'
                                        ? `${total} personas en catálogo`
                                        : `${filasFiltradas.length} registros en historial` })] }), !esCargaMasiva && !esDatosBinance && (_jsxs("div", { style: { background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.65rem .8rem' }, children: [_jsx("div", { style: { fontSize: '.84rem', fontWeight: 600, marginBottom: '.4rem', color: 'var(--text, #f1f5f9)' }, children: "\uD83C\uDFAF Dimensi\u00F3n Principal (Agrupar por)" }), _jsx("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.3rem' }, children: MODOS_AGRUPACION.map((m) => (_jsxs("button", { type: "button", className: `btn btn-xs ${agrupacion === m.id ? 'btn-primary' : 'btn-ghost'}`, onClick: () => cambiarModoAgrupacion(m.id), style: { display: 'flex', alignItems: 'center', gap: '.25rem' }, children: [_jsx("span", { children: m.icon }), _jsx("span", { children: m.label })] }, m.id))) })] })), _jsxs("div", { style: { background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.65rem .8rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '.4rem', marginBottom: '.5rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 600, color: 'var(--text, #f1f5f9)' }, children: "\uD83D\uDD0D Filtros por Empresa, Departamento, Estatus y Carga Familiar" }), _jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-xs ${seccionFiltro === 'empresas' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSeccionFiltro('empresas'), children: ["\uD83C\uDFDB\uFE0F Empresas ", empresasSel.length > 0 && `(${empresasSel.length})`] }), _jsxs("button", { type: "button", className: `btn btn-xs ${seccionFiltro === 'departamentos' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSeccionFiltro('departamentos'), children: ["\uD83C\uDFE2 Departamentos ", departamentosSel.length > 0 && `(${departamentosSel.length})`] }), _jsxs("button", { type: "button", className: `btn btn-xs ${seccionFiltro === 'cargos' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSeccionFiltro('cargos'), children: ["\uD83D\uDCBC Cargos ", cargosSel.length > 0 && `(${cargosSel.length})`] }), _jsx("button", { type: "button", className: `btn btn-xs ${seccionFiltro === 'estado_genero' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSeccionFiltro('estado_genero'), children: "\uD83D\uDFE2 Estatus / G\u00E9nero" }), _jsxs("button", { type: "button", className: `btn btn-xs ${seccionFiltro === 'familia' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSeccionFiltro('familia'), children: ["\uD83D\uDC76 Carga Familiar ", hijosFiltro !== 'todos' && `(✓)`] })] })] }), seccionFiltro === 'empresas' && (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', flexWrap: 'wrap', gap: '.3rem' }, children: [_jsxs("span", { className: "muted", style: { fontSize: '.76rem' }, children: ["Marca las empresas o n\u00F3minas a incluir (", empresasSel.length === 0 ? 'Todas incluidas' : `${empresasSel.length} seleccionada(s)`, "):"] }), _jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setEmpresasSel([]), children: "Todas" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setEmpresasSel(['__ninguno__']), children: "Ninguna" })] })] }), _jsx("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.35rem', maxHeight: '130px', overflowY: 'auto' }, children: catalogosDetectados.empresas.map((it) => {
                                        const activo = empresasSel.length === 0 || empresasSel.includes(it.clave);
                                        return (_jsxs("button", { type: "button", onClick: () => {
                                                const todosClaves = catalogosDetectados.empresas.map((x) => x.clave);
                                                if (empresasSel.length === 0) {
                                                    setEmpresasSel(todosClaves.filter((c) => c !== it.clave));
                                                }
                                                else {
                                                    alternarChip(empresasSel, setEmpresasSel, it.clave);
                                                }
                                            }, style: {
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '.35rem',
                                                padding: '.25rem .65rem',
                                                borderRadius: '999px',
                                                fontSize: '.78rem',
                                                border: '1px solid',
                                                borderColor: activo ? 'var(--primary, #f97316)' : 'var(--border, #334155)',
                                                background: activo ? 'rgba(249, 115, 22, 0.15)' : 'var(--surface-1, #0f172a)',
                                                color: activo ? 'var(--text, #f1f5f9)' : 'var(--text-muted, #94a3b8)',
                                                cursor: 'pointer',
                                            }, children: [_jsx("input", { type: "checkbox", checked: activo, readOnly: true, style: { pointerEvents: 'none', margin: 0, accentColor: 'var(--primary, #f97316)' } }), _jsx("span", { children: it.icono || '🏛️' }), _jsx("span", { children: it.nombre }), _jsxs("span", { className: "muted", style: { fontSize: '.7rem' }, children: ["(", it.conteo, " pers.)"] })] }, it.clave));
                                    }) })] })), seccionFiltro === 'departamentos' && (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', flexWrap: 'wrap', gap: '.3rem' }, children: [_jsxs("span", { className: "muted", style: { fontSize: '.76rem' }, children: ["Marca los departamentos a incluir (", departamentosSel.length === 0 ? 'Todos incluidos' : `${departamentosSel.length} de ${catalogosDetectados.departamentos.length}`, "):"] }), _jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setDepartamentosSel([]), children: "Todos" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setDepartamentosSel(['__ninguno__']), children: "Ninguno" })] })] }), _jsx("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.35rem', maxHeight: '130px', overflowY: 'auto' }, children: catalogosDetectados.departamentos.map((d) => {
                                        const activo = departamentosSel.length === 0 || departamentosSel.includes(d);
                                        return (_jsxs("button", { type: "button", onClick: () => {
                                                if (departamentosSel.length === 0) {
                                                    setDepartamentosSel(catalogosDetectados.departamentos.filter((x) => x !== d));
                                                }
                                                else {
                                                    alternarChip(departamentosSel, setDepartamentosSel, d);
                                                }
                                            }, style: {
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '.35rem',
                                                padding: '.25rem .6rem',
                                                borderRadius: '999px',
                                                fontSize: '.76rem',
                                                border: '1px solid',
                                                borderColor: activo ? 'var(--primary, #f97316)' : 'var(--border, #334155)',
                                                background: activo ? 'rgba(249, 115, 22, 0.15)' : 'var(--surface-1, #0f172a)',
                                                color: activo ? 'var(--text, #f1f5f9)' : 'var(--text-muted, #94a3b8)',
                                                cursor: 'pointer',
                                            }, children: [_jsx("input", { type: "checkbox", checked: activo, readOnly: true, style: { pointerEvents: 'none', margin: 0, accentColor: 'var(--primary, #f97316)' } }), _jsx("span", { children: d })] }, d));
                                    }) })] })), seccionFiltro === 'cargos' && (_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', flexWrap: 'wrap', gap: '.3rem' }, children: [_jsxs("span", { className: "muted", style: { fontSize: '.76rem' }, children: ["Marca los cargos a incluir (", cargosSel.length === 0 ? 'Todos incluidos' : `${cargosSel.length} de ${catalogosDetectados.cargos.length}`, "):"] }), _jsxs("div", { style: { display: 'flex', gap: '.3rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setCargosSel([]), children: "Todos" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setCargosSel(['__ninguno__']), children: "Ninguno" })] })] }), _jsx("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.35rem', maxHeight: '130px', overflowY: 'auto' }, children: catalogosDetectados.cargos.map((c) => {
                                        const activo = cargosSel.length === 0 || cargosSel.includes(c);
                                        return (_jsxs("button", { type: "button", onClick: () => {
                                                if (cargosSel.length === 0) {
                                                    setCargosSel(catalogosDetectados.cargos.filter((x) => x !== c));
                                                }
                                                else {
                                                    alternarChip(cargosSel, setCargosSel, c);
                                                }
                                            }, style: {
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '.35rem',
                                                padding: '.25rem .6rem',
                                                borderRadius: '999px',
                                                fontSize: '.76rem',
                                                border: '1px solid',
                                                borderColor: activo ? 'var(--primary, #f97316)' : 'var(--border, #334155)',
                                                background: activo ? 'rgba(249, 115, 22, 0.15)' : 'var(--surface-1, #0f172a)',
                                                color: activo ? 'var(--text, #f1f5f9)' : 'var(--text-muted, #94a3b8)',
                                                cursor: 'pointer',
                                            }, children: [_jsx("input", { type: "checkbox", checked: activo, readOnly: true, style: { pointerEvents: 'none', margin: 0, accentColor: 'var(--primary, #f97316)' } }), _jsx("span", { children: c })] }, c));
                                    }) })] })), seccionFiltro === 'estado_genero' && (_jsxs("div", { style: { display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }, children: [_jsxs("div", { children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem', display: 'block', marginBottom: '.3rem' }, children: "Estatus Laboral:" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-xs ${estadosSel.includes('activos') ? 'btn-primary' : 'btn-ghost'}`, onClick: () => alternarChip(estadosSel, setEstadosSel, 'activos'), children: [_jsx("input", { type: "checkbox", checked: estadosSel.includes('activos'), readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "Activos" })] }), _jsxs("button", { type: "button", className: `btn btn-xs ${estadosSel.includes('inactivos') ? 'btn-primary' : 'btn-ghost'}`, onClick: () => alternarChip(estadosSel, setEstadosSel, 'inactivos'), children: [_jsx("input", { type: "checkbox", checked: estadosSel.includes('inactivos'), readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "Inactivos" })] })] })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem', display: 'block', marginBottom: '.3rem' }, children: "G\u00E9nero:" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-xs ${generosSel.includes('M') ? 'btn-primary' : 'btn-ghost'}`, onClick: () => alternarChip(generosSel, setGenerosSel, 'M'), children: [_jsx("input", { type: "checkbox", checked: generosSel.includes('M'), readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "Hombres" })] }), _jsxs("button", { type: "button", className: `btn btn-xs ${generosSel.includes('F') ? 'btn-primary' : 'btn-ghost'}`, onClick: () => alternarChip(generosSel, setGenerosSel, 'F'), children: [_jsx("input", { type: "checkbox", checked: generosSel.includes('F'), readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "Mujeres" })] }), _jsxs("button", { type: "button", className: `btn btn-xs ${generosSel.includes('sin_genero') ? 'btn-primary' : 'btn-ghost'}`, onClick: () => alternarChip(generosSel, setGenerosSel, 'sin_genero'), children: [_jsx("input", { type: "checkbox", checked: generosSel.includes('sin_genero'), readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "No especificado" })] })] })] })] })), seccionFiltro === 'familia' && (_jsxs("div", { children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem', display: 'block', marginBottom: '.3rem' }, children: "Filtro por Paternidad / Hijos:" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: `btn btn-xs ${hijosFiltro === 'todos' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setHijosFiltro('todos'), children: "\uD83C\uDF10 Todos (con y sin hijos)" }), _jsxs("button", { type: "button", className: `btn btn-xs ${hijosFiltro === 'si' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setHijosFiltro('si'), children: ["\uD83D\uDC76 Solo con hijos a cargo (", resultado.resumen.conHijos, ")"] }), _jsxs("button", { type: "button", className: `btn btn-xs ${hijosFiltro === 'no' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setHijosFiltro('no'), children: ["\uD83D\uDC64 Solo sin hijos (", resultado.resumen.sinHijos, ")"] })] })] }))] }), esCargaMasiva ? (_jsx(CargaMasivaNominaPanel, { filasLote: datosCargaMasiva.filasTabla, totalCandidatos: datosCargaMasiva.totalCandidatos, excluidosIds: excluidosCargaMasiva, onToggleTrabajador: alternarTrabajadorCargaMasiva, onSeleccionarTodos: seleccionarTodosCargaMasiva, onLimpiarSeleccion: limpiarSeleccionCargaMasiva, filtroCuenta0163: filtroCuenta0163, onChangeFiltroCuenta0163: setFiltroCuenta0163, conteoSin0163: datosCargaMasiva.conteoSin0163, conteoCon0163: datosCargaMasiva.conteoCon0163, orden: orden, onChangeOrden: setOrden, config: configCargaMasiva, onChangeConfig: actualizarConfigCargaMasiva, tasaBsSistema: tasaBs, tasaBsFecha: tasaBsFecha, busqueda: busquedaCargaMasiva, onChangeBusqueda: setBusquedaCargaMasiva })) : (_jsxs(_Fragment, { children: [_jsxs("div", { style: { background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.65rem .8rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.4rem', marginBottom: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 600, color: 'var(--text, #f1f5f9)' }, children: esDatosBinance
                                                ? `🟡 Datos Binance a Imprimir (${marcados.length} seleccionados)`
                                                : `☑️ Columnas y Datos a Mostrar (${marcados.length} seleccionadas)` }), _jsx("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center' }, children: esDatosBinance ? (_jsxs(_Fragment, { children: [_jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontSize: '.78rem', cursor: 'pointer', marginRight: '.4rem' }, children: [_jsx("input", { type: "checkbox", checked: soloConBinance, onChange: (e) => setSoloConBinance(e.target.checked) }), _jsx("span", { children: "Solo personal con datos Binance" })] }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setMarcados([...CAMPOS_BINANCE_PERSONAL]), children: "Solo Binance (5)" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setMarcados(['nombre_completo', 'cedula', ...CAMPOS_BINANCE_PERSONAL]), children: "+ Nombre y C\u00E9dula" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: limpiarColumnas, children: "Ninguna" })] })) : (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: seleccionarPrincipalesColumnas, children: "Principales" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: seleccionarTodasColumnas, children: "Todas" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: limpiarColumnas, children: "Ninguna" })] })) })] }), !esDatosBinance && (_jsx("div", { style: { fontSize: '.72rem', color: 'var(--text-muted, #94a3b8)', marginBottom: '.4rem' }, children: tasaBs && tasaBs > 0
                                        ? `Sueldos en Bs a la tasa BCV del día${tasaBsFecha ? ` (${tasaBsFecha})` : ''}: ${formatearBs(tasaBs)} por USD.`
                                        : 'Tasa BCV del día no disponible: los sueldos en Bs se mostrarán en 0 hasta que cargue.' })), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '.3rem .6rem', maxHeight: '140px', overflowY: 'auto' }, children: (esDatosBinance
                                        ? CAMPOS_DISPONIBLES_BINANCE
                                            .map((k) => CAMPOS_REPORTE_PERSONAL.find((c) => c.clave === k))
                                            .filter((c) => !!c)
                                        : CAMPOS_REPORTE_PERSONAL).map((col) => {
                                        const estaMarcado = marcados.includes(col.clave);
                                        return (_jsxs("label", { style: {
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '.35rem',
                                                fontSize: '.78rem',
                                                cursor: 'pointer',
                                                color: estaMarcado ? 'var(--text, #f1f5f9)' : 'var(--text-muted, #94a3b8)',
                                            }, children: [_jsx("input", { type: "checkbox", checked: estaMarcado, onChange: () => alternarColumna(col.clave) }), _jsx("span", { children: col.etiqueta })] }, col.clave));
                                    }) })] }), _jsxs("div", { style: { background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.65rem .8rem', display: 'flex', flexDirection: 'column', gap: '.5rem' }, children: [!esDatosBinance && (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.6rem', borderBottom: '1px solid var(--border)', paddingBottom: '.5rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.82rem', fontWeight: 600 }, children: "Formato:" }), _jsxs("div", { style: { display: 'inline-flex', gap: '.35rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-xs ${formatoPresentacion === 'fichas' ? 'btn-primary' : 'btn-ghost'}`, style: { borderRadius: '999px', padding: '.25rem .7rem' }, onClick: () => setFormatoPresentacion('fichas'), children: [_jsx("input", { type: "checkbox", checked: formatoPresentacion === 'fichas', readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "\uD83C\uDFE2 Fichas Ejecutivas" })] }), _jsxs("button", { type: "button", className: `btn btn-xs ${formatoPresentacion === 'tabla' ? 'btn-primary' : 'btn-ghost'}`, style: { borderRadius: '999px', padding: '.25rem .7rem' }, onClick: () => setFormatoPresentacion('tabla'), children: [_jsx("input", { type: "checkbox", checked: formatoPresentacion === 'tabla', readOnly: true, style: { margin: 0 } }), _jsx("span", { children: "\uD83D\uDCCA Tabla Tabular" })] })] })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.8rem' }, children: [_jsx("span", { style: { fontWeight: 600 }, children: "Ordenar por:" }), _jsxs("select", { className: "input input-xs", value: orden, onChange: (e) => setOrden(e.target.value), style: { width: 'auto' }, children: [_jsx("option", { value: "sueldo_desc", children: "\uD83D\uDCB5 Sueldo Base (Mayor a menor)" }), _jsx("option", { value: "sueldo_asc", children: "\uD83D\uDCB5 Sueldo Base (Menor a mayor)" }), _jsx("option", { value: "alfabetico", children: "\uD83D\uDD24 Nombres y Apellidos (A-Z)" }), _jsx("option", { value: "antiguedad_desc", children: "\u23F3 Mayor Antig\u00FCedad" }), _jsx("option", { value: "cedula", children: "\uD83C\uDD94 C\u00E9dula de Identidad" })] })] })] })), _jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.6rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { style: { fontSize: '.82rem', fontWeight: 600 }, children: "Orientaci\u00F3n PDF:" }), _jsx("button", { type: "button", className: `btn btn-xs ${orientacion === 'vertical' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setOrientacion('vertical'), children: "Vertical (Carta)" }), _jsx("button", { type: "button", className: `btn btn-xs ${orientacion === 'horizontal' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setOrientacion('horizontal'), children: "Horizontal (Apaisado)" })] }), !esDatosBinance && (_jsxs("label", { style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', cursor: 'pointer', fontSize: '.78rem' }, children: [_jsx("input", { type: "checkbox", checked: incluirResumen, onChange: (e) => setIncluirResumen(e.target.checked) }), _jsx("span", { children: "Incluir resumen en tarjetas (KPIs) en cabecera" })] }))] })] }), incluirResumen && !esDatosBinance && (() => {
                            const kpisDinamicos = calcularKpisCabeceraDinamicos(filasFiltradas, resultado.resumen, marcados, ambito);
                            return (_jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '.6rem' }, children: kpisDinamicos.map((kpi) => (_jsxs("div", { style: {
                                        background: 'var(--surface-2, #182230)',
                                        border: '1px solid var(--border)',
                                        borderTop: `3px solid ${kpi.colorHex}`,
                                        borderRadius: '6px',
                                        padding: '.5rem .7rem',
                                    }, children: [_jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontWeight: 600 }, children: kpi.titulo }), _jsx("div", { style: { fontSize: '1.25rem', fontWeight: 700, color: kpi.colorHex }, children: kpi.valor }), _jsx("div", { style: { fontSize: '.68rem', color: '#64748b' }, children: kpi.sub })] }, kpi.id))) }));
                        })(), _jsxs("div", { style: { background: 'var(--surface-2, #182230)', border: '1px solid var(--border)', borderRadius: '8px', padding: '.65rem .8rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.5rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 600 }, children: "\uD83D\uDC41\uFE0F Vista Previa en Vivo" }), _jsxs("span", { className: "badge badge-sm", children: [filasParaPreview.length, " registros"] })] }), _jsx("input", { type: "search", placeholder: "Buscar en vista previa (nombre, c\u00E9dula, RIF, cargo)\u2026", className: "input input-xs", value: busquedaPrevia, onChange: (e) => setBusquedaPrevia(e.target.value), style: { width: '275px' } })] }), _jsx("div", { style: { maxHeight: '280px', overflowY: 'auto', paddingRight: '.2rem' }, children: filasParaPreview.length === 0 ? (_jsx("div", { style: { textAlign: 'center', padding: '2rem 1rem', color: '#94a3b8', fontSize: '.84rem' }, children: "No hay personas que coincidan con los filtros seleccionados." })) : formatoPresentacion === 'fichas' ? (_jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '.6rem' }, children: filasParaPreview.map((f) => {
                                            const metricas = obtenerMetricasFichaPersonal(f, marcados);
                                            return (_jsxs("div", { style: {
                                                    background: 'var(--surface-1, #0f172a)',
                                                    border: '1px solid var(--border)',
                                                    borderLeft: '4px solid #ff8a00',
                                                    borderRadius: '6px',
                                                    padding: '.6rem .75rem',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '.4rem',
                                                }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '.4rem' }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontSize: '.88rem', fontWeight: 700, color: 'var(--text, #f1f5f9)' }, children: f.nombre_completo }), (() => {
                                                                        const partes = [];
                                                                        if (marcados.includes('ficha_nro') && f.ficha_nro)
                                                                            partes.push(`Ficha ${f.ficha_nro}`);
                                                                        if (marcados.includes('cedula'))
                                                                            partes.push(f.cedula || 'Sin cédula');
                                                                        if (marcados.includes('cargo'))
                                                                            partes.push(f.cargo || 'Sin cargo');
                                                                        if (marcados.includes('departamento'))
                                                                            partes.push(f.departamento || 'Sin dpto.');
                                                                        if (partes.length === 0 && marcados.includes('fecha_ingreso') && f.fecha_ingreso) {
                                                                            partes.push(`Ingreso: ${f.fecha_ingreso}`);
                                                                        }
                                                                        return (_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', minHeight: '1.1rem' }, children: partes.length > 0 ? partes.join(' · ') : _jsx("span", { style: { opacity: 0.5 }, children: "\u2014" }) }));
                                                                    })()] }), _jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center' }, children: [marcados.includes('empresa') && (_jsx("span", { style: {
                                                                            fontSize: '.64rem',
                                                                            fontWeight: 600,
                                                                            padding: '.12rem .4rem',
                                                                            borderRadius: '4px',
                                                                            background: 'rgba(255, 255, 255, 0.06)',
                                                                            color: '#cbd5e1',
                                                                        }, children: f.empresa_nombre || f.empresa })), marcados.includes('estado_texto') && (_jsx("span", { style: {
                                                                            fontSize: '.66rem',
                                                                            fontWeight: 700,
                                                                            padding: '.15rem .45rem',
                                                                            borderRadius: '4px',
                                                                            background: f.activo ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                                            color: f.activo ? '#22c55e' : '#ef4444',
                                                                            whiteSpace: 'nowrap',
                                                                        }, children: f.activo ? 'ACTIVO' : 'INACTIVO' }))] })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, metricas.length)}, 1fr)`, gap: '.4rem', borderTop: '1px solid var(--border)', paddingTop: '.4rem', marginTop: '.2rem' }, children: metricas.map((m) => (_jsxs("div", { children: [_jsx("div", { style: { fontSize: '.6rem', color: '#64748b', fontWeight: 600 }, children: m.etiqueta }), _jsx("div", { style: { fontSize: '.84rem', fontWeight: 700, color: m.colorHex }, children: m.valor }), m.sub && _jsx("div", { style: { fontSize: '.62rem', color: '#94a3b8' }, children: m.sub })] }, m.clave))) })] }, f.id));
                                        }) })) : (_jsxs("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: '.78rem' }, children: [_jsx("thead", { children: _jsx("tr", { style: { background: 'var(--surface-3, #334155)', color: '#fff', textAlign: 'left' }, children: marcados.map((cKey) => {
                                                        const col = CAMPOS_REPORTE_PERSONAL.find((x) => x.clave === cKey);
                                                        return (_jsx("th", { style: { padding: '.45rem .6rem', borderBottom: '2px solid #ff8a00', textAlign: col?.alineacion || 'left' }, children: col?.etiqueta || cKey }, cKey));
                                                    }) }) }), _jsx("tbody", { children: filasParaPreview.map((f, idx) => (_jsx("tr", { style: {
                                                        background: idx % 2 === 1 ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                                                        borderBottom: '1px solid var(--border)',
                                                    }, children: marcados.map((cKey) => {
                                                        const colDef = CAMPOS_REPORTE_PERSONAL.find((x) => x.clave === cKey);
                                                        const val = f[cKey];
                                                        let displayVal = '—';
                                                        if (val != null && val !== '') {
                                                            if (colDef?.formato === 'moneda') {
                                                                displayVal = `$ ${Number(val || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                                                            }
                                                            else if (colDef?.formato === 'moneda_bs') {
                                                                displayVal = formatearBs(Number(val || 0));
                                                            }
                                                            else if (cKey === 'variacion_sueldo_usd') {
                                                                const num = Number(val || 0);
                                                                const pref = num > 0 ? '+$ ' : num < 0 ? '-$ ' : '$ ';
                                                                displayVal = `${pref}${Math.abs(num).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                                                            }
                                                            else if (cKey === 'variacion_sueldo_pct') {
                                                                const num = Number(val);
                                                                displayVal = `${num > 0 ? '+' : ''}${num.toFixed(1)}%`;
                                                            }
                                                            else {
                                                                displayVal = String(val);
                                                            }
                                                        }
                                                        return (_jsx("td", { style: {
                                                                padding: '.4rem .6rem',
                                                                textAlign: colDef?.alineacion || 'left',
                                                                color: val == null || val === '' ? 'var(--text-muted, #64748b)' : 'inherit',
                                                            }, children: displayVal }, cKey));
                                                    }) }, f.id))) })] })) })] })] }))] }) }));
}
