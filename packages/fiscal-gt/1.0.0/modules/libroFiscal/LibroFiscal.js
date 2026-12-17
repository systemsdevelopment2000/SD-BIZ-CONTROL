import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { mensajeRetencion, datosMensajeDeRetenciones } from './../retenciones/mensajeRetencion.js';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { toast } from './../../shared/ui/Toast.js';
import { notify } from './../../../../../src/services/gtAdapter.js';
import { supabase } from './../../../../../src/services/gtAdapter.js';
import { diaVE, getTasaUsdDeFecha } from './../../../../../src/services/gtAdapter.js';
import { r1Disponible, r2Disponible } from './disponibilidad.js';
import { ParametrosImpuestos } from './ParametrosImpuestos.js';
import { ParametrosValores } from './ParametrosValores.js';
import { configDeFecha, r3Disponible } from './parametros.repository.js';
import { ParametrosMotivos } from './ParametrosMotivos.js';
import { ParametrosSupuestos } from './ParametrosSupuestos.js';
import { motivosVigentes, r6Disponible, supuestoAplicado, supuestosVigentes, } from './motivosSupuestos.repository.js';
import { ParametrosEntes } from './ParametrosEntes.js';
import { ParametrosFirmaSello } from './ParametrosFirmaSello.js';
import { ParametrosPerfiles } from './ParametrosPerfiles.js';
import { ParametrosRegimen } from './ParametrosRegimen.js';
import { configConRegimenEfectivo, usePuedePracticarEmpresa } from './practicaEmpresa.js';
import { completarRif, formatearRif, rifValido } from './../../shared/lib/rif.js';
import { rutaFichaProveedor, textoRifInvalido } from './mensajeRif.js';
import { EMPRESA_RIF } from './../../../../../src/services/gtAdapter.js';
import { previewArchivo } from './../../../../../src/services/gtAdapter.js';
import { conEsperaOperacion } from './../../../../../src/services/gtAdapter.js';
import { razonSocialAgente } from './comprobanteRetencionPdf.js';
import { SupuestosIvaAcordeon } from './SupuestosIvaAcordeon.js';
import { usePermissions } from './../../../../../src/services/gtAdapter.js';
import { badgeEstatusKanban } from './../retenciones/retencionesKanban.js';
import { CONFIG_RETENCION_DEFECTO, ESTADOS_KANBAN_RETENCION_DEFECTO, DIRECCIONES, ESTADOS_RETENCION, SUJETOS, TIPOS_IMPUESTO, calcularIgtf, calcularRetencionIslr, calcularRetencionIva, calcularRetencionLocal, conceptoConAlicuotaEmpresa, configDesdeFicha, enBolivares, fechaTasaBcv, formatoComprobante, formatoSerie, labelDireccion, labelImpuesto, labelSujeto, limiteEntregaComprobante, motivoNoPuedePracticar, periodoDe, quincenaDe, resumenLibro, significadoRetencion, totalesPorMoneda, } from './retencionesCalculo.js';
import { activarConcepto, adjuntarComprobante, anularRetencion, getAlicuotasLocales, getConfigRetencion, guardarConcepto, guardarConfigRetencion, guardarTiposLicencia, listConceptos, listRetenciones, listTiposLicencia, registrarRetencion, sujetoAGt, tipoAGt, tipoDeGt, urlComprobante, PORCENTAJES_IVA, consultarCorrelativoEstimado, } from './retencionesFiscal.repository.js';
import { etiquetaDocumentoRespaldo, faltaEnLaCarga, leerMonto, numeroATexto, validarArchivoFacturaObligatorio, validarDocumentoRespaldo } from './validarCarga.js';
import { avisoEntregaIvaTardia, avisoRetenidoSuperaBase, errorBaseIncluyeIvaDecreto1808, faltaEnBaseImponible, faltaEnDatosFactura, faltaEnFechaEntrega, faltaEnFechaRetencion } from './facturaDocumento.js';
import { montoEscrito, municipioDeLinea } from './lineasRegistro.js';
import { CampoMonto } from './CampoMonto.js';
import { formatoParaImprimir, r8Disponible } from './formatos.repository.js';
import { ParametrosFormatos } from './ParametrosFormatos.js';
import { FacturaEnsambladaModal, extraerRenglonesDeTexto } from './FacturaEnsambladaModal.js';
import { AsignarOrdenModal } from './AsignarOrdenModal.js';
import { faltaEnPctConcepto, faltaEnValoresSinR3, rifEmpresaParaGuardar } from './parametrosEmpresa.js';
import { aplicarFiltros, buscaEn, paginar } from './listas.js';
import { Paginador } from './ListaControles.js';
import './libroFiscal.css';
import './libroFiscalV8.css';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { list as listProveedores } from './../../../../../src/services/gtAdapter.js';
import { useDescartar } from './confirmarDescartar.js';
import { p03Disponible, v2rDisponible, buzonDisponible } from './disponibilidad.js';
import { RegistrarFacturaRetencion } from './RegistrarFacturaRetencion.js';
import { FacturasPorRegistrar } from './FacturasPorRegistrar.js';
import { semillaDeFacturaOrigen } from './documentosOrigen.repository.js';
import { nombrePeriodo, periodoEstaCerrado } from './periodosRetencion.repository.js';
import { CubrirOtrasOrdenes } from './CubrirOtrasOrdenes.js';
import { r7Disponible } from './reglas.repository.js';
import { calcularConReglaVigente, columnasDeRegla } from './reglaRegistro.js';
import { sugerirSujetoPorRif } from './residenciaSujeto.js';
import { esCeroSinMotivo, validarMotivoCero } from './motivoCero.js';
import { vistaCorrelativoCero } from './correlativoVista.js';
import { RANGOS_RAPIDOS, rangoActivo, rangoRapido } from './../../shared/lib/rangosFecha.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { rotuloImpuesto, rotuloSerie, rotuloSujeto } from './rotulos.js';
import { listNoAplica, r10Disponible, retenerDespues } from './facturasResumen.repository.js';
import { BuscadorFactura } from './BuscadorFactura.js';
import { FacturasRegistradas } from './FacturasRegistradas.js';
import { filasNoAplica, lineaRetenerDespues, precargaDeFactura } from './registroSuelto.js';
import { dateTime } from './../../shared/lib/format.js';
import { useRealtime } from './../../../../../src/services/gtAdapter.js';
import { listImpuestos } from './impuestos.repository.js';
import { soloImpuestosActivos, admiteDireccion } from './../retenciones/impuestosVista.js';
function monto(n, moneda) {
    const v = Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return moneda === 'Bs' ? `Bs ${v}` : `$ ${v}`;
}
function fechaCorta(iso) {
    const [y, m, d] = iso.split('-');
    return y && m && d ? `${d}/${m}/${y}` : '—';
}
const nDec = (v) => leerMonto(v) ?? 0;
const hoyIso = hoyVenezuela;
const primeroDelMes = () => `${hoyVenezuela().slice(0, 7)}-01`;
const fueraDelSistema = (r) => r.direccion === 'practicada' && r.docKind === 'manual';
const enBs = (r) => {
    const m = r.montoBs ?? (r.moneda === 'Bs' ? r.montoRetenido : 0);
    return r.tipoDocumento === 'nota_credito' ? -Math.abs(m) : m;
};
const TIPOS_RESPALDO = ['Factura del proveedor', 'Comprobante de retención firmado', 'Nota de entrega', 'Otro documento'];
function rutaDocumento(kind, id) {
    if (!id)
        return null;
    if (kind === 'oc')
        return `/app/pedidos?detalle=${encodeURIComponent(id)}`;
    if (kind === 'compra_directa')
        return `/app/pedidos?detalle=${encodeURIComponent(id)}`;
    if (kind === 'servicio_directo')
        return `/app/pedidos?detalle=${encodeURIComponent(id)}`;
    return null;
}
export function LibroFiscalView({ reportesEnPestana = false, canWrite = true, actor, actorName, vistaInicial = 'factura', empresaId = null, empresaFicha = null, foco = null, colaPendientes, directosExtra, onRegistrarBuzon }) {
    const { can } = usePermissions();
    const canVerPedidos = can('pedidos', 'lectura') || can('compras', 'lectura');
    const [direccion, setDireccion] = useState('practicada');
    const [tipo, setTipo] = useState('');
    const [estado, setEstado] = useState('');
    const [desde, setDesde] = useState(foco?.desde || primeroDelMes());
    const [hasta, setHasta] = useState(hoyIso());
    const [texto, setTexto] = useState(foco?.texto ?? '');
    const [filas, setFilas] = useState([]);
    const [config, setConfig] = useState(CONFIG_RETENCION_DEFECTO);
    const hoyRegimen = useMemo(() => hoyVenezuela().slice(0, 10), []);
    const regimenSyncKey = `${config.esContribuyenteEspecial}|${config.retieneIslr}|${config.retieneMunicipal}|${config.retieneEstadal}`;
    const puedePracticarEmpresa = usePuedePracticarEmpresa(empresaFicha, empresaId, hoyRegimen, regimenSyncKey);
    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState(null);
    const [anular, setAnular] = useState(null);
    const [motivo, setMotivo] = useState('');
    const [registrar, setRegistrar] = useState(null);
    const [conFacturaVarias, setConFacturaVarias] = useState(true);
    useEffect(() => { v2rDisponible().then((v) => setConFacturaVarias(Boolean(v))).catch(() => setConFacturaVarias(false)); }, []);
    const [facturaVarias, setFacturaVarias] = useState(false);
    const [conP03, setConP03] = useState(true);
    useEffect(() => { p03Disponible().then((v) => setConP03(Boolean(v))).catch(() => setConP03(false)); }, []);
    const [expandidos, setExpandidos] = useState(new Set());
    const [conR10, setConR10] = useState(true);
    useEffect(() => { r10Disponible().then((v) => setConR10(Boolean(v))).catch(() => setConR10(false)); }, []);
    const [verFacturas, setVerFacturas] = useState(false);
    const [verFacturasCompras, setVerFacturasCompras] = useState(false);
    const [focoOrigenIds, setFocoOrigenIds] = useState([]);
    const [focoActual, setFocoActual] = useState(foco);
    const [semillaCompra, setSemillaCompra] = useState(undefined);
    const [retenerSobre, setRetenerSobre] = useState(null);
    const [retenerSobreAdjunto, setRetenerSobreAdjunto] = useState(null);
    const [modalArc, setModalArc] = useState(null);
    const [decisionRetener, setDecisionRetener] = useState(false);
    const [asignarOrdenData, setAsignarOrdenData] = useState(null);
    const [facturaEnsambladaData, setFacturaEnsambladaData] = useState(null);
    const [modalWhatsappTexto, setModalWhatsappTexto] = useState(null);
    function abrirWhatsappFactura(f) {
        const retenciones = [...f.retenciones.values()].filter((r) => !r.anulada);
        if (!retenciones.length) {
            toast('No hay retenciones registradas para esta factura', 'info');
            return;
        }
        const primera = retenciones[0];
        const totalRetBs = retenciones.reduce((s, r) => s + (r.montoBs || r.montoRetenido || 0), 0);
        const totalRetMoneda = retenciones.reduce((s, r) => s + (r.montoRetenido || 0), 0);
        const datos = datosMensajeDeRetenciones(retenciones, {
            empresaAgente: config.razonSocial || 'SD-BIZ 1127, C.A.',
            aplicables: retenciones.map((r) => r.tipo),
            pagada: true,
            montoPagado: null,
            monedaPago: primera.moneda,
            esperaReintegro: true,
            montoAReintegrar: totalRetBs,
            montoAReintegrarUsd: primera.moneda === 'USD' ? totalRetMoneda : (primera.tasa && primera.tasa > 0 ? totalRetBs / primera.tasa : null),
        });
        if (primera.contraparteNombre)
            datos.proveedorNombre = primera.contraparteNombre;
        if (primera.contraparteRif)
            datos.proveedorRif = primera.contraparteRif;
        if (f.num && f.num !== '—')
            datos.facturaNumero = f.num;
        if (f.doc)
            datos.ocNumero = f.doc;
        setModalWhatsappTexto({
            titulo: `📲 Mensaje de WhatsApp · Factura ${f.num}`,
            texto: mensajeRetencion(datos),
        });
    }
    function abrirWhatsappRetencion(r) {
        const totalRetBs = r.montoBs || r.montoRetenido || 0;
        const datos = datosMensajeDeRetenciones([r], {
            empresaAgente: config.razonSocial || 'SD-BIZ 1127, C.A.',
            aplicables: [r.tipo],
            pagada: true,
            montoPagado: null,
            monedaPago: r.moneda,
            esperaReintegro: true,
            montoAReintegrar: totalRetBs,
            montoAReintegrarUsd: r.moneda === 'USD' ? r.montoRetenido : (r.tasa && r.tasa > 0 ? totalRetBs / r.tasa : null),
        });
        if (r.contraparteNombre)
            datos.proveedorNombre = r.contraparteNombre;
        if (r.contraparteRif)
            datos.proveedorRif = r.contraparteRif;
        if (r.docCodigo)
            datos.ocNumero = r.docCodigo;
        setModalWhatsappTexto({
            titulo: `📲 Mensaje de WhatsApp · Comprobante N° ${r.numeroComprobante || r.facturaNumero || 'S/N'}`,
            texto: mensajeRetencion(datos),
        });
    }
    useEffect(() => {
        if (!foco)
            return;
        setFocoActual(foco);
        setTexto(foco.texto);
        if (foco.desde)
            setDesde(foco.desde);
        if (foco.origenIds?.length) {
            setFocoOrigenIds(foco.origenIds);
            setVerFacturasCompras(true);
        }
    }, [foco]);
    const proveedoresConIslr = useMemo(() => {
        const mapa = new Map();
        for (const r of filas) {
            if (r.tipo === 'islr' && r.direccion === 'practicada' && !r.anulada && r.contraparteRif) {
                mapa.set(r.contraparteRif, r.contraparteNombre || r.contraparteRif);
            }
        }
        return [...mapa.entries()].map(([rif, nombre]) => ({ rif, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
    }, [filas]);
    const [dispDigital, setDispDigital] = useState({
        tieneLogo: true, tieneFirma: false, tieneSello: true, tieneAlguno: true,
    });
    const [imprimirLogo, setImprimirLogo] = useState(true);
    const [imprimirFirma, setImprimirFirma] = useState(true);
    const [imprimirSello, setImprimirSello] = useState(true);
    useEffect(() => {
        let vivo = true;
        import('./comprobanteRetencionPdf.js').then(({ consultarElementosDigitales }) => {
            consultarElementosDigitales().then((res) => {
                if (vivo)
                    setDispDigital(res);
            }).catch(() => {
                if (vivo)
                    setDispDigital({ tieneLogo: false, tieneFirma: false, tieneSello: false, tieneAlguno: false });
            });
        });
        return () => { vivo = false; };
    }, []);
    const reload = useCallback(async () => {
        const [rs, cfg] = await Promise.all([
            listRetenciones({ desde: desde || undefined, hasta: hasta || undefined, incluirAnuladas: true, empresaId: empresaId ?? undefined }),
            getConfigRetencion().catch(() => CONFIG_RETENCION_DEFECTO),
        ]);
        const cfgEmpresa = empresaFicha ? configDesdeFicha(cfg, empresaFicha) : cfg;
        setFilas(rs);
        setConfig(cfgEmpresa);
        setErrorCarga(null);
        setImprimirLogo(cfgEmpresa.incluirLogo !== false);
        setImprimirFirma(cfgEmpresa.incluirFirma !== false);
        setImprimirSello(cfgEmpresa.incluirSello !== false);
    }, [desde, hasta, empresaId, empresaFicha]);
    useEffect(() => {
        let cancel = false;
        setLoading(true);
        reload()
            .catch((e) => { if (!cancel)
            setErrorCarga(e instanceof Error ? e.message : 'No se pudo leer el libro.'); })
            .finally(() => { if (!cancel)
            setLoading(false); });
        return () => { cancel = true; };
    }, [reload]);
    const [impuestosActivos, setImpuestosActivos] = useState(null);
    const [fichasImpuesto, setFichasImpuesto] = useState(null);
    const cargarImpuestosActivos = useCallback(() => {
        listImpuestos()
            .then((xs) => {
            setFichasImpuesto(new Map(xs.map((i) => [tipoDeGt(i.clave), {
                    admitePracticada: i.admitePracticada, admiteSufrida: i.admiteSufrida, serieFormato: i.serieFormato, numera: i.numera,
                }])));
            const activos = xs.filter((i) => i.activo !== false);
            if (!activos.length) {
                setImpuestosActivos(null);
                return;
            }
            setImpuestosActivos({
                claves: new Set(activos.map((i) => tipoDeGt(i.clave))),
                orden: new Map(activos.map((i) => [tipoDeGt(i.clave), i.orden])),
            });
        })
            .catch(() => { setImpuestosActivos(null); setFichasImpuesto(null); });
    }, []);
    useEffect(() => { cargarImpuestosActivos(); }, [cargarImpuestosActivos]);
    useRealtime(['retencion_impuestos'], () => { cargarImpuestosActivos(); });
    useRealtime(['retenciones', 'parametros', 'retencion_agente_condiciones', 'retencion_empresas_receptoras'], () => { void reload(); });
    const [vista, setVista] = useState(vistaInicial);
    const [filtroOrigen, setFiltroOrigen] = useState('');
    const [orden] = useState('reciente');
    const [pag, setPag] = useState(1);
    const [tam, setTam] = useState(25);
    useEffect(() => { setPag(1); }, [texto, direccion, tipo, estado, filtroOrigen, orden, desde, hasta, vista]);
    const filtros = useMemo(() => [
        { campo: 'direccion', etiqueta: 'Quién retuvo', valor: direccion, opciones: DIRECCIONES.map((d) => [d.key, d.label]), pasa: (r, v) => r.direccion === v },
        { campo: 'tipo', etiqueta: 'Impuesto', valor: tipo, opciones: soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos).map((t) => [t.key, t.corto]), pasa: (r, v) => r.tipo === v },
        {
            campo: 'estado', etiqueta: 'Estado', valor: estado,
            opciones: [...ESTADOS_RETENCION.map((e) => [e.key, e.label]), ['anulada', 'Anuladas']],
            pasa: (r, v) => (v === 'anulada' ? r.anulada : !r.anulada && r.estado === v),
        },
        ...(filtroOrigen ? [{
                campo: 'origen', etiqueta: 'Origen', valor: filtroOrigen,
                opciones: [['con_orden', 'Con OC / CS'], ['fuera_sistema', 'Fuera del sistema']],
                pasa: (r, v) => (v === 'fuera_sistema' ? fueraDelSistema(r) : !fueraDelSistema(r)),
            }] : []),
    ], [direccion, tipo, estado, filtroOrigen, impuestosActivos]);
    const base = useMemo(() => filas.filter((r) => buscaEn(texto, r.contraparteNombre, r.contraparteRif, r.numeroComprobante, r.facturaNumero, r.docCodigo, r.conceptoNombre)), [filas, texto]);
    const visibles = useMemo(() => {
        const fecha = (r) => r.facturaFecha ?? r.createdAt.slice(0, 10);
        const xs = aplicarFiltros(base, filtros);
        const reciente = (a, b) => fecha(b).localeCompare(fecha(a)) || b.createdAt.localeCompare(a.createdAt);
        xs.sort(orden === 'antiguo' ? (a, b) => -reciente(a, b)
            : orden === 'contraparte' ? (a, b) => (a.contraparteNombre ?? '').localeCompare(b.contraparteNombre ?? '') || reciente(a, b)
                : reciente);
        return xs;
    }, [base, filtros, orden]);
    const pagina = useMemo(() => paginar(visibles, pag, tam), [visibles, pag, tam]);
    const resumen = useMemo(() => resumenLibro(visibles.map((r) => ({
        tipo: r.tipo, direccion: r.direccion, estado: r.estado, monto: r.montoRetenido, anulada: r.anulada, tipoDocumento: r.tipoDocumento,
    }))), [visibles]);
    const totales = useMemo(() => totalesPorMoneda(visibles.map((r) => ({
        tipo: r.tipo, direccion: r.direccion, estado: r.estado, monto: r.montoRetenido, anulada: r.anulada, moneda: r.moneda, tipoDocumento: r.tipoDocumento,
    }))), [visibles]);
    const quitarFiltros = () => {
        setDireccion('');
        setTipo('');
        setEstado('');
        setFiltroOrigen('');
        setTexto('');
        setFocoActual(null);
        setFocoOrigenIds([]);
        setVerFacturasCompras(false);
    };
    const sinRetencion = useMemo(() => {
        const m = new Map();
        for (const r of visibles) {
            if (r.anulada || r.montoRetenido !== 0)
                continue;
            const key = `${r.contraparteRif ?? r.contraparteNombre ?? ''}|${r.facturaNumero ?? r.id}`;
            const g = m.get(key) ?? { key, nombre: r.contraparteNombre, rif: r.contraparteRif, num: r.facturaNumero ?? r.docCodigo ?? '—', fecha: r.facturaFecha, filas: [] };
            g.filas.push(r);
            m.set(key, g);
        }
        return [...m.values()];
    }, [visibles]);
    const [noAplica, setNoAplica] = useState([]);
    const [errorNoAplica, setErrorNoAplica] = useState(null);
    useEffect(() => {
        if (!conR10 || vista !== 'sin')
            return;
        let vigente = true;
        listNoAplica({ desde: desde || undefined, hasta: hasta || undefined, empresaId })
            .then((xs) => { if (vigente) {
            setNoAplica(xs);
            setErrorNoAplica(null);
        } })
            .catch((e) => { if (vigente) {
            setNoAplica([]);
            setErrorNoAplica(e instanceof Error ? e.message : 'No se pudieron leer las decisiones de «no aplica».');
        } });
        return () => { vigente = false; };
    }, [conR10, vista, desde, hasta, empresaId]);
    const noAplicaVisibles = useMemo(() => (conR10 ? filasNoAplica(noAplica, { texto, tipo, direccion, estado }) : []), [conR10, noAplica, texto, tipo, direccion, estado]);
    const impuestosTarjeta = useMemo(() => {
        const activos = soloImpuestosActivos(TIPOS_IMPUESTO.filter((t) => t.key !== 'igtf'), impuestosActivos);
        return activos.filter((t) => puedePracticarEmpresa(t.key, config) ||
            visibles.some((r) => r.tipo === t.key && !r.anulada));
    }, [impuestosActivos, puedePracticarEmpresa, config, visibles]);
    const agruparPorProveedor = useCallback((fuente) => {
        const provMap = new Map();
        const provInfo = new Map();
        for (const r of fuente) {
            const pk = r.contraparteRif ?? r.contraparteNombre ?? 'sin-proveedor';
            if (!provMap.has(pk)) {
                provMap.set(pk, new Map());
                provInfo.set(pk, { nombre: r.contraparteNombre, rif: r.contraparteRif });
            }
            const fMap = provMap.get(pk);
            const fk = r.facturaNumero ?? r.docCodigo ?? r.id;
            const totalFila = r.facturaTotal ?? (r.baseImponible + (r.impuesto ?? 0) + (r.exento ?? 0));
            if (!fMap.has(fk))
                fMap.set(fk, {
                    key: fk, num: r.facturaNumero ?? '—',
                    doc: r.docCodigo, docKind: r.docKind, docId: r.docId,
                    documentoId: null, proveedorId: r.contraparteId,
                    fecha: r.facturaFecha ?? r.createdAt.slice(0, 10),
                    moneda: r.moneda, total: totalFila,
                    tipoDocumento: r.tipoDocumento,
                    facturaAfectadaNro: r.facturaAfectadaNro,
                    retenciones: new Map(),
                });
            const fa = fMap.get(fk);
            if (!fa.doc && r.docCodigo) {
                fa.doc = r.docCodigo;
                fa.docKind = r.docKind;
                fa.docId = r.docId;
            }
            if (r.facturaTotal != null)
                fa.total = r.facturaTotal;
            else if (totalFila > fa.total)
                fa.total = totalFila;
            const actual = fa.retenciones.get(r.tipo);
            if (!actual || (actual.anulada && !r.anulada)) {
                fa.retenciones.set(r.tipo, r);
            }
            if (!fa.documentoId && r.documentoId)
                fa.documentoId = r.documentoId;
            if (!fa.tipoDocumento && r.tipoDocumento)
                fa.tipoDocumento = r.tipoDocumento;
            if (!fa.facturaAfectadaNro && r.facturaAfectadaNro)
                fa.facturaAfectadaNro = r.facturaAfectadaNro;
        }
        const result = [];
        for (const [pk, fMap] of provMap) {
            const info = provInfo.get(pk);
            const facturas = [...fMap.values()];
            let pendientes = 0, registradas = 0;
            for (const f of facturas) {
                for (const t of impuestosTarjeta) {
                    const r = f.retenciones.get(t.key);
                    if (r && !r.anulada) {
                        if (r.estado === 'registrada' || r.estado === 'declarada')
                            registradas++;
                        else
                            pendientes++;
                    }
                }
            }
            result.push({ ...info, facturas, pendientes, registradas });
        }
        return result;
    }, [impuestosTarjeta]);
    const proveedores = useMemo(() => agruparPorProveedor(visibles), [agruparPorProveedor, visibles]);
    const proveedoresPagina = useMemo(() => agruparPorProveedor(pagina.filas), [agruparPorProveedor, pagina.filas]);
    const conteosPorImpuesto = useMemo(() => {
        const m = {};
        for (const t of impuestosTarjeta)
            m[t.key] = { pendientes: 0, registradas: 0, declaradas: 0, anuladas: 0 };
        for (const r of visibles) {
            if (r.tipo === 'igtf')
                continue;
            const c = m[r.tipo];
            if (!c)
                continue;
            if (r.anulada)
                c.anuladas++;
            else if (r.estado === 'declarada')
                c.declaradas++;
            else if (r.estado === 'registrada')
                c.registradas++;
            else
                c.pendientes++;
        }
        return m;
    }, [visibles, impuestosTarjeta]);
    async function verComprobante(r) {
        await conEsperaOperacion('Preparando comprobante… Espera un momento.', async () => {
            try {
                const { verComprobanteRetencionPdf } = await import('./comprobanteRetencionPdf.js');
                const formato = await formatoParaImprimir(tipoAGt(r.tipo), diaVE(r.fecha || r.facturaFecha || r.createdAt) || null, hoyIso());
                await verComprobanteRetencionPdf(r, config, formato, {
                    incluirLogo: imprimirLogo,
                    incluirFirma: imprimirFirma,
                    incluirSello: imprimirSello,
                });
            }
            catch (e) {
                toast(e instanceof Error ? e.message : 'No se pudo generar el comprobante', 'error');
            }
        });
    }
    async function verComprobantesFactura(f) {
        const retenciones = [...f.retenciones.values()].filter((r) => !r.anulada && r.numeroComprobante);
        if (!retenciones.length) {
            toast('No hay comprobantes emitidos para esta factura', 'error');
            return;
        }
        await conEsperaOperacion('Preparando comprobante… Espera un momento.', async () => {
            try {
                const { verTodosComprobantesFacturaPdf } = await import('./comprobanteRetencionPdf.js');
                await verTodosComprobantesFacturaPdf(f.num, retenciones, config, {
                    incluirLogo: imprimirLogo,
                    incluirFirma: imprimirFirma,
                    incluirSello: imprimirSello,
                });
            }
            catch (e) {
                toast(e instanceof Error ? e.message : 'No se pudieron generar los comprobantes', 'error');
            }
        });
    }
    async function verAdjuntoRespaldo(r) {
        if (!r.comprobantePath)
            return;
        try {
            const url = await urlComprobante(r.comprobantePath);
            previewArchivo(url, r.comprobanteNombre || 'Factura adjunta');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir el documento de respaldo adjunto', 'error');
        }
    }
    const [subiendoSoporteRetId, setSubiendoSoporteRetId] = useState(null);
    const fileInputSoporteRef = useRef(null);
    const retencionParaSubirRef = useRef(null);
    function pedirSubirSoporte(r, factura) {
        retencionParaSubirRef.current = { ret: r, factura };
        if (fileInputSoporteRef.current) {
            fileInputSoporteRef.current.value = '';
            fileInputSoporteRef.current.click();
        }
    }
    async function handleArchivoSoporteSeleccionado(e) {
        const file = e.target.files?.[0];
        const target = retencionParaSubirRef.current;
        if (!file || !target)
            return;
        const { ret, factura } = target;
        try {
            setSubiendoSoporteRetId(ret.id);
            toast('Subiendo soporte digital...', 'info');
            await adjuntarComprobante(ret.id, file, 'Factura');
            if (factura && factura.retenciones) {
                for (const rv of factura.retenciones.values()) {
                    if (rv.id !== ret.id && !rv.comprobantePath && !rv.anulada) {
                        await adjuntarComprobante(rv.id, file, 'Factura').catch(() => { });
                    }
                }
            }
            toast('Documento de respaldo adjuntado exitosamente', 'success');
            await reload().catch(() => { });
        }
        catch (err) {
            toast(err instanceof Error ? err.message : 'No se pudo adjuntar el soporte digital', 'error');
        }
        finally {
            setSubiendoSoporteRetId(null);
            retencionParaSubirRef.current = null;
        }
    }
    async function verLibroPdf() {
        try {
            const { verLibroFiscalPdf } = await import('./libroFiscalPdf.js');
            await verLibroFiscalPdf(visibles, config, { desde, hasta, direccion: direccion || null, resumen, totales });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar el libro', 'error');
        }
    }
    const relacionables = visibles.filter((r) => r.direccion === 'practicada' && !r.anulada && r.montoRetenido > 0);
    const declarablesSeniat = useMemo(() => filas.filter((r) => r.direccion === 'practicada' && !r.anulada && r.montoRetenido > 0), [filas]);
    async function verRelacion() {
        if (!tipo) {
            toast('Seleccionar un impuesto para generar la relación.', 'error');
            return;
        }
        if (!relacionables.length) {
            toast('No hay retenciones practicadas en el rango para la relación.', 'error');
            return;
        }
        try {
            const { verRelacionPdf } = await import('./relacionesPdf.js');
            await verRelacionPdf(relacionables, config, { desde, hasta, tipo });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar la relación', 'error');
        }
    }
    async function exportarSeniatIva() {
        const ivaRows = declarablesSeniat.filter((r) => r.tipo === 'iva');
        if (!ivaRows.length) {
            toast('No hay retenciones de IVA practicadas.', 'error');
            return;
        }
        const periodosIva = [...new Set(ivaRows.map((r) => (r.periodo || '').replace(/\D/g, '').slice(0, 6)).filter(Boolean))];
        if (periodosIva.length > 1) {
            toast(`El rango seleccionado abarca varios períodos (${periodosIva.join(', ')}). Filtra un solo mes para declarar al SENIAT.`, 'error');
            return;
        }
        try {
            const { armarTxtIva } = await import('./../retenciones/txtSeniatIva.js');
            const periodoRef = periodosIva[0] || (hasta || hoyVenezuela()).replace(/\D/g, '').slice(0, 6);
            const res = armarTxtIva({
                rifAgente: config.rif || EMPRESA_RIF,
                razonSocial: razonSocialAgente(config),
                periodo: periodoRef,
                campo2: 'operaciones',
                filas: ivaRows,
            });
            if (res.faltan.length) {
                toast(`Faltan datos fiscales: ${res.faltan[0]}`, 'error');
                return;
            }
            const blob = new Blob([res.contenido], { type: 'text/plain;charset=us-ascii' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = res.nombre;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast(`Archivo TXT generado: ${res.nombre}`, 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al exportar TXT', 'error');
        }
    }
    async function exportarSeniatIslr() {
        const islrRows = declarablesSeniat.filter((r) => r.tipo === 'islr');
        if (!islrRows.length) {
            toast('No hay retenciones de ISLR practicadas.', 'error');
            return;
        }
        const periodosIslr = [...new Set(islrRows.map((r) => (r.periodo || '').replace(/\D/g, '').slice(0, 6)).filter(Boolean))];
        if (periodosIslr.length > 1) {
            toast(`El rango seleccionado abarca varios períodos (${periodosIslr.join(', ')}). Filtra un solo mes para declarar al SENIAT.`, 'error');
            return;
        }
        try {
            const { armarXmlIslr, bytesIso88591 } = await import('./../retenciones/xmlSeniatIslr.js');
            const periodoRef = periodosIslr[0] || (hasta || hoyVenezuela()).replace(/\D/g, '').slice(0, 6);
            const res = armarXmlIslr({
                rifAgente: config.rif || EMPRESA_RIF,
                razonSocial: razonSocialAgente(config),
                periodo: periodoRef,
                filas: islrRows,
            });
            if (res.faltan.length) {
                toast(`Faltan datos fiscales: ${res.faltan[0]}`, 'error');
                return;
            }
            const blob = new Blob([bytesIso88591(res.contenido)], { type: 'application/xml;charset=iso-8859-1' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = res.nombre;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast(`Archivo XML generado: ${res.nombre}`, 'success');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al exportar XML', 'error');
        }
    }
    const estadoCasilla = (r) => r.anulada ? 'anulada' : r.estado === 'declarada' ? 'declarada' : r.estado === 'registrada' ? 'ok' : 'falta';
    const signoEstado = { ok: '✓', declarada: '◉', falta: '⏳', anulada: '⊘', nc: '—', pd: '?' };
    const textoEstado = { ok: 'Registrada', declarada: 'Declarada', falta: 'Pendiente', anulada: 'Anulada', nc: 'No aplica', pd: 'Por definir' };
    return (_jsxs("div", { children: [_jsxs("section", { className: "lfv8-buscar", role: "search", children: [_jsx("label", { htmlFor: "lfv8-q", children: "B\u00FAsqueda: factura, proveedor, RIF, OC o comprobante" }), _jsx("span", { className: "lfv8-lupa", "aria-hidden": "true", children: "\u2315" }), _jsx("input", { id: "lfv8-q", type: "text", value: texto, onChange: (e) => setTexto(e.target.value), placeholder: "Ej.: 000123, Alfa, J-00000002, OC-0045, 202609\u2026", autoComplete: "off" })] }), _jsx("section", { className: "lfv8-totales", style: { '--n': impuestosTarjeta.length }, "aria-label": "Totales por impuesto", children: impuestosTarjeta.map((t) => {
                    const c = conteosPorImpuesto[t.key] ?? { pendientes: 0, registradas: 0, declaradas: 0, anuladas: 0 };
                    const montoImp = visibles.filter((r) => r.tipo === t.key && !r.anulada).reduce((a, r) => a + enBs(r), 0);
                    return (_jsxs("div", { className: "lfv8-total-imp", children: [_jsxs("h2", { children: [t.corto, " ", _jsxs("span", { children: ["Retenido: ", monto(montoImp, 'Bs')] })] }), _jsxs("div", { className: "lfv8-botones", children: [_jsxs("button", { type: "button", className: `lfv8-cuenta falta${tipo === t.key && estado === 'registrada' ? '' : ''}`, "aria-pressed": tipo === t.key && estado === '', disabled: !c.pendientes, onClick: () => { setTipo(tipo === t.key && estado === '' ? '' : t.key); setEstado(''); }, children: [_jsx("strong", { children: c.pendientes }), " ", c.pendientes === 1 ? 'pendiente' : 'pendientes'] }), _jsxs("button", { type: "button", className: "lfv8-cuenta", "aria-pressed": tipo === t.key && estado === 'registrada', disabled: !c.registradas, onClick: () => { setTipo(t.key); setEstado(estado === 'registrada' && tipo === t.key ? '' : 'registrada'); }, children: [_jsx("strong", { children: c.registradas }), " ", c.registradas === 1 ? 'registrada' : 'registradas'] }), _jsxs("button", { type: "button", className: "lfv8-cuenta", "aria-pressed": tipo === t.key && estado === 'declarada', disabled: !c.declaradas, onClick: () => { setTipo(t.key); setEstado(estado === 'declarada' && tipo === t.key ? '' : 'declarada'); }, children: [_jsx("strong", { children: c.declaradas }), " ", c.declaradas === 1 ? 'declarada' : 'declaradas'] })] })] }, t.key));
                }) }), _jsx("p", { className: "lfv8-nota", children: "El IGTF no se incluye en las tarjetas: es una percepci\u00F3n por pago en divisas, no una retenci\u00F3n por factura." }), _jsx("div", { className: "lfv8-filtros", children: _jsxs("div", { className: "lfv8-filtros-cuerpo", children: [_jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Fecha" }), _jsx("div", { className: "lfv8-chips", role: "group", "aria-label": "Fecha", children: RANGOS_RAPIDOS.map((r) => (_jsx("button", { type: "button", className: "lfv8-chip", "aria-pressed": rangoActivo(desde, hasta) === r.valor, onClick: () => { const x = rangoRapido(r.valor); setDesde(x.desde); setHasta(x.hasta); }, children: r.label }, r.valor))) }), _jsxs("div", { className: "lfv8-rango", children: [_jsx("input", { className: "lfv8-fecha", type: "date", value: desde, onChange: (e) => setDesde(e.target.value), "aria-label": "Desde" }), _jsx("span", { className: "muted", children: "a" }), _jsx("input", { className: "lfv8-fecha", type: "date", value: hasta, onChange: (e) => setHasta(e.target.value), "aria-label": "Hasta" })] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Impuesto" }), _jsxs("div", { className: "lfv8-chips", role: "group", "aria-label": "Impuesto", children: [_jsx("button", { type: "button", className: "lfv8-chip", "aria-pressed": tipo === '', onClick: () => setTipo(''), children: "Todos" }), soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos).map((t) => (_jsx("button", { type: "button", className: "lfv8-chip", "aria-pressed": tipo === t.key, onClick: () => setTipo(tipo === t.key ? '' : t.key), children: t.corto }, t.key)))] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Direcci\u00F3n" }), _jsx("div", { className: "lfv8-chips", role: "group", "aria-label": "Direcci\u00F3n", children: [['', 'Todas'], ...DIRECCIONES.map((d) => [d.key, d.label])].map(([v, t]) => (_jsx("button", { type: "button", className: "lfv8-chip", "aria-pressed": direccion === v, onClick: () => setDireccion(v), children: t }, v))) })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Estado" }), _jsxs("select", { className: "lfv8-select", value: estado, onChange: (e) => setEstado(e.target.value), children: [_jsx("option", { value: "", children: "Todos" }), ESTADOS_RETENCION.map((e) => _jsx("option", { value: e.key, children: e.label }, e.key)), _jsx("option", { value: "anulada", children: "Anuladas" })] })] }), _jsxs("div", { className: "lfv8-campo", children: [_jsx("span", { children: "Origen" }), _jsxs("select", { className: "lfv8-select", value: filtroOrigen, onChange: (e) => setFiltroOrigen(e.target.value), children: [_jsx("option", { value: "", children: "Todos" }), _jsx("option", { value: "con_orden", children: "Con OC o CS" }), _jsx("option", { value: "fuera_sistema", children: "Fuera del sistema" })] })] })] }) }), _jsxs("div", { className: "lfv8-barra-vista", children: [_jsxs("div", { className: "lfv8-view-switch", role: "group", "aria-label": "Agrupar por", children: [_jsx("button", { type: "button", "aria-pressed": vista === 'lista', onClick: () => setVista('lista'), children: "Una fila por retenci\u00F3n" }), _jsx("button", { type: "button", "aria-pressed": vista === 'factura', onClick: () => setVista('factura'), children: "Por factura" }), _jsx("button", { type: "button", "aria-pressed": vista === 'impuesto', onClick: () => setVista('impuesto'), children: "Por impuesto" }), _jsx("button", { type: "button", "aria-pressed": vista === 'sin', onClick: () => setVista('sin'), children: "Sin retenci\u00F3n" })] }), _jsxs("div", { className: "lfv8-activos", "aria-live": "polite", children: [tipo && (_jsxs("span", { className: "lfv8-activo", children: ["Impuesto: ", TIPOS_IMPUESTO.find((t) => t.key === tipo)?.corto ?? rotuloImpuesto(tipo), _jsx("button", { type: "button", onClick: () => setTipo(''), "aria-label": "Quitar filtro de impuesto", children: "\u2715" })] })), direccion && (_jsxs("span", { className: "lfv8-activo", children: [DIRECCIONES.find((d) => d.key === direccion)?.label ?? direccion, _jsx("button", { type: "button", onClick: () => setDireccion(''), "aria-label": "Quitar filtro de direcci\u00F3n", children: "\u2715" })] })), estado && (_jsxs("span", { className: "lfv8-activo", children: [estado === 'anulada' ? 'Anuladas' : ESTADOS_RETENCION.find((e) => e.key === estado)?.label ?? estado, _jsx("button", { type: "button", onClick: () => setEstado(''), "aria-label": "Quitar filtro de estado", children: "\u2715" })] })), filtroOrigen && (_jsxs("span", { className: "lfv8-activo", children: ["Origen: ", filtroOrigen === 'fuera_sistema' ? 'Fuera del sistema' : 'Con OC o CS', _jsx("button", { type: "button", onClick: () => setFiltroOrigen(''), "aria-label": "Quitar filtro de origen", children: "\u2715" })] }))] })] }), _jsxs("div", { className: "lfv8-acciones-libro", children: [dispDigital.tieneAlguno && (_jsxs("div", { style: { display: 'inline-flex', alignItems: 'center', gap: '.45rem', padding: '.2rem .5rem', background: 'var(--surface-sunken)', borderRadius: '6px', border: '1px solid var(--border)' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.76rem', fontWeight: 600 }, children: "Imprimir:" }), dispDigital.tieneLogo && (_jsxs("label", { className: "lfv8-check-firma", title: "Incluir logo de la empresa", children: [_jsx("input", { type: "checkbox", checked: imprimirLogo, onChange: (e) => setImprimirLogo(e.target.checked) }), _jsx("span", { children: "Logo" })] })), dispDigital.tieneFirma && (_jsxs("label", { className: "lfv8-check-firma", title: "Incluir firma digital cargada en Par\u00E1metros", children: [_jsx("input", { type: "checkbox", checked: imprimirFirma, onChange: (e) => setImprimirFirma(e.target.checked) }), _jsx("span", { children: "Firma" })] })), dispDigital.tieneSello && (_jsxs("label", { className: "lfv8-check-firma", title: "Incluir sello digital cargado en Par\u00E1metros", children: [_jsx("input", { type: "checkbox", checked: imprimirSello, onChange: (e) => setImprimirSello(e.target.checked) }), _jsx("span", { children: "Sello" })] }))] })), !reportesEnPestana && _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => void verLibroPdf(), disabled: !visibles.length, title: !visibles.length ? 'Sin filas para exportar con estos filtros' : 'Descargar el libro en PDF', children: "\u2193 PDF del libro" }), _jsx("button", { className: "btn btn-ghost", onClick: () => void verRelacion(), disabled: !tipo || !relacionables.length, title: !tipo ? 'Seleccionar un impuesto para generar la relación' : 'Relación por proveedor para el SENIAT', children: "\u2193 Relaci\u00F3n" }), tipo === 'iva' && (_jsx("button", { className: "btn btn-ghost", onClick: () => void exportarSeniatIva(), disabled: !relacionables.length, title: !relacionables.length ? 'Sin filas para exportar con estos filtros' : 'Exportar archivo TXT para declaración informativa de retenciones de IVA ante el SENIAT', children: "\u2193 TXT SENIAT" })), tipo === 'islr' && (_jsx("button", { className: "btn btn-ghost", onClick: () => void exportarSeniatIslr(), disabled: !relacionables.length, title: !relacionables.length ? 'Sin filas para exportar con estos filtros' : 'Exportar archivo XML para declaración informativa de retenciones de ISLR ante el SENIAT', children: "\u2193 XML SENIAT" })), tipo === 'islr' && (_jsx("button", { className: "btn btn-ghost", onClick: () => setModalArc({ anio: new Date().getFullYear(), proveedorRif: '' }), disabled: !filas.length, title: "Generar Comprobante Anual de Retenciones de ISLR (Forma ARC - Art. 24 Decreto 1.808)", children: "\u2193 Comprobante ARC" }))] }), conP03 && canWrite && (_jsx("button", { className: "btn btn-ghost", onClick: () => setVerFacturasCompras(true), title: "Facturas y archivos de compras pendientes de registrar en Retenciones", children: "\uD83E\uDDFE Facturas de Compras pendientes" })), conR10 && _jsx("button", { className: "btn btn-ghost", onClick: () => setVerFacturas(true), children: "Facturas registradas" }), canWrite && (_jsx("button", { className: "btn btn-primary", onClick: () => setDecisionRetener(true), title: "Practicar retenci\u00F3n sobre una factura de compra o registrar comprobante", children: "+ Retener factura" }))] }), focoActual?.buzonId && (() => {
                const pendiente = colaPendientes?.find((i) => i.rawBuzon?.id === focoActual.buzonId);
                if (!pendiente?.rawBuzon)
                    return null;
                return _jsxs("div", { className: "aviso info", style: { marginBottom: '.75rem' }, children: [_jsxs("strong", { children: ["Factura ", pendiente.codigo, " \u00B7 ", pendiente.proveedorNombre] }), _jsxs("p", { children: ["Recibida por Buz\u00F3n M\u00F3vil. Pendiente de retener: ", pendiente.impuestosPendientes.map((k) => labelImpuesto(k)).join(', '), "."] }), canWrite && onRegistrarBuzon && _jsx("button", { className: "btn btn-primary", onClick: () => void onRegistrarBuzon(pendiente.rawBuzon), children: "Cargar en Retenciones" })] });
            })(), loading && _jsx(EmptyState, { icon: "\u25D4", message: "Cargando el libro\u2026" }), !loading && errorCarga && _jsx(EmptyState, { icon: "\u26A0", message: `No se pudo leer el libro: ${errorCarga}` }), !loading && !errorCarga && !visibles.length && vista !== 'sin' && (_jsxs("div", { className: "lfv8-vacio", children: [_jsx("p", { children: focoActual
                            ? `No hay retenciones registradas para ${focoActual.titulo || focoActual.texto}. ${focoActual.origenIds?.length ? 'Se abrió el listado de facturas pendientes para registrarla.' : 'Regístrala con «+ Registrar factura con retenciones».'}`
                            : (filas.length ? 'Ninguna retención coincide con la búsqueda o los filtros.' : 'Sin retenciones en ese rango de fechas.') }), _jsx("button", { className: "btn", onClick: quitarFiltros, children: "Quitar filtros" })] })), !loading && !errorCarga && visibles.length > 0 && vista === 'factura' && (_jsxs(_Fragment, { children: [_jsxs("p", { className: "lfv8-contador", children: [visibles.length, " retenci\u00F3n(es) en ", proveedores.length, " proveedor(es)."] }), proveedoresPagina.map((prov) => {
                        const pk = prov.rif ?? prov.nombre ?? 'sin';
                        const MAX_VISIBLE = 5;
                        const abierto = expandidos.has(pk) || prov.facturas.length <= MAX_VISIBLE;
                        const facturasVis = abierto ? prov.facturas : prov.facturas.slice(0, MAX_VISIBLE);
                        return (_jsxs("section", { className: "lfv8-proveedor", children: [_jsxs("header", { children: [_jsxs("h3", { children: [prov.nombre ?? 'Sin proveedor', _jsx("span", { className: "lfv8-rif", children: prov.rif ?? '' })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: [prov.rif && prov.facturas.some((f) => f.retenciones.has('islr')) && (_jsx("button", { className: "btn btn-ghost", style: { fontSize: '0.72rem', padding: '2px 8px', height: 'auto', lineHeight: '1.2' }, onClick: () => setModalArc({ anio: Number(desde.slice(0, 4)) || new Date().getFullYear(), proveedorRif: prov.rif }), title: "Generar Comprobante ARC Anual de ISLR para este proveedor (Art. 24 Decreto 1.808)", children: "ARC ISLR" })), _jsxs("span", { className: "lfv8-resumen", children: [prov.facturas.length, " factura(s)", prov.pendientes > 0 && _jsxs(_Fragment, { children: [" \u00B7 ", _jsxs("b", { children: [prov.pendientes, " pendiente(s)"] })] }), !prov.pendientes && ' · sin pendientes', (() => {
                                                            const totProv = prov.facturas.reduce((acc, f) => acc + [...f.retenciones.values()].reduce((a, r) => a + (!r.anulada ? enBs(r) : 0), 0), 0);
                                                            return totProv !== 0 ? _jsxs(_Fragment, { children: [" \u00B7 ", _jsxs("strong", { style: { color: 'var(--text)' }, children: ["Total retenido: ", monto(totProv, 'Bs')] })] }) : null;
                                                        })()] })] })] }), facturasVis.map((f) => {
                                    const casillasValidas = impuestosTarjeta.filter((t) => f.retenciones.has(t.key) || puedePracticarEmpresa(t.key, config));
                                    const nCasillas = casillasValidas.length || 1;
                                    const totalRet = [...f.retenciones.values()].reduce((a, r) => a + (!r.anulada ? enBs(r) : 0), 0);
                                    return (_jsxs(Fragment, { children: [_jsxs("article", { className: "lfv8-factura", "aria-label": `Factura ${f.num}`, children: [_jsxs("div", { children: [_jsxs("div", { className: "lfv8-num", children: [f.tipoDocumento === 'nota_credito'
                                                                        ? `Nota de crédito ${f.num}`
                                                                        : f.tipoDocumento === 'nota_debito'
                                                                            ? `Nota de débito ${f.num}`
                                                                            : `Factura ${f.num}`, f.facturaAfectadaNro && (_jsxs("span", { className: "lfv8-afectada", style: { fontSize: '0.78rem', marginLeft: '6px', fontWeight: 'normal', color: 'var(--muted, #666)' }, children: ["(Afecta Fact. ", f.facturaAfectadaNro, ")"] }))] }), _jsxs("div", { className: "lfv8-meta", style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }, children: [_jsx("span", { children: f.fecha ? fechaCorta(f.fecha) : '—' }), f.doc ? (_jsxs(_Fragment, { children: [_jsx("span", { children: "\u00B7" }), (() => {
                                                                                const ruta = canVerPedidos ? rutaDocumento(f.docKind, f.docId) : null;
                                                                                return ruta
                                                                                    ? _jsx("a", { href: `#${ruta}`, className: "lfv8-doc", children: f.doc })
                                                                                    : _jsx("span", { className: "lfv8-doc", children: f.doc });
                                                                            })()] })) : (_jsx("span", { style: {
                                                                            fontSize: '0.72rem',
                                                                            padding: '1px 6px',
                                                                            borderRadius: '4px',
                                                                            background: 'rgba(148, 163, 184, 0.12)',
                                                                            color: '#94a3b8',
                                                                            border: '1px solid rgba(148, 163, 184, 0.25)',
                                                                            fontWeight: 600,
                                                                        }, title: "Retenci\u00F3n registrada fuera del flujo de Compras (ej. Buz\u00F3n M\u00F3vil, recepci\u00F3n externa o gasto directo)", children: "Fuera de Compras" })), _jsxs("span", { children: ["\u00B7 ", monto(f.total, f.moneda)] }), canWrite && (!f.doc || !f.docId || f.docKind === 'manual') && (_jsx("button", { type: "button", className: "btn btn-xs btn-outline", style: { marginLeft: '4px', fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', height: 'auto', minHeight: 'unset' }, title: "Asociar retenci\u00F3n a una Orden (OC, CS o compra) existente", onClick: () => {
                                                                            const rPrimera = [...f.retenciones.values()][0];
                                                                            setAsignarOrdenData({
                                                                                retencionId: rPrimera?.id ?? '',
                                                                                documentoId: f.documentoId,
                                                                                comprobanteNro: rPrimera?.numeroComprobante,
                                                                                facturaNro: f.num,
                                                                                proveedorNombre: prov.nombre,
                                                                                proveedorRif: prov.rif,
                                                                                proveedorId: f.proveedorId,
                                                                                montoRetenido: totalRet,
                                                                                moneda: f.moneda,
                                                                                onAsignada: async () => {
                                                                                    setAsignarOrdenData(null);
                                                                                    await reload();
                                                                                },
                                                                                onClose: () => setAsignarOrdenData(null),
                                                                            });
                                                                        }, children: "\uD83D\uDD17 Asociar a Orden" })), (() => {
                                                                        const rConDesglose = [...f.retenciones.values()].find((rv) => rv.observacion?.includes('Desglose de Renglones'));
                                                                        const tieneLocalStorage = typeof window !== 'undefined' && Boolean(localStorage.getItem('factura_renglones:' + f.num));
                                                                        if (rConDesglose || tieneLocalStorage) {
                                                                            return (_jsx("button", { type: "button", className: "btn btn-xs", style: {
                                                                                    marginLeft: '4px',
                                                                                    fontSize: '0.72rem',
                                                                                    padding: '1px 7px',
                                                                                    borderRadius: '4px',
                                                                                    border: '1px solid #8b5cf6',
                                                                                    color: '#c4b5fd',
                                                                                    background: 'rgba(139, 92, 246, 0.15)',
                                                                                    height: 'auto',
                                                                                    minHeight: 'unset',
                                                                                }, title: "Ver factura ensamblada y comparar contra soporte f\u00EDsico original", onClick: async () => {
                                                                                    const rItem = rConDesglose || [...f.retenciones.values()][0];
                                                                                    let renglones = rConDesglose ? extraerRenglonesDeTexto(rConDesglose.observacion) : [];
                                                                                    if (!renglones.length && tieneLocalStorage) {
                                                                                        try {
                                                                                            renglones = JSON.parse(localStorage.getItem('factura_renglones:' + f.num) || '[]');
                                                                                        }
                                                                                        catch { }
                                                                                    }
                                                                                    const retConArchivo = [...f.retenciones.values()].find((rv) => !!rv.comprobantePath);
                                                                                    setFacturaEnsambladaData({
                                                                                        facturaNro: f.num,
                                                                                        facturaControl: rItem?.facturaControl,
                                                                                        facturaFecha: f.fecha,
                                                                                        proveedorNombre: prov.nombre,
                                                                                        proveedorRif: prov.rif,
                                                                                        moneda: f.moneda,
                                                                                        renglones,
                                                                                        archivoUrl: retConArchivo?.comprobantePath ? await urlComprobante(retConArchivo.comprobantePath) : undefined,
                                                                                        archivoNombre: retConArchivo?.comprobanteNombre ?? undefined,
                                                                                        onClose: () => setFacturaEnsambladaData(null),
                                                                                    });
                                                                                }, children: "\uD83D\uDC41\uFE0F Ver Ensamblada" }));
                                                                        }
                                                                        return null;
                                                                    })()] })] }), _jsx("div", { className: "lfv8-tira", style: { '--n': nCasillas }, role: "group", "aria-label": `Retenciones de la factura ${f.num}`, children: casillasValidas.map((t) => {
                                                            const r = f.retenciones.get(t.key);
                                                            const aplica = puedePracticarEmpresa(t.key, config);
                                                            if (!r) {
                                                                if (!aplica) {
                                                                    return null;
                                                                }
                                                                return (_jsxs("div", { className: "lfv8-casilla nc", style: { borderStyle: 'dashed', opacity: 0.85 }, children: [_jsx("span", { className: "lfv8-imp", children: t.corto }), _jsx("span", { className: "lfv8-est", style: { color: 'var(--text-muted)', fontWeight: 500 }, children: "\u2014 No retenido" }), canWrite && (_jsx("span", { className: "lfv8-acciones", style: { marginTop: '4px' }, children: _jsxs("button", { type: "button", className: "lfv8-mini", onClick: () => {
                                                                                    const rExistente = [...f.retenciones.values()][0];
                                                                                    const retencionConArchivo = [...f.retenciones.values()].find((rv) => !!rv.comprobantePath);
                                                                                    const retenerAdjunto = retencionConArchivo?.comprobantePath ? {
                                                                                        nombre: retencionConArchivo.comprobanteNombre || `Factura ${f.num}`,
                                                                                        bucket: 'comprobantes',
                                                                                        path: retencionConArchivo.comprobantePath,
                                                                                    } : null;
                                                                                    if (conFacturaVarias && f.documentoId) {
                                                                                        const retenidoMap = {};
                                                                                        for (const [k, rv] of f.retenciones.entries()) {
                                                                                            if (!rv.anulada) {
                                                                                                retenidoMap[tipoAGt(k)] = { lineas: 1, monto: rv.montoRetenido, montoBs: rv.montoBs, estados: [rv.estado] };
                                                                                            }
                                                                                        }
                                                                                        const pendientesGt = impuestosTarjeta
                                                                                            .map((x) => x.key)
                                                                                            .filter((k) => puedePracticarEmpresa(k, config) && (!f.retenciones.get(k) || f.retenciones.get(k).anulada))
                                                                                            .map((k) => tipoAGt(k));
                                                                                        setRetenerSobre({
                                                                                            documentoId: f.documentoId,
                                                                                            direccion: 'practicada',
                                                                                            tipoDocumento: f.tipoDocumento ?? 'factura',
                                                                                            facturaAfectadaNro: f.facturaAfectadaNro ?? null,
                                                                                            facturaNro: f.num !== '—' ? f.num : null,
                                                                                            facturaControl: rExistente?.facturaControl ?? null,
                                                                                            facturaFecha: f.fecha ?? null,
                                                                                            facturaTotal: f.total,
                                                                                            exento: rExistente?.exento ?? null,
                                                                                            ivaMonto: rExistente?.impuesto ?? null,
                                                                                            moneda: f.moneda,
                                                                                            tasa: rExistente?.tasa ?? null,
                                                                                            proveedorId: f.proveedorId ?? rExistente?.contraparteId ?? null,
                                                                                            rif: prov.rif ?? rExistente?.contraparteRif ?? null,
                                                                                            razonSocial: prov.nombre ?? rExistente?.contraparteNombre ?? null,
                                                                                            docKind: f.docKind,
                                                                                            docId: f.docId,
                                                                                            createdAt: rExistente?.createdAt ?? '',
                                                                                            retenido: retenidoMap,
                                                                                            decisiones: {},
                                                                                            pendientes: [tipoAGt(t.key), ...pendientesGt.filter((x) => x !== tipoAGt(t.key))],
                                                                                            retenible: true,
                                                                                        });
                                                                                        setRetenerSobreAdjunto(retenerAdjunto);
                                                                                        setFacturaVarias(true);
                                                                                        return;
                                                                                    }
                                                                                    setRegistrar({
                                                                                        direccion: 'practicada',
                                                                                        tipoInicial: t.key,
                                                                                        contraparteId: f.proveedorId ?? rExistente?.contraparteId,
                                                                                        contraparteNombre: prov.nombre ?? rExistente?.contraparteNombre,
                                                                                        contraparteRif: prov.rif ?? rExistente?.contraparteRif,
                                                                                        total: f.total,
                                                                                        baseImponible: rExistente?.baseImponible ?? f.total,
                                                                                        moneda: f.moneda,
                                                                                        docId: f.docId,
                                                                                        docKind: f.docKind,
                                                                                        codigo: f.doc,
                                                                                        facturaNumero: f.num !== '—' ? f.num : null,
                                                                                        facturaControl: rExistente?.facturaControl ?? null,
                                                                                        facturaFecha: f.fecha ?? null,
                                                                                    });
                                                                                }, title: `Practicar retención de ${t.corto} para la Factura ${f.num}`, children: ["+ Retener ", t.corto] }) }))] }, t.key));
                                                            }
                                                            const est = estadoCasilla(r);
                                                            return (_jsxs("div", { className: `lfv8-casilla ${est}`, children: [_jsx("span", { className: "lfv8-imp", children: t.corto }), _jsxs("span", { className: "lfv8-est", children: [signoEstado[est], " ", textoEstado[est]] }), (est === 'ok' || est === 'declarada') && _jsx("span", { className: "lfv8-monto", children: monto(r.montoRetenido, r.moneda) }), est === 'anulada' && _jsx("span", { className: "lfv8-monto", children: monto(r.montoRetenido, r.moneda) }), _jsx("span", { className: "lfv8-por", children: _jsxs("b", { children: [r.porcentaje, "%"] }) }), r.numeroComprobante && _jsxs("span", { className: "lfv8-comp", title: "Comprobante", children: ["N\u00B0 ", r.numeroComprobante] }), _jsxs("span", { className: "lfv8-acciones", children: [canWrite && !r.anulada && est === 'falta' && (_jsx("button", { type: "button", className: "lfv8-mini registrar", onClick: () => setRegistrar({ direccion: r.direccion, contraparteId: r.contraparteId, contraparteNombre: r.contraparteNombre, contraparteRif: r.contraparteRif }), children: "Registrar" })), _jsx("button", { type: "button", className: "lfv8-mini", onClick: () => void verComprobante(r), title: "Comprobante generado", children: "\uD83D\uDCC4" }), _jsx("button", { type: "button", className: "lfv8-mini", onClick: () => abrirWhatsappRetencion(r), title: "Volver a ver y copiar mensaje para WhatsApp", style: { color: '#25d366' }, children: "\uD83D\uDCF2" }), r.comprobantePath ? (_jsx("button", { type: "button", className: "lfv8-mini", onClick: () => void verAdjuntoRespaldo(r), title: `Ver documento de respaldo adjunto (${r.comprobanteNombre || 'Archivo'})`, children: "\uD83D\uDCCE" })) : canWrite && !r.anulada ? (_jsx("button", { type: "button", className: "lfv8-mini", disabled: subiendoSoporteRetId === r.id, onClick: () => pedirSubirSoporte(r, f), title: "Cargar documento de respaldo (PDF o imagen de la factura)", style: { color: 'var(--primary, #f59e0b)', fontWeight: 'bold' }, children: subiendoSoporteRetId === r.id ? '⏳' : '📎+' })) : null, canWrite && !r.anulada && (_jsx("button", { type: "button", className: "lfv8-mini", onClick: () => { setAnular(r); setMotivo(''); }, title: "Anular", children: "\u2298" })), canWrite && r.anulada && (_jsx("button", { type: "button", className: "lfv8-mini registrar", onClick: () => {
                                                                                    setRegistrar({
                                                                                        direccion: r.direccion,
                                                                                        tipoInicial: r.tipo,
                                                                                        contraparteId: r.contraparteId ?? f.proveedorId,
                                                                                        contraparteNombre: r.contraparteNombre ?? prov.nombre,
                                                                                        contraparteRif: r.contraparteRif ?? prov.rif,
                                                                                        facturaNumero: r.facturaNumero ?? (f.num !== '—' ? f.num : null),
                                                                                        facturaControl: r.facturaControl,
                                                                                        facturaFecha: r.facturaFecha ?? f.fecha,
                                                                                        baseImponible: r.baseImponible || f.total,
                                                                                        facturaTotal: r.facturaTotal ?? f.total,
                                                                                        iva: r.impuesto,
                                                                                        sinDerechoCreditoIva: r.sinDerechoCreditoIva,
                                                                                        total: f.total,
                                                                                        moneda: r.moneda,
                                                                                        docId: r.docId ?? f.docId,
                                                                                        docKind: r.docKind ?? f.docKind,
                                                                                        codigo: r.docCodigo ?? f.doc,
                                                                                        porcentaje: r.porcentaje,
                                                                                        sustituyeAComprobante: r.numeroComprobante,
                                                                                    });
                                                                                }, title: `Reemitir nueva retención de ${t.corto} para esta factura (sustituye a la anulada N° ${r.numeroComprobante || '—'})`, children: "+ Reemitir" }))] })] }, t.key));
                                                        }) }), _jsxs("div", { className: "lfv8-tot", children: [_jsx("small", { children: "Total retenido" }), _jsx("span", { children: totalRet ? monto(totalRet, 'Bs') : '—' }), (() => {
                                                                const conComp = [...f.retenciones.values()].filter((r) => !r.anulada && r.numeroComprobante);
                                                                if (!conComp.length)
                                                                    return null;
                                                                return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.3rem', alignItems: 'flex-end', marginTop: '.25rem' }, children: [_jsxs("button", { type: "button", className: "lfv8-btn-imprimir-todos", onClick: () => void verComprobantesFactura(f), title: `Imprimir en 1 solo PDF los ${conComp.length} comprobante(s) de esta factura`, children: ["\uD83D\uDDA8\uFE0F ", conComp.length > 1 ? `Imprimir todos (${conComp.length})` : 'Imprimir comprobante'] }), _jsx("button", { type: "button", className: "btn btn-xs btn-ghost", style: {
                                                                                display: 'inline-flex',
                                                                                alignItems: 'center',
                                                                                gap: '.3rem',
                                                                                fontSize: '.74rem',
                                                                                color: '#25d366',
                                                                                borderColor: 'rgba(37, 211, 102, 0.4)',
                                                                                background: 'rgba(37, 211, 102, 0.06)',
                                                                                padding: '2px 8px',
                                                                            }, onClick: () => abrirWhatsappFactura(f), title: "Volver a ver y copiar el mensaje de WhatsApp de esta factura", children: "\uD83D\uDCF2 Copiar WhatsApp" })] }));
                                                            })()] })] }), conP03 && f.documentoId && (_jsxs("details", { style: { margin: '-.2rem 0 .5rem', fontSize: '.84rem' }, children: [_jsxs("summary", { className: "muted", style: { cursor: 'pointer' }, children: ["\u00D3rdenes que cubre la factura ", f.num] }), _jsx(CubrirOtrasOrdenes, { documentoId: f.documentoId, proveedorId: f.proveedorId, principal: f.docId && f.docKind !== 'manual' ? { tipo: f.docKind, id: f.docId } : null, puedeEditar: canWrite })] }))] }, f.key));
                                }), prov.facturas.length > MAX_VISIBLE && (_jsx("button", { type: "button", className: "lfv8-ver-restantes", "aria-expanded": abierto, onClick: () => setExpandidos((prev) => {
                                        const next = new Set(prev);
                                        if (abierto)
                                            next.delete(pk);
                                        else
                                            next.add(pk);
                                        return next;
                                    }), children: abierto
                                        ? `Mostrar menos (las primeras ${MAX_VISIBLE})`
                                        : `Ver las ${prov.facturas.length - MAX_VISIBLE} facturas restantes de este proveedor` }))] }, pk));
                    }), !loading && !errorCarga && (_jsx(Paginador, { pagina: pagina, tam: tam, unidad: "retenci\u00F3n(es)", onPagina: setPag, onTam: (t) => { setTam(t); setPag(1); } }))] })), !loading && !errorCarga && visibles.length > 0 && vista === 'impuesto' && (_jsxs(_Fragment, { children: [_jsx("div", { className: "lfv8-columnas", style: { '--n': impuestosTarjeta.length }, children: impuestosTarjeta.map((t) => {
                            const del = pagina.filas.filter((r) => r.tipo === t.key);
                            const pendientes = del.filter((r) => !r.anulada && r.estado !== 'registrada' && r.estado !== 'declarada');
                            const registradas = del.filter((r) => !r.anulada && (r.estado === 'registrada' || r.estado === 'declarada'));
                            return (_jsxs("section", { className: "lfv8-columna", children: [_jsxs("header", { children: [_jsx("h3", { children: t.corto }), _jsxs("span", { className: "lfv8-contador", children: [(conteosPorImpuesto[t.key]?.pendientes ?? pendientes.length), " pendientes \u00B7 ", registradas.length, " registradas"] })] }), _jsxs("h4", { children: ["Pendientes (", pendientes.length, ")"] }), pendientes.map((r) => {
                                        const docLabel = r.facturaNumero ?? r.docCodigo ?? '—';
                                        const docRuta = canVerPedidos ? rutaDocumento(r.docKind, r.docId) : null;
                                        return (_jsxs("div", { className: "lfv8-item", children: [_jsxs("span", { className: "lfv8-quien", children: [r.contraparteNombre ?? '—', _jsxs("small", { children: ["Factura ", docRuta ? _jsx("a", { href: `#${docRuta}`, className: "lfv8-doc", children: docLabel }) : docLabel, " \u00B7 ", r.facturaFecha ? fechaCorta(r.facturaFecha) : '—', fueraDelSistema(r) && ' · Fuera del sistema'] })] }), _jsx("span", { className: "lfv8-cuanto", children: _jsx("span", { className: `lfv8-pill falta`, children: "Pendiente" }) })] }, r.id));
                                    }), !pendientes.length && _jsxs("div", { className: "lfv8-item", children: [_jsx("span", { className: "lfv8-quien muted", children: "Sin pendientes." }), _jsx("span", {})] }), _jsxs("h4", { children: ["Registradas (", registradas.length, ")"] }), registradas.map((r) => {
                                        const docLabel = r.facturaNumero ?? r.docCodigo ?? '—';
                                        const docRuta = canVerPedidos ? rutaDocumento(r.docKind, r.docId) : null;
                                        return (_jsxs("div", { className: "lfv8-item", children: [_jsxs("span", { className: "lfv8-quien", children: [r.contraparteNombre ?? '—', _jsxs("small", { children: ["Factura ", docRuta ? _jsx("a", { href: `#${docRuta}`, className: "lfv8-doc", children: docLabel }) : docLabel, " \u00B7 ", r.facturaFecha ? fechaCorta(r.facturaFecha) : '—', fueraDelSistema(r) && ' · Fuera del sistema'] })] }), _jsxs("span", { className: "lfv8-cuanto", children: [_jsx("span", { className: `lfv8-pill ${r.estado === 'declarada' ? 'declarada' : 'ok'}`, children: r.estado === 'declarada' ? 'Declarada' : 'Registrada' }), _jsx("br", {}), _jsx("span", { className: "lfv8-monto", children: monto(r.montoRetenido, r.moneda) })] })] }, r.id));
                                    }), !registradas.length && _jsxs("div", { className: "lfv8-item", children: [_jsx("span", { className: "lfv8-quien muted", children: "Sin registros en el per\u00EDodo." }), _jsx("span", {})] })] }, t.key));
                        }) }), _jsx(Paginador, { pagina: pagina, tam: tam, unidad: "retenci\u00F3n(es)", onPagina: setPag, onTam: (t) => { setTam(t); setPag(1); } })] })), !loading && !errorCarga && visibles.length > 0 && vista === 'lista' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "lfv8-sis", style: { '--cols': '.8fr 1.1fr .6fr 1.6fr 1fr 1fr 1fr .8fr' }, children: [_jsxs("div", { className: "lfv8-sis-cab", children: [_jsx("span", { children: "Fecha" }), _jsx("span", { children: "Comprobante" }), _jsx("span", { children: "Impuesto" }), _jsx("span", { children: "Contraparte" }), _jsx("span", { children: "Factura" }), _jsx("span", { style: { textAlign: 'right' }, children: "Retenido" }), _jsx("span", { style: { textAlign: 'right' }, children: "En Bs" }), _jsx("span", { children: "Estado" })] }), pagina.filas.map((r) => (_jsxs("div", { className: "lfv8-sis-fila", style: r.anulada ? { opacity: .6 } : undefined, children: [_jsx("span", { "data-l": "Fecha", children: r.facturaFecha ? fechaCorta(r.facturaFecha) : '—' }), _jsxs("span", { "data-l": "Comprobante", className: "mono", style: { display: 'inline-flex', alignItems: 'center', gap: '.3rem' }, children: [r.numeroComprobante ?? '—', r.numeroComprobante && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "lfv8-mini", onClick: () => void verComprobante(r), title: "Ver comprobante generado", children: "\uD83D\uDCC4" }), _jsx("button", { type: "button", className: "lfv8-mini", onClick: () => abrirWhatsappRetencion(r), title: "Volver a ver y copiar mensaje para WhatsApp", style: { color: '#25d366' }, children: "\uD83D\uDCF2" })] })), r.comprobantePath ? (_jsx("button", { type: "button", className: "lfv8-mini", onClick: () => void verAdjuntoRespaldo(r), title: `Ver respaldo adjunto (${r.comprobanteNombre || 'Archivo'})`, children: "\uD83D\uDCCE" })) : canWrite && !r.anulada ? (_jsx("button", { type: "button", className: "lfv8-mini", disabled: subiendoSoporteRetId === r.id, onClick: () => pedirSubirSoporte(r), title: "Cargar documento de respaldo (PDF o imagen de la factura)", style: { color: 'var(--primary, #f59e0b)', fontWeight: 'bold' }, children: subiendoSoporteRetId === r.id ? '⏳' : '📎+' })) : null] }), _jsxs("span", { "data-l": "Impuesto", children: [TIPOS_IMPUESTO.find((t) => t.key === r.tipo)?.corto ?? rotuloImpuesto(r.tipo), _jsx("small", { children: r.direccion === 'recibida' ? 'Recibida' : 'Practicada' })] }), _jsxs("span", { "data-l": "Contraparte", children: [r.contraparteNombre ?? '—', _jsxs("small", { className: "mono", children: [r.contraparteRif ?? '', fueraDelSistema(r) ? ' · Fuera del sistema' : ''] })] }), _jsxs("span", { "data-l": "Factura", className: "mono", style: { display: 'inline-flex', alignItems: 'center', gap: '.3rem', flexWrap: 'wrap' }, children: [r.facturaNumero ?? r.docCodigo ?? '—', canWrite && (!r.docId || r.docKind === 'manual') && (_jsx("button", { type: "button", className: "lfv8-mini", style: { color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)', padding: '0 .35rem' }, title: "Asignar retenci\u00F3n a una Orden de Compra existente", onClick: () => {
                                                    setAsignarOrdenData({
                                                        retencionId: r.id,
                                                        documentoId: r.documentoId,
                                                        comprobanteNro: r.numeroComprobante,
                                                        facturaNro: r.facturaNumero,
                                                        proveedorNombre: r.contraparteNombre,
                                                        proveedorRif: r.contraparteRif,
                                                        proveedorId: r.contraparteId,
                                                        montoRetenido: r.montoRetenido,
                                                        moneda: r.moneda,
                                                        onAsignada: async () => {
                                                            setAsignarOrdenData(null);
                                                            await reload();
                                                        },
                                                        onClose: () => setAsignarOrdenData(null),
                                                    });
                                                }, children: "\uD83D\uDD17 Asignar OC" })), r.observacion?.includes('Desglose de Renglones') && (_jsx("button", { type: "button", className: "lfv8-mini", style: { color: '#c4b5fd', borderColor: 'rgba(139, 92, 246, 0.4)', padding: '0 .35rem' }, title: "Ver factura ensamblada (Valery) y comparar con soporte original", onClick: async () => {
                                                    setFacturaEnsambladaData({
                                                        facturaNro: r.facturaNumero || '—',
                                                        facturaControl: r.facturaControl,
                                                        facturaFecha: r.facturaFecha,
                                                        proveedorNombre: r.contraparteNombre,
                                                        proveedorRif: r.contraparteRif,
                                                        moneda: r.moneda,
                                                        renglones: extraerRenglonesDeTexto(r.observacion),
                                                        archivoUrl: r.comprobantePath ? await urlComprobante(r.comprobantePath) : undefined,
                                                        archivoNombre: r.comprobanteNombre ?? undefined,
                                                        onClose: () => setFacturaEnsambladaData(null),
                                                    });
                                                }, children: "\uD83D\uDC41\uFE0F Ensamblada" }))] }), _jsx("span", { "data-l": "Retenido", className: "n", children: monto(r.montoRetenido, r.moneda) }), _jsx("span", { "data-l": "En Bs", className: "n", children: enBs(r) ? monto(enBs(r), 'Bs') : '—' }), _jsxs("span", { "data-l": "Estado", children: [_jsx("span", { className: `lfv8-pill ${r.anulada ? 'falta' : r.estado === 'declarada' ? 'declarada' : 'ok'}`, children: r.anulada ? 'Anulada' : r.estado === 'declarada' ? 'Declarada' : 'Registrada' }), canWrite && r.anulada && (_jsx("button", { type: "button", className: "lfv8-mini registrar", style: { marginLeft: '.35rem', verticalAlign: 'middle', padding: '0 .4rem', fontSize: '.7rem' }, onClick: () => {
                                                    setRegistrar({
                                                        direccion: r.direccion,
                                                        tipoInicial: r.tipo,
                                                        contraparteId: r.contraparteId,
                                                        contraparteNombre: r.contraparteNombre,
                                                        contraparteRif: r.contraparteRif,
                                                        facturaNumero: r.facturaNumero,
                                                        facturaControl: r.facturaControl,
                                                        facturaFecha: r.facturaFecha,
                                                        baseImponible: r.baseImponible,
                                                        facturaTotal: r.facturaTotal,
                                                        iva: r.impuesto,
                                                        sinDerechoCreditoIva: r.sinDerechoCreditoIva,
                                                        moneda: r.moneda,
                                                        docId: r.docId,
                                                        docKind: r.docKind,
                                                        codigo: r.docCodigo,
                                                        porcentaje: r.porcentaje,
                                                        sustituyeAComprobante: r.numeroComprobante,
                                                    });
                                                }, title: `Reemitir nueva retención de ${rotuloImpuesto(r.tipo)} para esta factura`, children: "+ Reemitir" }))] })] }, r.id)))] }), visibles.length > tam && (_jsx(Paginador, { pagina: pagina, tam: tam, unidad: "retenci\u00F3n(es)", onPagina: setPag, onTam: (t) => { setTam(t); setPag(1); } }))] })), !loading && !errorCarga && vista === 'sin' && (_jsxs(_Fragment, { children: [errorNoAplica && (_jsxs("p", { className: "muted", role: "status", style: { fontSize: '.8rem', color: 'var(--warning)', margin: '0 0 .5rem' }, children: ["Se muestran solo las retenciones en 0 %; las decisiones de \u00ABno aplica\u00BB no se pudieron leer: ", errorNoAplica] })), sinRetencion.length === 0 && noAplicaVisibles.length === 0 ? (_jsxs("div", { className: "lfv8-vacio", children: [_jsx("p", { children: "Ninguna factura sin retenci\u00F3n en este rango." }), _jsxs("p", { className: "muted", style: { fontSize: '.82rem', marginTop: '.3rem' }, children: ["Aparecen aqu\u00ED las retenciones registradas en 0 % con su motivo (por ejemplo, el pago no llega al m\u00EDnimo del ISLR)", conR10 ? ' y los impuestos marcados «No aplica» en una factura.' : '.'] })] })) : (_jsxs(_Fragment, { children: [sinRetencion.length > 0 && (_jsxs("div", { className: "lfv8-sis", style: { '--cols': '1.6fr 1fr .8fr 2.6fr' }, children: [_jsxs("div", { className: "lfv8-sis-cab", children: [_jsx("span", { children: "Contraparte" }), _jsx("span", { children: "Factura" }), _jsx("span", { children: "Fecha" }), _jsx("span", { children: "Retenci\u00F3n en 0 % \u00B7 motivo" })] }), sinRetencion.map((g) => (_jsxs("div", { className: "lfv8-sis-fila", children: [_jsxs("span", { "data-l": "Contraparte", children: [g.nombre ?? '—', _jsx("small", { className: "mono", children: g.rif ?? '' })] }), _jsx("span", { "data-l": "Factura", className: "mono", children: g.num }), _jsx("span", { "data-l": "Fecha", children: g.fecha ? fechaCorta(g.fecha) : '—' }), _jsx("span", { "data-l": "Motivo", children: g.filas.map((r) => (_jsxs("span", { style: { display: 'block' }, children: [_jsx("span", { className: "lfv8-pill ok", children: rotuloImpuesto(r.tipo) }), ' ', _jsx("small", { className: "muted", children: "Retenci\u00F3n en 0 %:" }), ' ', r.observacion ?? 'Sin motivo anotado'] }, r.id))) })] }, g.key)))] })), noAplicaVisibles.length > 0 && (_jsxs(_Fragment, { children: [_jsxs("h4", { style: { margin: '1rem 0 .4rem' }, children: [_jsx("span", { className: "lfv8-pill falta", children: "No aplica" }), ' ', "Impuestos que se decidi\u00F3 no retener (", noAplicaVisibles.length, ")"] }), _jsxs("div", { className: "lfv8-sis", style: { '--cols': '.9fr 1fr 1.5fr 2fr 1.2fr' }, children: [_jsxs("div", { className: "lfv8-sis-cab", children: [_jsx("span", { children: "Impuesto" }), _jsx("span", { children: "Factura" }), _jsx("span", { children: "Proveedor" }), _jsx("span", { children: "Motivo \u00B7 detalle" }), _jsx("span", { children: "Qui\u00E9n \u00B7 cu\u00E1ndo" })] }), noAplicaVisibles.map((d) => (_jsxs("div", { className: "lfv8-sis-fila", children: [_jsxs("span", { "data-l": "Impuesto", children: [_jsx("span", { className: "lfv8-pill falta", children: "No aplica" }), " ", d.impuesto] }), _jsxs("span", { "data-l": "Factura", children: [_jsx("span", { className: "mono", children: d.facturaNro }), _jsx("small", { children: d.facturaFecha ? fechaCorta(d.facturaFecha) : 'Sin fecha' })] }), _jsxs("span", { "data-l": "Proveedor", children: [d.proveedor, _jsx("small", { className: "mono", children: d.rif ?? '' })] }), _jsxs("span", { "data-l": "Motivo", children: [d.motivo, d.detalle && _jsx("small", { children: d.detalle })] }), _jsxs("span", { "data-l": "Qui\u00E9n", children: [d.quien, _jsx("small", { children: dateTime(d.cuando) })] })] }, d.id)))] })] }))] }))] })), anular && (_jsxs(Modal, { title: `Anular la retención ${anular.numeroComprobante ?? ''}`, compact: true, onClose: () => setAnular(null), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setAnular(null), children: "Cancelar" }), _jsx("button", { className: "btn btn-danger", disabled: !motivo.trim(), onClick: async () => {
                                try {
                                    await anularRetencion(anular.id, motivo);
                                    toast('Retención anulada', 'success');
                                    setAnular(null);
                                    await reload();
                                }
                                catch (e) {
                                    toast(e instanceof Error ? e.message : 'No se pudo anular', 'error');
                                }
                            }, children: "Anular" })] }), children: [_jsxs("p", { style: { marginTop: 0 }, children: ["Se anula ", _jsx("strong", { children: monto(anular.montoRetenido, anular.moneda) }), " de ", labelImpuesto(anular.tipo), " de ", anular.contraparteNombre ?? '—', ". El comprobante queda en el libro marcado como anulado, con su n\u00FAmero."] }), _jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { children: "\u00BFPor qu\u00E9 se anula?" }), _jsx("input", { className: "input", value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: "Ej.: la factura fue sustituida por el proveedor" })] })] })), modalArc && (_jsxs(Modal, { title: "Comprobante Anual ARC de ISLR (Art. 24 Decreto 1.808)", compact: true, onClose: () => setModalArc(null), footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setModalArc(null), children: "Cancelar" }), _jsx("button", { className: "btn btn-primary", disabled: !modalArc.proveedorRif.trim(), onClick: async () => {
                                try {
                                    const { verComprobanteArcPdf } = await import('./comprobanteArcPdf.js');
                                    await verComprobanteArcPdf(modalArc.anio, modalArc.proveedorRif, filas, config, {
                                        incluirLogo: imprimirLogo && dispDigital.tieneLogo,
                                        incluirFirma: imprimirFirma && dispDigital.tieneFirma,
                                        incluirSello: imprimirSello && dispDigital.tieneSello,
                                    });
                                    setModalArc(null);
                                }
                                catch (e) {
                                    toast(e instanceof Error ? e.message : 'No se pudo generar el comprobante ARC', 'error');
                                }
                            }, children: "Generar Comprobante ARC" })] }), children: [_jsxs("p", { style: { marginTop: 0, fontSize: '0.85rem' }, children: ["Genera la relaci\u00F3n anual acumulada de retenciones practicadas de ISLR para el contribuyente, desglosada de enero a diciembre seg\u00FAn lo dispuesto en el ", _jsx("strong", { children: "Art\u00EDculo 24 del Decreto N\u00B0 1.808" }), "."] }), _jsxs("div", { className: "form-row", style: { marginBottom: '12px' }, children: [_jsx("label", { children: "Ejercicio Fiscal (A\u00F1o)" }), _jsx("input", { className: "input", type: "number", min: 2020, max: 2035, value: modalArc.anio, onChange: (e) => setModalArc({ ...modalArc, anio: Number(e.target.value) || new Date().getFullYear() }) })] }), _jsxs("div", { className: "form-row", style: { margin: 0 }, children: [_jsx("label", { children: "Proveedor (Sujeto Retenido)" }), _jsxs("select", { className: "lfv8-select", value: modalArc.proveedorRif, onChange: (e) => setModalArc({ ...modalArc, proveedorRif: e.target.value }), children: [_jsx("option", { value: "", children: "-- Seleccionar proveedor con retenciones de ISLR --" }), proveedoresConIslr.map((p) => (_jsx("option", { value: p.rif, children: p.nombre ? `${p.nombre} (${p.rif})` : p.rif }, p.rif)))] })] })] })), decisionRetener && (_jsx(Modal, { title: "\u00BFQu\u00E9 deseas retener?", compact: true, onClose: () => setDecisionRetener(false), children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.75rem', padding: '.4rem 0' }, children: [_jsxs("button", { type: "button", className: "card", style: {
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '.35rem',
                                padding: '1rem',
                                textAlign: 'left',
                                border: '1.5px solid var(--primary)',
                                background: 'rgba(245, 158, 11, 0.05)',
                                cursor: 'pointer',
                                borderRadius: '8px',
                                transition: 'border-color .15s ease',
                            }, onClick: () => {
                                setDecisionRetener(false);
                                setFacturaVarias(true);
                            }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', fontWeight: 700, fontSize: '.98rem', color: 'var(--text-normal)' }, children: [_jsx("span", { children: "\uD83D\uDCC4" }), _jsx("span", { children: "Factura de una compra o servicio (Practicada)" })] }), _jsx("small", { className: "muted", style: { lineHeight: 1.4 }, children: "Practicar retenci\u00F3n fiscal (IVA, ISLR, ISAE) a un proveedor sobre una factura de compra. Vinculable a Orden de Compra (OC), Buz\u00F3n M\u00F3vil o compra directa." })] }), _jsxs("button", { type: "button", className: "card", style: {
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '.35rem',
                                padding: '1rem',
                                textAlign: 'left',
                                border: '1px solid var(--border)',
                                background: 'rgba(255, 255, 255, 0.02)',
                                cursor: 'pointer',
                                borderRadius: '8px',
                                transition: 'border-color .15s ease',
                            }, onClick: () => {
                                setDecisionRetener(false);
                                setRegistrar({});
                            }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', fontWeight: 700, fontSize: '.98rem', color: 'var(--text-normal)' }, children: [_jsx("span", { children: "\uD83D\uDCE5" }), _jsx("span", { children: "Registrar retenci\u00F3n ya hecha / recibida" })] }), _jsx("small", { className: "muted", style: { lineHeight: 1.4 }, children: "Registrar un comprobante ya emitido o una retenci\u00F3n que nos practic\u00F3 un cliente sobre ventas para alimentar el Libro Fiscal." })] })] }) })), registrar && (_jsx(RegistrarRetencionModal, { semilla: registrar, actor: actor, actorName: actorName, impuestosActivos: impuestosActivos, fichasImpuesto: fichasImpuesto, empresaId: empresaId, empresaFicha: empresaFicha, onClose: () => setRegistrar(null), onHecho: async () => { setRegistrar(null); await reload().catch(() => { }); } })), facturaVarias && (_jsx(RegistrarFacturaRetencion, { actor: actor, actorName: actorName, impuestosActivos: impuestosActivos, fichasImpuesto: fichasImpuesto, empresaId: empresaId, empresaFicha: empresaFicha, colaPendientes: colaPendientes, directosExtra: directosExtra, semilla: retenerSobre ? { documento: retenerSobre, adjunto: retenerSobreAdjunto } : semillaCompra, onClose: () => { setFacturaVarias(false); setRetenerSobre(null); setRetenerSobreAdjunto(null); setSemillaCompra(undefined); }, onHecho: async () => { setFacturaVarias(false); setRetenerSobre(null); setRetenerSobreAdjunto(null); setSemillaCompra(undefined); await reload().catch(() => { }); } })), verFacturas && (_jsx(FacturasRegistradas, { puedeRetener: canWrite, config: config, empresaId: empresaId, onRetener: (f) => { setVerFacturas(false); setRetenerSobre(f); setFacturaVarias(true); }, onClose: () => setVerFacturas(false) })), verFacturasCompras && (_jsx(Modal, { title: "Facturas de Compras sin registrar en Retenciones", size: "xl", onClose: () => setVerFacturasCompras(false), children: _jsx(FacturasPorRegistrar, { origenIds: focoOrigenIds.length ? focoOrigenIds : undefined, titulo: focoActual ? `Facturas pendientes de ${focoActual.titulo || focoActual.texto}` : undefined, puedeRegistrar: canWrite, onRegistrar: (f) => {
                        setVerFacturasCompras(false);
                        setSemillaCompra(semillaDeFacturaOrigen(f));
                        setFacturaVarias(true);
                    } }) })), _jsx("input", { type: "file", ref: fileInputSoporteRef, accept: "image/*,.pdf", style: { display: 'none' }, onChange: (e) => void handleArchivoSoporteSeleccionado(e) }), asignarOrdenData && (_jsx(AsignarOrdenModal, { ...asignarOrdenData })), facturaEnsambladaData && (_jsx(FacturaEnsambladaModal, { ...facturaEnsambladaData })), modalWhatsappTexto && (_jsxs(Modal, { title: modalWhatsappTexto.titulo, size: "md", onClose: () => setModalWhatsappTexto(null), footer: _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => setModalWhatsappTexto(null), children: "Cerrar" }), children: [_jsx("p", { className: "muted", style: { marginBottom: '.5rem', fontSize: '.84rem' }, children: "Comparte o vuelve a copiar el resumen fiscal para enviarlo por WhatsApp al proveedor:" }), _jsx(CompartirWhatsapp, { texto: modalWhatsappTexto.texto })] }))] }));
}
const OFRECER_DIRECCION = false;
export function RegistrarRetencionModal({ semilla, actor, actorName, onClose, onHecho, proveedorIdsPendientes, impuestosActivos, fichasImpuesto, empresaId = null, empresaFicha = null }) {
    const [configBase, setConfig] = useState(CONFIG_RETENCION_DEFECTO);
    const [config, setConfigFecha] = useState(CONFIG_RETENCION_DEFECTO);
    const [avisoFecha, setAvisoFecha] = useState(null);
    const [conV2R, setConV2R] = useState(false);
    useEffect(() => { v2rDisponible().then(setConV2R).catch(() => setConV2R(false)); }, []);
    const [conR7, setConR7] = useState(false);
    useEffect(() => { r7Disponible().then(setConR7).catch(() => setConR7(false)); }, []);
    const [reglaCalc, setReglaCalc] = useState(null);
    const [avisoRegla, setAvisoRegla] = useState(null);
    const [conceptos, setConceptos] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [direccion, setDireccion] = useState(OFRECER_DIRECCION ? (semilla.direccion ?? 'practicada') : 'practicada');
    const verProveedores = usePermissions().can('proveedores');
    const [tipo, setTipo] = useState(semilla.tipoInicial ?? 'iva');
    const [sujeto, setSujeto] = useState('pj_domiciliada');
    const [conceptoId, setConceptoId] = useState('');
    const [motivos, setMotivos] = useState({});
    const [supuestosIva, setSupuestosIva] = useState(null);
    const [motivosNa, setMotivosNa] = useState([]);
    const [motivoNaId, setMotivoNaId] = useState('');
    const [motivoNaDetalle, setMotivoNaDetalle] = useState('');
    const [proveedorId, setProveedorId] = useState(semilla.contraparteId ?? '');
    const [contraparte, setContraparte] = useState(semilla.contraparteNombre ?? '');
    const [rif, setRif] = useState(semilla.contraparteRif ?? '');
    const [moneda, setMoneda] = useState(semilla.moneda ?? 'Bs');
    const [tasaStr, setTasaStr] = useState('');
    const [numero, setNumero] = useState('');
    const [facturaNumero, setFacturaNumero] = useState(semilla.facturaNumero ?? '');
    const [facturaControl, setFacturaControl] = useState(semilla.facturaControl ?? '');
    const [facturaFecha, setFacturaFecha] = useState(semilla.facturaFecha ?? '');
    const [fechaRetencion, setFechaRetencion] = useState(hoyIso());
    const [fechaEntrega, setFechaEntrega] = useState(hoyIso());
    const [sinDerechoStr, setSinDerechoStr] = useState(semilla.sinDerechoCreditoIva != null ? numeroATexto(semilla.sinDerechoCreditoIva) : '');
    const puedePracticarEmpresa = usePuedePracticarEmpresa(empresaFicha, empresaId, facturaFecha);
    const [tasaBcv, setTasaBcv] = useState(null);
    const [facturaTotalStr, setFacturaTotalStr] = useState(numeroATexto(semilla.facturaTotal ?? semilla.total ?? 0));
    const [baseStr, setBaseStr] = useState(numeroATexto(semilla.baseImponible ?? semilla.total ?? 0));
    const [ivaStr, setIvaStr] = useState(numeroATexto(semilla.iva ?? 0));
    const [pctStr, setPctStr] = useState(semilla.porcentaje != null ? numeroATexto(semilla.porcentaje) : '');
    const [montoStr, setMontoStr] = useState('');
    const [observacion, setObservacion] = useState(semilla.sustituyeAComprobante ? `Sustituye a la retención anulada N° ${semilla.sustituyeAComprobante}` : '');
    const [archivo, setArchivo] = useState(null);
    const [tipoArchivo, setTipoArchivo] = useState('');
    const [otroDetalle, setOtroDetalle] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [avisoSinDocDescartado, setAvisoSinDocDescartado] = useState(() => {
        try {
            return localStorage.getItem('gt_aviso_sin_doc_descartado') === 'true';
        }
        catch {
            return false;
        }
    });
    const descartarAvisoSinDoc = () => {
        setAvisoSinDocDescartado(true);
        try {
            localStorage.setItem('gt_aviso_sin_doc_descartado', 'true');
        }
        catch { }
    };
    const { marcarSucio, pedirCierre, dialogo } = useDescartar(onClose, saving);
    const [conR10, setConR10] = useState(false);
    useEffect(() => { r10Disponible().then(setConR10).catch(() => setConR10(false)); }, []);
    const [elegida, setElegida] = useState(null);
    const precarga = useMemo(() => (elegida ? precargaDeFactura(elegida) : null), [elegida]);
    const tasaDeFactura = elegida?.tasa != null && elegida.tasa > 0 ? elegida.tasa : null;
    const [periodoCerrado, setPeriodoCerrado] = useState(null);
    useEffect(() => {
        let vivo = true;
        const f = facturaFecha || fechaRetencion;
        if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
            periodoEstaCerrado(tipoAGt(tipo), f)
                .then((p) => { if (vivo)
                setPeriodoCerrado(p); })
                .catch(() => { if (vivo)
                setPeriodoCerrado(null); });
        }
        else {
            setPeriodoCerrado(null);
        }
        return () => { vivo = false; };
    }, [facturaFecha, fechaRetencion, tipo]);
    const [correlativoEstimado, setCorrelativoEstimado] = useState(null);
    const textoCero = useMemo(() => vistaCorrelativoCero(correlativoEstimado), [correlativoEstimado]);
    useEffect(() => {
        if (direccion !== 'practicada' || tipo === 'igtf') {
            setCorrelativoEstimado(null);
            return;
        }
        const periodo = periodoDe(facturaFecha || fechaRetencion || hoyIso());
        const fmtFicha = fichasImpuesto?.get(tipo)?.serieFormato;
        let activo = true;
        consultarCorrelativoEstimado(tipo, periodo, fmtFicha, empresaId)
            .then((c) => {
            if (activo)
                setCorrelativoEstimado(c);
        })
            .catch(() => {
            if (activo) {
                const fmt = fmtFicha ?? formatoSerie(tipo);
                setCorrelativoEstimado({
                    numero: 1,
                    comprobante: formatoComprobante(periodo, 1, tipo, fmt),
                    formato: fmt,
                    explicacion: `Correlativo sugerido para ${rotuloImpuesto(tipo)}.`,
                });
            }
        });
        return () => {
            activo = false;
        };
    }, [direccion, tipo, facturaFecha, fechaRetencion, fichasImpuesto, empresaId]);
    useEffect(() => {
        void Promise.all([getConfigRetencion(), listConceptos(true), listProveedores()])
            .then(([c, cs, ps]) => {
            setConfig(empresaFicha ? configDesdeFicha(c, empresaFicha) : c);
            setConceptos(cs);
            const activos = ps.filter((p) => p.estado === 'activo');
            setProveedores(activos);
            if (semilla.contraparteId) {
                const p = activos.find((x) => x.id === semilla.contraparteId);
                if (p) {
                    setContraparte(p.razon_social);
                    setRif(p.rif ?? '');
                    const sug = sugerirSujetoPorRif(p.rif ?? '');
                    if (sug)
                        setSujeto(sug.sujeto);
                }
            }
        })
            .catch((e) => { setError(e instanceof Error ? `No se pudo leer la configuración: ${e.message}` : 'No se pudo leer la configuración.'); });
    }, [semilla.contraparteId, empresaFicha]);
    useEffect(() => {
        const f = fechaTasaBcv(facturaFecha);
        if (!f) {
            setTasaBcv({ tasa: null, nota: 'Se llena sola con la tasa BCV del día de la factura: indica primero la «Fecha de la factura».' });
            return;
        }
        let vigente = true;
        const cuando = f === facturaFecha ? fechaCorta(f) : `${fechaCorta(f)}, el lunes siguiente`;
        getTasaUsdDeFecha(f)
            .then((t) => {
            if (!vigente)
                return;
            setTasaBcv(t != null
                ? { tasa: t, nota: `Tasa BCV del ${cuando} (fecha de la factura), tomada del sistema.` }
                : { tasa: null, nota: `No hay tasa BCV registrada del ${cuando}${moneda === 'Bs' ? '' : ': escríbela (Bs por cada $)'}.` });
            if (moneda !== 'Bs')
                setTasaStr(tasaDeFactura != null ? numeroATexto(tasaDeFactura) : t != null ? numeroATexto(t) : '');
        })
            .catch(() => { if (vigente)
            setTasaBcv({ tasa: null, nota: 'No se pudo leer la tasa BCV.' }); });
        return () => { vigente = false; };
    }, [facturaFecha, moneda, tasaDeFactura]);
    useEffect(() => {
        let vigente = true;
        setAvisoFecha(null);
        if (!facturaFecha) {
            setConfigFecha(configBase);
            return;
        }
        configDeFecha(configBase, facturaFecha, [tipo])
            .then((c) => { if (vigente)
            setConfigFecha(c); })
            .catch((e) => { if (vigente) {
            setConfigFecha(configBase);
            setAvisoFecha(e instanceof Error ? e.message : 'No se pudieron leer los valores de esa fecha.');
        } });
        return () => { vigente = false; };
    }, [configBase, facturaFecha, tipo]);
    useEffect(() => {
        let vigente = true;
        if (!facturaFecha) {
            setSupuestosIva(null);
            setMotivosNa([]);
            return;
        }
        supuestosVigentes('IVA', facturaFecha).then((s) => { if (vigente)
            setSupuestosIva(s); }).catch(() => { if (vigente)
            setSupuestosIva(null); });
        r6Disponible()
            .then((hay) => (hay ? motivosVigentes(tipoAGt(tipo), facturaFecha) : []))
            .then((m) => { if (vigente)
            setMotivosNa(m); })
            .catch(() => { if (vigente)
            setMotivosNa([]); });
        return () => { vigente = false; };
    }, [facturaFecha, tipo]);
    const supuesto = useMemo(() => (supuestosIva ? supuestoAplicado(motivos, supuestosIva) : undefined), [supuestosIva, motivos]);
    const motivoNa = motivosNa.find((m) => m.id === motivoNaId) ?? null;
    function elegirMotivoNa(id, detalle) {
        setMotivoNaId(id);
        setMotivoNaDetalle(detalle);
        const m = motivosNa.find((x) => x.id === id);
        setObservacion(m ? (detalle.trim() ? `${m.texto}: ${detalle.trim()}` : m.texto) : '');
    }
    const opcionesProveedor = useMemo(() => {
        const lista = proveedorIdsPendientes
            ? proveedores.filter((p) => proveedorIdsPendientes.has(p.id))
            : proveedores;
        return lista.map((p) => ({ value: p.id, label: `${p.razon_social}${p.rif ? ` · ${p.rif}` : ''}` }));
    }, [proveedores, proveedorIdsPendientes]);
    function elegirFactura(f) {
        const p = precargaDeFactura(f);
        setElegida(f);
        setDireccion(p.direccion);
        setProveedorId(p.proveedorId);
        setContraparte(p.contraparte);
        setRif(p.rif);
        const sug = sugerirSujetoPorRif(p.rif);
        if (sug)
            setSujeto(sug.sujeto);
        setFacturaNumero(p.facturaNumero);
        setFacturaControl(p.facturaControl);
        setFacturaFecha(p.facturaFecha);
        setFacturaTotalStr(numeroATexto(f.facturaTotal ?? 0));
        setMoneda(p.moneda);
        if (p.tasaStr)
            setTasaStr(p.tasaStr);
        if (p.tipo)
            setTipo(p.tipo);
        marcarSucio();
    }
    function cambiarBase(v) {
        if (!facturaTotalStr.trim() || nDec(facturaTotalStr) === nDec(baseStr))
            setFacturaTotalStr(v);
        setBaseStr(v);
    }
    function elegirProveedor(id) {
        setProveedorId(id);
        const p = proveedores.find((x) => x.id === id);
        if (p) {
            setContraparte(p.razon_social);
            setRif(p.rif ?? '');
            const sug = sugerirSujetoPorRif(p.rif ?? '');
            if (sug)
                setSujeto(sug.sujeto);
        }
    }
    const conceptosDelTipo = useMemo(() => conceptos.filter((c) => c.tipo === tipo && (c.sujeto === sujeto || c.sujeto === 'todos')), [conceptos, tipo, sujeto]);
    useEffect(() => { setConceptoId(conceptosDelTipo[0]?.id ?? ''); }, [conceptosDelTipo]);
    const concepto = conceptosDelTipo.find((c) => c.id === conceptoId) ?? null;
    const esEspecialEmpresa = empresaFicha ? Boolean(empresaFicha.esContribuyenteEspecial) : config.esContribuyenteEspecial === true;
    const configEfectiva = useMemo(() => configConRegimenEfectivo(config, puedePracticarEmpresa, esEspecialEmpresa), [config, puedePracticarEmpresa, esEspecialEmpresa]);
    const calculoHoy = useMemo(() => {
        const base = nDec(baseStr);
        if (tipo === 'iva')
            return calcularRetencionIva({ baseImponible: base, ivaFactura: nDec(ivaStr), motivos, supuesto }, configEfectiva);
        if (tipo === 'islr')
            return calcularRetencionIslr({ montoPago: base, concepto, moneda, tasa: nDec(tasaStr) }, configEfectiva);
        if (tipo === 'igtf')
            return calcularIgtf({ montoPago: base, enDivisas: true }, configEfectiva);
        return calcularRetencionLocal({ montoPago: base, concepto: conceptoConAlicuotaEmpresa(concepto, configEfectiva) }, tipo);
    }, [tipo, baseStr, ivaStr, motivos, supuesto, concepto, configEfectiva, moneda, tasaStr]);
    const esManual = direccion === 'recibida';
    useEffect(() => {
        setAvisoRegla(null);
        if (!conR7 || esManual || !facturaFecha) {
            setReglaCalc(null);
            return;
        }
        let vigente = true;
        const t = setTimeout(() => {
            const base = nDec(baseStr);
            calcularConReglaVigente(tipoAGt(tipo), {
                fecha: facturaFecha, direccion: 'practicada',
                sujeto: tipo === 'iva' || tipo === 'igtf' ? null : sujetoAGt(sujeto),
                moneda, tasa: moneda === 'Bs' ? null : (nDec(tasaStr) || null),
                pago: base, baseImponible: base, iva: nDec(ivaStr),
                supuesto: !!supuesto, codigo: concepto?.codigo ?? null,
            })
                .then((c) => { if (vigente)
                setReglaCalc(c); })
                .catch((e) => {
                if (!vigente)
                    return;
                setReglaCalc(null);
                setAvisoRegla(e instanceof Error ? `No se pudo leer la regla vigente: ${e.message}` : 'No se pudo leer la regla vigente.');
            });
        }, 300);
        return () => { vigente = false; clearTimeout(t); };
    }, [conR7, esManual, facturaFecha, tipo, sujeto, moneda, tasaStr, baseStr, ivaStr, supuesto, concepto]);
    const calculo = useMemo(() => {
        if (!reglaCalc)
            return calculoHoy;
        const r = reglaCalc.resultado;
        const cual = `regla «${reglaCalc.regla.nombre}» (versión ${reglaCalc.regla.version})`;
        return {
            ...calculoHoy,
            baseImponible: r.base, impuesto: r.impuesto,
            impuestoCausado: calculoHoy.tipo === 'iva'
                ? r.impuesto
                : calculoHoy.tipo === 'islr'
                    ? Math.round((r.impuesto + r.sustraendo) * 100) / 100
                    : calculoHoy.impuestoCausado,
            porcentaje: r.pct ?? 0,
            sustraendo: r.sustraendo, montoRetenido: r.monto,
            explicacion: r.aplica ? `Calculado con la ${cual}, vigente al ${fechaCorta(facturaFecha)}.` : `No se retiene según la ${cual}: ${r.motivo ?? 'sin motivo'}.`,
        };
    }, [calculoHoy, reglaCalc, facturaFecha]);
    const bloqueo = direccion === 'practicada' && !puedePracticarEmpresa(tipo, config)
        ? (empresaFicha
            ? `La empresa no practica retención de ${labelImpuesto(tipo)} según su régimen (Parámetros → Régimen).`
            : (motivoNoPuedePracticar(tipo, configEfectiva) ?? 'La empresa no practica este impuesto según su régimen en Parámetros.'))
        : null;
    const pctFinal = esManual ? nDec(pctStr) : calculo.porcentaje;
    const montoFinal = esManual
        ? (montoEscrito(montoStr, Math.round(nDec(baseStr) * nDec(pctStr)) / 100) ?? 0)
        : calculo.montoRetenido;
    const tasa = nDec(tasaStr);
    const montoBs = enBolivares(montoFinal, moneda, tasa);
    const esCero = montoFinal === 0;
    const ceroSinMotivo = esCeroSinMotivo(pctFinal, montoFinal, observacion);
    const sinDocumento = direccion === 'practicada' && !semilla.docId && !elegida;
    const rifCompleto = rif.trim() ? completarRif(rif) : null;
    const rifCompletado = rifCompleto && !rifValido(rif) ? formatearRif(rifCompleto) : null;
    const rifMal = rif.trim() !== '' && !rifCompleto;
    const textoRif = rifMal ? textoRifInvalido({ direccion, rif, nombre: contraparte }) : null;
    const equivalenteUsd = moneda === 'Bs' && tasaBcv?.tasa ? montoFinal / tasaBcv.tasa : null;
    const montosIlegibles = [
        ['Total de la factura o nota de débito', facturaTotalStr, tipo === 'iva' || tipo === 'islr'],
        ['Base imponible', baseStr, true],
        ['IVA de la factura', ivaStr, tipo === 'iva'],
        ['Monto exento / Sin derecho IVA', sinDerechoStr, tipo === 'iva' && sinDerechoStr.trim() !== ''],
        ['Tasa', tasaStr, moneda !== 'Bs'],
        ['% retenido', pctStr, esManual],
        ['Monto retenido', montoStr, esManual],
    ].filter(([, v, aplica]) => aplica && leerMonto(v) == null).map(([n]) => n);
    const entregaTardia = tipo === 'iva' ? avisoEntregaIvaTardia(facturaFecha, fechaRetencion, fechaEntrega) : null;
    async function emitir() {
        setError(null);
        if (bloqueo) {
            setError(bloqueo);
            return;
        }
        if (periodoCerrado) {
            setError(`El período fiscal (${nombrePeriodo(periodoCerrado)}) ya fue declarado ante el SENIAT. No se pueden registrar retenciones en períodos cerrados sin reapertura previa.`);
            return;
        }
        if (avisoFecha) {
            setError(avisoFecha);
            return;
        }
        if (avisoRegla) {
            setError(avisoRegla);
            return;
        }
        if (motivoNa?.requiereTexto && !motivoNaDetalle.trim()) {
            setError(`El motivo «${motivoNa.texto}» pide un detalle.`);
            return;
        }
        if (montosIlegibles.length) {
            setError(`No se entiende: ${montosIlegibles.join(', ')}. Escribe 1.234,56 o 1234,56.`);
            return;
        }
        if (montoFinal < 0) {
            setError('El monto no puede ser negativo.');
            return;
        }
        if (ceroSinMotivo) {
            setError(validarMotivoCero(pctFinal, montoFinal, observacion, tipo).mensaje ?? 'Escribe el motivo del 0 %.');
            return;
        }
        if (esManual && !contraparte.trim()) {
            setError('Indica quién te practicó la retención.');
            return;
        }
        if (!esManual && !proveedorId) {
            setError('Elige el proveedor al que le practicas la retención.');
            return;
        }
        if (textoRif) {
            setError(textoRif.error);
            return;
        }
        if (sinDocumento && !observacion.trim()) {
            setError('Sin documento del sistema: indica en la observación de dónde viene esta retención.');
            return;
        }
        if (moneda !== 'Bs' && !(tasa > 0)) {
            setError('Indica la tasa de cambio para convertir la retención a bolívares.');
            return;
        }
        if (tipo === 'igtf') {
            const falta = faltaEnLaCarga({ tipo, facturaNumero, facturaFecha });
            if (falta) {
                setError(falta);
                return;
            }
        }
        else {
            const falta = faltaEnDatosFactura({ nro: facturaNumero, control: facturaControl, fecha: facturaFecha }, hoyIso());
            if (falta) {
                setError(falta);
                return;
            }
        }
        const faltaFechaRet = faltaEnFechaRetencion(fechaRetencion, facturaFecha, hoyIso());
        if (faltaFechaRet) {
            setError(faltaFechaRet);
            return;
        }
        const faltaEntrega = faltaEnFechaEntrega(fechaEntrega, fechaRetencion, hoyIso());
        if (faltaEntrega) {
            setError(faltaEntrega);
            return;
        }
        if ((tipo === 'iva' || tipo === 'islr') && nDec(facturaTotalStr) < 0) {
            setError('El total de la factura o nota de débito no puede ser negativo.');
            return;
        }
        const faltaBase = faltaEnBaseImponible(esManual ? nDec(baseStr) : calculo.baseImponible);
        if (faltaBase) {
            setError(faltaBase);
            return;
        }
        const errBase1808 = errorBaseIncluyeIvaDecreto1808({
            tipo, direccion, base: esManual ? nDec(baseStr) : calculo.baseImponible,
            totalFactura: nDec(facturaTotalStr), ivaFactura: nDec(ivaStr),
        });
        if (errBase1808) {
            setError(errBase1808);
            return;
        }
        if (!esManual) {
            const tieneSoporte = Boolean(semilla.adjunto || precarga);
            const errorArchivo = validarArchivoFacturaObligatorio(tieneSoporte, archivo);
            if (errorArchivo) {
                setError(errorArchivo);
                return;
            }
            const errorDoc = validarDocumentoRespaldo(tipoArchivo, otroDetalle, !!archivo);
            if (errorDoc) {
                setError(errorDoc);
                return;
            }
        }
        if (precarga && !precarga.impuestos.includes(tipo)) {
            setError(`La factura ${precarga.facturaNumero || 'elegida'} ya no tiene ${rotuloImpuesto(tipo)} por retener.`);
            return;
        }
        setSaving(true);
        try {
            const periodo = periodoDe(facturaFecha);
            const nueva = {
                tipo, direccion, empresaId,
                docKind: semilla.docKind ?? 'manual',
                docId: semilla.docId ?? null, docCodigo: semilla.codigo ?? null,
                contraparteId: proveedorId || semilla.contraparteId || null,
                contraparteRif: rifCompleto ? formatearRif(rifCompleto) : (rif.trim() || null),
                contraparteNombre: contraparte.trim() || null,
                contraparteSujeto: tipo === 'iva' || tipo === 'igtf' ? null : sujeto,
                facturaNumero: facturaNumero.trim() || null,
                facturaControl: facturaControl.trim() || null,
                facturaFecha: facturaFecha || null,
                fechaRetencion,
                fechaEntrega,
                periodo, quincena: tipo === 'iva' ? quincenaDe(facturaFecha) : null,
                numeroComprobante: esManual ? (numero.trim() || null) : null,
                conceptoId: esManual ? null : (concepto?.id ?? null),
                conceptoNombre: esManual ? null : (concepto?.nombre ?? null),
                municipio: municipioDeLinea(tipo, config),
                moneda, tasa: moneda === 'Bs' ? null : tasa,
                facturaTotal: tipo === 'iva' || tipo === 'islr' ? nDec(facturaTotalStr) : null,
                baseImponible: esManual ? nDec(baseStr) : calculo.baseImponible,
                alicuota: esManual ? 0 : calculo.alicuota,
                impuesto: esManual ? nDec(ivaStr) : calculo.impuesto,
                impuestoCausado: tipo === 'iva'
                    ? (esManual ? nDec(ivaStr) : calculo.impuestoCausado)
                    : (nDec(ivaStr) > 0 ? nDec(ivaStr) : (calculo.impuesto > 0 ? calculo.impuesto : 0)),
                sinDerechoCreditoIva: tipo === 'iva' ? (sinDerechoStr.trim() ? nDec(sinDerechoStr) : 0) : null,
                porcentaje: pctFinal,
                sustraendo: esManual ? 0 : calculo.sustraendo,
                montoRetenido: montoFinal,
                observacion: [
                    supuesto && tipo === 'iva' ? `Retención al ${supuesto.pct} %: ${supuesto.texto}` : null,
                    tipoArchivo === 'Otro documento' && otroDetalle.trim() ? `Doc. respaldo: ${otroDetalle.trim()}` : null,
                    observacion.trim() || null,
                ].filter(Boolean).join(' · ') || null,
                actor, actorName,
                regla: !esManual && reglaCalc ? columnasDeRegla(reglaCalc) : null,
            };
            let r;
            if (elegida) {
                const res = await retenerDespues(elegida, [lineaRetenerDespues(nueva)], { actorName, valorUt: config.valorUt });
                const linea = res.lineas.find((l) => l.tipo === tipo) ?? res.lineas[0];
                if (!linea)
                    throw new Error('La base no devolvió la retención registrada.');
                r = linea;
            }
            else {
                r = await registrarRetencion(nueva, configEfectiva);
            }
            const tipoArchivoFinal = esManual
                ? 'Comprobante de retención recibido'
                : etiquetaDocumentoRespaldo(tipoArchivo, otroDetalle);
            if (archivo)
                await adjuntarComprobante(r.id, archivo, tipoArchivoFinal).catch(() => toast('La retención quedó registrada, pero el adjunto no subió: se puede adjuntar después', 'error'));
            notify(`${labelDireccion(direccion)} · ${labelImpuesto(tipo)} · ${monto(r.montoRetenido, r.moneda)}${r.numeroComprobante ? ` · ${r.numeroComprobante}` : ''}`, 'success', { link: '#/app/retenciones' });
            onHecho();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo registrar la retención.');
            setSaving(false);
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(Modal, { title: semilla.sustituyeAComprobante ? `Reemitir retención · sustituye a N° ${semilla.sustituyeAComprobante}` : 'Registrar retención', size: "lg", onClose: pedirCierre, footer: _jsxs(_Fragment, { children: [error && _jsxs("small", { style: { color: 'var(--danger)', marginRight: 'auto', maxWidth: '60%' }, children: ["No se registr\u00F3: ", error] }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: pedirCierre, disabled: saving, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void emitir(), disabled: saving, children: saving ? 'Guardando…' : (esCero ? 'Registrar retención (0 % justificado)' : `Registrar retención · ${moneda !== 'Bs' && tasa > 0 ? monto(montoBs, 'Bs') : monto(montoFinal, moneda)}`) })] }), children: _jsxs("div", { onChange: marcarSucio, children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.75rem' }, children: [_jsx("strong", { children: "Error:" }), " ", error] }), semilla.sustituyeAComprobante && (_jsxs("div", { className: "card", style: { borderColor: 'var(--primary)', background: 'rgba(255, 170, 0, 0.08)', marginBottom: '.75rem', padding: '.6rem .8rem', fontSize: '.84rem' }, children: [_jsx("strong", { style: { color: 'var(--primary)' }, children: "\u21BA Reemitiendo retenci\u00F3n:" }), " Se precargaron los datos de la retenci\u00F3n anulada ", _jsxs("b", { children: ["N\u00B0 ", semilla.sustituyeAComprobante] }), ". Ajusta los datos que requieran correcci\u00F3n y registra el nuevo comprobante oficial."] })), OFRECER_DIRECCION && (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFQui\u00E9n retuvo?" }), _jsx("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: DIRECCIONES.map((d) => {
                                        const noAdmite = !admiteDireccion(fichasImpuesto?.get(tipo), d.key);
                                        return (_jsxs("label", { className: "card", title: noAdmite ? `${labelImpuesto(tipo)} no admite «${d.label.toLowerCase()}» según su ficha.` : undefined, style: {
                                                margin: 0, padding: '.45rem .8rem', cursor: noAdmite ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '.4rem',
                                                borderColor: direccion === d.key ? 'var(--primary)' : 'var(--border)', opacity: noAdmite ? 0.5 : 1,
                                            }, children: [_jsx("input", { type: "radio", checked: direccion === d.key, disabled: !!elegida || noAdmite, onChange: () => setDireccion(d.key) }), _jsx("span", { style: { fontWeight: 600 }, children: d.label })] }, d.key));
                                    }) }), _jsx("small", { className: "hint muted", children: significadoRetencion(tipo, direccion) })] })), avisoFecha && (_jsx("div", { className: "card", style: { borderColor: 'var(--warning)', marginBottom: '.5rem' }, children: _jsx("small", { children: avisoFecha }) })), bloqueo && (_jsx("div", { className: "card", style: { borderColor: 'var(--warning)', marginBottom: '.5rem' }, children: _jsx("small", { children: bloqueo }) })), sinDocumento && !avisoSinDocDescartado && (_jsxs("div", { style: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '.6rem',
                                padding: '.55rem .85rem',
                                borderRadius: '8px',
                                background: 'rgba(245, 158, 11, 0.08)',
                                border: '1px solid rgba(245, 158, 11, 0.25)',
                                marginBottom: '.85rem',
                                fontSize: '.82rem',
                            }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', color: 'var(--text-normal)' }, children: [_jsx("span", { style: { fontSize: '1.05rem' }, children: "\uD83D\uDCC4" }), _jsxs("span", { children: [_jsx("strong", { children: "Factura directa / sin OC vinculada:" }), " Ingresa los datos fiscales impresos en la factura f\u00EDsica (N\u00B0, control, fecha, base e IVA) y adjunta el comprobante o soporte."] })] }), _jsx("button", { type: "button", onClick: descartarAvisoSinDoc, style: {
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--text-muted, #888)',
                                        fontSize: '1rem',
                                        cursor: 'pointer',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        lineHeight: 1,
                                    }, title: "Ocultar aviso", "aria-label": "Cerrar aviso", children: "\u2715" })] })), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 240px' }, children: [_jsx("label", { children: direccion === 'recibida' ? 'Agente de retención' : 'Sujeto retenido' }), elegida ? (_jsx("input", { className: "input", value: contraparte, readOnly: true, title: "Es el de la factura elegida: \u00ABCambiar\u00BB la suelta." })) : direccion === 'practicada' ? (_jsx(SearchSelect, { value: proveedorId, onChange: elegirProveedor, options: opcionesProveedor, placeholder: "Buscar proveedor por nombre o RIF\u2026", disabled: !!semilla.contraparteId })) : (_jsx("input", { className: "input", value: contraparte, onChange: (e) => setContraparte(e.target.value), placeholder: "Raz\u00F3n social" }))] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "RIF" }), direccion === 'practicada' || elegida ? (_jsx("input", { className: "input mono", value: rif, readOnly: true, placeholder: "Se toma del proveedor elegido" })) : (_jsx("input", { className: "input mono", value: rif, onChange: (e) => setRif(e.target.value.toUpperCase()), placeholder: "J-XXXXXXXX-X" })), textoRif && (_jsxs("small", { className: "hint", style: { color: 'var(--warning)' }, children: [textoRif.hint, direccion === 'practicada' && proveedorId && verProveedores && _jsxs(_Fragment, { children: [" ", _jsx("a", { href: `#${rutaFichaProveedor(proveedorId)}`, children: "Abrir la ficha" })] })] })), rifCompletado && (_jsxs("small", { className: "hint muted", children: ["Le faltaba el d\u00EDgito verificador: se registra como ", _jsx("b", { className: "mono", children: rifCompletado }), " (calculado).", direccion === 'practicada' && _jsxs(_Fragment, { children: [" Conviene completarlo tambi\u00E9n en la ficha del proveedor.", proveedorId && verProveedores && _jsxs(_Fragment, { children: [" ", _jsx("a", { href: `#${rutaFichaProveedor(proveedorId)}`, children: "Abrir la ficha" })] })] })] }))] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Impuesto" }), _jsx("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos ?? null)
                                        .filter((t) => (!precarga || precarga.impuestos.includes(t.key)) && admiteDireccion(fichasImpuesto?.get(t.key), direccion)).map((t) => {
                                        const noPuede = direccion === 'practicada' && !puedePracticarEmpresa(t.key, config);
                                        const motivoNoPuede = noPuede ? (empresaFicha ? `La empresa no practica retención de ${labelImpuesto(t.key)} según su régimen (Parámetros → Régimen).` : (motivoNoPuedePracticar(t.key, config) ?? '')) : undefined;
                                        return (_jsxs("label", { className: "card", title: motivoNoPuede, style: {
                                                margin: 0, padding: '.4rem .7rem', cursor: noPuede ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '.4rem',
                                                borderColor: tipo === t.key ? 'var(--primary)' : 'var(--border)', opacity: noPuede ? 0.5 : 1,
                                            }, children: [_jsx("input", { type: "radio", checked: tipo === t.key, onChange: () => setTipo(t.key) }), _jsx("span", { style: { fontWeight: 600 }, children: rotuloImpuesto(t.key) })] }, t.key));
                                    }) })] }), direccion === 'practicada' && tipo !== 'iva' && tipo !== 'igtf' && (_jsxs(_Fragment, { children: [tipo === 'islr' && (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFA qui\u00E9n se le retiene?" }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsx("select", { className: "select", style: { flex: '1 1 240px' }, value: sujeto, onChange: (e) => setSujeto(e.target.value), children: SUJETOS.filter((s) => s.key !== 'todos').map((s) => _jsx("option", { value: s.key, children: rotuloSujeto(s.key) }, s.key)) }), (() => {
                                                    const sug = sugerirSujetoPorRif(rif);
                                                    return sug ? (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setSujeto(sug.sujeto), title: `Según el RIF: ${rotuloSujeto(sug.sujeto)}`, children: "Sugerir por el RIF" })) : null;
                                                })()] }), _jsx("small", { className: "hint muted", children: "El porcentaje del ISLR cambia seg\u00FAn el sujeto: no es lo mismo una persona natural que una empresa. La letra del RIF sugiere el sujeto; verif\u00EDcalo antes de registrar." })] })), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: tipo === 'islr' ? 'Concepto del ISLR: qué se le paga al proveedor' : 'Actividad económica del proveedor (ordenanza)' }), _jsxs("select", { className: "select", value: conceptoId, onChange: (e) => setConceptoId(e.target.value), children: [!conceptosDelTipo.length && _jsx("option", { value: "", children: "\u2014 sin conceptos activos para este caso \u2014" }), conceptosDelTipo.map((c) => conceptoConAlicuotaEmpresa(c, configEfectiva)).map((c) => (_jsxs("option", { value: c.id, children: [c.codigo ? `${c.codigo} · ` : '', c.nombre, " \u2014 ", c.porcentaje, "%"] }, c.id)))] }), _jsxs("small", { className: "hint muted", children: [tipo === 'islr'
                                                    ? 'Por ejemplo: honorarios, servicios, fletes, arrendamiento. Define el % que se retiene.'
                                                    : 'La actividad por la que el proveedor factura. Define la alícuota que se retiene.', concepto?.fundamento ? ` ${concepto.fundamento}` : ''] })] })] })), direccion === 'practicada' && tipo === 'iva' && (_jsx(SupuestosIvaAcordeon, { motivos: motivos, supuestosIva: supuestosIva, pctGeneral: config.pctIvaGeneral, pctActual: supuesto?.pct ?? calculo.porcentaje, ivaFactura: nDec(ivaStr), moneda: moneda, onLimpiarMotivos: () => setMotivos({}), onChange: (codigo, valor) => setMotivos((prev) => ({ ...prev, [codigo]: valor })) })), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "N\u00B0 de factura" }), conR10 && (direccion === 'practicada' || elegida) ? (_jsx(BuscadorFactura, { valor: facturaNumero, onTexto: setFacturaNumero, proveedorId: proveedorId || null, empresaId: empresaId, onElegir: elegirFactura, elegida: elegida, onSoltar: () => setElegida(null) })) : (_jsx("input", { className: "input mono", value: facturaNumero, onChange: (e) => setFacturaNumero(e.target.value), placeholder: "N\u00FAmero fiscal (no el c\u00F3digo de la OC)" })), elegida && _jsx("small", { className: "hint muted", children: "Factura ya registrada: retienes sobre ella y sus datos quedan como est\u00E1n. \u00ABCambiar\u00BB la suelta." })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 130px' }, children: [_jsx("label", { children: "N\u00B0 de control" }), _jsx("input", { className: "input mono", value: facturaControl, readOnly: !!elegida, onChange: (e) => setFacturaControl(e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Fecha de la factura" }), _jsx("input", { className: "input", type: "date", value: facturaFecha, max: hoyIso(), readOnly: !!elegida, onChange: (e) => setFacturaFecha(e.target.value) }), _jsxs("small", { className: "hint muted", children: ["Define el per\u00EDodo", tipo === 'iva' ? ' y la quincena' : '', " y la tasa."] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Fecha de la retenci\u00F3n" }), _jsx("input", { className: "input", type: "date", value: fechaRetencion, max: hoyIso(), onChange: (e) => setFechaRetencion(e.target.value) }), _jsx("small", { className: "hint muted", children: "Emisi\u00F3n del comprobante. No cambia el per\u00EDodo." })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Fecha recibido / entrega (opcional)" }), _jsx("input", { className: "input", type: "date", value: fechaEntrega, min: fechaRetencion, max: hoyIso(), onChange: (e) => setFechaEntrega(e.target.value) }), _jsx("small", { className: "hint muted", children: "Puede quedar vac\u00EDa. Si se informa: Art. 16 de la 0054 (IVA) \u00B7 Art. 18.3 de la 0093." }), entregaTardia && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: entregaTardia })] })] }), periodoCerrado && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', color: 'var(--danger)', margin: '.3rem 0', padding: '.5rem .8rem', width: '100%' }, children: [_jsxs("strong", { children: ["\uD83D\uDD12 Per\u00EDodo Fiscal Cerrado (", nombrePeriodo(periodoCerrado), ")"] }), _jsxs("p", { style: { margin: '.2rem 0 0', fontSize: '.8rem' }, children: ["Este per\u00EDodo ya fue declarado y enterado ante el SENIAT el ", periodoCerrado.declaradoEn?.slice(0, 10), ". Para registrar retenciones en este lapso, el administrador debe reabrir el per\u00EDodo con justificaci\u00F3n en la pesta\u00F1a de Per\u00EDodos, o registrar la operaci\u00F3n en el per\u00EDodo corriente."] })] })), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 110px' }, children: [_jsx("label", { children: "Moneda de la factura" }), _jsxs("select", { className: "select", value: moneda, disabled: !!elegida, onChange: (e) => setMoneda(e.target.value), children: [_jsx("option", { value: "Bs", children: "Bs" }), _jsx("option", { value: "USD", children: "$" })] })] }), moneda !== 'Bs' && (_jsxs("div", { className: "form-row", style: { flex: '0 1 150px' }, children: [_jsx("label", { children: "Tasa BCV (Bs por $)" }), _jsx("input", { className: "input mono", value: tasaStr, onChange: (e) => setTasaStr(e.target.value), inputMode: "decimal", readOnly: tasaDeFactura != null || !facturaFecha || tasaBcv?.tasa != null, placeholder: facturaFecha ? 'Bs por cada $' : 'Automática' }), _jsx("small", { className: "hint muted", children: tasaDeFactura != null ? 'La tasa con que se registró la factura.' : tasaBcv?.nota ?? 'Para el equivalente en Bs, que es como se declara.' })] })), esManual ? (_jsxs("div", { className: "form-row", style: { flex: '1 1 170px' }, children: [_jsx("label", { children: "N\u00B0 del comprobante" }), _jsx("input", { className: "input mono", value: numero, onChange: (e) => setNumero(e.target.value), placeholder: "Seg\u00FAn el comprobante recibido" }), _jsx("small", { className: "hint muted", children: "El n\u00FAmero que le dio el agente de retenci\u00F3n. Escr\u00EDbelo tal como figura en el comprobante." })] })) : tipo !== 'igtf' ? (_jsxs("div", { className: "form-row", style: { flex: '1 1 200px' }, children: [_jsxs("label", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("span", { children: "N\u00B0 comprobante (correlativo)" }), _jsx("span", { className: "badge", style: { fontSize: '.68rem', padding: '1px 5px', background: 'var(--brand, #ff8a00)', color: '#000', fontWeight: 700 }, children: "AUTOM\u00C1TICO" })] }), _jsxs("div", { className: "input mono", style: {
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                background: 'var(--surface-sunken)',
                                                fontWeight: 700,
                                                color: 'var(--brand, #ff8a00)',
                                                letterSpacing: '.02em',
                                            }, title: esCero ? textoCero.titulo : (correlativoEstimado?.explicacion || 'Correlativo asignado según el impuesto'), children: [_jsx("span", { children: esCero ? textoCero.valor : (correlativoEstimado?.comprobante || 'Asignando…') }), _jsx("small", { className: "muted", style: { fontWeight: 400, fontSize: '.75rem' }, children: !esCero && correlativoEstimado ? `#${correlativoEstimado.numero}` : '' })] }), _jsx("small", { className: "hint muted", children: esCero ? textoCero.hint : (correlativoEstimado?.explicacion || `Correlativo asignado para ${rotuloImpuesto(tipo)}.`) })] })) : null, (tipo === 'iva' || tipo === 'islr') && (_jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Total factura / nota de d\u00E9bito" }), _jsx("input", { className: "input mono", value: facturaTotalStr, readOnly: !!elegida, onChange: (e) => setFacturaTotalStr(e.target.value), inputMode: "decimal" }), _jsx("small", { className: "hint muted", children: "Art. 18.8: puede ser distinto de la base sobre la que se calcula." })] })), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Base imponible" }), _jsx("input", { className: "input mono", value: baseStr, onChange: (e) => cambiarBase(e.target.value), inputMode: "decimal" }), tipo !== 'iva' && _jsx("small", { className: "hint muted", children: "El monto de la factura sin IVA, sobre el que se calcula la retenci\u00F3n." })] }), tipo === 'iva' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 130px' }, children: [_jsx("label", { children: "Monto del IVA de la factura" }), _jsx("input", { className: "input mono", value: ivaStr, onChange: (e) => setIvaStr(e.target.value), inputMode: "decimal" }), (() => {
                                            const sugerido = Math.round(nDec(baseStr) * 16) / 100;
                                            if (!(sugerido > 0))
                                                return _jsx("small", { className: "hint muted", children: "En dinero, no el %." });
                                            const pareceElPct = nDec(ivaStr) > 0 && nDec(ivaStr) <= 100 && Math.abs(nDec(ivaStr) - sugerido) > 1;
                                            return (_jsxs("small", { className: "hint", style: { color: pareceElPct ? 'var(--warning)' : undefined }, children: [pareceElPct ? '¿Escribiste el %? Va el monto. ' : 'En dinero, no el %. ', "16 % de la base = ", _jsx("b", { className: "mono", children: monto(sugerido, moneda) }), ' ', _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setIvaStr(numeroATexto(sugerido)), children: "Usar" })] }));
                                        })()] })), tipo === 'iva' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 170px' }, children: [_jsx("label", { children: "Monto exento / Sin derecho IVA" }), _jsx("input", { className: "input mono", value: sinDerechoStr, onChange: (e) => setSinDerechoStr(e.target.value), inputMode: "decimal", placeholder: "0,00" }), _jsx("small", { className: "hint muted", children: "Compras exentas o sin derecho a cr\u00E9dito fiscal IVA (va al comprobante)." })] })), esManual && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { flex: '0 1 110px' }, children: [_jsx("label", { children: "% retenido" }), _jsx("input", { className: "input mono", value: pctStr, onChange: (e) => setPctStr(e.target.value), inputMode: "decimal" })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "Monto retenido" }), _jsx("input", { className: "input mono", value: montoStr, onChange: (e) => setMontoStr(e.target.value), inputMode: "decimal", placeholder: String(Math.round(nDec(baseStr) * nDec(pctStr)) / 100) }), _jsx("small", { className: "hint muted", children: "Vac\u00EDo: se toma base \u00D7 %." })] })] }))] }), _jsxs("div", { className: "form-row", children: [esManual ? (_jsxs(_Fragment, { children: [_jsx("label", { children: "Comprobante de retenci\u00F3n recibido (PDF o imagen, si lo tienes)" }), _jsx("small", { className: "hint muted", children: "El comprobante que entreg\u00F3 quien practic\u00F3 la retenci\u00F3n." })] })) : (_jsxs(_Fragment, { children: [_jsxs("label", { style: { color: archivo || semilla.adjunto || precarga ? 'var(--text-normal)' : 'var(--danger, #ef4444)' }, children: ["Documento de respaldo (PDF o imagen) ", !semilla.adjunto && !precarga && _jsx("span", { style: { color: 'var(--danger, #ef4444)' }, children: "* OBLIGATORIO" })] }), _jsxs("select", { className: "select", value: tipoArchivo, onChange: (e) => {
                                                const val = e.target.value;
                                                setTipoArchivo(val);
                                                if (val !== 'Otro documento')
                                                    setOtroDetalle('');
                                            }, style: { marginBottom: '.3rem' }, children: [_jsx("option", { value: "", children: "\u2014 \u00BFQu\u00E9 documento es? \u2014" }), TIPOS_RESPALDO.map((t) => _jsx("option", { value: t, children: t }, t))] }), tipoArchivo === 'Otro documento' && (_jsxs("div", { style: { margin: '.3rem 0 .5rem', padding: '.5rem .6rem', background: 'rgba(255, 170, 0, 0.08)', border: '1px solid var(--primary)', borderRadius: '6px' }, children: [_jsx("label", { style: { fontSize: '.78rem', fontWeight: 600, color: 'var(--primary)', display: 'block', marginBottom: '.25rem' }, children: "Describe qu\u00E9 documento es (obligatorio para auditor\u00EDa)" }), _jsx("input", { className: "input", type: "text", value: otroDetalle, onChange: (e) => setOtroDetalle(e.target.value), placeholder: "Ej.: Contrato de comodato, Recibo de caja chica, Finiquito...", autoFocus: true }), _jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.2rem' }, children: "Describe claramente el documento para que conste en auditor\u00EDas y en el expediente fiscal." })] })), _jsx("small", { className: "hint muted", children: "El comprobante de retenci\u00F3n lo genera el sistema al registrar. Aqu\u00ED se adjunta la factura u otro respaldo." })] })), _jsx("input", { className: "input", type: "file", accept: "application/pdf,image/*", onChange: (e) => setArchivo(e.target.files?.[0] ?? null) }), archivo && _jsx("small", { className: "muted", children: archivo.name })] }), esCero ? (_jsxs("div", { className: "lfv8-motivo-0", children: [_jsx("label", { htmlFor: "lf-motivo-0", children: "Motivo del 0 %: \u00BFpor qu\u00E9 no se retiene? (obligatorio)" }), motivosNa.length > 0 && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBottom: '.4rem' }, children: [_jsxs("select", { className: "select", style: { flex: '1 1 240px' }, value: motivoNaId, onChange: (e) => elegirMotivoNa(e.target.value, ''), children: [_jsx("option", { value: "", children: "Elegir un motivo de la lista\u2026" }), motivosNa.map((m) => _jsx("option", { value: m.id, children: m.texto }, m.id))] }), motivoNa?.requiereTexto && (_jsx("input", { className: "input", style: { flex: '1 1 240px' }, placeholder: "Detalle (obligatorio para este motivo)", value: motivoNaDetalle, onChange: (e) => elegirMotivoNa(motivoNaId, e.target.value) }))] })), _jsx("textarea", { id: "lf-motivo-0", className: "input", value: observacion, onChange: (e) => { setMotivoNaId(''); setObservacion(e.target.value); }, placeholder: motivosNa.length ? 'O escríbelo aquí' : 'Ej.: el pago no supera el mínimo exento del ISLR' }), ceroSinMotivo && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: validarMotivoCero(pctFinal, montoFinal, observacion, tipo).mensaje })] })) : (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: sinDocumento ? 'Observación: ¿de dónde viene? (obligatoria)' : 'Observación' }), _jsx("input", { className: "input", value: observacion, onChange: (e) => setObservacion(e.target.value), placeholder: sinDocumento ? 'Ej.: compra pagada por caja chica, factura fuera del sistema' : undefined })] })), _jsxs("div", { className: "card", style: { borderColor: montoFinal > 0 ? 'var(--primary)' : 'var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'baseline' }, children: [_jsxs("div", { children: [_jsxs("div", { className: "muted", style: { fontSize: '.72rem' }, children: [direccion === 'recibida' ? 'Retención recibida' : 'Monto a retener', moneda !== 'Bs' ? ' · en Bs, que es lo que se declara y se entera al SENIAT' : ''] }), _jsx("div", { className: "mono", style: { fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }, children: moneda === 'Bs' ? monto(montoFinal, moneda) : (tasa > 0 ? monto(montoBs, 'Bs') : 'Falta la tasa') }), moneda !== 'Bs' && (_jsxs("div", { className: "muted mono", style: { fontSize: '.78rem' }, children: ["= ", monto(montoFinal, moneda), " en la moneda de la factura", tasa > 0 ? ` × ${tasaStr} Bs/$` : ''] })), moneda === 'Bs' && (_jsx("div", { className: "muted mono", style: { fontSize: '.78rem' }, children: equivalenteUsd != null
                                                        ? `≈ ${monto(equivalenteUsd, 'USD')} · ${tasaBcv?.nota ?? ''} Solo informativo.`
                                                        : (tasaBcv?.nota ?? 'Sin tasa BCV: sin equivalente en $.') }))] }), _jsxs("div", { className: "muted mono", style: { fontSize: '.78rem', textAlign: 'right' }, children: [(() => {
                                                    const enBs = (v) => (moneda !== 'Bs' && tasa > 0 ? ` · ${monto(enBolivares(v, moneda, tasa), 'Bs')}` : '');
                                                    const base = esManual ? nDec(baseStr) : calculo.baseImponible;
                                                    return (_jsxs(_Fragment, { children: [_jsxs("div", { children: ["Base ", monto(base, moneda), enBs(base)] }), !esManual && calculo.impuesto > 0 && _jsxs("div", { children: ["Impuesto ", monto(calculo.impuesto, moneda), enBs(calculo.impuesto)] })] }));
                                                })(), _jsxs("div", { children: ["Retenci\u00F3n ", pctFinal, "%"] }), !esManual && calculo.sustraendo > 0 && _jsxs("div", { children: ["Sustraendo \u2212", monto(calculo.sustraendo, moneda)] })] })] }), _jsx("p", { className: "muted", style: { margin: '.4rem 0 0', fontSize: '.8rem' }, children: esManual ? significadoRetencion(tipo, direccion) : calculo.explicacion }), direccion === 'recibida' && (() => {
                                    const aviso = avisoRetenidoSuperaBase(montoFinal, nDec(baseStr), nDec(ivaStr));
                                    return aviso ? _jsx("div", { className: "lfv8-alerta-media", style: { margin: '.4rem 0 0' }, children: _jsxs("span", { children: ["\u26A0\uFE0F ", aviso] }) }) : null;
                                })(), montosIlegibles.length > 0 && (_jsxs("p", { style: { margin: '.3rem 0 0', fontSize: '.8rem', color: 'var(--warning)' }, children: ["No se entiende ", montosIlegibles.join(', '), ": el c\u00E1lculo no los toma. Escribe 1.234,56 o 1234,56."] }))] }), _jsx("div", { className: "hint muted", style: { fontSize: '.74rem' }, children: direccion === 'practicada' && tipo !== 'igtf'
                                ? `Al registrar, la base le asigna el número de comprobante: ${rotuloSerie(correlativoEstimado?.formato ?? (!conV2R ? 'AAAAMM8' : fichasImpuesto?.get(tipo)?.serieFormato ?? formatoSerie(tipo))).toLowerCase()}. El número no se reusa.${facturaFecha && tipo === 'iva' ? ` Emitir y entregar el comprobante de IVA a más tardar dentro de los primeros 2 días hábiles del período siguiente (${fechaCorta(limiteEntregaComprobante(facturaFecha))}, sin contar feriados).` : ''}`
                                : 'Queda en el libro fiscal del período, con su comprobante imprimible.' })] }) }), dialogo] }));
}
const AJUSTES_PA = [
    { key: 'regimen', capa: 'ajustes', titulo: '📋 Régimen fiscal de la empresa', linea: 'Contribuyente Ordinario vs. Especial · Agente de retención de IVA, IGTF, ISLR e ISAE.',
        que: 'Las condiciones de la empresa ante el SENIAT y Alcaldía.', ingresa: 'Selector asistido: Ordinario (no retiene IVA) o Especial (designado por SENIAT), fecha y providencia.',
        efecto: 'Determina si la empresa retiene IVA (75 % / 100 %) y percibe IGTF (3 %) en facturas de compras.', noCambia: 'Las retenciones históricas ya emitidas.' },
    { key: 'motivos', capa: 'ajustes', titulo: '🏷️ Motivos de «No aplica»', linea: 'Las razones para marcar que una factura no lleva retención.',
        que: 'Las razones que se eligen al marcar que una factura no lleva retención.', ingresa: 'El texto del motivo y el impuesto en que se ofrece (o todos).',
        efecto: 'Se ofrecen al registrar una retención en 0 %, según el impuesto y la fecha de la factura.', noCambia: 'Lo ya registrado conserva el texto de su motivo, aunque el motivo se edite o se desactive.' },
    { key: 'entes', capa: 'ajustes', titulo: '🏛️ Entes y logos', linea: 'Quién recibe cada retención y el logo de su comprobante.',
        que: 'Los organismos que reciben cada retención y su logo en el comprobante.', ingresa: 'El nombre del ente, su logo y qué impuestos lo usan.',
        efecto: 'El comprobante de cada impuesto lleva el logo de su ente.', noCambia: 'Los comprobantes emitidos conservan el logo de su emisión.' },
    { key: 'perfiles', capa: 'ajustes', titulo: '👥 Perfiles fiscales de proveedores', linea: 'Tipo de contribuyente, persona, actividades y licencia de cada proveedor.',
        que: 'Los datos fiscales de cada proveedor que deciden qué se le retiene.', ingresa: 'Tipo de contribuyente, tipo de persona, residencia, actividades económicas y licencia.',
        efecto: 'Con estos datos se propone si cada retención aplica en las facturas pendientes.', noCambia: 'Las retenciones registradas y sus comprobantes conservan los datos con que se emitieron.' },
    { key: 'licencias', capa: 'ajustes', titulo: '📜 Tipos de licencia', linea: 'Los tipos de licencia de actividad económica que se eligen en el perfil.',
        que: 'Los tipos de licencia de actividad económica que se eligen en el perfil fiscal de cada proveedor.', ingresa: 'El nombre del tipo.',
        efecto: 'Son las opciones del tipo de licencia en el perfil fiscal de cada proveedor.', noCambia: 'Un perfil que ya tiene un tipo lo conserva, aunque el tipo se desactive.' },
    { key: 'empresa', capa: 'ajustes', titulo: '🏢 Datos de la empresa base', linea: 'Los datos del agente de retención que van en cada comprobante (single-empresa).',
        que: 'Los datos de la empresa que se imprimen en cada comprobante como agente de retención.', ingresa: 'Razón social, RIF, dirección fiscal, municipio, alícuota ISAE y timbre estadal.',
        efecto: 'Los comprobantes nuevos llevan estos datos.', noCambia: 'Los emitidos conservan los datos de su emisión. El régimen fiscal está en Ajustes avanzados.' },
    { key: 'compras', capa: 'ajustes', titulo: '🛒 Flujo de compras y kanban', linea: 'Estatus del kanban a abordar e impuestos a practicar.',
        que: 'Controla qué compras aparecen en «Por realizar» según su estatus en el Kanban y qué impuestos practica la empresa.',
        ingresa: 'Selección de estatus permitidos (Confirmada pagar, Pagada, etc.) y qué impuestos retiene la empresa (IVA, ISLR, ISAE).',
        efecto: 'Filtra las órdenes que entran a Retenciones y define si se exigen IVA, ISLR y/o ISAE.',
        noCambia: 'Las retenciones ya emitidas o registradas en el libro fiscal.' },
    { key: 'firma', capa: 'ajustes', titulo: '🖋️ Firma y sello', linea: 'La firma, el sello y el logo de la empresa en los comprobantes.',
        que: 'Las imágenes de la empresa que van en cada comprobante: logo, firma (con su firmante) y sello.', ingresa: 'Una imagen PNG o JPG de hasta 1 MB, vigente desde una fecha.',
        efecto: 'Los comprobantes nuevos llevan la versión vigente a su fecha de emisión. Sin imagen, el recuadro queda en blanco para firmar a mano.', noCambia: 'Los comprobantes emitidos conservan la versión con que salieron.' },
    { key: 'vencimientos', capa: 'ajustes', titulo: '⏰ Avisos de vencimiento', linea: 'Cuándo avisar de licencias, declaraciones y actividades que vencen.',
        que: 'Los avisos de lo que vence: licencias, declaraciones y actividades con fecha «hasta».', ingresa: 'Con cuántos días de anticipación se avisa y si los avisos están encendidos.',
        efecto: 'Cambia la lista de vencimientos de la cabecera y los avisos del registro.', noCambia: 'Ninguna fecha ni ningún monto: solo cuándo se avisa.' },
    { key: 'empresas_fiscal', capa: 'ajustes', titulo: '🏢 Gestión de empresas', linea: 'Empresas receptoras (multi-empresa), sincronización con Administración y ficha fiscal.',
        que: 'El catálogo y configuración de empresas receptoras: sincronizar desde Administración, altas, edición de RIF, datos fiscales y alícuota ISAE.',
        ingresa: 'Sincronizar desde Administración, crear empresas, editar RIF, dirección, alícuotas municipales y licencias.',
        efecto: 'Cada empresa tiene su propio libro, registro y comprobantes.',
        noCambia: 'Las retenciones ya emitidas.' },
    { key: 'buzon_telefono', capa: 'ajustes', titulo: '📱 Buzón / Vista teléfono', linea: 'Activar el buzón de facturas del teléfono y el padrón de empresas receptoras.',
        que: 'Si el buzón (vista teléfono) está disponible en el módulo y qué empresas reciben facturas.',
        ingresa: 'El interruptor de activación del buzón. (El padrón de empresas se edita acá y en el buzón.)',
        efecto: 'Enciende o apaga la pestaña del buzón y la vista de teléfono en Retenciones.', noCambia: 'Las facturas ya cargadas en el buzón.' },
];
const AVANZADOS_PA = [
    { key: 'impuestos', capa: 'avanzados', titulo: '⚖️ Impuestos y reglas', linea: 'Conceptos del ISLR: porcentaje por sujeto y si están activos.',
        que: 'El catálogo de conceptos del ISLR (Decreto 1.808).', ingresa: 'El porcentaje de cada concepto por sujeto y si está activo.',
        efecto: 'Cambia cuánto se retiene de ISLR en los registros nuevos.', noCambia: 'Lo ya registrado conserva su porcentaje y su monto.' },
    { key: 'valores', capa: 'avanzados', titulo: '💵 Valores', linea: 'Unidad Tributaria y porcentaje del IGTF.',
        que: 'Los valores que usan los cálculos: la Unidad Tributaria y el porcentaje del IGTF.', ingresa: 'El valor vigente. Todavía no guarda historial: el nuevo reemplaza al anterior.',
        efecto: 'Los registros nuevos se calculan con el valor guardado.', noCambia: 'Lo ya registrado conserva su monto.' },
    { key: 'supuestos', capa: 'avanzados', titulo: '📑 Supuestos del %', linea: 'Los casos que cambian el porcentaje retenido (el 100 % del IVA).',
        que: 'Los supuestos que llevan la retención a otro porcentaje, por impuesto y con vigencia.', ingresa: 'El texto del supuesto, el % que impone, desde cuándo rige y su fuente.',
        efecto: 'Al registrar, se ofrecen los supuestos vigentes a la fecha de la factura.', noCambia: 'Lo ya registrado conserva el texto del supuesto con que se retuvo.' },
    { key: 'numeracion', capa: 'avanzados', titulo: '🔢 Períodos y numeración', linea: 'Periodicidad, series de comprobantes y paso inicial de cada impuesto.',
        que: 'Cómo se agrupan las retenciones para declarar y cómo se numeran los comprobantes.', ingresa: 'Periodicidad, quién numera la serie, período en curso y último número del otro sistema.',
        efecto: 'Cambia los períodos por declarar y el número que se propone al registrar.', noCambia: 'Nunca se cambia dentro de un período declarado. Un número usado no se repite.' },
    { key: 'formatos', capa: 'avanzados', titulo: '🖨️ Formatos de impresión', linea: 'Textos, rótulos y columnas del comprobante de cada impuesto, por fecha.',
        que: 'Cómo se imprime el comprobante de cada impuesto: encabezado, nota legal, pie, rótulos, columnas y orientación.', ingresa: 'Una versión con su fecha «desde» y su motivo; o la vuelta al diseño de fábrica.',
        efecto: 'El comprobante usa la versión vigente a su fecha de emisión.', noCambia: 'Los datos de las retenciones: solo cambia cómo se imprimen.' },
    { key: 'interruptores', capa: 'avanzados', titulo: '⚙️ Interruptores de reglas', linea: 'Reglas del módulo que se encienden o se apagan sin programar.',
        que: 'Reglas del módulo que se encienden o se apagan sin programar.', ingresa: 'El valor de cada interruptor. Cada cambio pide confirmación.',
        efecto: 'Se aplica al momento en las propuestas y en el registro.', noCambia: 'Las retenciones registradas.' },
];
const CONECTADAS_PA = new Set(['empresa', 'licencias', 'impuestos', 'valores', 'regimen', 'compras']);
const CONECTADAS_R1 = new Set(['entes', 'firma', 'perfiles']);
const CONECTADAS_R6 = new Set(['motivos', 'supuestos']);
const CONECTADAS_R8 = new Set(['formatos']);
const TODAS_PA = Object.fromEntries([...AJUSTES_PA, ...AVANZADOS_PA].map((s) => [s.key, s]));
const DEF_VALORES_R3 = {
    key: 'valores', capa: 'avanzados', titulo: 'Valores con vigencia', linea: 'UT, % de IVA, alícuotas de IGTF, ISAE y estadal, cada uno con su fecha «desde».',
    que: 'Los valores que usan los cálculos: Unidad Tributaria, % de retención del IVA (general y art. 5) y alícuotas.',
    ingresa: 'Un valor nuevo con su fecha «desde», su fuente y el motivo. El anterior se conserva.',
    efecto: 'Cada retención se calcula con el valor vigente a la fecha de su factura.',
    noCambia: 'Lo ya registrado: cada retención guarda la UT con que se calculó.',
};
const AVISO_AVANZADOS = 'Estos cambios afectan cálculos, números o fechas de declaración. Lo ya emitido no cambia.';
export function ConfiguracionFiscalModal({ puedeEditar, onClose, editorFiscalEmpresas = null, empresasRegimen = [], empresaRegimenId = null, puedeBorrarRegimen = false }) {
    const [cfg, setCfg] = useState(CONFIG_RETENCION_DEFECTO);
    const [locales, setLocales] = useState({ municipal: 0, estadal: 0 });
    const [conceptos, setConceptos] = useState([]);
    const [capa, setCapa] = useState('inicio');
    const [seccion, setSeccion] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [ilegiblesPa, setIlegiblesPa] = useState({});
    const marcarPa = (campo, n, aplicar) => {
        setIlegiblesPa((m) => ({ ...m, [campo]: n == null }));
        if (n != null)
            aplicar(n);
    };
    const [r1, setR1] = useState(false);
    const [r2, setR2] = useState(false);
    const [r3, setR3] = useState(false);
    const [r6, setR6] = useState(false);
    const [r8, setR8] = useState(false);
    const [conBuzon, setConBuzon] = useState(false);
    useEffect(() => {
        void r8Disponible().then(setR8).catch(() => setR8(false));
        void r1Disponible().then(setR1).catch(() => setR1(false));
        void r2Disponible().then(setR2).catch(() => setR2(false));
        void r3Disponible().then(setR3).catch(() => setR3(false));
        void r6Disponible().then(setR6).catch(() => setR6(false));
        void buzonDisponible().then(setConBuzon).catch(() => setConBuzon(false));
    }, []);
    const visible = (s) => s.key === 'empresas_fiscal'
        ? editorFiscalEmpresas != null
        : s.key === 'buzon_telefono'
            ? conBuzon
            : CONECTADAS_PA.has(s.key) || (r1 && CONECTADAS_R1.has(s.key)) || (r6 && CONECTADAS_R6.has(s.key)) || (r8 && CONECTADAS_R8.has(s.key));
    const AJUSTES_VIS = AJUSTES_PA.filter(visible);
    const AVANZADOS_VIS = AVANZADOS_PA.filter(visible);
    const { marcarSucio: marcarSucioBase, pedirCierre, dialogo } = useDescartar(onClose, saving);
    const [hayCambios, setHayCambios] = useState(false);
    const marcarSucio = useCallback(() => {
        setHayCambios(true);
        marcarSucioBase();
    }, [marcarSucioBase]);
    const recargar = useCallback(async () => {
        const [c, l, cs] = await Promise.all([getConfigRetencion(), getAlicuotasLocales(), listConceptos(false)]);
        const vigente = await configDeFecha(c, new Date().toISOString().slice(0, 10), []).catch(() => c);
        setCfg(vigente);
        setLocales(l);
        setConceptos(cs);
    }, []);
    useEffect(() => {
        void recargar().catch((e) => setError(e instanceof Error ? e.message : 'No se pudieron leer los parámetros.'));
    }, [recargar]);
    const set = (k, v) => {
        marcarSucio();
        setCfg((p) => ({ ...p, [k]: v }));
    };
    const soloLectura = !puedeEditar;
    async function guardar() {
        const malos = Object.entries(ilegiblesPa).filter(([, mal]) => mal).map(([campo]) => campo);
        if (malos.length) {
            setError(`No se entiende ${malos.join(', ')}: escribe 1.234,56 o 1234,56.`);
            return;
        }
        const rifEmpresa = rifEmpresaParaGuardar(cfg.rif);
        if (rifEmpresa.error) {
            setError(rifEmpresa.error);
            return;
        }
        if (!r3) {
            const falta = faltaEnValoresSinR3({ valorUt: cfg.valorUt, pctIgtf: cfg.pctIgtf, municipal: locales.municipal, estadal: locales.estadal });
            if (falta) {
                setError(falta);
                return;
            }
        }
        setSaving(true);
        setError(null);
        try {
            await guardarConfigRetencion({ ...cfg, rif: rifEmpresa.rif || cfg.rif }, locales, { conservarRegimen: r1, conservarParametros: r3 });
            if (seccion === 'compras') {
                try {
                    const { guardarOActualizarCondicion } = await import('./agenteCondiciones.repository.js');
                    await guardarOActualizarCondicion({
                        impuestoClave: 'MUNICIPAL',
                        condicion: 'agente_retencion',
                        valor: cfg.retieneMunicipal === true,
                        desde: hoyVenezuela(),
                        motivo: cfg.retieneMunicipal === true
                            ? 'Activado ISAE Municipal en Flujo de compras (GT)'
                            : 'Desactivado ISAE Municipal en Flujo de compras (GT)',
                    }, 'sin-empresa');
                }
                catch { }
            }
            toast('Parámetros fiscales guardados', 'success');
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
            setSaving(false);
        }
    }
    function volver() {
        if (seccion) {
            setCapa(TODAS_PA[seccion].capa === 'avanzados' ? 'avanzados' : 'inicio');
            setSeccion(null);
        }
        else if (capa === 'avanzados') {
            setCapa('inicio');
        }
    }
    function resumen(k) {
        switch (k) {
            case 'empresa': return cfg.rif ? `RIF ${cfg.rif} · ${cfg.imprimirOriginalYCopia === true ? 'Original y Copia' : 'Solo Original'}` : 'Sin configurar';
            case 'empresas_fiscal': return cfg.multiempresaActivo !== false ? 'Multi-empresa activo · N empresas' : 'Modo Empresa Única · Anclado a GT';
            case 'compras': {
                const nEstados = cfg.estadosKanbanRetencion?.length ?? ESTADOS_KANBAN_RETENCION_DEFECTO.length;
                const imps = [
                    cfg.esAgenteRetencionIva ? 'IVA' : null,
                    cfg.retieneIslr !== false ? 'ISLR' : null,
                    cfg.retieneMunicipal === true ? 'ISAE' : null,
                ].filter(Boolean);
                return `${nEstados} estatus kanban · Retiene: ${imps.length ? imps.join(', ') : 'ninguno'}`;
            }
            case 'firma': return 'Logo, firma y sello para comprobantes';
            case 'buzon_telefono': return cfg.buzonActivo !== false ? 'Buzón activo · Recepción móvil' : 'Buzón desactivado';
            case 'regimen': {
                if (empresasRegimen.length > 1) {
                    const nombreAct = empresasRegimen.find((e) => e.id === empresaRegimenId)?.nombre;
                    return nombreAct ? `Configurado por empresa · Activa: ${nombreAct}` : `Configurado por empresa (${empresasRegimen.length})`;
                }
                const esEsp = cfg.esContribuyenteEspecial || cfg.esAgenteRetencionIva;
                return esEsp ? '⭐ Especial (Agente IVA · IGTF)' : '🏢 Ordinario (No retiene IVA · ISAE/ISLR)';
            }
            case 'valores': return `UT Bs ${cfg.valorUt} · IGTF ${cfg.pctIgtf} %`;
            case 'impuestos': return r2 ? 'Ficha de cada impuesto y conceptos del ISLR' : `${conceptos.length} conceptos`;
            default: return '';
        }
    }
    const capaActual = seccion ? TODAS_PA[seccion].capa : capa;
    const tituloModal = capaActual === 'avanzados' ? '⚙ Parámetros · Ajustes avanzados' : '⚙ Parámetros de retenciones';
    const seccionGuardable = seccion === 'empresa' || seccion === 'compras' || (seccion === 'regimen' && !(r1 && r3)) || (seccion === 'valores' && !r3) || hayCambios;
    return (_jsxs(_Fragment, { children: [_jsx(Modal, { title: tituloModal, size: "xl", className: "lfv8-modal-parametros", onClose: pedirCierre, footer: _jsxs(_Fragment, { children: [_jsx("span", { className: "hint muted", style: { fontSize: '.78rem', marginRight: 'auto' }, children: capaActual === 'avanzados' ? 'Edición: administración, o escritura en Retenciones (las dos capas).' : 'Edición: administración, o escritura en Retenciones.' }), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: pedirCierre, disabled: saving, children: "Cerrar" }), seccionGuardable && puedeEditar && (_jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void guardar(), disabled: saving, children: saving ? 'Guardando…' : 'Guardar' }))] }), children: _jsxs("div", { onChange: marcarSucio, children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.75rem' }, children: [_jsx("strong", { children: "Error:" }), " ", error] }), !seccion && capa === 'inicio' && (_jsxs(_Fragment, { children: [_jsx("h4", { className: "lfv8-pa-capa-t", children: "Ajustes" }), _jsx("p", { className: "lfv8-pa-capa-d", children: "Mantenimiento de todos los d\u00EDas. No cambian cu\u00E1nto se retiene, c\u00F3mo se numera ni cu\u00E1ndo se declara." }), _jsx("div", { className: "lfv8-pa-grid", children: AJUSTES_VIS.map((s) => (_jsxs("button", { type: "button", className: "lfv8-pa-btn", onClick: () => setSeccion(s.key), children: [_jsx("span", { className: "lfv8-pa-t", children: s.titulo }), _jsx("span", { className: "lfv8-pa-d", children: s.linea }), _jsx("span", { className: "lfv8-pa-r", children: resumen(s.key) })] }, s.key))) }), _jsxs("button", { type: "button", className: "lfv8-pa-avanzados", onClick: () => setCapa('avanzados'), children: [_jsx("span", { className: "lfv8-pa-t", children: "Ajustes avanzados" }), _jsxs("span", { className: "lfv8-pa-d", children: [AVANZADOS_VIS.map((s) => s.titulo).join(', '), "."] }), _jsxs("span", { className: "lfv8-pa-r", children: ["Cambian c\u00E1lculos, n\u00FAmeros o fechas de declaraci\u00F3n \u00B7 ", AVANZADOS_VIS.length, " secciones"] })] })] })), !seccion && capa === 'avanzados' && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "lfv8-pa-volver", onClick: volver, children: "\u2190 Par\u00E1metros" }), _jsxs("div", { className: "lfv8-pa-aviso", children: [_jsx("strong", { children: "Ajustes avanzados." }), " ", AVISO_AVANZADOS] }), _jsx("div", { className: "lfv8-pa-grid", children: AVANZADOS_VIS.map((s) => (_jsxs("button", { type: "button", className: "lfv8-pa-btn", onClick: () => setSeccion(s.key), children: [_jsx("span", { className: "lfv8-pa-t", children: s.titulo }), _jsx("span", { className: "lfv8-pa-d", children: s.linea }), _jsx("span", { className: "lfv8-pa-r", children: resumen(s.key) })] }, s.key))) })] })), seccion && (() => {
                            const def = seccion === 'valores' && r3 ? DEF_VALORES_R3 : TODAS_PA[seccion];
                            return (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.6rem', flexWrap: 'wrap', gap: '.5rem' }, children: [_jsx("button", { type: "button", className: "lfv8-pa-volver", onClick: volver, children: def.capa === 'avanzados' ? '← Volver a Ajustes avanzados' : '← Volver a Parámetros' }), _jsxs("span", { className: "hint muted", style: { fontSize: '.78rem' }, children: [def.capa === 'avanzados' ? 'Ajustes avanzados' : 'Ajustes', " \u203A ", def.titulo] })] }), def.capa === 'avanzados' && _jsx("div", { className: "lfv8-pa-aviso", style: { marginTop: '.2rem' }, children: AVISO_AVANZADOS }), _jsx("h4", { className: "lfv8-pa-sec-t", children: def.titulo }), _jsxs("details", { style: { marginBottom: '.9rem', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: 10, padding: '.55rem .85rem', background: 'rgba(255, 255, 255, 0.015)' }, children: [_jsxs("summary", { style: { cursor: 'pointer', fontSize: '.82rem', color: '#94a3b8', userSelect: 'none' }, children: ["\uD83D\uDCA1 ", _jsx("strong", { children: "Gu\u00EDa normativa:" }), " ", def.linea, " ", _jsx("span", { style: { color: 'var(--primary)', textDecoration: 'underline', marginLeft: '.5rem', fontSize: '.76rem' }, children: "Ver detalles" })] }), _jsxs("dl", { className: "lfv8-pa-que", style: { marginTop: '.5rem', marginBottom: 0 }, children: [_jsx("dt", { children: "Qu\u00E9 es" }), _jsx("dd", { children: def.que }), _jsx("dt", { children: "Qu\u00E9 se ingresa" }), _jsx("dd", { children: def.ingresa }), _jsx("dt", { children: "Qu\u00E9 efecto tiene" }), _jsx("dd", { children: def.efecto }), _jsx("dt", { children: "Qu\u00E9 no cambia" }), _jsx("dd", { children: def.noCambia })] })] }), soloLectura && (_jsx("div", { className: "hint muted", style: { marginBottom: '.6rem', fontSize: '.82rem' }, children: "Para cambiar los par\u00E1metros fiscales hace falta permiso de escritura en Retenciones." })), seccion === 'empresa' && (_jsxs("fieldset", { disabled: soloLectura, style: { border: 0, padding: 0, margin: 0 }, children: [empresasRegimen.length > 1 && (_jsxs("p", { className: "hint muted", style: { fontSize: '.82rem', margin: '0 0 .6rem' }, children: ["Con varias empresas, los datos fiscales de cada una se editan en ", _jsx("strong", { children: "Config fiscal por empresa" }), ". Aqu\u00ED van los datos de la empresa base (single-empresa)."] })), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 220px' }, children: [_jsx("label", { children: "Raz\u00F3n social" }), _jsx("input", { className: "input", value: cfg.razonSocial ?? '', onChange: (e) => set('razonSocial', e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "RIF" }), _jsx("input", { className: "input mono", value: cfg.rif ?? '', onChange: (e) => set('rif', e.target.value), placeholder: "J-XXXXXXXX-X" })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 260px' }, children: [_jsx("label", { children: "Direcci\u00F3n fiscal" }), _jsx("input", { className: "input", value: cfg.direccionFiscal ?? '', onChange: (e) => set('direccionFiscal', e.target.value) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 200px' }, children: [_jsx("label", { children: "Correo electr\u00F3nico institucional" }), _jsx("input", { type: "email", className: "input", value: cfg.email ?? '', onChange: (e) => set('email', e.target.value), placeholder: "" }), _jsx("small", { className: "hint muted", children: "Se imprime en los comprobantes fiscales de retenci\u00F3n." })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: "Municipio" }), _jsx("input", { className: "input", value: cfg.municipio ?? '', onChange: (e) => set('municipio', e.target.value) }), _jsx("small", { className: "hint muted", children: "Define qu\u00E9 ordenanza de ISAE aplica." })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: "N\u00B0 Licencia Municipal / RIM" }), _jsx("input", { className: "input", value: cfg.licenciaMunicipal ?? '', onChange: (e) => set('licenciaMunicipal', e.target.value), placeholder: "Ej. 123456 / RIM-001" }), _jsx("small", { className: "hint muted", children: "Requerido en comprobantes de retenci\u00F3n ISAE." })] }), !r3 && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Al\u00EDcuota municipal (ISAE, %)" }), _jsx(CampoMonto, { valor: locales.municipal, decimales: 2, onValor: (n) => marcarPa('la alícuota municipal', n, (v) => setLocales((l) => ({ ...l, municipal: v }))) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "Al\u00EDcuota estadal (timbre fiscal, %)" }), _jsx(CampoMonto, { valor: locales.estadal, decimales: 2, onValor: (n) => marcarPa('el timbre estadal', n, (v) => setLocales((l) => ({ ...l, estadal: v }))) })] })] }))] }), _jsxs("div", { className: "card", style: { marginTop: '.8rem', background: 'var(--bg-2)', border: '1px solid var(--border)' }, children: [_jsx("strong", { style: { display: 'block', marginBottom: '.35rem', fontSize: '.88rem' }, children: "\uD83D\uDCC4 Emisi\u00F3n de Comprobantes de Retenci\u00F3n" }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', cursor: 'pointer', fontWeight: 600 }, children: [_jsx("input", { type: "checkbox", checked: cfg.imprimirOriginalYCopia === true, onChange: (e) => set('imprimirOriginalYCopia', e.target.checked) }), _jsx("span", { children: "Imprimir Original y Copia (P\u00E1gina 1: Sujeto Retenido \u00B7 P\u00E1gina 2: Agente de Retenci\u00F3n)" })] }), _jsx("p", { className: "muted", style: { margin: '.35rem 0 0', fontSize: '.8rem', lineHeight: 1.4 }, children: "Cumplimiento de Providencias SENIAT (SNAT/2025/000054 IVA y Art. 24 D. 1808 ISLR). Si se desactiva, el comprobante se emitir\u00E1 en una sola p\u00E1gina (Solo Original)." }), _jsx("div", { style: { display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '.5rem', paddingTop: '.5rem', borderTop: '1px solid var(--border)' }, children: [['incluirLogo', 'Incluir logo'], ['incluirFirma', 'Incluir firma'], ['incluirSello', 'Incluir sello']].map(([campo, etiqueta]) => (_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer', fontSize: '.84rem' }, children: [_jsx("input", { type: "checkbox", checked: cfg[campo] !== false, onChange: (e) => set(campo, e.target.checked) }), _jsx("span", { children: etiqueta })] }, campo))) }), _jsx("p", { className: "muted", style: { margin: '.35rem 0 0', fontSize: '.78rem' }, children: "Se estampan si est\u00E1n cargados en Par\u00E1metros \u2192 Firma y sello. Al exportar se puede quitar alguno para un PDF puntual sin cambiar esta configuraci\u00F3n." })] }), r3 && _jsx("p", { className: "hint muted", style: { fontSize: '.82rem' }, children: "Las al\u00EDcuotas del ISAE y del timbre estadal est\u00E1n en Ajustes avanzados \u203A Valores con vigencia." }), _jsx("p", { className: "hint muted", style: { fontSize: '.82rem' }, children: "El r\u00E9gimen fiscal (agente de retenci\u00F3n de IVA, contribuyente especial) est\u00E1 en Ajustes avanzados \u203A R\u00E9gimen fiscal de la empresa." }), _jsx("p", { className: "hint muted", style: { fontSize: '.82rem' }, children: "Los estatus de \u00F3rdenes de compra e impuestos retenidos se configuran en Ajustes \u203A Flujo de compras y kanban." })] })), seccion === 'compras' && (_jsxs("fieldset", { disabled: soloLectura, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "card", style: { background: 'var(--bg-2)', marginBottom: '1rem', border: '1px solid var(--border)' }, children: [_jsx("strong", { style: { display: 'block', marginBottom: '.35rem', fontSize: '.92rem' }, children: "\uD83C\uDFDB\uFE0F Retenci\u00F3n de Impuesto Municipal (ISAE) en compras (SD-BIZ)" }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', cursor: 'pointer', fontWeight: 600 }, children: [_jsx("input", { type: "checkbox", checked: cfg.retieneMunicipal === true, onChange: (e) => set('retieneMunicipal', e.target.checked) }), _jsx("span", { children: "SD-BIZ practica retenciones de Impuesto Municipal (ISAE) a proveedores de compras" })] }), _jsxs("p", { className: "muted", style: { margin: '.35rem 0 0', fontSize: '.8rem', lineHeight: 1.4 }, children: ["Aplica \u00FAnicamente a SD-BIZ (flujo de compras). Para activar o desactivar el ISAE de otras empresas (MGG, MTO, etc.), usa ", _jsx("strong", { children: "Ajustes avanzados \u203A R\u00E9gimen fiscal" }), " o ", _jsx("strong", { children: "Gesti\u00F3n de empresas" }), "."] })] }), _jsxs("div", { className: "card", style: { background: 'var(--bg-2)', border: '1px solid var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.5rem', marginBottom: '.5rem' }, children: [_jsxs("div", { children: [_jsx("strong", { style: { display: 'block', fontSize: '.92rem' }, children: "\uD83C\uDFF7\uFE0F Estatus del Kanban de Compras a abordar en Retenciones" }), _jsx("span", { className: "muted", style: { fontSize: '.8rem' }, children: "Solo las \u00F3rdenes de compra en estos estatus aparecer\u00E1n en \u00ABPor realizar\u00BB." })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => set('estadosKanbanRetencion', ESTADOS_KANBAN_RETENCION_DEFECTO), children: "Restablecer habituales" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => set('estadosKanbanRetencion', [
                                                                            'oc_aprobada', 'pagada', 'por_recibir', 'recibida', 'cuenta_abierta', 'finalizada',
                                                                        ]), children: "Marcar todos" })] })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '.5rem', marginTop: '.5rem' }, children: [
                                                            { key: 'oc_aprobada', label: 'Confirmada pagar', desc: 'OC autorizada y lista para pago por Tesorería.' },
                                                            { key: 'pagada', label: 'Pagada', desc: 'OC con pago total o abono registrado en Tesorería.' },
                                                            { key: 'por_recibir', label: 'Por recibir', desc: 'OC pagada con recepción pendiente en almacén/obra.' },
                                                            { key: 'recibida', label: 'Recibida', desc: 'Mercancía o servicio recibido a satisfacción.' },
                                                            { key: 'cuenta_abierta', label: 'Crédito', desc: 'Compra a crédito pendiente de saldo.' },
                                                            { key: 'finalizada', label: 'Finalizada', desc: 'OC culminada con soporte de factura cargado.' },
                                                        ].map((opt) => {
                                                            const seleccionados = cfg.estadosKanbanRetencion ?? ESTADOS_KANBAN_RETENCION_DEFECTO;
                                                            const checked = seleccionados.includes(opt.key);
                                                            const badge = badgeEstatusKanban(opt.key);
                                                            return (_jsxs("label", { style: {
                                                                    display: 'flex', alignItems: 'flex-start', gap: '.55rem', padding: '.55rem .7rem',
                                                                    borderRadius: 'var(--r-md)', background: checked ? 'var(--bg-1)' : 'transparent',
                                                                    border: `1px solid ${checked ? 'var(--border)' : 'var(--border-subtle, #333)'}`,
                                                                    cursor: 'pointer', transition: 'all .15s ease',
                                                                }, children: [_jsx("input", { type: "checkbox", checked: checked, style: { marginTop: '.2rem' }, onChange: (e) => {
                                                                            const s = new Set(seleccionados);
                                                                            if (e.target.checked)
                                                                                s.add(opt.key);
                                                                            else
                                                                                s.delete(opt.key);
                                                                            set('estadosKanbanRetencion', Array.from(s));
                                                                        } }), _jsxs("div", { style: { flex: 1 }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { className: badge.className, style: { fontSize: '.68rem', padding: '1px 5px', lineHeight: 1.2 }, children: badge.label }), _jsx("strong", { style: { fontSize: '.84rem' }, children: opt.label })] }), _jsx("div", { className: "muted", style: { fontSize: '.75rem', marginTop: '.2rem', lineHeight: 1.3 }, children: opt.desc })] })] }, opt.key));
                                                        }) }), _jsxs("p", { className: "hint muted", style: { fontSize: '.78rem', marginTop: '.75rem', lineHeight: 1.4 }, children: ["\u2139\uFE0F ", _jsx("strong", { children: "Exclusi\u00F3n permanente:" }), " Las \u00F3rdenes con estatus ", _jsx("em", { children: "Cancelada" }), ", ", _jsx("em", { children: "Desistida por proveedor" }), " o ", _jsx("em", { children: "Rechazada" }), " nunca se abordan para retenci\u00F3n por norma contable y tributaria."] })] })] })), seccion === 'regimen' && (_jsxs("fieldset", { disabled: soloLectura, style: { border: 0, padding: 0, margin: 0 }, children: [r1 && (_jsx(ParametrosRegimen, { puedeEditar: puedeEditar, empresas: empresasRegimen, empresaIdInicial: empresaRegimenId, puedeBorrar: puedeBorrarRegimen, onRegimenCambiado: () => void recargar() })), _jsxs("div", { className: "card", style: { background: 'var(--bg-2)' }, children: [r3 && _jsx("p", { className: "muted", style: { margin: 0, fontSize: '.82rem' }, children: "Los porcentajes de retenci\u00F3n del IVA (general y art. 5) est\u00E1n en Ajustes avanzados \u203A Valores con vigencia." }), !r3 && (_jsxs(_Fragment, { children: [r1 && _jsx("p", { className: "muted", style: { margin: '0 0 .5rem', fontSize: '.82rem' }, children: "Porcentajes de retenci\u00F3n del IVA (se guardan con el bot\u00F3n Guardar):" }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { children: "% general" }), _jsx("select", { className: "select", value: cfg.pctIvaGeneral, onChange: (e) => set('pctIvaGeneral', Number(e.target.value)), children: PORCENTAJES_IVA.map((p) => _jsxs("option", { value: p, children: [p, "%"] }, p)) })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 200px', margin: 0 }, children: [_jsx("label", { children: "% en los supuestos del art. 5" }), _jsx("select", { className: "select", value: cfg.pctIvaEspecial, onChange: (e) => set('pctIvaEspecial', Number(e.target.value)), children: PORCENTAJES_IVA.map((p) => _jsxs("option", { value: p, children: [p, "%"] }, p)) })] })] }), _jsx("small", { className: "hint muted", children: "La retenci\u00F3n de IVA solo admite 75 % y 100 %." })] }))] })] })), seccion === 'valores' && r3 && _jsx(ParametrosValores, { puedeEditar: puedeEditar }), seccion === 'valores' && !r3 && (_jsx("fieldset", { disabled: soloLectura, style: { border: 0, padding: 0, margin: 0 }, children: _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 180px' }, children: [_jsx("label", { children: "Valor de la Unidad Tributaria (Bs)" }), _jsx(CampoMonto, { valor: cfg.valorUt, decimales: 2, onValor: (n) => marcarPa('el valor de la UT', n, (v) => set('valorUt', v)) }), _jsxs("small", { className: "hint muted", children: ["Define el ", _jsx("strong", { children: "sustraendo" }), " y el m\u00EDnimo del ISLR de personas naturales. Sin esto, el sustraendo queda en cero."] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { children: "% de IGTF" }), _jsx(CampoMonto, { valor: cfg.pctIgtf, decimales: 2, onValor: (n) => marcarPa('el % de IGTF', n, (v) => set('pctIgtf', v)) }), _jsx("small", { className: "hint muted", children: "3% vigente; la ley admite entre 2% y 8%." })] })] }) })), seccion === 'impuestos' && (() => {
                                        const catalogo = _jsx(CatalogoConceptos, { conceptos: conceptos, puedeEditar: puedeEditar, onCambio: () => void recargar().catch(() => { }) });
                                        return r2 ? _jsx(ParametrosImpuestos, { puedeEditar: puedeEditar, conceptosIslr: catalogo }) : catalogo;
                                    })(), r6 && seccion === 'motivos' && _jsx(ParametrosMotivos, { puedeEditar: puedeEditar }), r6 && seccion === 'supuestos' && _jsx(ParametrosSupuestos, { puedeEditar: puedeEditar }), r8 && seccion === 'formatos' && _jsx(ParametrosFormatos, { puedeEditar: puedeEditar }), r1 && seccion === 'entes' && _jsx(ParametrosEntes, { puedeEditar: puedeEditar }), r1 && seccion === 'firma' && (_jsx(ParametrosFirmaSello, { puedeEditar: puedeEditar, empresaIdInicial: empresaRegimenId, empresas: empresasRegimen })), r1 && seccion === 'perfiles' && _jsx(ParametrosPerfiles, { puedeEditar: puedeEditar, onIrALicencias: () => setSeccion('licencias') }), seccion === 'licencias' && _jsx(SeccionLicencias, { puedeEditar: puedeEditar }), seccion === 'empresas_fiscal' && editorFiscalEmpresas, seccion === 'buzon_telefono' && (_jsxs("fieldset", { disabled: soloLectura, style: { border: 0, padding: 0, margin: 0 }, children: [_jsxs("div", { className: "card", style: { background: 'var(--bg-2)', border: '1px solid var(--border)' }, children: [_jsx("strong", { style: { display: 'block', marginBottom: '.35rem', fontSize: '.88rem' }, children: "\uD83D\uDCE5 Buz\u00F3n de facturas / Vista tel\u00E9fono" }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', cursor: 'pointer', fontWeight: 600 }, children: [_jsx("input", { type: "checkbox", checked: cfg.buzonActivo !== false, onChange: (e) => set('buzonActivo', e.target.checked) }), _jsx("span", { children: "Activar el buz\u00F3n y la vista de tel\u00E9fono en Retenciones" })] }), _jsx("p", { className: "muted", style: { margin: '.35rem 0 0', fontSize: '.8rem', lineHeight: 1.4 }, children: "Si se desactiva, se ocultan la pesta\u00F1a \u00ABBuz\u00F3n M\u00F3vil\u00BB y el acceso \u00AB\uD83D\uDCF1 Tel\u00E9fono\u00BB del m\u00F3dulo. Las facturas ya cargadas no se tocan." })] }), _jsx("p", { className: "hint muted", style: { fontSize: '.82rem' }, children: "El padr\u00F3n de empresas receptoras se gestiona en el buz\u00F3n; su edici\u00F3n unificada aqu\u00ED llega en una pr\u00F3xima actualizaci\u00F3n." })] }))] }));
                        })()] }) }), dialogo] }));
}
function SeccionLicencias({ puedeEditar }) {
    const [tipos, setTipos] = useState(null);
    const [nuevo, setNuevo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        listTiposLicencia().then(setTipos).catch((e) => setError(e instanceof Error ? e.message : 'No se pudieron leer los tipos de licencia.'));
    }, []);
    async function guardar(lista, aviso) {
        setGuardando(true);
        setError(null);
        try {
            await guardarTiposLicencia(lista);
            setTipos(lista);
            toast(aviso, 'success');
            return true;
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar.');
            return false;
        }
        finally {
            setGuardando(false);
        }
    }
    async function agregar() {
        const nombre = nuevo.trim();
        if (!nombre || !tipos)
            return;
        if (await guardar([...tipos, { id: crypto.randomUUID(), nombre, activo: true }], 'Tipo de licencia agregado'))
            setNuevo('');
    }
    if (!tipos && !error)
        return _jsx("p", { className: "muted", children: "Cargando\u2026" });
    return (_jsxs("fieldset", { disabled: !puedeEditar || guardando, style: { border: 0, padding: 0, margin: 0 }, children: [error && _jsx("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.5rem' }, children: _jsx("small", { children: error }) }), tipos && tipos.length === 0 && _jsx("p", { className: "muted", style: { fontSize: '.84rem' }, children: "Todav\u00EDa no hay tipos de licencia. Agrega el primero." }), _jsx("div", { style: { display: 'grid', gap: '.35rem' }, children: (tipos ?? []).map((t) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.4rem .6rem', borderRadius: 'var(--r-md)', background: 'var(--bg-1)', opacity: t.activo ? 1 : .5 }, children: [_jsxs("span", { style: { flex: 1, fontSize: '.86rem' }, children: [t.nombre, !t.activo && _jsx("small", { className: "muted", children: " \u00B7 desactivado" })] }), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void guardar((tipos ?? []).map((x) => x.id === t.id ? { ...x, activo: !x.activo } : x), t.activo ? 'Tipo desactivado' : 'Tipo activado'), children: t.activo ? 'Desactivar' : 'Activar' }))] }, t.id))) }), puedeEditar && tipos && (_jsxs("div", { style: { display: 'flex', gap: '.5rem', marginTop: '.5rem' }, children: [_jsx("input", { className: "input", style: { flex: 1 }, placeholder: "Nuevo tipo de licencia (p. ej.: Permanente, Provisional)", value: nuevo, onChange: (e) => setNuevo(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter')
                            void agregar(); } }), _jsx("button", { type: "button", className: "btn", onClick: () => void agregar(), disabled: !nuevo.trim(), children: "Agregar" })] })), _jsx("p", { className: "hint muted", style: { fontSize: '.78rem', marginTop: '.5rem' }, children: "Ning\u00FAn tipo se borra: se desactiva y deja de ofrecerse." })] }));
}
function CatalogoConceptos({ conceptos, puedeEditar, onCambio }) {
    const [edit, setEdit] = useState(null);
    const [pct, setPct] = useState('');
    const [busca, setBusca] = useState('');
    const visiblesCat = conceptos.filter((c) => buscaEn(busca, c.codigo, c.nombre, labelSujeto(c.sujeto), TIPOS_IMPUESTO.find((t) => t.key === c.tipo)?.corto));
    async function guardarPct(c) {
        const porcentaje = pct.trim() ? leerMonto(pct) : null;
        if (porcentaje == null) {
            toast('No se entiende el porcentaje: escribe, por ejemplo, 3 o 1,5.', 'error');
            return;
        }
        const fueraDeRango = faltaEnPctConcepto(porcentaje);
        if (fueraDeRango) {
            toast(fueraDeRango, 'error');
            return;
        }
        try {
            await guardarConcepto({ ...c, porcentaje });
            toast(`«${c.nombre}» quedó en ${numeroATexto(porcentaje)} % para ${labelSujeto(c.sujeto).toLowerCase()}`, 'success');
            setEdit(null);
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar', 'error');
        }
    }
    async function activar(c) {
        const hermanos = conceptos.filter((x) => x.tipo === 'islr' && x.codigo === c.codigo).length;
        if (c.activo && hermanos > 1
            && !window.confirm(`El código ${c.codigo} se desactiva entero: deja de ofrecerse para sus ${hermanos} sujetos. ¿Continuar?`))
            return;
        try {
            await activarConcepto(c.id, !c.activo);
            onCambio();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cambiar', 'error');
        }
    }
    return (_jsxs(_Fragment, { children: [_jsxs("p", { className: "hint muted", style: { marginTop: 0, fontSize: '.82rem' }, children: ["Los conceptos de ", _jsx("strong", { children: "ISLR" }), " vienen del ", _jsx("strong", { children: "Decreto 1.808" }), ", un porcentaje por sujeto. El", _jsx("strong", { children: " ISAE" }), " y el ", _jsx("strong", { children: "timbre estadal" }), " salen de la ordenanza del municipio y de la ley del estado: su al\u00EDcuota se cambia en \u00ABDatos de la empresa\u00BB."] }), _jsxs("div", { className: "lf-campo-q", style: { marginBottom: '.5rem', maxWidth: 360 }, children: [_jsx("input", { type: "search", className: "input", value: busca, onChange: (e) => setBusca(e.target.value), placeholder: "Buscar en el cat\u00E1logo: c\u00F3digo, concepto o sujeto", "aria-label": "Buscar en el cat\u00E1logo" }), busca && _jsx("button", { type: "button", className: "lf-limpiar", "aria-label": "Limpiar la b\u00FAsqueda", onClick: () => setBusca(''), children: "\u00D7" })] }), _jsx("div", { className: "table-wrap", style: { maxHeight: 420, overflow: 'auto' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Tipo" }), _jsx("th", { children: "Concepto" }), _jsx("th", { children: "Sujeto" }), _jsx("th", { style: { textAlign: 'right' }, children: "%" }), _jsx("th", { children: "Nota" }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [!visiblesCat.length && (_jsx("tr", { children: _jsx("td", { colSpan: 6, className: "muted", style: { textAlign: 'center', padding: '.6rem' }, children: "Ning\u00FAn concepto coincide con la b\u00FAsqueda" }) })), visiblesCat.map((c) => (_jsxs("tr", { style: { opacity: c.activo ? 1 : 0.5 }, children: [_jsx("td", { children: _jsx("span", { className: "badge", children: TIPOS_IMPUESTO.find((t) => t.key === c.tipo)?.corto ?? rotuloImpuesto(c.tipo) }) }), _jsxs("td", { children: [c.codigo ? _jsxs("span", { className: "muted mono", children: [c.codigo, " \u00B7 "] }) : null, c.nombre, c.aplicaSustraendo && _jsxs("div", { className: "muted", style: { fontSize: '.7rem' }, children: ["con sustraendo \u00B7 m\u00EDnimo ", c.baseMinimaUt, " UT"] }), c.basePct !== 100 && _jsxs("div", { className: "muted", style: { fontSize: '.7rem' }, children: ["base: ", c.basePct, "% del pago"] })] }), _jsx("td", { className: "muted", style: { fontSize: '.76rem' }, children: labelSujeto(c.sujeto) }), _jsx("td", { className: "mono", style: { textAlign: 'right', fontWeight: 700 }, children: edit?.id === c.id ? (_jsx("input", { className: "input mono", style: { width: 80 }, value: pct, onChange: (e) => setPct(e.target.value), inputMode: "decimal", autoFocus: true })) : `${c.porcentaje}%` }), _jsx("td", { className: "muted", style: { fontSize: '.72rem' }, children: c.fundamento ?? '—' }), _jsx("td", { style: { whiteSpace: 'nowrap' }, children: puedeEditar && c.tipo === 'islr' && (edit?.id === c.id ? (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-sm btn-primary", onClick: () => void guardarPct(c), title: "Guardar el porcentaje", "aria-label": "Guardar el porcentaje", children: "\u2713" }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => setEdit(null), title: "Cancelar", "aria-label": "Cancelar", children: "\u2715" })] })) : (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => { setEdit(c); setPct(numeroATexto(c.porcentaje)); }, title: "Cambiar el porcentaje", children: "\u270E" }), _jsx("button", { className: "btn btn-sm btn-ghost", title: c.activo ? 'Desactivar el código' : 'Activar el código', onClick: () => void activar(c), children: c.activo ? '🚫' : '✓' })] }))) })] }, c.id)))] })] }) })] }));
}
