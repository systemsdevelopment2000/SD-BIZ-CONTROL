import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { BannerRecordatorioJornada, ConfigRecordatorioJornadaModal, useRecordatorioJornada, } from './../../shared/ui/RecordatorioJornada.js';
import { ReporteDiarioRetencionesModal } from './ReporteDiarioRetencionesModal.js';
import { mensajeRetencion, datosMensajeDeRetenciones } from './mensajeRetencion.js';
import { rotuloCortoImpuesto } from './estadoRetencion.js';
import { skuVisible } from '#fiscal-producto';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from './../../shared/ui/EmptyState.js';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { conEsperaOperacion } from '#fiscal-producto';
import { documentosDeBuzon } from './../libroFiscal/documentosBuzon.repository.js';
import { previewArchivo } from '#fiscal-producto';
import { notify } from '#fiscal-producto';
import { money, num, dateTime } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { useSession } from '#fiscal-producto';
import { usePermissions } from '#fiscal-producto';
import { labelCondicionPago } from '#fiscal-producto';
import { listRetencionesPendientes, listRetencionesHechas, listOrdenesPorIds, finalizarRetencion, urlRetencion, comprobantesDeOrden, labelRetencionModo, labelRetencionMomento, TIPOS_RETENCION, } from './retenciones.repository.js';
import { cargarSoportesFisicos, guardarSoporteFisico } from './soporteFisico.repository.js';
import { listUsuarios } from '#fiscal-producto';
import { badgeEstatusKanban, badgeImpuestoOrden } from './retencionesKanban.js';
import { urlSoporteCola } from './soporteCola.js';
import { estadoRetencionDeOrden, badgeEstadoRetencion, textoPago } from './estadoRetencion.js';
import { montosPagadosDeOrdenes } from './pagoOrden.repository.js';
import { LibroFiscalView, ConfiguracionFiscalModal, RegistrarRetencionModal } from './../libroFiscal/LibroFiscal.js';
import { getConfigRetencion, listRetenciones, tipoAGt, tipoDeGt } from './../libroFiscal/retencionesFiscal.repository.js';
import { formatoParaImprimir } from './../libroFiscal/formatos.repository.js';
import { diaVE } from '#fiscal-producto';
import { listImpuestos } from './../libroFiscal/impuestos.repository.js';
import { soloImpuestosActivos, filtrarActivos } from './impuestosVista.js';
import { noAplicaDisponible, noAplicaPorOrden } from './../libroFiscal/noAplica.repository.js';
import { resolverImpuestosPracticaEmpresa } from './../libroFiscal/practicaEmpresa.js';
import { NoAplicaModal } from './../libroFiscal/NoAplicaModal.js';
import { PeriodosRetencion } from './../libroFiscal/PeriodosRetencion.js';
import { AuditoriaRetenciones } from './../libroFiscal/AuditoriaRetenciones.js';
import { RegistrarFacturaRetencion } from './../libroFiscal/RegistrarFacturaRetencion.js';
import { semillaFacturaDesdeBuzon, semillaFacturaDesdeOrden, semillaFacturaDesdeOrdenArchivo } from './../libroFiscal/semillasRetencion.js';
import { cargarSemillaDeFacturaOrigen, facturasPorRegistrar, cargarDatosDirectosPorIds } from './../libroFiscal/documentosOrigen.repository.js';
import { ColaPorHacerView } from './ColaPorHacerView.js';
import { construirColaPorHacer } from './colaPorHacer.js';
import { construirListaRealizadas } from './realizadas.js';
import { v3Disponible } from './../libroFiscal/periodosRetencion.repository.js';
import { buzonDisponible } from './../libroFiscal/disponibilidad.js';
import { CONFIG_RETENCION_DEFECTO, TIPOS_IMPUESTO, configDesdeFicha, puedePracticar } from './../libroFiscal/retencionesCalculo.js';
import { hoyVE } from '#fiscal-producto';
import { aplicarFiltros, conteoOpcion, paginar } from './../libroFiscal/listas.js';
import { BarraLista, Paginador } from './../libroFiscal/ListaControles.js';
import { ReportesView } from './ReportesView.js';
import { BuzonFacturasExternasView } from './BuzonFacturasExternasView.js';
import { listFacturasBuzon, ultimaCreacionBuzon, actualizarEstatusFacturaBuzon } from './facturasBuzon.repository.js';
import { lanzarAvisoFactura, yaFueAvisadaFactura } from './notificacionesDispositivo.js';
import { useEmpresaActual, esEmpresaGt } from './empresaActual.js';
import { rifValido } from './../../shared/lib/rif.js';
import { list as listProveedores, insert as insertProveedor } from '#fiscal-producto';
import { EmpresaActualSelector } from './EmpresaActualSelector.js';
import { EditorFichasFiscalesEmpresa } from './EditorFichasFiscalesEmpresa.js';
import { ReintegrosPendientesView } from './ReintegrosPendientesView.js';
import { listarReintegrosRetenciones, sincronizarReintegrosRetenciones, TABLA_REINTEGROS_RETENCIONES } from './reintegrosRetenciones.repository.js';
import { empresaReintegro } from './reintegrosRetenciones.js';
import { Link } from '#fiscal-producto';
import './../libroFiscal/libroFiscal.css';
import './../libroFiscal/libroFiscalV8.css';
import { norm } from './../../shared/lib/texto.js';
const CLAVE_BUZON_VISTO = 'gt.retenciones.buzon.visto';
function leerBuzonVisto() {
    try {
        return localStorage.getItem(CLAVE_BUZON_VISTO);
    }
    catch {
        return null;
    }
}
function guardarBuzonVisto(v) {
    try {
        localStorage.setItem(CLAVE_BUZON_VISTO, v);
    }
    catch { }
}
export function RetencionesPage() {
    const { user } = useSession();
    const { can, appUser, puedeVista, isAdmin } = usePermissions();
    const canWrite = can('retenciones', 'escritura');
    const actor = user?.email ?? 'sistema';
    const actorName = appUser?.nombre ?? null;
    const [vista, setVista] = useState('agrupada');
    const [parametros, setParametros] = useState(false);
    const [configFiscal, setConfigFiscal] = useState(CONFIG_RETENCION_DEFECTO);
    const [pendientes, setPendientes] = useState([]);
    const [hechas, setHechas] = useState([]);
    const [libroPracticadas, setLibroPracticadas] = useState([]);
    const [realizadaSel, setRealizadaSel] = useState(null);
    const [facturasCompras, setFacturasCompras] = useState([]);
    const [facturasBuzon, setFacturasBuzon] = useState([]);
    const [registradas, setRegistradas] = useState(new Map());
    const [pagosOc, setPagosOc] = useState(new Map());
    const [soportesFisicos, setSoportesFisicos] = useState({});
    const [usuariosDirectorio, setUsuariosDirectorio] = useState([]);
    const [todasOrdenes, setTodasOrdenes] = useState([]);
    const [directosExtra, setDirectosExtra] = useState(new Map());
    useEffect(() => {
        listUsuarios()
            .then((us) => setUsuariosDirectorio(us.map((u) => ({ id: u.id, email: u.email, nombre: u.nombre }))))
            .catch(() => { });
    }, []);
    const [conV3, setConV3] = useState(false);
    useEffect(() => { v3Disponible().then(setConV3).catch(() => setConV3(false)); }, []);
    const [conBuzon, setConBuzon] = useState(false);
    useEffect(() => { buzonDisponible().then(setConBuzon).catch(() => setConBuzon(false)); }, []);
    const { multiempresa, empresas, empresaId, empresaActual, setEmpresaId, refrescar: refrescarEmpresas } = useEmpresaActual(configFiscal.multiempresaActivo !== false);
    const empresaFicha = multiempresa && empresaActual && !esEmpresaGt(empresaActual) ? empresaActual : null;
    const esGt = empresaFicha == null;
    const esEspecialEmpresa = empresaActual
        ? Boolean(empresaActual.esContribuyenteEspecial)
        : (esGt ? (configFiscal.esContribuyenteEspecial === true) : false);
    const buzonVisible = conBuzon && configFiscal.buzonActivo !== false;
    const [buzonNuevas, setBuzonNuevas] = useState(0);
    const buzonVistoRef = useRef(leerBuzonVisto());
    const buzonUltimaRef = useRef('');
    const prevUltimaBuzonAlertaRef = useRef(null);
    const refrescarBuzonNuevas = useCallback(async (emitirAlerta = false) => {
        try {
            const facs = await listFacturasBuzon();
            const facsEmpresa = multiempresa && empresaId
                ? facs.filter((f) => f.empresaId === empresaId || (empresaId === empresaPrincipal().id && !f.empresaId))
                : facs;
            const ultima = ultimaCreacionBuzon(facsEmpresa);
            buzonUltimaRef.current = ultima;
            if (buzonVistoRef.current === null) {
                buzonVistoRef.current = ultima;
                guardarBuzonVisto(ultima);
            }
            const visto = buzonVistoRef.current ?? '';
            setBuzonNuevas(facsEmpresa.filter((f) => f.createdAt > visto).length);
            if (emitirAlerta && prevUltimaBuzonAlertaRef.current !== null && ultima > prevUltimaBuzonAlertaRef.current && facsEmpresa.length > 0) {
                const facReciente = facsEmpresa[0];
                if (!yaFueAvisadaFactura(facReciente.id)) {
                    lanzarAvisoFactura(facReciente, { conSonido: true });
                    notify(`🧾 Factura recibida de ${facReciente.proveedorNombre || 'Proveedor'}: ${facReciente.facturaNumero || 'S/N'}`, 'info', {
                        push: true,
                        modulo: 'retenciones',
                        link: '/app/retenciones',
                        dedup_key: `buzon:${facReciente.id}`,
                        detail: `Monto: ${facReciente.moneda === 'USD' ? '$' : 'Bs'} ${Number(facReciente.montoTotal || 0).toLocaleString('es-VE', { minimumFractionDigits: 2 })}`,
                    });
                }
            }
            prevUltimaBuzonAlertaRef.current = ultima;
        }
        catch { }
    }, [multiempresa, empresaId]);
    useEffect(() => { if (conBuzon)
        void refrescarBuzonNuevas(false); }, [conBuzon, refrescarBuzonNuevas, empresaId]);
    const marcarBuzonVisto = useCallback(() => {
        if (buzonUltimaRef.current) {
            buzonVistoRef.current = buzonUltimaRef.current;
            guardarBuzonVisto(buzonUltimaRef.current);
        }
        setBuzonNuevas(0);
    }, []);
    const [loading, setLoading] = useState(true);
    const [sel, setSel] = useState(null);
    const [registrar, setRegistrar] = useState(null);
    const [registrarFactura, setRegistrarFactura] = useState(null);
    const [verReporteDia, setVerReporteDia] = useState(false);
    const [verConfigAviso, setVerConfigAviso] = useState(false);
    const recJornada = useRecordatorioJornada({
        modulo: 'retenciones',
        tieneEscritura: canWrite,
        isAdmin,
        departamento: appUser?.departamento,
    });
    const esDestinatarioAviso = recJornada.habilitadoAviso;
    const [focoLibro, setFocoLibro] = useState(null);
    const [buzonEnRegistro, setBuzonEnRegistro] = useState(null);
    const [conNoAplica, setConNoAplica] = useState(false);
    useEffect(() => { noAplicaDisponible().then(setConNoAplica).catch(() => setConNoAplica(false)); }, []);
    const [noAplica, setNoAplica] = useState(null);
    const [practica, setPractica] = useState(null);
    const [practicaClaves, setPracticaClaves] = useState(null);
    const cargarPractica = useCallback(() => {
        const claves = [
            ...IMPUESTOS_PENDIENTES.map((t) => tipoAGt(t.key)),
            'IGTF',
            'ESTADAL',
        ];
        resolverImpuestosPracticaEmpresa(claves, hoyVE(), empresaId ?? empresaPrincipal().id, esEspecialEmpresa)
            .then((s) => {
            setPracticaClaves(s);
            setPractica(s ? new Set(IMPUESTOS_PENDIENTES.map((t) => t.key).filter((k) => s.has(tipoAGt(k)))) : null);
        })
            .catch(() => { setPracticaClaves(null); setPractica(null); });
    }, [empresaId, esEspecialEmpresa]);
    useEffect(() => { cargarPractica(); }, [cargarPractica]);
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
    const [fDesde, setFDesde] = useState('');
    const [fHasta, setFHasta] = useState('');
    const [fTipo, setFTipo] = useState('');
    const [fTesoreria, setFTesoreria] = useState('');
    const [fOrigenRealizada, setFOrigenRealizada] = useState('');
    const [fTexto, setFTexto] = useState('');
    const [orden, setOrden] = useState('reciente');
    const [pag, setPag] = useState(1);
    const [tam, setTam] = useState(25);
    const [reintegrosCount, setReintegrosCount] = useState(0);
    const limpiarFiltros = () => { setFDesde(''); setFHasta(''); setFTipo(''); setFTesoreria(''); setFOrigenRealizada(''); setFTexto(''); };
    useEffect(() => { setPag(1); }, [vista, fDesde, fHasta, fTipo, fTesoreria, fOrigenRealizada, fTexto, orden]);
    const reload = useCallback(async () => {
        await refrescarEmpresas?.();
        const cfg = await getConfigRetencion().catch(() => CONFIG_RETENCION_DEFECTO);
        setConfigFiscal(cfg);
        const [p, h, libro, fc, fb, sf, reintegrosBase] = await Promise.all([
            listRetencionesPendientes(cfg.estadosKanbanRetencion).catch(() => []),
            listRetencionesHechas().catch(() => []),
            listRetenciones({ direccion: 'practicada' }).catch(() => []),
            facturasPorRegistrar().catch(() => []),
            listFacturasBuzon().catch(() => []),
            cargarSoportesFisicos().catch(() => ({})),
            listarReintegrosRetenciones().catch((e) => { toast(e instanceof Error ? e.message : 'No se pudieron leer los reintegros.', 'error'); return []; }),
        ]);
        setReintegrosCount(reintegrosBase.filter((r) => r.estado === 'esperando_reintegro' && empresaReintegro(r.empresaId) === empresaReintegro(empresaId)).length);
        const reg = new Map();
        for (const r of libro) {
            if (!r.docId)
                continue;
            const s = reg.get(r.docId) ?? new Set();
            s.add(r.tipo);
            reg.set(r.docId, s);
        }
        const ordenesMap = new Map();
        for (const item of [...p, ...h]) {
            if (item?.orden?.id)
                ordenesMap.set(item.orden.id, item);
        }
        const missingOcIds = Array.from(new Set(fc.filter((f) => f.origen.tipo === 'oc' && !ordenesMap.has(f.origen.id)).map((f) => f.origen.id)));
        const [ordenesExtra, directos] = await Promise.all([
            missingOcIds.length > 0 ? listOrdenesPorIds(missingOcIds).catch(() => []) : Promise.resolve([]),
            cargarDatosDirectosPorIds(fc).catch(() => new Map()),
        ]);
        for (const item of ordenesExtra) {
            if (item?.orden?.id)
                ordenesMap.set(item.orden.id, item);
        }
        const todas = Array.from(ordenesMap.values());
        const origenIds = [...new Set([...todas.map((i) => i.orden.id), ...fc.map((f) => f.origen.id)])];
        const na = await noAplicaPorOrden(origenIds).catch(() => new Map());
        try {
            const docsBuzon = await documentosDeBuzon(fb.filter((b) => b.estatus === 'recibida' || b.estatus === 'en_revision').map((b) => b.id));
            for (const [id, doc] of docsBuzon) {
                const resueltos = new Set(Object.entries(doc.decisiones).filter(([, d]) => d === 'no_aplica').map(([k]) => tipoDeGt(k)));
                for (const clave of Object.keys(doc.retenido))
                    resueltos.add(tipoDeGt(clave));
                reg.set(`buzon-${id}`, resueltos);
            }
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudieron leer las decisiones del buzón', 'error');
        }
        for (const [id, tipos] of na) {
            const s = reg.get(id) ?? new Set();
            for (const t of tipos)
                s.add(t);
            reg.set(id, s);
        }
        setPendientes(p);
        setHechas(h);
        setLibroPracticadas(libro);
        setRegistradas(reg);
        setFacturasCompras(fc);
        setFacturasBuzon(fb);
        setSoportesFisicos(sf);
        setTodasOrdenes(todas);
        setDirectosExtra(directos);
        const idsPagadas = [...p, ...h].filter((i) => i.orden.retencion_pagada).map((i) => i.orden.id);
        setPagosOc(await montosPagadosDeOrdenes(idsPagadas).catch(() => new Map()));
    }, [empresaId]);
    useEffect(() => {
        if (!canWrite)
            return;
        void sincronizarReintegrosRetenciones().then(() => reload()).catch((e) => toast(e instanceof Error ? e.message : 'La migración de reintegros no terminó; los originales locales se conservan.', 'error'));
    }, [canWrite, reload]);
    const cambiarSoporteFisico = useCallback(async (item, recibido, entregadoPor, tipo) => {
        const ordenId = item.rawOrdenItem?.orden.id || (item.rawFacturaOrigen?.origen.tipo === 'oc' ? item.rawFacturaOrigen.origen.id : null);
        const tipoFinal = tipo !== undefined ? tipo : (recibido ? 'original' : null);
        setSoportesFisicos((prev) => ({
            ...prev,
            [item.id]: {
                recibido,
                tipo: tipoFinal,
                entregadoPor: entregadoPor.trim(),
                recibidoEn: recibido ? (prev[item.id]?.recibidoEn || new Date().toISOString()) : undefined,
                recibidoPor: recibido ? (prev[item.id]?.recibidoPor || actor) : undefined,
                actualizadoEn: new Date().toISOString(),
            },
            ...(ordenId ? {
                [`orden-${ordenId}`]: {
                    recibido,
                    tipo: tipoFinal,
                    entregadoPor: entregadoPor.trim(),
                    recibidoEn: recibido ? (prev[`orden-${ordenId}`]?.recibidoEn || new Date().toISOString()) : undefined,
                    recibidoPor: recibido ? (prev[`orden-${ordenId}`]?.recibidoPor || actor) : undefined,
                    actualizadoEn: new Date().toISOString(),
                },
            } : {}),
        }));
        try {
            const nuevo = await guardarSoporteFisico(item.id, {
                recibido,
                tipo: tipoFinal,
                entregadoPor,
                usuarioEmail: actor,
            });
            setSoportesFisicos(nuevo);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar el soporte físico', 'error');
        }
    }, [actor]);
    useEffect(() => {
        let cancel = false;
        setLoading(true);
        reload().catch(() => { }).finally(() => { if (!cancel)
            setLoading(false); });
        return () => { cancel = true; };
    }, [reload]);
    useRealtime(['sd_gt_ordenes', 'retenciones', TABLA_REINTEGROS_RETENCIONES, 'retencion_decisiones', 'retencion_agente_condiciones', 'parametros', 'retencion_impuestos',
        'adjuntos_directos', 'retencion_documento_origenes',
        ...(conBuzon ? ['retencion_facturas_externas'] : [])], () => {
        cargarImpuestosActivos();
        void reload();
        cargarPractica();
        if (conBuzon)
            void refrescarBuzonNuevas(true);
    });
    const colaPorHacer = useMemo(() => construirColaPorHacer({
        empresaId,
        esGt,
        facturasBuzon,
        facturasCompras,
        pendientesOrdenes: pendientes,
        todasOrdenes,
        directosExtra,
        soportesFisicos,
        registradas,
        practica,
        configFiscal,
        impuestosActivos: impuestosActivos?.claves ?? null,
    }), [empresaId, esGt, facturasBuzon, facturasCompras, pendientes, todasOrdenes, directosExtra, soportesFisicos, registradas, practica, configFiscal, impuestosActivos]);
    async function abrirDesdeFactura(f) {
        const item = f.origen.tipo === 'oc' ? todasOrdenes.find((i) => i.orden.id === f.origen.id) : undefined;
        if (item) {
            setRegistrarFactura(semillaFacturaDesdeOrdenArchivo(f, item));
            return;
        }
        const semilla = await cargarSemillaDeFacturaOrigen(f);
        setRegistrarFactura(semilla);
    }
    function fichaDeBuzon(empId) {
        const e = empresas.find((x) => x.id === empId);
        return e && !esEmpresaGt(e) ? e : null;
    }
    async function abrirDesdeBuzon(fac) {
        const rif = (fac.proveedorRif ?? '').trim();
        let contraparteId;
        if (rif) {
            const lista = await listProveedores().catch(() => []);
            const existe = lista.find((p) => (p.rif ?? '').trim().toUpperCase() === rif.toUpperCase());
            if (existe) {
                contraparteId = existe.id;
            }
            else if (rifValido(rif)) {
                const nuevo = await insertProveedor({ rif, razon_social: (fac.proveedorNombre || rif).trim(), categorias: [], estado: 'activo', origen: 'nacional' }).catch(() => null);
                contraparteId = nuevo?.id;
            }
        }
        setBuzonEnRegistro(fac);
        try {
            const doc = (await documentosDeBuzon([fac.id])).get(fac.id);
            setRegistrarFactura({ ...semillaFacturaDesdeBuzon(fac, contraparteId), documento: doc });
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir la factura del buzón', 'error');
        }
    }
    function abrirEnLibro(item) {
        const desde = item.fecha && /^\d{4}-\d{2}/.test(item.fecha) ? `${item.fecha.slice(0, 7)}-01` : '';
        const origenId = item.rawFacturaOrigen?.origen?.id ?? item.rawOrdenItem?.orden?.id ?? null;
        const etiqueta = [item.codigo, item.proveedorRif].filter(Boolean).join(' · ') || item.proveedorNombre;
        setFocoLibro({
            texto: item.rawBuzon ? (item.rawBuzon.facturaNumero || item.proveedorRif || item.proveedorNombre) : (item.codigo || item.proveedorRif || item.proveedorNombre),
            buzonId: item.rawBuzon?.id,
            desde,
            origenIds: origenId ? [origenId] : [],
            titulo: etiqueta,
        });
        setVista('agrupada');
    }
    const proveedorIdsPendientes = useMemo(() => new Set(colaPorHacer.map((i) => i.rawOrdenItem?.orden.proveedor_id).filter(Boolean)), [colaPorHacer]);
    const itemsRealizados = useMemo(() => construirListaRealizadas({
        empresaId,
        esGt,
        libroPracticadas,
        hechasOrdenes: hechas,
        todasOrdenes,
        facturasBuzon,
        directosExtra,
    }), [empresaId, esGt, libroPracticadas, hechas, todasOrdenes, facturasBuzon, directosExtra]);
    const baseLista = useMemo(() => {
        const txt = norm(fTexto);
        return itemsRealizados.filter((item) => {
            const fin = (item.fechaRealizada ?? '').slice(0, 10);
            if (fDesde && fin && fin < fDesde)
                return false;
            if (fHasta && fin && fin > fHasta)
                return false;
            if (fDesde && !fin)
                return false;
            if (txt && !item.busquedaTexto.includes(txt))
                return false;
            return true;
        });
    }, [itemsRealizados, fDesde, fHasta, fTexto]);
    const filtrosLista = useMemo(() => [
        {
            campo: 'tesoreria', etiqueta: 'Tesorería', valor: fTesoreria,
            opciones: [['pagada', 'Pagada'], ['por_pagar', 'Por pagar']],
            pasa: (item, v) => (v === 'pagada' ? item.pagada : !item.pagada),
        },
        {
            campo: 'tipo', etiqueta: 'Tipo de retención', valor: fTipo,
            opciones: soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos).map((t) => [t.key, t.label]),
            pasa: (item, v) => item.tipos.includes(v),
        },
        {
            campo: 'origen', etiqueta: 'Origen', valor: fOrigenRealizada,
            opciones: [
                ['oc', 'OC'],
                ['servicio_directo', 'Servicio'],
                ['compra_directa', 'Compra directa'],
                ['buzon', 'Buzón Móvil'],
                ['manual', 'Manual'],
            ],
            pasa: (item, v) => item.origenTipo === v,
        },
    ], [fTesoreria, fTipo, fOrigenRealizada, impuestosActivos]);
    const filas = useMemo(() => {
        const xs = aplicarFiltros(baseLista, filtrosLista);
        const reciente = (a, b) => String(b.fechaRealizada).localeCompare(String(a.fechaRealizada));
        xs.sort(orden === 'antiguo' ? (a, b) => -reciente(a, b)
            : orden === 'proveedor' ? (a, b) => (a.proveedorNombre ?? '').localeCompare(b.proveedorNombre ?? '') || reciente(a, b)
                : reciente);
        return xs;
    }, [baseLista, filtrosLista, orden]);
    const pagina = useMemo(() => paginar(filas, pag, tam), [filas, pag, tam]);
    const controles = filtrosLista.map((f) => ({
        campo: f.campo, etiqueta: f.etiqueta, valor: f.valor,
        total: aplicarFiltros(baseLista, filtrosLista.filter((o) => o.campo !== f.campo)).length,
        opciones: f.opciones.map(([v, t]) => ({ valor: v, texto: t, cuenta: conteoOpcion(baseLista, filtrosLista, f.campo, v) })),
    }));
    const ponerFiltro = (campo, v) => {
        if (campo === 'tesoreria')
            setFTesoreria(v);
        else if (campo === 'tipo')
            setFTipo(v);
        else if (campo === 'origen')
            setFOrigenRealizada(v);
    };
    const configParaPdf = useMemo(() => (empresaFicha ? configDesdeFicha(configFiscal, empresaFicha) : configFiscal), [configFiscal, empresaFicha]);
    async function abrirComprobantePdf(r) {
        await conEsperaOperacion('Preparando comprobante… Espera un momento.', async () => {
            try {
                const { verComprobanteRetencionPdf } = await import('./../libroFiscal/comprobanteRetencionPdf.js');
                const formato = await formatoParaImprimir(tipoAGt(r.tipo), diaVE(r.fecha || r.facturaFecha || r.createdAt) || null, hoyVE());
                await verComprobanteRetencionPdf(r, configParaPdf, formato, {
                    incluirLogo: configParaPdf.incluirLogo !== false,
                    incluirFirma: configParaPdf.incluirFirma !== false,
                    incluirSello: configParaPdf.incluirSello !== false,
                });
            }
            catch (e) {
                toast(e instanceof Error ? e.message : 'No se pudo generar el comprobante PDF', 'error');
            }
        });
    }
    const conteosPorEmpresa = useMemo(() => {
        const map = {};
        for (const e of empresas) {
            if (esEmpresaGt(e)) {
                const buzonGt = facturasBuzon.filter((f) => (!f.empresaId || f.empresaId === e.id) && f.estatus !== 'retenida' && f.estatus !== 'descartada').length;
                map[e.id] = (facturasCompras.length || 0) + buzonGt;
            }
            else {
                map[e.id] = facturasBuzon.filter((f) => f.empresaId === e.id && f.estatus !== 'retenida' && f.estatus !== 'descartada').length;
            }
        }
        return map;
    }, [empresas, facturasBuzon, facturasCompras]);
    return (_jsxs("div", { children: [esDestinatarioAviso && (_jsx(BannerRecordatorioJornada, { moduloLabel: "Retenciones", rec: recJornada, onAbrirReporte: () => { setVista('reportes'); setVerReporteDia(true); }, onAbrirConfig: recJornada.puedeConfigurar ? () => setVerConfigAviso(true) : undefined })), _jsxs("header", { style: { marginBottom: '.75rem' }, children: [multiempresa && (_jsx(EmpresaActualSelector, { empresas: empresas, empresaId: empresaId, onChange: setEmpresaId, conteos: conteosPorEmpresa, esEspecial: esGt ? (configFiscal.esContribuyenteEspecial === true) : Boolean(empresaActual?.esContribuyenteEspecial) })), _jsxs("div", { className: "lfv8-cabeza-acciones", children: [_jsx("button", { className: "btn btn-ghost", onClick: () => setParametros(true), children: "\u2699 Par\u00E1metros" }), buzonVisible && puedeVista('retenciones') && (_jsxs(Link, { to: "/app/retenciones/telefono", className: "btn btn-ghost", style: { textDecoration: 'none', position: 'relative' }, title: buzonNuevas > 0 ? `${buzonNuevas} factura(s) nueva(s) en el buzón` : 'Abrir vista móvil de facturas', onClick: marcarBuzonVisto, children: ["\uD83D\uDCF1 Tel\u00E9fono", buzonNuevas > 0 && (_jsx("span", { style: { marginLeft: 6, background: 'var(--danger)', color: '#fff', borderRadius: 999, padding: '0 6px', fontSize: '.7rem', fontWeight: 700 }, children: buzonNuevas }))] })), _jsxs("nav", { className: "view-toggle", role: "tablist", "aria-label": "Pantallas del m\u00F3dulo", style: { margin: 0 }, children: [_jsxs("button", { className: vista === 'pendientes' ? 'active' : '', onClick: () => setVista('pendientes'), children: ["Por hacer", colaPorHacer.length ? ` (${colaPorHacer.length})` : ''] }), _jsx("button", { className: vista === 'agrupada' || vista === 'libro' ? 'active' : '', onClick: () => setVista('agrupada'), children: "\uD83D\uDCCB Control de Retenciones" }), _jsxs("button", { className: vista === 'hechas' ? 'active' : '', onClick: () => setVista('hechas'), children: ["Realizadas", itemsRealizados.length ? ` (${itemsRealizados.length})` : ''] }), _jsxs("button", { className: vista === 'reintegros' ? 'active' : '', onClick: () => setVista('reintegros'), style: {
                                            position: 'relative',
                                            ...(vista === 'reintegros'
                                                ? { background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#fff', fontWeight: 700 }
                                                : {}),
                                        }, children: ["Reintegros", reintegrosCount > 0 ? ` (${reintegrosCount})` : ''] }), buzonVisible && (_jsxs("button", { className: vista === 'buzon' ? 'active' : '', onClick: () => { setVista('buzon'); marcarBuzonVisto(); }, children: ["\uD83D\uDCE5 Buz\u00F3n M\u00F3vil", buzonNuevas > 0 ? ` (${buzonNuevas})` : ''] })), conV3 && _jsx("button", { className: vista === 'periodos' ? 'active' : '', onClick: () => setVista('periodos'), children: "Per\u00EDodos" }), _jsx("button", { className: vista === 'reportes' ? 'active' : '', onClick: () => setVista('reportes'), children: "Reportes" }), _jsx("button", { className: vista === 'auditoria' ? 'active' : '', onClick: () => setVista('auditoria'), children: "\uD83D\uDEE1\uFE0F Auditor\u00EDa" })] })] })] }), (vista === 'agrupada' || vista === 'libro') && (_jsx(LibroFiscalView, { reportesEnPestana: true, canWrite: canWrite, actor: actor, actorName: actorName, empresaId: empresaId, empresaFicha: empresaFicha, foco: focoLibro, onRegistrarBuzon: abrirDesdeBuzon, colaPendientes: colaPorHacer, directosExtra: directosExtra })), vista === 'periodos' && conV3 && (_jsx(PeriodosRetencion, { puedeEditar: canWrite, impuestosActivos: impuestosActivos, practicaClaves: practicaClaves, empresaId: empresaId, empresaNombre: empresaActual?.nombre })), vista === 'reportes' && (_jsx(ReportesView, { actor: actor, empresaId: empresaId, empresaFicha: empresaFicha, empresaNombre: empresaActual?.nombre, esGt: esGt, practicaClaves: practicaClaves, esEspecial: esGt ? (configFiscal.esContribuyenteEspecial === true) : Boolean(empresaActual?.esContribuyenteEspecial), onCambiarEmpresa: setEmpresaId, avisoReporteActivo: recJornada.avisoActivo, onAbrirReporteDia: () => setVerReporteDia(true), onAbrirConfigAviso: recJornada.puedeConfigurar ? () => setVerConfigAviso(true) : undefined })), vista === 'auditoria' && _jsx(AuditoriaRetenciones, { exportable: false }), vista === 'reintegros' && (_jsx(ReintegrosPendientesView, { empresaId: empresaId, empresaNombre: empresaActual?.nombre, canWrite: canWrite, actorName: actorName })), vista === 'buzon' && buzonVisible && (_jsx(BuzonFacturasExternasView, { empresaId: empresaId, onEmpresaChange: setEmpresaId, onRegistrar: abrirDesdeBuzon })), vista === 'pendientes' && (_jsx(ColaPorHacerView, { items: colaPorHacer, empresaNombre: empresaActual?.nombre, loading: loading, canWrite: canWrite, usuariosDirectorio: usuariosDirectorio, onCambiarSoporteFisico: cambiarSoporteFisico, onRegistrarBuzon: abrirDesdeBuzon, onRegistrarArchivo: (f) => { void abrirDesdeFactura(f); }, onRegistrarOrden: (item) => {
                    setRegistrarFactura(semillaFacturaDesdeOrden(item));
                }, onVerDetalle: (item, soporte) => setSel({ ...item, soporteCola: soporte }), onNoAplica: conNoAplica && canWrite ? setNoAplica : undefined, onVerEnLibro: abrirEnLibro })), vista === 'hechas' && (_jsxs(_Fragment, { children: [_jsx("div", { className: "card", style: { marginBottom: '.75rem' }, children: _jsx(BarraLista, { q: fTexto, onQ: setFTexto, placeholder: "Buscar por OC, servicio, factura, comprobante o proveedor", resultados: filas.length, unidad: "retenciones", filtros: controles, onFiltro: ponerFiltro, orden: { valor: orden, opciones: [['reciente', 'Más reciente primero'], ['antiguo', 'Más antiguo primero'], ['proveedor', 'Proveedor (A–Z)']] }, onOrden: (v) => setOrden(v), onQuitar: limpiarFiltros, extra: _jsxs(_Fragment, { children: [_jsxs("label", { className: "lf-campo", children: [_jsx("span", { children: "Realizada desde" }), _jsx("input", { className: "input", type: "date", value: fDesde, onChange: (e) => setFDesde(e.target.value) })] }), _jsxs("label", { className: "lf-campo", children: [_jsx("span", { children: "Hasta" }), _jsx("input", { className: "input", type: "date", value: fHasta, onChange: (e) => setFHasta(e.target.value) })] })] }) }) }), _jsxs("div", { className: "card", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.86rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Documento" }), _jsx("th", { children: "Factura / Ref." }), _jsx("th", { children: "Proveedor" }), _jsx("th", { children: "Retenciones aplicadas" }), _jsx("th", { style: { textAlign: 'right' }, children: "Total factura" }), _jsx("th", { children: "Tesorer\u00EDa / Estado" }), _jsx("th", { children: "Realizada" }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [loading && _jsx("tr", { children: _jsx("td", { colSpan: 8, className: "muted", style: { textAlign: 'center' }, children: "Cargando\u2026" }) }), !loading && !filas.length && (_jsx("tr", { children: _jsx("td", { colSpan: 8, children: _jsx(EmptyState, { icon: "\uD83E\uDDFE", message: "Sin retenciones realizadas con esos filtros" }) }) })), !loading && pagina.filas.map((item) => {
                                                    const o = item.ordenItem?.orden;
                                                    const kanban = o ? badgeEstatusKanban(o.estado) : null;
                                                    const impOc = o ? badgeImpuestoOrden(o) : null;
                                                    const estRet = o
                                                        ? estadoRetencionDeOrden(o, impuestosPendientesDeOrden(o, registradas, practica, configFiscal, impuestosActivos), registradas.get(o.id), pagosOc.get(o.id) ?? null)
                                                        : null;
                                                    const badgeRet = estRet ? badgeEstadoRetencion(estRet) : null;
                                                    const abrirItem = () => {
                                                        if (item.ordenItem) {
                                                            setSel({ ...item.ordenItem, retencionesLibro: item.retenciones });
                                                        }
                                                        else {
                                                            setRealizadaSel(item);
                                                        }
                                                    };
                                                    return (_jsxs("tr", { className: "row-selectable", style: { cursor: 'pointer' }, onClick: abrirItem, children: [_jsxs("td", { className: "mono", children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("span", { className: "badge", children: item.etiquetaOrigen }), _jsx("strong", { children: item.codigo })] }), _jsxs("div", { style: { display: 'flex', gap: '.25rem', marginTop: '2px', flexWrap: 'wrap' }, children: [badgeRet && (_jsx("span", { className: badgeRet.className, title: badgeRet.tooltip, style: { fontSize: '.65rem', padding: '1px 4px' }, children: badgeRet.label })), kanban && (_jsx("span", { className: kanban.className, title: kanban.tooltip, style: { fontSize: '.65rem', padding: '1px 4px' }, children: kanban.label })), impOc && (_jsx("span", { className: impOc.className, title: impOc.tooltip, style: { fontSize: '.65rem', padding: '1px 4px' }, children: impOc.label }))] })] }), _jsx("td", { className: "mono", children: item.facturaNumero || item.codigoSecundario || '—' }), _jsxs("td", { children: [_jsx("div", { children: item.proveedorNombre }), item.proveedorRif && _jsx("div", { className: "muted mono", style: { fontSize: '.74rem' }, children: item.proveedorRif })] }), _jsx("td", { children: item.retenciones.length > 0 ? (_jsx("div", { style: { display: 'flex', gap: '.25rem', flexWrap: 'wrap', alignItems: 'center' }, children: item.retenciones.map((r) => (_jsxs("span", { className: "badge info", style: { fontSize: '.7rem', padding: '1px 5px' }, title: r.numeroComprobante ? `Comprobante ${r.numeroComprobante}` : undefined, children: [rotuloCortoImpuesto(r.tipo), " \u00B7 ", money(r.montoRetenido, r.moneda)] }, r.id))) })) : item.tipos.length > 0 ? (_jsx("div", { style: { display: 'flex', gap: '.25rem', flexWrap: 'wrap' }, children: item.tipos.map((t) => (_jsx("span", { className: "badge", style: { fontSize: '.7rem', padding: '1px 5px' }, children: rotuloCortoImpuesto(t) }, t))) })) : (_jsx("span", { className: "muted", children: o ? labelRetencionModo(o.retencion_modo) : 'Retenida' })) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(item.total, item.moneda) }), _jsx("td", { children: o ? (o.retencion_pagada && estRet
                                                                    ? _jsx("span", { className: "badge", style: { color: 'var(--success)' }, children: textoPago(estRet) })
                                                                    : _jsx("span", { className: "muted", children: "Por pagar" })) : (_jsx("span", { className: `badge ${item.declarada ? 'success' : 'info'}`, children: item.declarada ? '✓ Declarada' : 'Registrada' })) }), _jsx("td", { className: "muted", children: item.fechaRealizada ? dateTime(item.fechaRealizada) : '—' }), _jsx("td", { style: { textAlign: 'right' }, onClick: (e) => e.stopPropagation(), children: _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: abrirItem, children: "Ver" }) })] }, item.id));
                                                })] })] }) }), !loading && (_jsx(Paginador, { pagina: pagina, tam: tam, unidad: "retenciones", onPagina: setPag, onTam: (t) => { setTam(t); setPag(1); } }))] })] })), sel && (_jsx(RetencionModal, { item: sel, soporte: sel.soporteCola, canWrite: canWrite, actor: actor, impuestosActivos: impuestosActivos, retencionesLibro: sel.retencionesLibro ?? libroPracticadas.filter((r) => !r.anulada && r.docKind === 'oc' && r.docId === sel.orden.id), empresaAgente: empresaActual?.nombre || configParaPdf.razonSocial || 'SD-BIZ', onVerComprobantePdf: abrirComprobantePdf, tieneResueltosEnLibro: Boolean(registradas.get(sel.orden.id)?.size) || impuestosPendientesDeOrden(sel.orden, registradas, practica, configFiscal, impuestosActivos).length === 0, onClose: () => setSel(null), onSaved: async () => { setSel(null); await reload(); } })), realizadaSel && (_jsx(DetalleRealizadaModal, { item: realizadaSel, empresaAgente: empresaActual?.nombre || configParaPdf.razonSocial || 'SD-BIZ', onVerComprobantePdf: abrirComprobantePdf, onClose: () => setRealizadaSel(null) })), verReporteDia && (_jsx(ReporteDiarioRetencionesModal, { onAccionWhatsapp: recJornada.marcarEnviado, onAbrirConfig: recJornada.puedeConfigurar ? () => setVerConfigAviso(true) : undefined, onClose: () => setVerReporteDia(false) })), verConfigAviso && recJornada.puedeConfigurar && (_jsx(ConfigRecordatorioJornadaModal, { modulo: "retenciones", rec: recJornada, onClose: () => setVerConfigAviso(false) })), parametros && (_jsx(ConfiguracionFiscalModal, { puedeEditar: canWrite, editorFiscalEmpresas: multiempresa ? (_jsx(EditorFichasFiscalesEmpresa, { puedeEditar: canWrite, onEmpresaCambiada: () => {
                        cargarPractica();
                        void reload();
                    } })) : null, empresasRegimen: multiempresa ? empresas.map((e) => ({ id: e.id, nombre: e.nombreCorto || e.nombre })) : [], empresaRegimenId: empresaId, puedeBorrarRegimen: isAdmin, onClose: () => {
                    setParametros(false);
                    cargarPractica();
                    cargarImpuestosActivos();
                    void reload();
                } })), registrar && (_jsx(RegistrarRetencionModal, { semilla: registrar, actor: actor, actorName: actorName, empresaId: empresaId, empresaFicha: empresaFicha, proveedorIdsPendientes: proveedorIdsPendientes, impuestosActivos: impuestosActivos, fichasImpuesto: fichasImpuesto, onClose: () => setRegistrar(null), onHecho: async () => { setRegistrar(null); await reload().catch(() => { }); } })), noAplica && (_jsx(NoAplicaModal, { objetivo: noAplica, actor: actor, actorName: actorName, onClose: () => setNoAplica(null), onHecho: async () => { setNoAplica(null); await reload().catch(() => { }); } })), registrarFactura && (_jsx(RegistrarFacturaRetencion, { semilla: registrarFactura, actor: actor, actorName: actorName, impuestosActivos: impuestosActivos, fichasImpuesto: fichasImpuesto, empresaId: buzonEnRegistro ? buzonEnRegistro.empresaId : empresaId, empresaFicha: buzonEnRegistro ? fichaDeBuzon(buzonEnRegistro.empresaId) : empresaFicha, colaPendientes: colaPorHacer, directosExtra: directosExtra, onClose: () => { setRegistrarFactura(null); setBuzonEnRegistro(null); }, onHecho: async () => {
                    const buz = buzonEnRegistro;
                    setRegistrarFactura(null);
                    setBuzonEnRegistro(null);
                    if (buz)
                        await actualizarEstatusFacturaBuzon(buz.id, 'retenida').catch(() => { });
                    await reload().catch(() => { });
                } }))] }));
}
function RetencionModal({ item, soporte, canWrite, actor, tieneResueltosEnLibro, impuestosActivos, retencionesLibro = [], empresaAgente = 'SD-BIZ', onVerComprobantePdf, onClose, onSaved }) {
    const o = item.orden;
    const yaFinalizada = !!o.retencion_finalizada;
    const comprobantes = useMemo(() => comprobantesDeOrden(o), [o]);
    const tiposComprobante = useMemo(() => soloImpuestosActivos(TIPOS_RETENCION, impuestosActivos ?? null), [impuestosActivos]);
    const [archivos, setArchivos] = useState({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const algunArchivo = Object.values(archivos).some(Boolean);
    const puedeSinArchivo = Boolean(tieneResueltosEnLibro || comprobantes.length > 0);
    function setArchivo(tipo, file) {
        setArchivos((m) => ({ ...m, [tipo]: file ?? undefined }));
    }
    async function descargar(path) {
        try {
            previewArchivo(await urlRetencion(path), path.split('/').pop() || 'comprobante');
        }
        catch {
            toast('No se pudo abrir el comprobante', 'error');
        }
    }
    async function abrirSoporte() {
        if (!soporte)
            return;
        try {
            previewArchivo(await urlSoporteCola(soporte), soporte.archivoNombre);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo abrir el soporte', 'error');
        }
    }
    async function handleFinalizar(e) {
        e.preventDefault();
        setError(null);
        if (!algunArchivo && !puedeSinArchivo) {
            setError('Carga al menos un comprobante (IVA, ISLR o Municipal) o registra los impuestos en el Libro Fiscal.');
            return;
        }
        setSaving(true);
        try {
            await finalizarRetencion({ orden: o, archivos, actor, permitirSinArchivo: puedeSinArchivo });
            notify(`Retención registrada · OC ${o.oc_codigo ?? o.codigo}`, 'success', { link: '#/app/retenciones' });
            onSaved();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo finalizar la retención.');
            setSaving(false);
        }
    }
    const footer = (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, disabled: saving, children: "Cerrar" }), !yaFinalizada && canWrite && (_jsx("button", { type: "submit", form: "ret-form", className: "btn btn-primary", disabled: saving, children: saving ? 'Guardando…' : 'Finalizar retención' }))] }));
    return (_jsxs(Modal, { title: `Retención · OC ${o.oc_codigo ?? o.codigo}`, size: "lg", onClose: onClose, footer: footer, children: [error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.75rem' }, children: [_jsx("strong", { children: "Error:" }), " ", error] }), _jsxs("div", { className: "card", style: { margin: '0 0 .75rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem' }, children: "Detalle de la orden de compra" }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '.4rem .9rem', fontSize: '.86rem' }, children: [_jsxs("div", { children: [_jsx("span", { className: "muted", children: "Proveedor:" }), " ", _jsx("strong", { children: item.proveedorNombre })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Tlf. de administraci\u00F3n del proveedor:" }), " ", _jsx("strong", { className: "mono", children: o.numero_administracion || '—' })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Condici\u00F3n:" }), " ", labelCondicionPago(o.condiciones_pago)] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Retenci\u00F3n:" }), " ", labelRetencionModo(o.retencion_modo)] }), o.retencion_momento && _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Cu\u00E1ndo se retiene:" }), " ", labelRetencionMomento(o.retencion_momento)] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Total:" }), " ", _jsx("strong", { className: "mono", children: money(o.total) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Tesorer\u00EDa:" }), " ", o.retencion_pagada ? _jsxs("strong", { style: { color: 'var(--success)' }, children: ["\u2713 Pagada", o.retencion_pagada_en ? ` · ${dateTime(o.retencion_pagada_en)}` : ''] }) : 'Por pagar'] })] }), _jsxs("div", { style: { marginTop: '.55rem', display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("span", { className: "muted", style: { fontSize: '.86rem' }, children: "Factura del proveedor:" }), soporte
                                ? _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void abrirSoporte(), children: ["\uD83D\uDCCE Ver soporte \u00B7 ", soporte.archivoNombre] })
                                : o.factura_recepcion_path
                                    ? _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => descargar(o.factura_recepcion_path), children: ["\uD83E\uDDFE Ver factura", o.factura_recepcion_nombre ? ` · ${o.factura_recepcion_nombre}` : ''] })
                                    : _jsx("span", { className: "muted", style: { fontSize: '.84rem' }, children: "\u2014 sin factura cargada \u2014" })] }), _jsx("div", { className: "table-wrap", style: { marginTop: '.5rem' }, children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Material" }), _jsx("th", { style: { textAlign: 'right' }, children: "Cant." }), _jsx("th", { style: { textAlign: 'right' }, children: "Precio" })] }) }), _jsx("tbody", { children: (o.items ?? []).map((it, i) => (_jsxs("tr", { children: [_jsxs("td", { children: [it.nombre, skuVisible(it.sku, '') ? _jsxs("span", { className: "muted", children: [" \u00B7 ", it.sku] }) : null] }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: num(it.cantidad) }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: money(it.precio) })] }, i))) })] }) })] }), retencionesLibro.length > 0 && (_jsxs("div", { className: "card", style: { margin: '0 0 .75rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem' }, children: "Comprobantes emitidos (Libro Fiscal)" }), _jsx("div", { style: { display: 'grid', gap: '.4rem' }, children: retencionesLibro.map((r) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', fontSize: '.85rem' }, children: [_jsxs("span", { children: [_jsx("span", { className: "badge info", children: rotuloCortoImpuesto(r.tipo) }), ' ', _jsx("strong", { className: "mono", children: r.numeroComprobante || 'Sin correlativo' }), ' ', _jsxs("span", { className: "muted", children: ["\u00B7 Retenido: ", _jsx("strong", { className: "mono", children: money(r.montoRetenido, r.moneda) }), r.facturaNumero ? ` · Fact. ${r.facturaNumero}` : ''] })] }), onVerComprobantePdf && r.numeroComprobante && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void onVerComprobantePdf(r), children: "\uD83D\uDCC4 Ver PDF" }))] }, r.id))) })] })), comprobantes.length > 0 && (_jsxs("div", { className: "card", style: { margin: '0 0 .75rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem' }, children: "Comprobantes cargados" }), _jsx("div", { style: { display: 'grid', gap: '.35rem' }, children: comprobantes.map((c) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', fontSize: '.85rem' }, children: [_jsxs("span", { children: [_jsx("span", { className: "badge", children: c.label }), " ", _jsx("span", { className: "muted", children: c.nombre })] }), _jsx("button", { className: "btn btn-sm btn-ghost", onClick: () => descargar(c.path), children: "\uD83D\uDCCE Descargar" })] }, c.tipo))) })] })), !yaFinalizada && canWrite && (_jsxs("form", { id: "ret-form", onSubmit: handleFinalizar, children: [_jsxs("div", { className: "muted", style: { fontSize: '.8rem', marginBottom: '.5rem' }, children: ["Carga ", _jsx("strong", { children: "al menos uno" }), " de los comprobantes (PDF o imagen). Al finalizar, la retenci\u00F3n queda registrada y se refleja en Tesorer\u00EDa."] }), tiposComprobante.map((t) => (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: t.label }), _jsx("input", { className: "input", type: "file", accept: "application/pdf,image/*", onChange: (e) => setArchivo(t.key, e.target.files?.[0] ?? null) }), archivos[t.key] && _jsx("small", { className: "muted", children: archivos[t.key]?.name })] }, t.key)))] })), (yaFinalizada || retencionesLibro.length > 0) && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "muted", style: { fontSize: '.84rem', marginBottom: '.65rem' }, children: ["\u2713 Retenci\u00F3n ", yaFinalizada ? 'finalizada' : 'registrada en Libro Fiscal', o.retencion_finalizada_en ? ` el ${dateTime(o.retencion_finalizada_en)}` : '', "."] }), _jsxs("div", { className: "card", style: { margin: '0 0 .75rem', background: 'rgba(255, 255, 255, 0.02)' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem', fontSize: '.84rem', color: '#25d366' }, children: "\uD83D\uDCF2 Resumen para WhatsApp (volver a copiar o compartir)" }), (() => {
                                const monedaOrden = o.total_moneda === 'Bs' ? 'Bs' : 'USD';
                                const textoWa = retencionesLibro.length > 0
                                    ? mensajeRetencion(datosMensajeDeRetenciones(retencionesLibro, {
                                        empresaAgente,
                                        aplicables: retencionesLibro.map((r) => r.tipo),
                                        pagada: !!o.retencion_pagada,
                                        montoPagado: o.retencion_pagada ? o.total : null,
                                        monedaPago: monedaOrden,
                                    }))
                                    : mensajeRetencion({
                                        empresaAgente,
                                        proveedorNombre: item.proveedorNombre || 'Proveedor',
                                        proveedorRif: null,
                                        ocNumero: o.oc_codigo ?? o.codigo,
                                        facturaNumero: o.factura_recepcion_nombre || null,
                                        moneda: monedaOrden,
                                        montoTotal: o.total,
                                        aplicadas: comprobantes.map((c) => ({
                                            tipo: c.tipo,
                                            montoRetenido: 0,
                                            montoBs: null,
                                            moneda: monedaOrden,
                                        })),
                                        pagada: !!o.retencion_pagada,
                                        montoPagado: o.retencion_pagada ? o.total : null,
                                        monedaPago: monedaOrden,
                                    });
                                return _jsx(CompartirWhatsapp, { texto: textoWa });
                            })()] })] }))] }));
}
function DetalleRealizadaModal({ item, empresaAgente, onVerComprobantePdf, onClose }) {
    const textoWa = useMemo(() => {
        if (item.retenciones.length > 0) {
            return mensajeRetencion(datosMensajeDeRetenciones(item.retenciones, {
                empresaAgente,
                aplicables: item.tipos,
                pagada: item.pagada,
            }));
        }
        return mensajeRetencion({
            empresaAgente,
            proveedorNombre: item.proveedorNombre,
            proveedorRif: item.proveedorRif,
            ocNumero: item.codigo,
            facturaNumero: item.facturaNumero,
            moneda: item.moneda,
            montoTotal: item.total,
            aplicadas: [],
            pagada: item.pagada,
        });
    }, [item, empresaAgente]);
    return (_jsxs(Modal, { title: `Retención realizada · ${item.etiquetaOrigen} ${item.codigo}`, size: "lg", onClose: onClose, footer: _jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), children: [_jsxs("div", { className: "card", style: { margin: '0 0 .75rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem' }, children: "Detalle del documento" }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '.45rem .9rem', fontSize: '.86rem' }, children: [_jsxs("div", { children: [_jsx("span", { className: "muted", children: "Origen:" }), " ", _jsx("strong", { children: item.etiquetaOrigen })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "C\u00F3digo:" }), " ", _jsx("strong", { className: "mono", children: item.codigo })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Factura:" }), " ", _jsx("strong", { className: "mono", children: item.facturaNumero || '—' })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Proveedor:" }), " ", _jsx("strong", { children: item.proveedorNombre })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "RIF:" }), " ", _jsx("strong", { className: "mono", children: item.proveedorRif || '—' })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Total factura:" }), " ", _jsx("strong", { className: "mono", children: money(item.total, item.moneda) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Total retenido:" }), " ", _jsx("strong", { className: "mono", children: money(item.totalRetenido, item.moneda) })] }), _jsxs("div", { children: [_jsx("span", { className: "muted", children: "Fecha:" }), " ", _jsx("span", { children: item.fechaRealizada ? dateTime(item.fechaRealizada) : '—' })] })] })] }), item.retenciones.length > 0 ? (_jsxs("div", { className: "card", style: { margin: '0 0 .75rem' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem' }, children: "Comprobantes de retenci\u00F3n emitidos" }), _jsx("div", { style: { display: 'grid', gap: '.45rem' }, children: item.retenciones.map((r) => (_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', fontSize: '.85rem' }, children: [_jsxs("div", { children: [_jsx("span", { className: "badge info", children: rotuloCortoImpuesto(r.tipo) }), ' ', _jsx("strong", { className: "mono", children: r.numeroComprobante || 'Sin correlativo' }), ' ', _jsxs("span", { className: "muted", children: ["\u00B7 Base: ", _jsx("span", { className: "mono", children: money(r.baseImponible, r.moneda) }), " \u00B7 ", r.porcentaje, "% \u2192", ' ', _jsx("strong", { children: money(r.montoRetenido, r.moneda) })] })] }), r.numeroComprobante && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void onVerComprobantePdf(r), children: "\uD83D\uDCC4 Ver PDF" }))] }, r.id))) })] })) : (_jsx("div", { className: "card", style: { margin: '0 0 .75rem' }, children: _jsx("span", { className: "muted", style: { fontSize: '.85rem' }, children: "Factura marcada como retenida en Buz\u00F3n M\u00F3vil. Si no tiene comprobantes generados en Libro Fiscal, puedes consultarlos en el Buz\u00F3n o en Control de Retenciones." }) })), _jsxs("div", { className: "card", style: { margin: 0, background: 'rgba(255, 255, 255, 0.02)' }, children: [_jsx("div", { className: "card-title", style: { marginBottom: '.4rem', fontSize: '.84rem', color: '#25d366' }, children: "\uD83D\uDCF2 Resumen para WhatsApp" }), _jsx(CompartirWhatsapp, { texto: textoWa })] })] }));
}
const IMPUESTOS_PENDIENTES = [
    { key: 'iva', label: 'IVA' }, { key: 'islr', label: 'ISLR' }, { key: 'municipal', label: 'ISAE' },
];
function impuestosPendientesDeOrden(o, reg, practica = null, config, activos = null) {
    const ya = reg.get(o.id);
    const out = [];
    const retiene = (k) => {
        if (k === 'iva' && config && config.esContribuyenteEspecial !== true)
            return false;
        return (practica ? practica.has(k) : (config ? puedePracticar(k, config) : false));
    };
    if (retiene('iva') && !o.retencion_iva_path && !ya?.has('iva'))
        out.push('iva');
    if (retiene('islr') && !o.retencion_islr_path && !ya?.has('islr'))
        out.push('islr');
    if (retiene('municipal') && !o.retencion_municipal_path && !ya?.has('municipal'))
        out.push('municipal');
    return filtrarActivos(out, activos);
}
