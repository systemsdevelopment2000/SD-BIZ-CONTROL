import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { notify } from './../../../../../src/services/gtAdapter.js';
import { SearchSelect } from './../../shared/ui/SearchSelect.js';
import { list as listProveedores, update as updateProveedor } from './../../../../../src/services/gtAdapter.js';
import { consultarTasaFactura } from './tasaFactura.js';
import { rifValido } from './../../shared/lib/rif.js';
import { usePermissions } from './../../../../../src/services/gtAdapter.js';
import { rutaFichaProveedor, textoRifInvalido } from './mensajeRif.js';
import { CONFIG_RETENCION_DEFECTO, DIRECCIONES, SUJETOS, TIPOS_IMPUESTO, calcularIgtf, calcularRetencionIslr, calcularRetencionIva, calcularRetencionLocal, conceptoConAlicuotaEmpresa, configDesdeFicha, desglosarIvaDeTotal, enBolivares, formatoComprobante, formatoSerie, labelImpuesto, labelSujeto, motivoCienTexto, motivoNoPuedePracticar, periodoDe, quincenaDe, } from './retencionesCalculo.js';
import { adjuntarComprobante, consultarCorrelativoEstimado, getConfigRetencion, listConceptos, listRetenciones, sujetoAGt, tipoAGt } from './retencionesFiscal.repository.js';
import { configDeFecha } from './parametros.repository.js';
import { supuestoAplicado, supuestosVigentes } from './motivosSupuestos.repository.js';
import { esCeroSinMotivo } from './motivoCero.js';
import { sugerirSujetoPorRif } from './residenciaSujeto.js';
import { leerMonto, limpiarEntradaMonto, numeroATexto, validarArchivoFacturaObligatorio } from './validarCarga.js';
import { faltantesEnRegistro, montoEscrito, municipioDeLinea, resumenLineasRegistradas, sujetoDeLineas } from './lineasRegistro.js';
import { SeLeyo } from './SeLeyo.js';
import { rotuloImpuesto } from './rotulos.js';
import { BuscadorFactura } from './BuscadorFactura.js';
import { pendientesComoTipos, r10Disponible, retenerDespues } from './facturasResumen.repository.js';
import { avisoEntregaIvaTardia, avisoIvaPareceAlicuota, avisoRetenidoSuperaBase, avisoTotalPareceSubtotal, errorBaseIncluyeIvaDecreto1808, errorDesgloseExcedeTotal, faltaEnBaseImponible, faltaEnDatosFactura, faltaEnFechaEntrega, faltaEnFechaRetencion, faltaEnTotalFactura } from './facturaDocumento.js';
import { r7Disponible } from './reglas.repository.js';
import { calcularConReglaVigente, columnasDeRegla } from './reglaRegistro.js';
import { useDescartar } from './confirmarDescartar.js';
import { cargarDatosDirectosPorIds, cargarSemillaDeFacturaOrigen, facturasPorRegistrar, urlFacturaDeOrigen, } from './documentosOrigen.repository.js';
import { SupuestosIvaAcordeon } from './SupuestosIvaAcordeon.js';
import { nombrePeriodo, periodoEstaCerrado } from './periodosRetencion.repository.js';
import { conceptoIdParaActividadProveedor, conceptosMunicipalesDeOrdenanza, fusionarConceptosConOrdenanza, } from './clasificaciones.repository.js';
import { listActividades } from './perfilesFiscales.repository.js';
import { previewArchivo } from './../../../../../src/services/gtAdapter.js';
import { registrarFactura, } from './retencionFacturas.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { registrarReintegroPendiente } from './../retenciones/reintegrosRetenciones.repository.js';
import { soloImpuestosActivos, admiteDireccion } from './../retenciones/impuestosVista.js';
import { configConRegimenEfectivo, usePuedePracticarEmpresa } from './practicaEmpresa.js';
import { documentosDeBuzon, referenciaBuzon } from './documentosBuzon.repository.js';
import { CompartirWhatsapp } from './../../shared/ui/CompartirWhatsapp.js';
import { mensajeRetencion, datosMensajeDeRetenciones } from './../retenciones/mensajeRetencion.js';
import { montoPagadoDeOrden } from './../retenciones/pagoOrden.repository.js';
import { supabase } from './../../../../../src/services/gtAdapter.js';
import { listRetencionesPendientes, listRetencionesHechas, listOrdenesPorIds } from './../retenciones/retenciones.repository.js';
import { diaVE } from './../../../../../src/services/gtAdapter.js';
import { formatoParaImprimir } from './formatos.repository.js';
import { conEsperaOperacion } from './../../../../../src/services/gtAdapter.js';
import { construirColaPorHacer, desglosarColaParaRegistro, } from './../retenciones/colaPorHacer.js';
import { noAplicaPorOrden } from './noAplica.repository.js';
import { listFacturasBuzon, actualizarEstatusFacturaBuzon } from './../retenciones/facturasBuzon.repository.js';
import { FacturaEnsambladaModal } from './FacturaEnsambladaModal.js';
const nDec = (v) => leerMonto(v) ?? 0;
function tiposDeLinea(impuestosActivos, fichasImpuesto, direccion, tipoActual) {
    const base = soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos ?? null)
        .filter((t) => admiteDireccion(fichasImpuesto?.get(t.key), direccion));
    return base.some((t) => t.key === tipoActual) ? base : [...base, ...TIPOS_IMPUESTO.filter((t) => t.key === tipoActual)];
}
const hoyIso = hoyVenezuela;
const fechaCorta = (iso) => { const [a, m, d] = iso.slice(0, 10).split('-'); return a && m && d ? `${d}/${m}/${a}` : iso; };
const money = (n, moneda) => {
    const v = Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return moneda === 'Bs' ? `Bs ${v}` : `$ ${v}`;
};
let semilla = 0;
const nuevaLinea = (over = {}) => ({
    id: (semilla += 1), tipo: 'iva', sujeto: 'pj_domiciliada', conceptoId: '',
    baseStr: '0', ivaStr: '0', pctStr: '', montoStr: '', numeroStr: '', motivos: {}, descripcion: '', ...over,
});
const OFRECER_DIRECCION = false;
export function RegistrarFacturaRetencion({ semilla: s = {}, actor, actorName, onClose, onHecho, proveedorIdsPendientes, impuestosActivos, fichasImpuesto, empresaId = null, empresaFicha = null, colaPendientes, directosExtra }) {
    const [configBase, setConfigBase] = useState(CONFIG_RETENCION_DEFECTO);
    const [config, setConfig] = useState(CONFIG_RETENCION_DEFECTO);
    const [avisoFecha, setAvisoFecha] = useState(null);
    const [supuestosIva, setSupuestosIva] = useState(null);
    const [conceptos, setConceptos] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [actividadesProveedor, setActividadesProveedor] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [resultado, setResultado] = useState(null);
    const [esperadosResultado, setEsperadosResultado] = useState([]);
    const [cargandoPdfId, setCargandoPdfId] = useState(null);
    const [pagoResultado, setPagoResultado] = useState(null);
    const { marcarSucio, pedirCierre, dialogo } = useDescartar(onClose, saving);
    const [conR7, setConR7] = useState(false);
    const [reglas, setReglas] = useState({});
    const [avisoRegla, setAvisoRegla] = useState(null);
    const [tasaBcv, setTasaBcv] = useState(null);
    const [modalidadLiquidacion, setModalidadLiquidacion] = useState('deduccion_pago');
    const [direccion, setDireccion] = useState(OFRECER_DIRECCION ? (s.direccion ?? 'practicada') : 'practicada');
    const verProveedores = usePermissions().can('proveedores');
    const [proveedorId, setProveedorId] = useState(s.contraparteId ?? '');
    const [contraparte, setContraparte] = useState(s.contraparteNombre ?? '');
    const [rif, setRif] = useState(s.contraparteRif ?? '');
    const [moneda, setMoneda] = useState(s.moneda ?? 'Bs');
    const [tasaStr, setTasaStr] = useState('');
    const [tipoDocumento, setTipoDocumento] = useState(s.tipoDocumento ?? 'factura');
    const [facturaAfectadaNro, setFacturaAfectadaNro] = useState(s.facturaAfectadaNro ?? '');
    const [facturaNro, setFacturaNro] = useState(s.facturaNro ?? '');
    const [facturaControl, setFacturaControl] = useState(s.facturaControl ?? '');
    const [facturaFecha, setFacturaFecha] = useState(s.facturaFecha ?? '');
    const [fechaRetencion, setFechaRetencion] = useState(hoyIso());
    const [fechaEntrega, setFechaEntrega] = useState(hoyIso());
    const [facturaTotal, setFacturaTotal] = useState(numeroATexto(s.facturaTotal ?? 0));
    const [ivaFacturaStr, setIvaFacturaStr] = useState(s.iva != null ? numeroATexto(s.iva) : '');
    const [modoIvaRapido, setModoIvaRapido] = useState('monto');
    const [porcentajeIvaStr, setPorcentajeIvaStr] = useState('16');
    const puedePracticarEmpresa = usePuedePracticarEmpresa(empresaFicha, empresaId, facturaFecha);
    const [exentoStr, setExentoStr] = useState(s.exento != null ? numeroATexto(s.exento) : '');
    const [confirmarIvaBajo, setConfirmarIvaBajo] = useState(false);
    const [nota, setNota] = useState('');
    const [conR10, setConR10] = useState(false);
    const [documento, setDocumento] = useState(null);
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
    const [periodoCerrado, setPeriodoCerrado] = useState(null);
    const [archivoFactura, setArchivoFactura] = useState(null);
    const [archivoFacturaUrl, setArchivoFacturaUrl] = useState(null);
    const [adjuntoExistente, setAdjuntoExistente] = useState(null);
    const [soporteRemotoUrl, setSoporteRemotoUrl] = useState(null);
    const soporteActivo = adjuntoExistente ?? s.adjunto;
    useEffect(() => {
        let vivo = true;
        if (soporteActivo) {
            urlFacturaDeOrigen(soporteActivo)
                .then((u) => { if (vivo)
                setSoporteRemotoUrl(u); })
                .catch(() => { if (vivo)
                setSoporteRemotoUrl(null); });
        }
        else {
            setSoporteRemotoUrl(null);
        }
        return () => { vivo = false; };
    }, [soporteActivo]);
    const [modoOrigen, setModoOrigen] = useState(() => {
        if (empresaFicha || s.buzonId)
            return 'buzon';
        if (s.docKind === 'compra_directa' || s.docKind === 'servicio_directo')
            return 'manual';
        if (s.docKind === 'oc' || s.docId)
            return 'oc';
        return 'oc';
    });
    useEffect(() => {
        if (empresaFicha && modoOrigen === 'oc') {
            setModoOrigen('buzon');
        }
    }, [empresaFicha, modoOrigen]);
    const [fallbackCola, setFallbackCola] = useState([]);
    const [fallbackDirectos, setFallbackDirectos] = useState(new Map());
    const [origenSeleccionadoId, setOrigenSeleccionadoId] = useState(s.docKind === 'oc' && s.docId ? s.docId : '');
    const [buzonSeleccionadaId, setBuzonSeleccionadaId] = useState(s.buzonId ?? '');
    const fileInputRef = useRef(null);
    const [verificandoHistorialProv, setVerificandoHistorialProv] = useState(false);
    const [tieneRetencionesPrevias, setTieneRetencionesPrevias] = useState(null);
    const [cantRetencionesPrevias, setCantRetencionesPrevias] = useState(0);
    const [editandoProveedor, setEditandoProveedor] = useState(false);
    const [nombreProvEditado, setNombreProvEditado] = useState('');
    const [rifProvEditado, setRifProvEditado] = useState('');
    const [guardandoProveedor, setGuardandoProveedor] = useState(false);
    const [modoCaptura, setModoCaptura] = useState('rapido');
    const [renglonesValery, setRenglonesValery] = useState([]);
    const [verComparativaEnsamblada, setVerComparativaEnsamblada] = useState(false);
    const [soporteOrigenUrl, setSoporteOrigenUrl] = useState(null);
    useEffect(() => {
        if (!proveedorId) {
            setTieneRetencionesPrevias(null);
            setCantRetencionesPrevias(0);
            setEditandoProveedor(false);
            return;
        }
        let activo = true;
        setVerificandoHistorialProv(true);
        (async () => {
            try {
                const { count, error } = await supabase
                    .from('retenciones')
                    .select('id', { count: 'exact', head: true })
                    .eq('proveedor_id', proveedorId);
                if (!activo)
                    return;
                if (error) {
                    console.warn('Error verificando retenciones previas:', error);
                    setTieneRetencionesPrevias(true);
                    return;
                }
                const c = count ?? 0;
                setCantRetencionesPrevias(c);
                setTieneRetencionesPrevias(c > 0);
            }
            catch {
                if (activo)
                    setTieneRetencionesPrevias(true);
            }
            finally {
                if (activo)
                    setVerificandoHistorialProv(false);
            }
        })();
        return () => { activo = false; };
    }, [proveedorId]);
    function iniciarEdicionProveedor() {
        setNombreProvEditado(contraparte);
        setRifProvEditado(rif);
        setEditandoProveedor(true);
    }
    async function guardarEdicionProveedor() {
        if (!proveedorId)
            return;
        const nom = nombreProvEditado.trim();
        const r = rifProvEditado.trim().toUpperCase();
        if (!nom) {
            toast('La razón social no puede estar vacía.', 'error');
            return;
        }
        if (!rifValido(r)) {
            toast('El RIF ingresado no es válido (ej. J-12345678-9).', 'error');
            return;
        }
        setGuardandoProveedor(true);
        try {
            await updateProveedor(proveedorId, { razon_social: nom, rif: r });
            setProveedores((prev) => prev.map((p) => p.id === proveedorId ? { ...p, razon_social: nom, rif: r } : p));
            setContraparte(nom);
            setRif(r);
            setEditandoProveedor(false);
            toast('Datos del proveedor actualizados con éxito.', 'success');
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Error al guardar el proveedor.';
            toast(msg, 'error');
        }
        finally {
            setGuardandoProveedor(false);
        }
    }
    const esGtRegistro = !empresaFicha;
    useEffect(() => {
        if (colaPendientes)
            return;
        let activo = true;
        if (direccion === 'practicada') {
            Promise.all([
                listRetencionesPendientes(configBase.estadosKanbanRetencion).catch(() => []),
                listRetencionesHechas().catch(() => []),
                listRetenciones({ direccion: 'practicada', empresaId: empresaId ?? undefined }).catch(() => []),
                esGtRegistro ? facturasPorRegistrar().catch(() => []) : Promise.resolve([]),
                listFacturasBuzon().catch(() => []),
            ])
                .then(async ([pend, hech, libro, fc, fb]) => {
                if (!activo)
                    return;
                const ordenesMap = new Map();
                for (const item of [...pend, ...hech]) {
                    if (item?.orden?.id)
                        ordenesMap.set(item.orden.id, item);
                }
                const missingOcIds = Array.from(new Set(fc.filter((f) => f.origen.tipo === 'oc' && !ordenesMap.has(f.origen.id)).map((f) => f.origen.id)));
                const [ordenesExtra, directos] = await Promise.all([
                    missingOcIds.length > 0 ? listOrdenesPorIds(missingOcIds).catch(() => []) : Promise.resolve([]),
                    cargarDatosDirectosPorIds(fc).catch(() => new Map()),
                ]);
                if (!activo)
                    return;
                for (const item of ordenesExtra) {
                    if (item?.orden?.id)
                        ordenesMap.set(item.orden.id, item);
                }
                const todas = Array.from(ordenesMap.values());
                const reg = new Map();
                for (const r of libro) {
                    if (!r.docId)
                        continue;
                    const sReg = reg.get(r.docId) ?? new Set();
                    sReg.add(r.tipo);
                    reg.set(r.docId, sReg);
                }
                const na = await noAplicaPorOrden(todas.map((i) => i.orden.id)).catch(() => new Map());
                for (const [id, tipos] of na) {
                    const sReg = reg.get(id) ?? new Set();
                    for (const t of tipos)
                        sReg.add(t);
                    reg.set(id, sReg);
                }
                if (!activo)
                    return;
                const practicaSet = new Set(['iva', 'islr', 'municipal'].filter((k) => puedePracticarEmpresa(k, configEfectiva)));
                const cola = construirColaPorHacer({
                    empresaId,
                    esGt: esGtRegistro,
                    facturasBuzon: fb,
                    facturasCompras: fc,
                    pendientesOrdenes: pend,
                    todasOrdenes: todas,
                    directosExtra: directos,
                    registradas: reg,
                    practica: practicaSet,
                    configFiscal: configEfectiva,
                    impuestosActivos: impuestosActivos?.claves ?? null,
                });
                setFallbackDirectos(directos);
                setFallbackCola(cola);
                if (s.docKind === 'oc' && s.docId) {
                    const item = todas.find((x) => x.orden.id === s.docId);
                    if (item?.orden.items && item.orden.items.length > 0) {
                        setRenglonesValery(item.orden.items.map((it, idx) => ({
                            id: `oc-item-${idx}-${Date.now()}`,
                            descripcion: it.nombre || it.sku || `Ítem ${idx + 1}`,
                            cantidad: Number(it.cantidad) || 1,
                            precioUnitario: (item.orden.total_moneda === 'Bs' ? Number(it.precio) : Number(it.precio_usd || it.precio)) || 0,
                            alicuota: it.exento ? 0 : 16,
                        })));
                    }
                }
            })
                .catch(() => { });
        }
        return () => { activo = false; };
    }, [colaPendientes, direccion, empresaId, esGtRegistro, configBase.estadosKanbanRetencion, impuestosActivos]);
    const { comprasYServicios, buzon: buzonPendientes } = useMemo(() => desglosarColaParaRegistro(colaPendientes ?? fallbackCola, directosExtra ?? fallbackDirectos), [colaPendientes, fallbackCola, directosExtra, fallbackDirectos]);
    useEffect(() => {
        if (!colaPendientes || s.docKind !== 'oc' || !s.docId)
            return;
        const match = comprasYServicios.find((x) => x.docKind === 'oc' && x.docId === s.docId);
        const items = match?.ordenItem?.orden.items;
        if (items && items.length > 0 && renglonesValery.length === 0) {
            setRenglonesValery(items.map((it, idx) => ({
                id: `oc-item-${idx}-${Date.now()}`,
                descripcion: it.nombre || it.sku || `Ítem ${idx + 1}`,
                cantidad: Number(it.cantidad) || 1,
                precioUnitario: (match.ordenItem.orden.total_moneda === 'Bs' ? Number(it.precio) : Number(it.precio_usd || it.precio)) || 0,
                alicuota: it.exento ? 0 : 16,
            })));
        }
    }, [colaPendientes, comprasYServicios, s.docKind, s.docId]);
    const origenesFiltrados = useMemo(() => {
        if (!proveedorId)
            return comprasYServicios;
        const provSel = proveedores.find((p) => p.id === proveedorId);
        const nombreSel = (provSel?.razon_social ?? contraparte).trim().toLowerCase();
        return comprasYServicios.filter((it) => {
            if (it.proveedorId)
                return it.proveedorId === proveedorId;
            if (nombreSel && it.proveedorNombre)
                return it.proveedorNombre.trim().toLowerCase() === nombreSel;
            return true;
        });
    }, [comprasYServicios, proveedorId, proveedores, contraparte]);
    function sugerirConceptoParaLinea(cs, tipo, sujeto, actividades = actividadesProveedor) {
        if (tipo === 'municipal') {
            const porActividad = conceptoIdParaActividadProveedor(cs, tipo, actividades);
            if (porActividad)
                return porActividad;
        }
        const candidatos = cs.filter((c) => c.tipo === tipo && c.activo !== false && (c.sujeto === sujeto || c.sujeto === 'todos'));
        if (!candidatos.length)
            return '';
        if (tipo === 'municipal') {
            const generico = candidatos.find((c) => !c.esActividadOrdenanza);
            if (generico)
                return generico.id;
        }
        if (tipo === 'islr') {
            const serv2 = candidatos.find((c) => (c.codigo?.includes('054') || c.nombre.toLowerCase().includes('servicio')) && c.porcentaje === 2);
            if (serv2)
                return serv2.id;
            const pct2 = candidatos.find((c) => c.porcentaje === 2);
            if (pct2)
                return pct2.id;
        }
        return candidatos[0].id;
    }
    function resolverProveedorDeCatalogo(provId, nombre, rifItem) {
        const porId = provId ? proveedores.find((p) => p.id === provId) : null;
        if (porId)
            return { id: porId.id, nombre: porId.razon_social, rif: porId.rif ?? '' };
        const rifNorm = (rifItem ?? '').trim().toUpperCase();
        const porRif = rifNorm ? proveedores.find((p) => (p.rif ?? '').trim().toUpperCase() === rifNorm) : null;
        if (porRif)
            return { id: porRif.id, nombre: porRif.razon_social, rif: porRif.rif ?? '' };
        const nomNorm = (nombre ?? '').trim().toLowerCase();
        const porNom = nomNorm ? proveedores.find((p) => p.razon_social.trim().toLowerCase() === nomNorm) : null;
        if (porNom)
            return { id: porNom.id, nombre: porNom.razon_social, rif: porNom.rif ?? '' };
        return { id: provId ?? '', nombre: nombre || '', rif: rifItem || '' };
    }
    function aplicarSeleccionOrigen(item, overrideSemilla) {
        const provInfo = resolverProveedorDeCatalogo(overrideSemilla?.contraparteId ?? item.proveedorId, overrideSemilla?.contraparteNombre ?? item.proveedorNombre, overrideSemilla?.contraparteRif ?? item.proveedorRif);
        if (provInfo.id)
            setProveedorId(provInfo.id);
        setContraparte(provInfo.nombre);
        setRif(provInfo.rif);
        const o = item.ordenItem?.orden;
        const monedaItem = overrideSemilla?.moneda ?? item.moneda;
        const totalItem = Number(overrideSemilla?.facturaTotal ?? item.total) || 0;
        const ivaItem = Number(overrideSemilla?.iva ?? item.ivaMonto) || 0;
        const baseCalc = Math.max(0, Math.round((totalItem - ivaItem - (o?.igtf_monto ?? 0)) * 100) / 100);
        setMoneda(monedaItem);
        setFacturaTotal(numeroATexto(totalItem));
        setIvaFacturaStr(numeroATexto(ivaItem));
        const prefPend = item.impuestosPendientes.find((t) => puedePracticarEmpresa(t, config));
        const tipoSugerido = prefPend
            ?? (puedePracticarEmpresa('islr', config) ? 'islr' : (puedePracticarEmpresa('municipal', config) ? 'municipal' : 'iva'));
        const sujetoSugerido = sugerirSujetoPorRif(provInfo.rif)?.sujeto ?? 'pj_domiciliada';
        const conceptoSugerido = sugerirConceptoParaLinea(conceptos, tipoSugerido, sujetoSugerido);
        setLineas([nuevaLinea({
                tipo: tipoSugerido,
                sujeto: sujetoSugerido,
                conceptoId: conceptoSugerido,
                baseStr: numeroATexto(baseCalc),
                ivaStr: numeroATexto(ivaItem),
            })]);
        if (item.archivoPath) {
            setAdjuntoExistente({
                nombre: item.archivoNombre || `Factura ${item.codigo}`,
                bucket: item.archivoBucket || 'sd-fiscal-comprobantes',
                path: item.archivoPath,
            });
        }
        else if (o?.factura_recepcion_path) {
            setAdjuntoExistente({
                nombre: o.factura_recepcion_nombre || `Factura ${o.oc_codigo || o.codigo}`,
                bucket: 'sd-fiscal-comprobantes',
                path: o.factura_recepcion_path,
            });
        }
        else {
            setAdjuntoExistente(null);
        }
        if (o?.items && o.items.length > 0) {
            setRenglonesValery(o.items.map((it, idx) => ({
                id: `oc-item-${idx}-${Date.now()}`,
                descripcion: it.nombre || it.sku || `Ítem ${idx + 1}`,
                cantidad: Number(it.cantidad) || 1,
                precioUnitario: (o.total_moneda === 'Bs' ? Number(it.precio) : Number(it.precio_usd || it.precio)) || 0,
                alicuota: it.exento ? 0 : 16,
            })));
        }
        else {
            setRenglonesValery([]);
        }
    }
    function elegirOrigenCompras(id) {
        marcarSucio();
        setOrigenSeleccionadoId(id);
        if (!id) {
            setAdjuntoExistente(null);
            return;
        }
        const item = comprasYServicios.find((x) => x.id === id || (x.docKind === 'oc' && x.docId === id));
        if (!item)
            return;
        aplicarSeleccionOrigen(item);
        if (item.docKind !== 'oc' && item.facturaOrigen) {
            void cargarSemillaDeFacturaOrigen(item.facturaOrigen)
                .then((semilla) => {
                aplicarSeleccionOrigen(item, semilla);
            })
                .catch(() => { });
        }
    }
    const origenSeleccionado = useMemo(() => {
        if (!origenSeleccionadoId)
            return null;
        return comprasYServicios.find((x) => x.id === origenSeleccionadoId || (x.docKind === 'oc' && x.docId === origenSeleccionadoId)) ?? null;
    }, [comprasYServicios, origenSeleccionadoId]);
    const ordenSeleccionadaObj = useMemo(() => origenSeleccionado?.ordenItem?.orden ?? null, [origenSeleccionado]);
    function cargarRenglonesDesdeOc() {
        if (!ordenSeleccionadaObj || !ordenSeleccionadaObj.items || !ordenSeleccionadaObj.items.length) {
            toast('La orden de compra seleccionada no contiene renglones detallados.', 'info');
            return;
        }
        const nuevos = ordenSeleccionadaObj.items.map((it, idx) => ({
            id: `oc-item-${idx}-${Date.now()}`,
            descripcion: it.nombre || it.sku || `Ítem ${idx + 1}`,
            cantidad: Number(it.cantidad) || 1,
            precioUnitario: (ordenSeleccionadaObj.total_moneda === 'Bs' ? Number(it.precio) : Number(it.precio_usd || it.precio)) || 0,
            alicuota: it.exento ? 0 : 16,
        }));
        setRenglonesValery(nuevos);
        marcarSucio();
        toast(`Se cargaron ${nuevos.length} renglones de la orden de compra.`, 'success');
    }
    function agregarRenglon() {
        marcarSucio();
        setRenglonesValery((prev) => [
            ...prev,
            {
                id: `renglon-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                descripcion: '',
                cantidad: 1,
                precioUnitario: 0,
                alicuota: 16,
            },
        ]);
    }
    function actualizarRenglon(id, patch) {
        marcarSucio();
        setRenglonesValery((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r));
    }
    function eliminarRenglon(id) {
        marcarSucio();
        setRenglonesValery((prev) => prev.filter((r) => r.id !== id));
    }
    const calculoValery = useMemo(() => {
        let base16 = 0;
        let base8 = 0;
        let exento = 0;
        for (const r of renglonesValery) {
            const cant = Number(r.cantidad) || 0;
            const pu = Number(r.precioUnitario) || 0;
            const sub = Math.round(cant * pu * 100) / 100;
            if (r.alicuota === 16)
                base16 += sub;
            else if (r.alicuota === 8)
                base8 += sub;
            else
                exento += sub;
        }
        base16 = Math.round(base16 * 100) / 100;
        base8 = Math.round(base8 * 100) / 100;
        exento = Math.round(exento * 100) / 100;
        const iva16 = Math.round(base16 * 0.16 * 100) / 100;
        const iva8 = Math.round(base8 * 0.08 * 100) / 100;
        const totalIva = Math.round((iva16 + iva8) * 100) / 100;
        const totalFactura = Math.round((base16 + base8 + exento + totalIva) * 100) / 100;
        return { base16, base8, exento, iva16, iva8, totalIva, totalFactura };
    }, [renglonesValery]);
    useEffect(() => {
        if (modoCaptura !== 'valery' || renglonesValery.length === 0)
            return;
        setFacturaTotal(numeroATexto(calculoValery.totalFactura));
        setIvaFacturaStr(numeroATexto(calculoValery.totalIva));
        setExentoStr(calculoValery.exento > 0 ? numeroATexto(calculoValery.exento) : '');
    }, [modoCaptura, calculoValery]);
    async function elegirFacturaBuzon(id) {
        marcarSucio();
        if (!id) {
            setBuzonSeleccionadaId('');
            return;
        }
        const f = buzonPendientes.find((x) => x.id === id);
        if (!f)
            return;
        try {
            const doc = (await documentosDeBuzon([id])).get(id);
            setBuzonSeleccionadaId(id);
            if (doc) {
                const a = f.adjuntos?.[0];
                aplicarDocumento(doc, a ? { nombre: a.nombre || a.nombreOriginal || 'Factura del buzón', bucket: 'sd-fiscal-externas', path: a.path } : null);
                return;
            }
            setDocumento(null);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo leer la factura del buzón.');
            return;
        }
        setContraparte(f.proveedorNombre || '');
        setRif(f.proveedorRif || '');
        if (f.proveedorRif) {
            const prov = proveedores.find((p) => (p.rif ?? '').trim().toUpperCase() === f.proveedorRif.trim().toUpperCase());
            if (prov)
                setProveedorId(prov.id);
        }
        if (f.facturaNumero)
            setFacturaNro(f.facturaNumero);
        if (f.facturaControl)
            setFacturaControl(f.facturaControl);
        if (f.facturaFecha)
            setFacturaFecha(f.facturaFecha);
        setMoneda(f.moneda || 'Bs');
        setFacturaTotal(numeroATexto(f.montoTotal ?? 0));
        const { base: bBuzon, iva: iBuzon } = desglosarIvaDeTotal(f.montoTotal ?? 0, 0, aliIvaPct);
        setIvaFacturaStr(numeroATexto(iBuzon));
        const tipoBuzon = puedePracticarEmpresa('islr', config) ? 'islr' : 'iva';
        const sujetoBuzon = sugerirSujetoPorRif(f.proveedorRif ?? '')?.sujeto ?? 'pj_domiciliada';
        const conceptoBuzon = sugerirConceptoParaLinea(conceptos, tipoBuzon, sujetoBuzon);
        setLineas([nuevaLinea({
                tipo: tipoBuzon,
                sujeto: sujetoBuzon,
                conceptoId: conceptoBuzon,
                baseStr: numeroATexto(bBuzon),
                ivaStr: numeroATexto(iBuzon),
            })]);
        if (f.adjuntos?.[0]) {
            const a = f.adjuntos[0];
            setAdjuntoExistente({
                nombre: a.nombre || a.nombreOriginal || 'Soporte Buzón',
                bucket: 'sd-fiscal-externas',
                path: a.path,
            });
        }
    }
    const onElegirArchivo = (f) => {
        marcarSucio();
        if (f) {
            const esValido = f.type === 'application/pdf'
                || f.type.startsWith('image/')
                || /\.(pdf|png|jpe?g|webp)$/i.test(f.name);
            if (!esValido) {
                setError('El archivo de la factura debe ser un PDF o una imagen (JPG, PNG, WebP).');
                return;
            }
        }
        setError(null);
        setArchivoFactura(f);
        if (archivoFacturaUrl) {
            try {
                URL.revokeObjectURL(archivoFacturaUrl);
            }
            catch { }
        }
        setArchivoFacturaUrl(f ? URL.createObjectURL(f) : null);
    };
    useEffect(() => {
        return () => {
            if (archivoFacturaUrl) {
                try {
                    URL.revokeObjectURL(archivoFacturaUrl);
                }
                catch { }
            }
        };
    }, [archivoFacturaUrl]);
    const verArchivoLocal = () => {
        if (!archivoFactura || !archivoFacturaUrl)
            return;
        previewArchivo(archivoFacturaUrl, archivoFactura.name);
    };
    const [lineas, setLineas] = useState(() => {
        const tipoDef = s.tipoInicial ?? (OFRECER_DIRECCION && s.direccion === 'recibida' ? 'iva' : 'islr');
        return [nuevaLinea({
                tipo: tipoDef, baseStr: numeroATexto(s.baseImponible ?? 0), ivaStr: numeroATexto(s.iva ?? 0),
            })];
    });
    useEffect(() => {
        void Promise.all([getConfigRetencion(), listConceptos(true), listProveedores(), conceptosMunicipalesDeOrdenanza(empresaFicha?.municipio, facturaFecha)])
            .then(([c, csBase, ps, ordenanza]) => {
            const cs = fusionarConceptosConOrdenanza(csBase, ordenanza);
            const base = empresaFicha ? configDesdeFicha(c, empresaFicha) : c;
            setConfigBase(base);
            setConfig(base);
            setConceptos(cs);
            const activos = ps.filter((p) => p.estado === 'activo');
            setProveedores(activos);
            const p = s.contraparteId ? activos.find((x) => x.id === s.contraparteId) : null;
            if (p) {
                setContraparte(p.razon_social);
                setRif(p.rif ?? '');
                const sug = sugerirSujetoPorRif(p.rif ?? '');
                const sujetoVal = sug?.sujeto ?? 'pj_domiciliada';
                setLineas((xs) => xs.map((l) => ({
                    ...l,
                    sujeto: sug ? sug.sujeto : l.sujeto,
                    conceptoId: l.conceptoId || sugerirConceptoParaLinea(cs, l.tipo, sujetoVal),
                })));
            }
            else {
                setLineas((xs) => xs.map((l) => ({
                    ...l,
                    conceptoId: l.conceptoId || sugerirConceptoParaLinea(cs, l.tipo, l.sujeto),
                })));
            }
        })
            .catch((e) => setError(e instanceof Error ? `No se pudo leer la configuración: ${e.message}` : 'No se pudo leer la configuración.'));
        r7Disponible().then(setConR7).catch(() => setConR7(false));
    }, [s.contraparteId, empresaFicha]);
    useEffect(() => {
        let vivo = true;
        setTasaBcv({ tasa: null, nota: 'Consultando tasa BCV…' });
        if (moneda !== 'Bs')
            setTasaStr('');
        consultarTasaFactura(facturaFecha, hoyIso())
            .then((resultado) => {
            if (!vivo)
                return;
            setTasaBcv(resultado);
            if (moneda !== 'Bs')
                setTasaStr(resultado.tasa != null ? numeroATexto(resultado.tasa) : '');
        })
            .catch(() => {
            if (!vivo)
                return;
            setTasaBcv({ tasa: null, nota: 'No se pudo leer la tasa BCV. Reintenta o escríbela manualmente.' });
        });
        return () => { vivo = false; };
    }, [facturaFecha, moneda]);
    const [correlativos, setCorrelativos] = useState({});
    useEffect(() => {
        if (direccion !== 'practicada')
            return;
        const periodo = periodoDe(facturaFecha || hoyIso());
        let activo = true;
        const cargarCorrelativos = async () => {
            const tipos = soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos ?? null).map((t) => t.key);
            const mapa = {};
            for (const t of tipos) {
                const fmtFicha = fichasImpuesto?.get(t)?.serieFormato;
                try {
                    mapa[t] = await consultarCorrelativoEstimado(t, periodo, fmtFicha, empresaId);
                }
                catch {
                    const fmt = fmtFicha ?? formatoSerie(t);
                    mapa[t] = {
                        numero: 1,
                        comprobante: formatoComprobante(periodo, 1, t, fmt),
                        formato: fmt,
                        explicacion: 'Correlativo inicial',
                    };
                }
            }
            if (activo)
                setCorrelativos(mapa);
        };
        void cargarCorrelativos();
        return () => { activo = false; };
    }, [direccion, facturaFecha, fichasImpuesto, empresaId, impuestosActivos]);
    const opcionesProveedor = useMemo(() => {
        const lista = proveedorIdsPendientes ? proveedores.filter((p) => proveedorIdsPendientes.has(p.id)) : proveedores;
        return lista.map((p) => ({ value: p.id, label: `${p.razon_social}${p.rif ? ` · ${p.rif}` : ''}` }));
    }, [proveedores, proveedorIdsPendientes]);
    const opcionesOrdenes = useMemo(() => {
        return origenesFiltrados.map((it) => {
            const prefijo = it.docKind === 'oc' ? it.codigo : `${it.etiquetaTipo} · ${it.codigo}`;
            const prov = it.proveedorNombre || 'Proveedor por definir';
            const totalTxt = money(it.total, it.moneda);
            const fechaTxt = it.fecha ? fechaCorta(it.fecha) : '';
            const pendsTxt = it.impuestosPendientes.length > 0
                ? ` · Pend.: ${it.impuestosPendientes.map((k) => rotuloImpuesto(k)).join(', ')}`
                : '';
            const label = `${prefijo} · ${prov} · ${totalTxt}`;
            const hint = `${fechaTxt}${fechaTxt ? ' · ' : ''}📎 ${it.archivoNombre}${pendsTxt}`;
            const keywords = [
                it.codigo,
                it.etiquetaTipo,
                it.docKind === 'servicio_directo' ? 'servicio' : it.docKind === 'compra_directa' ? 'compra directa' : 'oc orden',
                prov,
                it.proveedorRif || '',
                totalTxt,
                String(it.total ?? ''),
                fechaTxt,
                it.archivoNombre,
            ].filter(Boolean);
            return {
                value: it.id,
                label,
                hint,
                keywords,
            };
        });
    }, [origenesFiltrados]);
    const opcionesBuzon = useMemo(() => {
        const candidatas = empresaId
            ? buzonPendientes.filter((b) => b.empresaId === empresaId || (empresaId === 'sin-empresa' && !b.empresaId))
            : buzonPendientes;
        return candidatas.map((b) => {
            const nro = b.facturaNumero ? `Factura ${b.facturaNumero}` : 'Sin N°';
            const prov = b.proveedorNombre || b.proveedorRif || 'Proveedor';
            const totalTxt = money(b.montoTotal, b.moneda);
            const fechaTxt = fechaCorta(b.facturaFecha || b.createdAt || '');
            const label = `${nro} · ${prov} · ${totalTxt}`;
            const hint = `${fechaTxt} (${b.empresaNombre || 'GT'}) 📎`;
            const keywords = [
                nro,
                b.facturaNumero || '',
                b.facturaControl || '',
                prov,
                b.proveedorRif || '',
                totalTxt,
                String(b.montoTotal ?? ''),
                fechaTxt,
                b.empresaNombre || '',
            ].filter(Boolean);
            return {
                value: b.id,
                label,
                hint,
                keywords,
            };
        });
    }, [buzonPendientes, empresaId]);
    function elegirProveedor(id) {
        marcarSucio();
        setProveedorId(id);
        const p = proveedores.find((x) => x.id === id);
        if (p) {
            setContraparte(p.razon_social);
            setRif(p.rif ?? '');
        }
    }
    function toggleImpuesto(tipo) {
        marcarSucio();
        const existe = lineas.find((l) => l.tipo === tipo);
        if (existe) {
            if (lineas.length === 1) {
                toast(`Para quitar ${labelImpuesto(tipo)}, primero agrega el impuesto que deseas retener (ej. ISLR o ISAE).`, 'info');
                return;
            }
            setLineas((xs) => xs.filter((l) => l.tipo !== tipo));
            return;
        }
        if (direccion === 'practicada' && !puedePracticarEmpresa(tipo, config)) {
            const motivo = (empresaFicha
                ? `La empresa no practica retención de ${labelImpuesto(tipo)} según su régimen en Parámetros.`
                : motivoNoPuedePracticar(tipo, configEfectiva)) || 'La empresa no practica retenciones para este impuesto.';
            toast(motivo, 'warning');
            return;
        }
        const sujetoVal = sugerirSujetoPorRif(rif)?.sujeto ?? 'pj_domiciliada';
        const conceptoDef = sugerirConceptoParaLinea(conceptos, tipo, sujetoVal);
        const baseSugerida = (tipo === 'islr' || tipo === 'municipal' || tipo === 'regional') && baseNetaGravable > 0
            ? numeroATexto(baseNetaGravable)
            : tipo === 'iva' && ivaFacturaNum > 0
                ? numeroATexto(baseNetaGravable)
                : (lineas[0]?.baseStr || '0');
        setLineas((xs) => [...xs, nuevaLinea({
                tipo,
                sujeto: sujetoVal,
                conceptoId: conceptoDef,
                baseStr: baseSugerida,
                ivaStr: ivaFacturaStr || '0',
            })]);
    }
    const esManual = direccion === 'recibida';
    const tasa = nDec(tasaStr);
    const aliIvaPct = Number(config.ivaAlicuota) > 0 ? Number(config.ivaAlicuota) : 16;
    const divisorIvaTxt = (1 + aliIvaPct / 100).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const totalFacturaNum = nDec(facturaTotal);
    const exentoNum = nDec(exentoStr);
    const ivaFacturaNum = nDec(ivaFacturaStr);
    const pctIvaRapidoNum = nDec(porcentajeIvaStr);
    const baseNetaGravable = Math.max(0, Math.round((totalFacturaNum - ivaFacturaNum - exentoNum) * 100) / 100);
    const ivaParecePct = useMemo(() => (modoIvaRapido === 'monto' ? avisoIvaPareceAlicuota(totalFacturaNum, ivaFacturaNum, aliIvaPct, exentoNum) : null), [modoIvaRapido, totalFacturaNum, ivaFacturaNum, aliIvaPct, exentoNum]);
    const totalPareceSubtotal = useMemo(() => (modoIvaRapido === 'monto' ? avisoTotalPareceSubtotal(totalFacturaNum, ivaFacturaNum, exentoNum, aliIvaPct) : null), [modoIvaRapido, totalFacturaNum, ivaFacturaNum, exentoNum, aliIvaPct]);
    const desgloseExcede = useMemo(() => errorDesgloseExcedeTotal(totalFacturaNum, ivaFacturaNum, exentoNum), [totalFacturaNum, ivaFacturaNum, exentoNum]);
    useEffect(() => {
        if (modoCaptura !== 'rapido' || modoIvaRapido !== 'porcentaje' || documento)
            return;
        if (!(totalFacturaNum > 0)) {
            setIvaFacturaStr('0');
            return;
        }
        const { iva } = desglosarIvaDeTotal(totalFacturaNum, exentoNum, pctIvaRapidoNum);
        setIvaFacturaStr(iva > 0 ? numeroATexto(iva) : '0');
    }, [modoCaptura, modoIvaRapido, documento, totalFacturaNum, exentoNum, pctIvaRapidoNum]);
    const esEspecialEmpresa = empresaFicha ? Boolean(empresaFicha.esContribuyenteEspecial) : config.esContribuyenteEspecial === true;
    const configEfectiva = useMemo(() => configConRegimenEfectivo(config, puedePracticarEmpresa, esEspecialEmpresa), [config, puedePracticarEmpresa, esEspecialEmpresa]);
    const prevAutoHeaderRef = useRef({
        base: baseNetaGravable,
        iva: ivaFacturaNum,
    });
    useEffect(() => {
        const prev = prevAutoHeaderRef.current;
        prevAutoHeaderRef.current = { base: baseNetaGravable, iva: ivaFacturaNum };
        const cambioBase = Math.abs(baseNetaGravable - prev.base) > 0.005;
        const cambioIva = Math.abs(ivaFacturaNum - prev.iva) > 0.005;
        if (!cambioBase && !cambioIva)
            return;
        const sigBaseStr = numeroATexto(baseNetaGravable);
        const sigIvaStr = ivaFacturaNum > 0 ? numeroATexto(ivaFacturaNum) : '0';
        setLineas((xs) => xs.map((l) => {
            let nextBase = l.baseStr;
            let nextIva = l.ivaStr;
            if (cambioBase) {
                const bActual = nDec(l.baseStr);
                const eraAuto = !l.baseStr.trim() || bActual === 0 || Math.abs(bActual - prev.base) < 0.01;
                if (eraAuto && baseNetaGravable > 0)
                    nextBase = sigBaseStr;
            }
            if (l.tipo === 'iva' && cambioIva) {
                const iActual = nDec(l.ivaStr);
                const eraIvaAuto = !l.ivaStr.trim() || iActual === 0 || Math.abs(iActual - prev.iva) < 0.01;
                if (eraIvaAuto)
                    nextIva = sigIvaStr;
            }
            return nextBase === l.baseStr && nextIva === l.ivaStr ? l : { ...l, baseStr: nextBase, ivaStr: nextIva };
        }));
    }, [baseNetaGravable, ivaFacturaNum]);
    useEffect(() => {
        if (direccion !== 'practicada')
            return;
        const excluidas = lineas.filter((l) => !puedePracticarEmpresa(l.tipo, config));
        if (!excluidas.length)
            return;
        toast(`Se retiró ${excluidas.map((l) => labelImpuesto(l.tipo)).join(', ')} porque la empresa no lo practica según Parámetros.`, 'warning');
        setLineas((prev) => {
            const validas = prev.filter((l) => puedePracticarEmpresa(l.tipo, config));
            if (validas.length > 0 && validas.length === prev.length)
                return prev;
            if (validas.length > 0)
                return validas;
            const primerTipo = puedePracticarEmpresa('islr', config)
                ? 'islr'
                : (puedePracticarEmpresa('municipal', config) ? 'municipal' : (puedePracticarEmpresa('iva', config) ? 'iva' : 'islr'));
            const sujetoVal = sugerirSujetoPorRif(rif)?.sujeto ?? 'pj_domiciliada';
            const conceptoDef = sugerirConceptoParaLinea(conceptos, primerTipo, sujetoVal);
            return [nuevaLinea({
                    tipo: primerTipo,
                    sujeto: sujetoVal,
                    conceptoId: conceptoDef,
                    baseStr: numeroATexto(baseNetaGravable),
                    ivaStr: ivaFacturaStr || '0',
                })];
        });
    }, [config, puedePracticarEmpresa, direccion, baseNetaGravable, ivaFacturaStr, rif, conceptos, lineas]);
    const tiposLineas = lineas.map((l) => l.tipo).join(',');
    useEffect(() => {
        let vivo = true;
        const tieneFechaFactura = /^\d{4}-\d{2}-\d{2}$/.test(facturaFecha);
        const fechaConsulta = tieneFechaFactura ? facturaFecha : new Date().toISOString().slice(0, 10);
        configDeFecha(configBase, fechaConsulta, tiposLineas ? tiposLineas.split(',') : [])
            .then((c) => { if (vivo) {
            setConfig(c);
            setAvisoFecha(null);
        } })
            .catch((e) => {
            if (!vivo)
                return;
            setConfig(configBase);
            setAvisoFecha(tieneFechaFactura
                ? (e instanceof Error ? e.message : 'No se pudieron leer los valores de esa fecha.')
                : null);
        });
        return () => { vivo = false; };
    }, [configBase, facturaFecha, tiposLineas]);
    useEffect(() => {
        let vivo = true;
        if (/^\d{4}-\d{2}-\d{2}$/.test(facturaFecha)) {
            supuestosVigentes('IVA', facturaFecha).then((xs) => { if (vivo)
                setSupuestosIva(xs); }).catch(() => { if (vivo)
                setSupuestosIva(null); });
        }
        return () => { vivo = false; };
    }, [facturaFecha]);
    useEffect(() => {
        let vivo = true;
        const f = facturaFecha || fechaRetencion;
        if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
            const tiposUnicos = [...new Set(lineas.filter((l) => l.tipo !== 'igtf').map((l) => tipoAGt(l.tipo)))];
            const aConsultar = tiposUnicos.length ? tiposUnicos : ['iva'];
            Promise.all(aConsultar.map((t) => periodoEstaCerrado(t, f)))
                .then((ps) => { if (vivo)
                setPeriodoCerrado(ps.find((p) => p != null) ?? null); })
                .catch(() => { if (vivo)
                setPeriodoCerrado(null); });
        }
        else {
            setPeriodoCerrado(null);
        }
        return () => { vivo = false; };
    }, [facturaFecha, fechaRetencion, lineas]);
    const setLinea = useCallback((id, patch) => {
        marcarSucio();
        setLineas((xs) => xs.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    }, [marcarSucio]);
    const calculoHoyDe = useCallback((l) => {
        const base = nDec(l.baseStr);
        const concepto = conceptos.find((c) => c.id === l.conceptoId) ?? null;
        if (l.tipo === 'iva') {
            const supuesto = supuestosIva ? supuestoAplicado(l.motivos, supuestosIva) : undefined;
            return calcularRetencionIva({ baseImponible: base, ivaFactura: nDec(l.ivaStr), motivos: l.motivos, supuesto }, configEfectiva);
        }
        if (l.tipo === 'islr')
            return calcularRetencionIslr({ montoPago: base, concepto, moneda, tasa }, configEfectiva);
        if (l.tipo === 'igtf')
            return calcularIgtf({ montoPago: base, enDivisas: true }, configEfectiva);
        return calcularRetencionLocal({ montoPago: base, concepto: conceptoConAlicuotaEmpresa(concepto, configEfectiva) }, l.tipo);
    }, [conceptos, configEfectiva, moneda, tasa, supuestosIva]);
    const firmaReglas = JSON.stringify(lineas.map((l) => [l.id, l.tipo, l.sujeto, l.conceptoId, l.baseStr, l.ivaStr, l.motivos]));
    useEffect(() => {
        setAvisoRegla(null);
        if (!conR7 || direccion !== 'practicada' || !/^\d{4}-\d{2}-\d{2}$/.test(facturaFecha)) {
            setReglas({});
            return;
        }
        let vivo = true;
        const t = setTimeout(() => {
            void Promise.all(lineas.map(async (l) => {
                const base = nDec(l.baseStr);
                const supuesto = l.tipo === 'iva' && (supuestosIva ? !!supuestoAplicado(l.motivos, supuestosIva) : Object.values(l.motivos).some(Boolean));
                const c = await calcularConReglaVigente(tipoAGt(l.tipo), {
                    fecha: facturaFecha, direccion: 'practicada',
                    tipoDocumento,
                    sujeto: l.tipo === 'iva' || l.tipo === 'igtf' ? null : sujetoAGt(l.sujeto),
                    moneda, tasa: moneda === 'Bs' ? null : (tasa || null),
                    pago: base, baseImponible: base, iva: nDec(l.ivaStr),
                    exento: exentoStr.trim() ? nDec(exentoStr) : 0,
                    subtotal: base,
                    total: nDec(facturaTotal),
                    supuesto, codigo: conceptos.find((x) => x.id === l.conceptoId)?.codigo ?? null,
                });
                return [l.id, c];
            }))
                .then((pares) => { if (vivo)
                setReglas(Object.fromEntries(pares)); })
                .catch((e) => {
                if (!vivo)
                    return;
                setReglas({});
                setAvisoRegla(e instanceof Error ? `No se pudo leer la regla vigente: ${e.message}` : 'No se pudo leer la regla vigente.');
            });
        }, 300);
        return () => { vivo = false; clearTimeout(t); };
    }, [conR7, direccion, facturaFecha, moneda, tasa, firmaReglas, conceptos, supuestosIva]);
    const calculoDe = useCallback((l) => {
        const hoy = calculoHoyDe(l);
        const rc = reglas[l.id];
        if (!rc || direccion !== 'practicada')
            return hoy;
        const r = rc.resultado;
        const cual = `regla «${rc.regla.nombre}» (versión ${rc.regla.version})`;
        return {
            ...hoy,
            baseImponible: r.base, impuesto: r.impuesto,
            impuestoCausado: hoy.tipo === 'iva'
                ? r.impuesto
                : hoy.tipo === 'islr'
                    ? Math.round((r.impuesto + r.sustraendo) * 100) / 100
                    : hoy.impuestoCausado,
            porcentaje: r.pct ?? 0, sustraendo: r.sustraendo, montoRetenido: r.monto,
            explicacion: r.aplica ? `Calculado con la ${cual}, vigente al ${fechaCorta(facturaFecha)}.` : `No se retiene según la ${cual}: ${r.motivo ?? 'sin motivo'}.`,
        };
    }, [calculoHoyDe, reglas, direccion, facturaFecha]);
    const montoDe = useCallback((l) => (esManual
        ? (montoEscrito(l.montoStr, Math.round(nDec(l.baseStr) * nDec(l.pctStr)) / 100) ?? 0)
        : calculoDe(l).montoRetenido), [esManual, calculoDe]);
    const pctDe = (l) => (esManual ? nDec(l.pctStr) : calculoDe(l).porcentaje);
    const totalRetenido = useMemo(() => lineas.reduce((a, l) => a + montoDe(l), 0), [lineas, montoDe]);
    const entregaTardia = lineas.some((l) => l.tipo === 'iva') ? avisoEntregaIvaTardia(facturaFecha, fechaRetencion, fechaEntrega) : null;
    const avisoRecibida = useMemo(() => {
        if (!esManual)
            return null;
        for (const l of lineas) {
            const a = avisoRetenidoSuperaBase(montoDe(l), nDec(l.baseStr), l.tipo === 'iva' ? nDec(l.ivaStr) : 0);
            if (a)
                return a;
        }
        return null;
    }, [esManual, lineas, montoDe]);
    const totalRetenidoBs = enBolivares(totalRetenido, moneda, tasa);
    const conceptosDeLinea = (l) => conceptos.filter((c) => c.tipo === l.tipo && (c.sujeto === l.sujeto || c.sujeto === 'todos')).map((c) => conceptoConAlicuotaEmpresa(c, configEfectiva));
    useEffect(() => {
        let vivo = true;
        if (!proveedorId) {
            setActividadesProveedor([]);
            return;
        }
        listActividades(proveedorId)
            .then((xs) => { if (vivo)
            setActividadesProveedor(xs); })
            .catch(() => { if (vivo)
            setActividadesProveedor([]); });
        return () => { vivo = false; };
    }, [proveedorId]);
    useEffect(() => {
        if (direccion !== 'practicada' || !conceptos.length)
            return;
        const matchId = conceptoIdParaActividadProveedor(conceptos, 'municipal', actividadesProveedor);
        const genericoId = conceptos.find((c) => c.tipo === 'municipal' && c.activo !== false && !c.esActividadOrdenanza)?.id ?? '';
        const objetivo = matchId || genericoId;
        if (!objetivo)
            return;
        setLineas((xs) => xs.map((l) => {
            if (l.tipo !== 'municipal')
                return l;
            if (matchId && l.conceptoId !== matchId)
                return { ...l, conceptoId: matchId };
            if (!l.conceptoId)
                return { ...l, conceptoId: objetivo };
            return l;
        }));
    }, [direccion, proveedorId, actividadesProveedor, conceptos]);
    const tieneDocVinculado = Boolean(documento || s.docId || (modoOrigen === 'oc' && origenSeleccionado));
    const sinDocumento = direccion === 'practicada' && !tieneDocVinculado;
    const rifMal = rif.trim() !== '' && !rifValido(rif);
    const textoRif = rifMal ? textoRifInvalido({ direccion, rif, nombre: contraparte }) : null;
    const ilegibles = [
        ...(moneda !== 'Bs' && leerMonto(tasaStr) == null ? ['Tasa'] : []),
        ...(leerMonto(facturaTotal) == null ? ['Total de la factura'] : []),
        ...(ivaFacturaStr.trim() !== '' && leerMonto(ivaFacturaStr) == null ? ['IVA de la factura'] : []),
        ...(exentoStr.trim() !== '' && leerMonto(exentoStr) == null ? ['Monto exento / Sin derecho IVA'] : []),
        ...lineas.flatMap((l) => [
            [l.tipo === 'iva' ? 'base imponible' : 'monto del pago', l.baseStr, true],
            ['IVA de la factura', l.ivaStr, l.tipo === 'iva'],
            ['% retenido', l.pctStr, esManual],
            ['monto retenido', l.montoStr, esManual],
        ].filter(([, v, aplica]) => aplica && leerMonto(v) == null).map(([n]) => `${labelImpuesto(l.tipo)}: ${n}`)),
    ];
    function validar() {
        if (direccion === 'practicada' && !proveedorId)
            return 'Elige el proveedor al que se le retiene.';
        if (direccion === 'recibida' && !contraparte.trim())
            return 'Indica quién nos retuvo.';
        if (textoRif)
            return textoRif.error;
        if (tipoDocumento !== 'factura' && !facturaAfectadaNro.trim()) {
            return 'Las notas de crédito o débito deben indicar el N° de factura afectada (PA 071, Art. 15).';
        }
        const falta = documento ? null : faltaEnDatosFactura({ nro: facturaNro, control: facturaControl, fecha: facturaFecha }, hoyIso());
        if (falta)
            return falta;
        if (periodoCerrado) {
            return `El período fiscal (${nombrePeriodo(periodoCerrado)}) ya fue declarado ante el SENIAT. No se pueden registrar retenciones en períodos cerrados sin reapertura previa.`;
        }
        const faltaFechaRet = faltaEnFechaRetencion(fechaRetencion, facturaFecha, hoyIso());
        if (faltaFechaRet)
            return faltaFechaRet;
        const faltaEntrega = faltaEnFechaEntrega(fechaEntrega, fechaRetencion, hoyIso());
        if (faltaEntrega)
            return faltaEntrega;
        const faltaTotal = faltaEnTotalFactura(nDec(facturaTotal));
        if (faltaTotal)
            return faltaTotal;
        if (!esManual && !(totalFacturaNum > 0) && totalRetenido > 0) {
            return 'Indica el total bruto de la factura mayor que 0.';
        }
        if (modoCaptura === 'rapido' && modoIvaRapido === 'porcentaje') {
            const pctLeido = leerMonto(porcentajeIvaStr);
            if (pctLeido == null || pctLeido < 0 || pctLeido > 100) {
                return 'Indica un porcentaje de IVA válido (entre 0% y 100%).';
            }
        }
        if (desgloseExcede)
            return desgloseExcede;
        if (avisoFecha)
            return avisoFecha;
        if (avisoRegla)
            return avisoRegla;
        if (ilegibles.length)
            return `No se entiende: ${ilegibles.join(', ')}. Escribe 1.234,56 o 1234,56.`;
        if (moneda !== 'Bs' && !(tasa > 0))
            return 'Indica la tasa para llevar los montos a bolívares.';
        if (sinDocumento && !nota.trim())
            return 'Sin documento del sistema: indica en la nota de la factura de dónde viene.';
        if (!lineas.length)
            return 'Agrega al menos una línea de impuesto.';
        const tieneSoporte = Boolean(soporteActivo || s.adjuntoId);
        const errorArchivo = validarArchivoFacturaObligatorio(tieneSoporte, archivoFactura);
        if (errorArchivo)
            return errorArchivo;
        const tiposEnFormulario = new Set();
        for (const l of lineas) {
            if (tiposEnFormulario.has(l.tipo)) {
                return `No se puede registrar más de una retención de ${labelImpuesto(l.tipo)} para una misma factura. Cada línea debe corresponder a un impuesto diferente.`;
            }
            tiposEnFormulario.add(l.tipo);
        }
        if (documento) {
            const yaNo = lineas.find((l) => !pendientesComoTipos(documento).includes(l.tipo));
            if (yaNo)
                return `${labelImpuesto(yaNo.tipo)} ya no está pendiente en esta factura (ya se retuvo o se marcó «no aplica»).`;
        }
        if (direccion === 'practicada' && !tieneDocVinculado && modoOrigen === 'manual' && !nota.trim()) {
            return 'Sin documento del sistema: indica en la nota de la factura de dónde viene.';
        }
        const sujeto = sujetoDeLineas(lineas);
        if (sujeto.error)
            return sujeto.error;
        if (ivaParecePct && !confirmarIvaBajo) {
            return `Verifica el monto del IVA (${money(ivaFacturaNum, moneda)}): parece haberse escrito la alícuota (${ivaFacturaNum}%) en lugar del monto en ${moneda}. Usa el valor sugerido o marca la confirmación.`;
        }
        for (const l of lineas) {
            const errBase1808 = errorBaseIncluyeIvaDecreto1808({
                tipo: l.tipo,
                direccion,
                base: nDec(l.baseStr),
                totalFactura: totalFacturaNum,
                ivaFactura: ivaFacturaNum,
                exento: exentoNum,
            });
            if (errBase1808)
                return `${labelImpuesto(l.tipo)}: ${errBase1808}`;
        }
        for (const l of lineas) {
            if (direccion === 'practicada' && !puedePracticarEmpresa(l.tipo, configEfectiva)) {
                if (l.tipo === 'iva') {
                    return 'La empresa no está configurada como Agente de Retención de IVA en Parámetros (Providencia SNAT/2025/000054). Debes remover la retención de IVA para registrar.';
                }
                if (l.tipo === 'municipal') {
                    return 'La empresa no está configurada como Agente de Retención Municipal (ISAE) en Parámetros. Debes remover la retención de ISAE para registrar.';
                }
                const m = motivoNoPuedePracticar(l.tipo, configEfectiva);
                return `${labelImpuesto(l.tipo)}: ${m || 'La empresa no practica este impuesto según su régimen en Parámetros.'}`;
            }
            const monto = montoDe(l);
            if (monto < 0)
                return `${labelImpuesto(l.tipo)}: el monto no puede ser negativo.`;
            const faltaBase = faltaEnBaseImponible(nDec(l.baseStr));
            if (faltaBase)
                return `${labelImpuesto(l.tipo)}: ${faltaBase}`;
            if (esCeroSinMotivo(pctDe(l), monto, l.descripcion))
                return `${labelImpuesto(l.tipo)}: un 0 % se registra solo con su motivo.`;
            if (l.tipo === 'iva' && l.motivos.ivaNoDiscriminado) {
                const d = desglosarIvaDeTotal(nDec(facturaTotal), nDec(exentoStr), aliIvaPct);
                if (!l.ivaDerivadoConfirmado || Math.abs(nDec(l.ivaStr) - d.iva) > 0.01) {
                    return `IVA: el IVA no está discriminado en la factura. Aplica y confirma el IVA derivado del total (Bs ${numeroATexto(d.iva)}) antes de guardar.`;
                }
            }
        }
        if (totalRetenido <= 0 && !lineas.some((l) => l.tipo === 'islr' && l.descripcion.trim())) {
            return 'El monto total a retener es Bs 0,00. Si esta factura no genera retención, no es necesario registrar comprobante.';
        }
        return null;
    }
    function aplicarDocumento(f, soporte = s.adjunto) {
        marcarSucio();
        setDocumento(f);
        setDireccion('practicada');
        if (f.documentoId) {
            void Promise.resolve(supabase.from('retenciones')
                .select('comprobante_path, comprobante_nombre')
                .eq('documento_id', f.documentoId)
                .not('comprobante_path', 'is', null)
                .limit(1))
                .then(({ data }) => {
                const primero = data?.[0];
                if (primero?.comprobante_path) {
                    setAdjuntoExistente({
                        nombre: primero.comprobante_nombre || `Factura ${f.facturaNro || ''}`,
                        bucket: 'comprobantes',
                        path: primero.comprobante_path,
                    });
                }
                else {
                    setAdjuntoExistente(soporte ?? null);
                }
            })
                .catch(() => { setAdjuntoExistente(null); });
        }
        else {
            setAdjuntoExistente(null);
        }
        if (f.tipoDocumento && (f.tipoDocumento === 'factura' || f.tipoDocumento === 'nota_credito' || f.tipoDocumento === 'nota_debito')) {
            setTipoDocumento(f.tipoDocumento);
        }
        if (f.facturaAfectadaNro)
            setFacturaAfectadaNro(f.facturaAfectadaNro);
        if (f.proveedorId)
            setProveedorId(f.proveedorId);
        setContraparte(f.razonSocial ?? '');
        setRif(f.rif ?? '');
        setFacturaNro(f.facturaNro ?? '');
        setFacturaControl(f.facturaControl ?? '');
        setFacturaFecha(f.facturaFecha ?? '');
        setMoneda(f.moneda || 'Bs');
        if (f.tasa)
            setTasaStr(numeroATexto(f.tasa));
        setFacturaTotal(numeroATexto(f.facturaTotal ?? 0));
        if (f.ivaMonto != null)
            setIvaFacturaStr(numeroATexto(f.ivaMonto));
        if (f.exento != null)
            setExentoStr(numeroATexto(f.exento));
        const base = f.facturaTotal != null ? Math.max(0, f.facturaTotal - (f.ivaMonto ?? 0) - (f.exento ?? 0)) : 0;
        const tipos = pendientesComoTipos(f);
        const sujeto = sugerirSujetoPorRif(f.rif ?? '')?.sujeto ?? 'pj_domiciliada';
        setLineas((tipos.length ? tipos : ['iva']).map((t) => nuevaLinea({
            tipo: t, sujeto, baseStr: numeroATexto(base), ivaStr: numeroATexto(f.ivaMonto ?? 0),
        })));
    }
    function soltarDocumento() { marcarSucio(); setDocumento(null); setAdjuntoExistente(null); }
    useEffect(() => {
        let vivo = true;
        void r10Disponible().then((v) => { if (vivo)
            setConR10(v); });
        return () => { vivo = false; };
    }, []);
    useEffect(() => { if (s.documento)
        aplicarDocumento(s.documento); }, [s.documento]);
    async function emitir() {
        const falla = validar();
        if (falla) {
            setError(falla);
            return;
        }
        setError(null);
        setSaving(true);
        try {
            const periodo = periodoDe(facturaFecha);
            const exentoNum = exentoStr.trim() ? nDec(exentoStr) : null;
            const finalDocKind = modoOrigen === 'oc' && origenSeleccionado
                ? origenSeleccionado.docKind
                : modoOrigen === 'buzon' && buzonSeleccionadaId
                    ? 'manual'
                    : s.docKind ?? 'manual';
            const finalDocId = modoOrigen === 'oc' && origenSeleccionado
                ? origenSeleccionado.docId
                : modoOrigen === 'manual'
                    ? s.docId ?? null
                    : null;
            const finalAdjuntoId = (modoOrigen === 'oc' ? origenSeleccionado?.adjuntoId : null) ?? s.adjuntoId ?? null;
            const renglonesTexto = modoCaptura === 'valery' && renglonesValery.length > 0
                ? [
                    '--- Desglose de Renglones de Factura (Modo Avanzado) ---',
                    ...renglonesValery.map((r, i) => {
                        const cant = Number(r.cantidad) || 0;
                        const pu = Number(r.precioUnitario) || 0;
                        const sub = Math.round(cant * pu * 100) / 100;
                        const aliStr = r.alicuota === 0 ? 'Exento' : `${r.alicuota}%`;
                        return `${i + 1}. ${r.descripcion || 'Sin descripción'} | Cant: ${cant} | P.U: Bs ${pu.toLocaleString('es-VE', { minimumFractionDigits: 2 })} | Alícuota: ${aliStr} | Total: Bs ${sub.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`;
                    }),
                    `Totales calculados: Base 16%: Bs ${calculoValery.base16.toLocaleString('es-VE', { minimumFractionDigits: 2 })} | Base 8%: Bs ${calculoValery.base8.toLocaleString('es-VE', { minimumFractionDigits: 2 })} | Exento: Bs ${calculoValery.exento.toLocaleString('es-VE', { minimumFractionDigits: 2 })} | IVA: Bs ${calculoValery.totalIva.toLocaleString('es-VE', { minimumFractionDigits: 2 })} | Total: Bs ${calculoValery.totalFactura.toLocaleString('es-VE', { minimumFractionDigits: 2 })}`,
                ].join('\n')
                : null;
            if (modoCaptura === 'valery' && renglonesValery.length > 0 && facturaNro.trim()) {
                try {
                    localStorage.setItem(`factura_renglones:${facturaNro.trim()}`, JSON.stringify(renglonesValery));
                }
                catch {
                }
            }
            const notaFinal = [
                nota.trim() || null,
                modoOrigen === 'buzon' && buzonSeleccionadaId ? referenciaBuzon(buzonSeleccionadaId) : null,
                renglonesTexto,
            ].filter(Boolean).join('\n\n') || null;
            const facturaNueva = {
                direccion,
                tipoDocumento,
                facturaAfectadaNro: tipoDocumento !== 'factura' ? facturaAfectadaNro.trim() || null : null,
                docKind: finalDocKind, docId: finalDocId, adjuntoId: finalAdjuntoId,
                contraparteId: direccion === 'practicada' ? proveedorId || null : null, contraparteRif: rif.trim() || null, contraparteNombre: contraparte.trim() || null,
                contraparteSujeto: sujetoDeLineas(lineas).sujeto,
                facturaNro: facturaNro.trim() || null, facturaControl: facturaControl.trim() || null,
                facturaFecha, facturaTotal: facturaTotal.trim() ? nDec(facturaTotal) : null,
                exento: exentoNum,
                ivaAlicuota: ivaFacturaStr.trim() && nDec(ivaFacturaStr) > 0 ? aliIvaPct : null,
                ivaMonto: ivaFacturaStr.trim() ? nDec(ivaFacturaStr) : (lineas.find((x) => x.tipo === 'iva') ? nDec(lineas.find((x) => x.tipo === 'iva').ivaStr) : null),
                moneda, tasa: moneda === 'Bs' ? null : tasa, periodo,
                nota: notaFinal, valorUt: config.valorUt, empresaId, actor, actorName,
            };
            const lineasNuevas = lineas.map((l) => {
                const calc = calculoDe(l);
                const monto = montoDe(l);
                return {
                    tipo: l.tipo,
                    base: esManual ? nDec(l.baseStr) : calc.baseImponible,
                    porcentaje: pctDe(l),
                    monto,
                    sustraendo: esManual ? null : calc.sustraendo,
                    ivaAlicuota: l.tipo === 'iva'
                        ? (esManual ? null : calc.alicuota)
                        : (ivaFacturaStr.trim() && nDec(ivaFacturaStr) > 0 ? aliIvaPct : null),
                    ivaMonto: l.tipo === 'iva'
                        ? (esManual ? nDec(l.ivaStr) : calc.impuesto)
                        : (ivaFacturaStr.trim() && nDec(ivaFacturaStr) > 0 ? nDec(ivaFacturaStr) : null),
                    impuestoCausado: l.tipo === 'iva'
                        ? (esManual ? nDec(l.ivaStr) : calc.impuestoCausado)
                        : (ivaFacturaStr.trim() && nDec(ivaFacturaStr) > 0 ? nDec(ivaFacturaStr) : (nDec(l.ivaStr) > 0 ? nDec(l.ivaStr) : 0)),
                    sinDerechoCreditoIva: l.tipo === 'iva' ? (exentoNum ?? 0) : null,
                    fechaEntrega,
                    motivo: l.tipo === 'iva' && !esManual
                        ? (supuestosIva ? supuestoAplicado(l.motivos, supuestosIva)?.texto ?? null : motivoCienTexto(l.motivos))
                        : null,
                    moneda,
                    tasa: moneda === 'Bs' ? null : tasa,
                    baseBs: enBolivares(esManual ? nDec(l.baseStr) : calc.baseImponible, moneda, tasa) || null,
                    montoBs: enBolivares(monto, moneda, tasa) || null,
                    conceptoCodigo: l.tipo === 'islr'
                        ? (l.conceptoId.split(':')[0] || null)
                        : l.tipo === 'municipal'
                            ? (conceptos.find((c) => c.id === l.conceptoId)?.codigo ?? null)
                            : null,
                    conceptoNombre: conceptos.find((c) => c.id === l.conceptoId)?.nombre ?? null,
                    municipio: municipioDeLinea(l.tipo, config),
                    descripcion: l.descripcion.trim() || null,
                    quincena: l.tipo === 'iva' ? quincenaDe(facturaFecha) : null,
                    comprobanteNro: esManual ? (l.numeroStr.trim() || null) : null,
                    fecha: fechaRetencion,
                    regla: !esManual && reglas[l.id] ? columnasDeRegla(reglas[l.id]) : null,
                };
            });
            const etiquetaDoc = tipoDocumento === 'factura' ? `Factura ${facturaNro}` : tipoDocumento === 'nota_credito' ? `Nota de crédito ${facturaNro}` : `Nota de débito ${facturaNro}`;
            let respaldo = archivoFactura;
            if (!respaldo && buzonSeleccionadaId && soporteActivo) {
                const url = await urlFacturaDeOrigen(soporteActivo);
                const respuesta = await fetch(url);
                if (!respuesta.ok)
                    throw new Error('No se pudo leer el archivo de la factura del buzón. Revisa la conexión y vuelve a intentar.');
                const blob = await respuesta.blob();
                const tipo = blob.type === 'application/pdf' || blob.type.startsWith('image/')
                    ? blob.type : (/\.pdf$/i.test(soporteActivo.nombre) ? 'application/pdf' : 'image/jpeg');
                respaldo = new File([blob], soporteActivo.nombre, { type: tipo });
            }
            const tiposEnviados = lineasNuevas.map((l) => l.tipo);
            const res = documento
                ? await retenerDespues(documento, lineasNuevas, { periodo, actorName, valorUt: config.valorUt })
                : await registrarFactura(facturaNueva, lineasNuevas);
            const faltantes = faltantesEnRegistro(tiposEnviados, res.lineas);
            if (faltantes.length > 0) {
                toast(`Atención: se solicitaron ${tiposEnviados.length} impuesto(s), pero faltó confirmar ${faltantes.map(labelImpuesto).join(', ')}. Verifica en el Libro Fiscal antes de reintentar.`, 'error');
            }
            if (respaldo && res.lineas?.length) {
                let falloAdjunto = false;
                for (const l of res.lineas) {
                    try {
                        await adjuntarComprobante(l.id, respaldo, 'Factura');
                    }
                    catch {
                        falloAdjunto = true;
                    }
                }
                if (falloAdjunto)
                    toast('La retención se guardó, pero no se pudo adjuntar la factura a todos los impuestos. El original sigue en el buzón; adjúntalo desde Control de Retenciones.', 'error');
            }
            const detalleNotify = res.lineas
                .map((l) => `${rotuloImpuesto(l.tipo)}${l.numeroComprobante ? ` N° ${l.numeroComprobante}` : ''}`)
                .join(' · ');
            notify(`${etiquetaDoc} · ${detalleNotify || `${res.lineas.length} línea(s) retenida(s)`} · ${money(totalRetenido, moneda)}`, faltantes.length > 0 ? 'error' : 'success', { link: '#/app/retenciones' });
            if (finalDocKind === 'oc' && finalDocId) {
                void supabase.from('ordenes').update({
                    retencion_finalizada: true,
                    retencion_finalizada_por: actorName || actor,
                    retencion_finalizada_en: new Date().toISOString(),
                }).eq('id', finalDocId);
            }
            if (modoOrigen === 'buzon' && buzonSeleccionadaId) {
                void actualizarEstatusFacturaBuzon(buzonSeleccionadaId, 'retenida').catch(() => { });
            }
            if (modalidadLiquidacion === 'espera_reintegro') {
                const empresaTargetId = empresaId || empresaFicha?.id || null;
                await registrarReintegroPendiente({
                    documentoId: res.factura.id,
                    empresaId: empresaTargetId,
                    ordenId: finalDocKind === 'oc' ? finalDocId : null,
                    codigoOc: finalDocKind === 'oc' && ordenSeleccionadaObj?.oc_codigo ? ordenSeleccionadaObj.oc_codigo : null,
                    numeroComprobante: res.lineas.map((l) => l.numeroComprobante).filter(Boolean).join(', ') || null,
                    proveedor: contraparte || 'Proveedor',
                    proveedorRif: rif || null,
                    facturas: facturaNro ? [facturaNro] : [],
                    fechaEmision: facturaFecha || hoyIso(),
                    moneda: moneda,
                    montoBs: totalRetenidoBs,
                    montoUsd: moneda === 'USD' ? totalRetenido : (tasa > 0 ? totalRetenidoBs / tasa : null),
                    tipoRetencion: res.lineas.map((l) => l.tipo.toUpperCase()).join(', ') || 'Retención',
                    nota: `Retención registrada con pago al 100% · Espera reintegro de ${contraparte || 'proveedor'}`,
                }).catch((e) => toast(`La retención ya se emitió. No se confirmó su reintegro; no vuelvas a emitir la retención: ${e instanceof Error ? e.message : 'revisa la conexión.'}`, 'error'));
            }
            setEsperadosResultado(tiposEnviados);
            setResultado(res);
            setSaving(false);
            const prim = res.lineas[0];
            if (prim?.docKind === 'oc' && prim.docId) {
                void montoPagadoDeOrden(prim.docId).then((p) => setPagoResultado(p)).catch(() => { });
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo registrar la factura.');
            setSaving(false);
        }
    }
    if (resultado) {
        const cerrar = () => onHecho(resultado);
        const faltantes = faltantesEnRegistro(esperadosResultado, resultado.lineas);
        const { imprimibles } = resumenLineasRegistradas(resultado.lineas);
        const datos = datosMensajeDeRetenciones(resultado.lineas, {
            empresaAgente: configEfectiva.razonSocial ?? '',
            aplicables: [...new Set([...resultado.lineas.map((l) => l.tipo), ...(documento ? pendientesComoTipos(documento) : [])])],
            pagada: !!pagoResultado,
            montoPagado: pagoResultado?.monto ?? null,
            monedaPago: pagoResultado?.moneda ?? null,
            esperaReintegro: modalidadLiquidacion === 'espera_reintegro' || !!pagoResultado,
            montoAReintegrar: totalRetenidoBs,
            montoAReintegrarUsd: moneda === 'USD' ? totalRetenido : (tasa > 0 ? totalRetenidoBs / tasa : null),
        });
        const verComprobanteIndividual = async (r) => {
            setCargandoPdfId(r.id);
            await conEsperaOperacion('Generando comprobante PDF… Espera un momento.', async () => {
                try {
                    const { verComprobanteRetencionPdf } = await import('./comprobanteRetencionPdf.js');
                    const formato = await formatoParaImprimir(tipoAGt(r.tipo), diaVE(r.fecha || r.facturaFecha || r.createdAt) || null, hoyIso());
                    await verComprobanteRetencionPdf(r, configEfectiva, formato, {
                        incluirLogo: configEfectiva.incluirLogo !== false,
                        incluirFirma: configEfectiva.incluirFirma !== false,
                        incluirSello: configEfectiva.incluirSello !== false,
                    });
                }
                catch (e) {
                    toast(e instanceof Error ? e.message : 'No se pudo generar el comprobante PDF.', 'error');
                }
                finally {
                    setCargandoPdfId(null);
                }
            });
        };
        const verComprobantesTodos = async () => {
            if (imprimibles.length === 1) {
                await verComprobanteIndividual(imprimibles[0]);
                return;
            }
            if (!imprimibles.length)
                return;
            setCargandoPdfId('__todos__');
            await conEsperaOperacion('Armando todos los comprobantes PDF… Espera un momento.', async () => {
                try {
                    const { verTodosComprobantesFacturaPdf } = await import('./comprobanteRetencionPdf.js');
                    await verTodosComprobantesFacturaPdf(resultado.factura.facturaNro || facturaNro || 'S/N', imprimibles, configEfectiva, {
                        incluirLogo: configEfectiva.incluirLogo !== false,
                        incluirFirma: configEfectiva.incluirFirma !== false,
                        incluirSello: configEfectiva.incluirSello !== false,
                    });
                }
                catch (e) {
                    toast(e instanceof Error ? e.message : 'No se pudieron generar los comprobantes PDF.', 'error');
                }
                finally {
                    setCargandoPdfId(null);
                }
            });
        };
        const nroFacRes = resultado.factura.facturaNro || facturaNro || '—';
        const monedaRes = resultado.factura.moneda || moneda;
        const totalRes = resultado.lineas.reduce((acc, r) => acc + (r.montoRetenido || 0), 0);
        return (_jsxs(Modal, { title: faltantes.length > 0 ? '⚠️ Registro parcial de retenciones' : (resultado.lineas.length > 1 ? '✅ Retenciones y comprobantes generados' : '✅ Retención y comprobante generados'), size: "lg", onClose: cerrar, footer: (_jsxs(_Fragment, { children: [imprimibles.length > 0 && (_jsx("button", { type: "button", className: "btn btn-primary", disabled: cargandoPdfId !== null, onClick: () => void verComprobantesTodos(), children: cargandoPdfId === '__todos__'
                            ? 'Preparando PDF…'
                            : (imprimibles.length > 1
                                ? `🖨️ Ver / Descargar todos (${imprimibles.length} comprobantes PDF)`
                                : '📄 Ver / Descargar comprobante PDF') })), _jsx("button", { type: "button", className: "btn btn-ghost", onClick: cerrar, children: "Cerrar" })] })), children: [faltantes.length > 0 && (_jsxs("div", { className: "card", style: { marginBottom: '.75rem', borderColor: 'var(--danger)', background: 'rgba(239, 68, 68, 0.08)' }, children: [_jsxs("strong", { style: { color: 'var(--danger)' }, children: ["Atenci\u00F3n: falt\u00F3 registrar ", faltantes.map(labelImpuesto).join(', '), "."] }), _jsxs("div", { className: "muted", style: { fontSize: '.82rem', marginTop: '.2rem' }, children: ["Se enviaron ", esperadosResultado.length, " impuestos y se confirmaron ", resultado.lineas.length, ". Verifica la factura en el Libro Fiscal antes de emitir otra retenci\u00F3n."] })] })), _jsx("div", { className: "card", style: { marginBottom: '.75rem', borderColor: 'var(--primary)' }, children: _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { children: [_jsxs("strong", { children: [resultado.lineas.length, " retenci\u00F3n(es) registrada(s)"] }), " de ", datos.proveedorNombre, datos.ocNumero ? ` · ${datos.ocNumero}` : '', " \u00B7 Factura ", _jsx("span", { className: "mono", children: nroFacRes }), "."] }), _jsxs("strong", { className: "mono", style: { color: 'var(--primary)' }, children: ["Total retenido: ", money(totalRes, monedaRes)] })] }) }), _jsxs("div", { className: "card", style: { marginBottom: '.75rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.45rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("strong", { style: { fontSize: '.88rem' }, children: ["\uD83D\uDCC4 Comprobantes generados (", resultado.lineas.length, ")"] }), _jsx("small", { className: "muted", children: "Abre o descarga cada comprobante directamente desde aqu\u00ED." })] }), _jsx("div", { style: { display: 'grid', gap: '.45rem' }, children: resultado.lineas.map((r) => (_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '.5rem',
                                    padding: '.5rem .65rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    background: 'var(--bg-2)',
                                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("span", { className: "badge info", children: rotuloImpuesto(r.tipo) }), r.numeroComprobante ? (_jsxs("span", { className: "mono", style: { fontWeight: 700, fontSize: '.86rem' }, children: ["N\u00B0 ", r.numeroComprobante] })) : (_jsx("span", { className: "muted", style: { fontSize: '.8rem' }, children: r.tipo === 'igtf' ? 'Percepción sobre pago (sin comprobante propio)' : 'Sin comprobante asignado' })), _jsxs("span", { className: "muted", style: { fontSize: '.8rem' }, children: ["\u00B7 Base ", money(r.baseImponible, r.moneda), " \u00B7 ", r.porcentaje, "% \u2192", ' ', _jsx("strong", { className: "mono", style: { color: 'var(--text)' }, children: money(r.montoRetenido, r.moneda) })] })] }), r.numeroComprobante && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", disabled: cargandoPdfId !== null, onClick: () => void verComprobanteIndividual(r), children: cargandoPdfId === r.id ? 'Preparando…' : '📄 Ver / Descargar PDF' }))] }, r.id))) })] }), _jsx("p", { className: "muted", style: { marginBottom: '.5rem' }, children: "Comparte el resumen por WhatsApp:" }), _jsx(CompartirWhatsapp, { texto: mensajeRetencion(datos) })] }));
    }
    return (_jsxs(Modal, { title: documento ? '🧾 Retener sobre una factura registrada' : '🧾 Registrar retención por factura', size: "xl", className: "modal-retencion-centrado", style: {
            width: 'min(1100px, calc(100vw - 2rem))',
            maxWidth: 'min(1100px, calc(100vw - 2rem))',
            height: 'auto',
            maxHeight: '94vh',
            borderRadius: '14px',
            border: '1px solid var(--border)',
            margin: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        }, onClose: pedirCierre, footer: (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: pedirCierre, disabled: saving, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", onClick: () => void emitir(), disabled: saving || !lineas.length, children: saving ? 'Guardando…' : `${documento ? 'Retener' : 'Registrar'}${lineas.length > 1 ? ` (${lineas.length} impuestos)` : ''} · ${money(totalRetenido, moneda)}` })] })), children: [dialogo, error && _jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', marginBottom: '.75rem' }, children: [_jsx("strong", { children: "Error:" }), " ", error] }), empresaFicha ? (_jsxs("div", { style: {
                    margin: '0 0 .75rem 0',
                    padding: '.55rem .85rem',
                    background: 'rgba(59, 130, 246, 0.08)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '.5rem',
                    flexWrap: 'wrap',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { style: { fontSize: '1.15rem' }, children: "\uD83C\uDFE2" }), _jsxs("span", { style: { fontSize: '.84rem', color: 'var(--text-normal)' }, children: ["Empresa agente de retenci\u00F3n: ", _jsx("strong", { children: empresaFicha.nombre }), " ", _jsx("code", { style: { fontSize: '.78rem', padding: '1px 5px' }, children: empresaFicha.rif })] })] }), _jsx("span", { style: { fontSize: '.75rem', color: 'var(--primary)', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }, children: "\uD83D\uDCF1 Recepci\u00F3n v\u00EDa Buz\u00F3n M\u00F3vil (ajeno al flujo de compras)" })] })) : (_jsxs("div", { style: {
                    margin: '0 0 .75rem 0',
                    padding: '.5rem .85rem',
                    background: 'rgba(245, 158, 11, 0.06)',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '.5rem',
                    flexWrap: 'wrap',
                    fontSize: '.83rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { style: { fontSize: '1.05rem' }, children: "\uD83C\uDFE2" }), _jsxs("span", { children: ["Empresa agente de retenci\u00F3n: ", _jsx("strong", { children: config.razonSocial || 'SD-BIZ 1127, C.A.' }), " ", _jsx("code", { style: { fontSize: '.78rem', padding: '1px 5px' }, children: config.rif || 'S/RIF' })] })] }), _jsx("span", { style: { fontSize: '.75rem', color: 'var(--text-muted)' }, children: "\uD83D\uDED2 Ciclo Compras / OCs + \uD83D\uDCF1 Buz\u00F3n M\u00F3vil" })] })), direccion === 'practicada' && !documento && (_jsxs("div", { className: "card", style: { marginBottom: '.75rem', background: 'rgba(255, 255, 255, 0.02)', borderColor: 'var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.4rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.95rem' }, children: "\uD83D\uDCC2" }), _jsx("label", { style: { margin: 0, fontWeight: 700, fontSize: '.86rem', color: 'var(--text-normal)' }, children: "1. \u00BFDe d\u00F3nde proviene esta factura?" })] }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap' }, children: [!empresaFicha && (_jsxs("button", { type: "button", className: `btn btn-sm ${modoOrigen === 'oc' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { marcarSucio(); setModoOrigen('oc'); }, children: ["\uD83D\uDCC4 Compras, Servicios y OC ", comprasYServicios.length > 0 && `(${comprasYServicios.length})`] })), _jsxs("button", { type: "button", className: `btn btn-sm ${modoOrigen === 'buzon' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { marcarSucio(); setModoOrigen('buzon'); }, children: ["\uD83D\uDCF1 Buz\u00F3n M\u00F3vil ", buzonPendientes.length > 0 && `(${buzonPendientes.length})`] }), _jsx("button", { type: "button", className: `btn btn-sm ${modoOrigen === 'manual' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => { marcarSucio(); setModoOrigen('manual'); setOrigenSeleccionadoId(''); setBuzonSeleccionadaId(''); }, children: "\uD83C\uDFF7\uFE0F Compra / Servicio sin doc. (Manual)" })] })] }), modoOrigen === 'oc' && (_jsxs("div", { style: { marginTop: '.35rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.25rem' }, children: [_jsxs("label", { style: { fontSize: '.82rem', fontWeight: 600, margin: 0 }, children: ["\uD83D\uDD0D Buscar y seleccionar OC, Compra o Servicio pendiente (", origenesFiltrados.length, "):"] }), origenSeleccionadoId && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.72rem', padding: '1px 6px', color: 'var(--text-muted)' }, onClick: () => { marcarSucio(); setOrigenSeleccionadoId(''); setAdjuntoExistente(null); }, children: "\u2715 Limpiar selecci\u00F3n" }))] }), _jsx(SearchSelect, { value: origenSeleccionado?.id ?? '', onChange: elegirOrigenCompras, options: opcionesOrdenes, placeholder: "Escribe c\u00F3digo (OC, CD, SD), servicio, proveedor o monto para buscar\u2026" }), origenSeleccionado ? (_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginTop: '.45rem',
                                    padding: '.4rem .65rem',
                                    borderRadius: '6px',
                                    background: 'rgba(34, 197, 94, 0.08)',
                                    border: '1px solid rgba(34, 197, 94, 0.3)',
                                    flexWrap: 'wrap',
                                    gap: '.4rem',
                                }, children: [_jsxs("small", { style: { color: 'var(--success, #22c55e)', fontWeight: 600, fontSize: '.82rem' }, children: ["\u2713 Vinculada a ", origenSeleccionado.etiquetaTipo, " \u00B7 ", origenSeleccionado.codigo, " \u00B7 ", contraparte, " \u00B7 ", money(totalFacturaNum, moneda)] }), _jsx("small", { className: "muted", style: { fontSize: '.75rem' }, children: origenSeleccionado.docKind === 'oc'
                                            ? 'Al registrar, la OC se marcará como «Retenida» automáticamente.'
                                            : 'Al registrar, la factura quedará enlazada al documento de Compras.' })] })) : (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.25rem' }, children: "\uD83D\uDCA1 Incluye \u00D3rdenes de Compra, Compras directas y Servicios directos con factura pendiente (sincronizado con \u00ABPor hacer\u00BB)." }))] })), modoOrigen === 'buzon' && (_jsxs("div", { style: { marginTop: '.35rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.25rem' }, children: [_jsxs("label", { style: { fontSize: '.82rem', fontWeight: 600, margin: 0 }, children: ["\uD83D\uDD0D Buscar y seleccionar factura del Buz\u00F3n M\u00F3vil (", buzonPendientes.length, "):"] }), buzonSeleccionadaId && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.72rem', padding: '1px 6px', color: 'var(--text-muted)' }, onClick: () => { marcarSucio(); setBuzonSeleccionadaId(''); }, children: "\u2715 Limpiar selecci\u00F3n" }))] }), _jsx(SearchSelect, { value: buzonSeleccionadaId, onChange: elegirFacturaBuzon, options: opcionesBuzon, placeholder: "Escribe N\u00B0 de factura, proveedor o monto del buz\u00F3n\u2026" }), buzonSeleccionadaId ? (_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginTop: '.45rem',
                                    padding: '.4rem .65rem',
                                    borderRadius: '6px',
                                    background: 'rgba(34, 197, 94, 0.08)',
                                    border: '1px solid rgba(34, 197, 94, 0.3)',
                                    flexWrap: 'wrap',
                                    gap: '.4rem',
                                }, children: [_jsxs("small", { style: { color: 'var(--success, #22c55e)', fontWeight: 600, fontSize: '.82rem' }, children: ["\u2713 Soporte y datos importados del Buz\u00F3n M\u00F3vil (", contraparte || 'Proveedor', " \u00B7 ", money(totalFacturaNum, moneda), ")."] }), _jsx("small", { className: "muted", style: { fontSize: '.75rem' }, children: "Al emitir, la factura quedar\u00E1 marcada como \u00ABRetenida\u00BB." })] })) : (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.25rem' }, children: "\uD83D\uDCA1 Escribe el n\u00FAmero de la factura o el nombre del proveedor para encontrar r\u00E1pidamente las facturas enviadas desde la app m\u00F3vil." }))] })), modoOrigen === 'manual' && (_jsx("small", { className: "hint muted", style: { display: 'block', marginTop: '.25rem' }, children: "Gasto directo o compra sin orden previa en el sistema. Quedar\u00E1 en el libro registrada como \u00ABFuera del sistema\u00BB." }))] })), soporteActivo ? (_jsxs("div", { className: "card", style: {
                    marginBottom: '.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '.6rem',
                    borderColor: 'rgba(34, 197, 94, 0.4)',
                    background: 'rgba(34, 197, 94, 0.05)',
                    padding: '.8rem 1rem',
                    borderRadius: '10px',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.6rem' }, children: [_jsx("span", { style: { fontSize: '1.4rem' }, children: "\uD83D\uDCC4" }), _jsxs("div", { children: [_jsxs("div", { style: { fontWeight: 700, fontSize: '.88rem', color: 'var(--text-normal)' }, children: ["Factura respaldada en el sistema: ", _jsx("span", { style: { color: 'var(--primary)' }, children: soporteActivo.nombre })] }), _jsx("small", { className: "muted", style: { fontSize: '.75rem' }, children: "Enlazada autom\u00E1ticamente al expediente fiscal de la compra." })] })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontWeight: 600, color: 'var(--primary)' }, onClick: () => { urlFacturaDeOrigen(soporteActivo).then((u) => previewArchivo(u, soporteActivo.nombre)).catch((e) => setError(e instanceof Error ? e.message : 'No se pudo abrir el archivo.')); }, children: "\uD83D\uDC41 Ver factura" })] })) : archivoFactura ? (_jsxs("div", { className: "card", style: {
                    marginBottom: '.75rem',
                    border: '1.5px solid rgba(34, 197, 94, 0.4)',
                    borderRadius: '10px',
                    padding: '.8rem 1rem',
                    background: 'rgba(34, 197, 94, 0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '.6rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.65rem' }, children: [_jsx("span", { style: { fontSize: '1.5rem' }, children: "\uD83D\uDCC4" }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.88rem', color: 'var(--text-normal)' }, children: archivoFactura.name }), _jsxs("small", { style: { color: 'var(--success, #22c55e)', fontSize: '.76rem', fontWeight: 600 }, children: ["\u2713 Archivo listo (", (archivoFactura.size / 1024).toFixed(1), " KB) \u00B7 Respaldo digital adjunto"] })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: verArchivoLocal, title: "Abrir visor para cotejar datos de la factura", style: { color: 'var(--primary)', fontWeight: 600 }, children: "\uD83D\uDC41 Ver factura cargada" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => onElegirArchivo(null), title: "Quitar archivo seleccionado", style: { color: 'var(--text-muted)' }, children: "\u2715 Quitar" })] })] })) : (_jsxs("div", { className: "card", onClick: () => fileInputRef.current?.click(), style: {
                    marginBottom: '.75rem',
                    border: '1.5px dashed rgba(245, 158, 11, 0.45)',
                    borderRadius: '10px',
                    padding: '1rem 1.2rem',
                    background: 'rgba(245, 158, 11, 0.03)',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all .2s ease',
                }, children: [_jsx("input", { ref: fileInputRef, type: "file", accept: "application/pdf,image/*", style: { display: 'none' }, onChange: (e) => onElegirArchivo(e.target.files?.[0] ?? null) }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '.25rem' }, children: [_jsx("span", { style: { fontSize: '1.5rem' }, children: "\uD83D\uDCCE" }), _jsxs("div", { style: { fontWeight: 700, fontSize: '.88rem', color: 'var(--text-normal)' }, children: ["Factura de respaldo (PDF o imagen) ", _jsx("span", { style: { color: 'var(--danger, #ef4444)', fontSize: '.76rem', padding: '1px 6px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.1)', marginLeft: '.4rem' }, children: "* Obligatorio SENIAT" })] }), _jsx("small", { style: { color: 'var(--text-muted)', fontSize: '.76rem' }, children: "Haz clic para seleccionar el archivo o arr\u00E1stralo aqu\u00ED para adjuntarlo al expediente de retenci\u00F3n." })] })] })), documento && (_jsx("div", { className: "card", style: { borderColor: 'var(--primary)', marginBottom: '.75rem' }, children: _jsxs("small", { children: ["Retienes sobre la factura N\u00B0 ", _jsx("strong", { className: "mono", children: documento.facturaNro ?? '—' }), " ya registrada", documento.razonSocial ? ` de ${documento.razonSocial}` : '', ". Por retener: ", _jsx("strong", { children: documento.pendientes.map(rotuloImpuesto).join(', ') || 'nada' }), Object.keys(documento.retenido).length > 0 && _jsxs(_Fragment, { children: [" \u00B7 ya retenido: ", Object.keys(documento.retenido).map(rotuloImpuesto).join(', ')] }), ". Sus datos no se cambian aqu\u00ED."] }) })), sinDocumento && !documento && !avisoSinDocDescartado && modoOrigen === 'manual' && (_jsxs("div", { style: {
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
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', color: 'var(--text-normal)' }, children: [_jsx("span", { style: { fontSize: '1.05rem' }, children: "\uD83D\uDCC4" }), _jsxs("span", { children: [_jsx("strong", { children: "Factura directa / sin OC:" }), " Ingresa los datos de la factura fiscal y adjunta el soporte digital. Quedar\u00E1 registrada para el control y emisi\u00F3n de comprobantes."] })] }), _jsx("button", { type: "button", onClick: descartarAvisoSinDoc, style: {
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-muted, #888)',
                            fontSize: '1rem',
                            cursor: 'pointer',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            lineHeight: 1,
                        }, title: "Ocultar aviso", "aria-label": "Cerrar aviso", children: "\u2715" })] })), OFRECER_DIRECCION && (_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "\u00BFQui\u00E9n retuvo?" }), _jsx("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: DIRECCIONES.map((d) => {
                            const ningunImpuesto = !!fichasImpuesto
                                && !soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos ?? null).some((t) => admiteDireccion(fichasImpuesto.get(t.key), d.key));
                            return (_jsxs("label", { className: "card", title: ningunImpuesto ? `Ningún impuesto activo admite «${d.label.toLowerCase()}».` : undefined, style: {
                                    margin: 0, padding: '.45rem .8rem', cursor: ningunImpuesto ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '.4rem',
                                    borderColor: direccion === d.key ? 'var(--primary)' : 'var(--border)', opacity: ningunImpuesto ? 0.5 : 1,
                                }, children: [_jsx("input", { type: "radio", checked: direccion === d.key, disabled: ningunImpuesto, onChange: () => { marcarSucio(); setDireccion(d.key); } }), _jsx("span", { style: { fontWeight: 600 }, children: d.label })] }, d.key));
                        }) })] })), _jsxs("div", { className: "card", style: { marginBottom: '.75rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.5rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.95rem' }, children: "\uD83C\uDFE2" }), _jsx("label", { style: { margin: 0, fontWeight: 700, fontSize: '.86rem', color: 'var(--text-normal)' }, children: direccion === 'recibida' ? 'Cliente que nos retuvo' : 'Proveedor a retener' })] }), direccion === 'practicada' && proveedorId && (_jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: verificandoHistorialProv ? (_jsx("small", { style: { color: 'var(--text-muted)', fontSize: '.74rem' }, children: "\u23F3 Verificando historial fiscal..." })) : tieneRetencionesPrevias === true ? (_jsxs("span", { style: {
                                        fontSize: '.72rem',
                                        padding: '2px 8px',
                                        borderRadius: '6px',
                                        background: 'rgba(239, 68, 68, 0.1)',
                                        color: 'var(--danger, #ef4444)',
                                        border: '1px solid rgba(239, 68, 68, 0.25)',
                                        fontWeight: 600,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '.3rem',
                                    }, children: ["\uD83D\uDD12 Con retenciones previas (", cantRetencionesPrevias, ") \u00B7 Datos protegidos (SENIAT)"] })) : tieneRetencionesPrevias === false ? (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: {
                                                fontSize: '.72rem',
                                                padding: '2px 8px',
                                                borderRadius: '6px',
                                                background: 'rgba(34, 197, 94, 0.1)',
                                                color: 'var(--success, #22c55e)',
                                                border: '1px solid rgba(34, 197, 94, 0.25)',
                                                fontWeight: 600,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '.3rem',
                                            }, children: "\uD83D\uDFE2 Sin retenciones previas \u00B7 Editable" }), !editandoProveedor && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.72rem', padding: '1px 7px', color: 'var(--primary)', borderColor: 'var(--primary)' }, onClick: iniciarEdicionProveedor, title: "Editar Raz\u00F3n Social o RIF del proveedor en el cat\u00E1logo", children: "\u270F\uFE0F Editar proveedor" })), !documento && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.72rem', padding: '1px 7px', color: 'var(--text-muted)' }, onClick: () => { setProveedorId(''); setContraparte(''); setRif(''); setEditandoProveedor(false); }, title: "Cambiar a otro proveedor", children: "\uD83D\uDD04 Cambiar" }))] })) : null }))] }), editandoProveedor && (_jsxs("div", { style: {
                            marginBottom: '.65rem',
                            padding: '.65rem .85rem',
                            borderRadius: '8px',
                            background: 'rgba(245, 158, 11, 0.08)',
                            border: '1px solid rgba(245, 158, 11, 0.3)',
                        }, children: [_jsxs("div", { style: { fontWeight: 700, fontSize: '.82rem', color: 'var(--text-normal)', marginBottom: '.4rem', display: 'flex', alignItems: 'center', gap: '.35rem' }, children: [_jsx("span", { children: "\u270F\uFE0F" }), " Corregir Raz\u00F3n Social y RIF del proveedor", _jsx("small", { className: "muted", style: { fontWeight: 400, marginLeft: '.3rem' }, children: "(Este proveedor no tiene comprobantes hist\u00F3ricos emitidos)" })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 200px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.76rem' }, children: "Raz\u00F3n social corregida" }), _jsx("input", { className: "input", style: { fontSize: '.85rem', padding: '.4rem .6rem' }, value: nombreProvEditado, onChange: (e) => setNombreProvEditado(e.target.value), placeholder: "Nombre o raz\u00F3n social fiscal" })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px', margin: 0 }, children: [_jsx("label", { style: { fontSize: '.76rem' }, children: "RIF corregido" }), _jsx("input", { className: "input mono", style: { fontSize: '.85rem', padding: '.4rem .6rem' }, value: rifProvEditado, onChange: (e) => setRifProvEditado(e.target.value), placeholder: "J-12345678-9", maxLength: 15 })] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: guardarEdicionProveedor, disabled: guardandoProveedor, style: { fontSize: '.78rem', padding: '.4rem .8rem' }, children: guardandoProveedor ? 'Guardando…' : '💾 Guardar' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setEditandoProveedor(false), style: { fontSize: '.78rem', padding: '.4rem .6rem' }, children: "Cancelar" })] })] })] })), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 240px' }, children: [_jsx("label", { children: direccion === 'recibida' ? 'Quién nos retuvo' : 'A quién le retenemos' }), direccion === 'practicada' ? (_jsx(SearchSelect, { value: proveedorId, onChange: elegirProveedor, options: opcionesProveedor, placeholder: "Buscar proveedor por nombre o RIF\u2026", disabled: Boolean(documento || (s.contraparteId && tieneRetencionesPrevias === true)) })) : (_jsx("input", { className: "input", value: contraparte, onChange: (e) => { marcarSucio(); setContraparte(e.target.value); }, placeholder: "Raz\u00F3n social" }))] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsx("label", { children: "RIF" }), _jsx("input", { className: "input mono", value: rif, onChange: (e) => { marcarSucio(); setRif(e.target.value); }, placeholder: "J-XXXXXXXX-X", readOnly: direccion === 'practicada' && Boolean(proveedorId) && tieneRetencionesPrevias !== false }), textoRif && (_jsxs("small", { className: "hint", style: { color: 'var(--danger)' }, children: [textoRif.hint, direccion === 'practicada' && proveedorId && verProveedores && _jsxs(_Fragment, { children: [" ", _jsx("a", { href: `#${rutaFichaProveedor(proveedorId)}`, children: "Abrir la ficha" })] })] }))] }), _jsxs("div", { className: "form-row", style: { flex: '0 1 auto' }, children: [_jsx("label", { style: { fontSize: '.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }, children: "Moneda *" }), _jsxs("div", { style: { display: 'inline-flex', gap: '6px', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${moneda === 'USD' ? 'btn-primary' : 'btn-ghost'}`, style: {
                                                    padding: '5px 12px',
                                                    borderRadius: '8px',
                                                    fontWeight: 700,
                                                    fontSize: '.86rem',
                                                    border: moneda === 'USD' ? '2px solid var(--primary, #f59e0b)' : '1px solid var(--border)',
                                                    background: moneda === 'USD' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                                                    color: moneda === 'USD' ? 'var(--primary, #f59e0b)' : 'var(--text-normal)',
                                                    cursor: documento ? 'not-allowed' : 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                }, disabled: !!documento, onClick: () => { marcarSucio(); setMoneda('USD'); }, children: "\uD83D\uDCB5 D\u00F3lares ($)" }), _jsx("button", { type: "button", className: `btn btn-sm ${moneda === 'Bs' ? 'btn-primary' : 'btn-ghost'}`, style: {
                                                    padding: '5px 12px',
                                                    borderRadius: '8px',
                                                    fontWeight: 700,
                                                    fontSize: '.86rem',
                                                    border: moneda === 'Bs' ? '2px solid var(--primary, #f59e0b)' : '1px solid var(--border)',
                                                    background: moneda === 'Bs' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                                                    color: moneda === 'Bs' ? 'var(--primary, #f59e0b)' : 'var(--text-normal)',
                                                    cursor: documento ? 'not-allowed' : 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                }, disabled: !!documento, onClick: () => { marcarSucio(); setMoneda('Bs'); }, children: "\uD83C\uDDFB\uD83C\uDDEA Bol\u00EDvares (Bs)" })] })] }), moneda !== 'Bs' && (_jsxs("div", { className: "form-row", style: { flex: '0 1 140px' }, children: [_jsx("label", { children: "Tasa (Bs por $)" }), _jsx("input", { className: "input mono", value: tasaStr, onChange: (e) => { marcarSucio(); setTasaStr(limpiarEntradaMonto(e.target.value)); }, inputMode: "decimal" }), _jsx(SeLeyo, { texto: tasaStr, decimales: 4 })] })), tasaBcv && _jsx("small", { className: "hint muted", style: { alignSelf: 'center', flex: '1 1 100%' }, children: tasaBcv.nota })] })] }), _jsxs("div", { className: "card", style: { marginBottom: '.75rem', background: 'rgba(255, 255, 255, 0.02)' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', marginBottom: '.65rem' }, children: [_jsx("span", { style: { fontSize: '.95rem' }, children: "\uD83E\uDDFE" }), _jsx("label", { style: { margin: 0, fontWeight: 700, fontSize: '.86rem', color: 'var(--text-normal)' }, children: "4. Datos Fiscales del Documento" })] }), _jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: '.6rem' }, children: [_jsxs("div", { className: "form-row", style: { flex: '1 1 135px' }, children: [_jsx("label", { style: { whiteSpace: 'nowrap' }, children: "Tipo de documento" }), _jsxs("select", { className: "select", value: tipoDocumento, disabled: !!documento, onChange: (e) => { marcarSucio(); setTipoDocumento(e.target.value); }, children: [_jsx("option", { value: "factura", children: "Factura" }), _jsx("option", { value: "nota_credito", children: "Nota de cr\u00E9dito" }), _jsx("option", { value: "nota_debito", children: "Nota de d\u00E9bito" })] })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 135px' }, children: [_jsx("label", { style: { whiteSpace: 'nowrap' }, children: tipoDocumento === 'factura' ? 'N° de factura' : tipoDocumento === 'nota_credito' ? 'N° Nota de crédito' : 'N° Nota de débito' }), conR10 && direccion === 'practicada' && tipoDocumento === 'factura' ? (_jsx(BuscadorFactura, { valor: facturaNro, onTexto: (t) => { marcarSucio(); setFacturaNro(t); }, proveedorId: proveedorId || null, empresaId: empresaId, onElegir: aplicarDocumento, elegida: documento, onSoltar: s.documento ? undefined : soltarDocumento })) : (_jsx("input", { className: "input mono", value: facturaNro, onChange: (e) => { marcarSucio(); setFacturaNro(e.target.value.replace(/[\r\n]/g, '')); }, placeholder: "N\u00FAmero fiscal", maxLength: 30 }))] }), tipoDocumento !== 'factura' && (_jsxs("div", { className: "form-row", style: { flex: '1 1 150px' }, children: [_jsxs("label", { style: { whiteSpace: 'nowrap' }, children: ["N\u00B0 Factura afectada ", _jsx("span", { style: { color: 'var(--danger)' }, children: "*" })] }), _jsx("input", { className: "input mono", value: facturaAfectadaNro, readOnly: !!documento, onChange: (e) => { marcarSucio(); setFacturaAfectadaNro(e.target.value.replace(/[\r\n]/g, '')); }, placeholder: "Factura que modifica", maxLength: 30 }), _jsx("small", { className: "hint muted", children: "Requerido por PA 071, Art. 15." })] })), _jsxs("div", { className: "form-row", style: { flex: '1 1 120px' }, children: [_jsx("label", { style: { whiteSpace: 'nowrap' }, children: "N\u00B0 de control" }), _jsx("input", { className: "input mono", value: facturaControl, readOnly: !!documento, onChange: (e) => { marcarSucio(); setFacturaControl(e.target.value.replace(/[\r\n]/g, '')); }, maxLength: 30 })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsxs("label", { style: { whiteSpace: 'nowrap' }, children: ["Fecha ", tipoDocumento === 'factura' ? 'de la factura' : 'del documento'] }), _jsx("input", { className: "input", type: "date", value: facturaFecha, max: hoyIso(), readOnly: !!documento, onChange: (e) => { marcarSucio(); setFacturaFecha(e.target.value); } }), avisoFecha
                                        ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: avisoFecha })
                                        : (facturaFecha && facturaFecha > hoyIso())
                                            ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: "No puede ser futura." })
                                            : _jsx("small", { className: "hint muted", children: "Define per\u00EDodo, quincena y tasa." })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 140px' }, children: [_jsx("label", { style: { whiteSpace: 'nowrap' }, children: "Fecha de la retenci\u00F3n" }), _jsx("input", { className: "input", type: "date", value: fechaRetencion, max: hoyIso(), onChange: (e) => { marcarSucio(); setFechaRetencion(e.target.value); } }), faltaEnFechaRetencion(fechaRetencion, facturaFecha, hoyIso())
                                        ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: faltaEnFechaRetencion(fechaRetencion, facturaFecha, hoyIso()) })
                                        : _jsx("small", { className: "hint muted", children: "Emisi\u00F3n del comprobante." })] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 165px' }, children: [_jsx("label", { style: { whiteSpace: 'nowrap' }, children: "Fecha recibido (opc.)" }), _jsx("input", { className: "input", type: "date", value: fechaEntrega, min: fechaRetencion, max: hoyIso(), onChange: (e) => { marcarSucio(); setFechaEntrega(e.target.value); } }), faltaEnFechaEntrega(fechaEntrega, fechaRetencion, hoyIso())
                                        ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: faltaEnFechaEntrega(fechaEntrega, fechaRetencion, hoyIso()) })
                                        : entregaTardia && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: entregaTardia })] })] }), periodoCerrado && (_jsxs("div", { className: "card", style: { borderColor: 'var(--danger)', color: 'var(--danger)', margin: '.3rem 0', padding: '.5rem .8rem', width: '100%' }, children: [_jsxs("strong", { children: ["\uD83D\uDD12 Per\u00EDodo Fiscal Cerrado (", nombrePeriodo(periodoCerrado), ")"] }), _jsxs("p", { style: { margin: '.2rem 0 0', fontSize: '.8rem' }, children: ["Este per\u00EDodo ya fue declarado y enterado ante el SENIAT el ", periodoCerrado.declaradoEn?.slice(0, 10), ". Para registrar operaciones en este lapso, el administrador debe reabrir el per\u00EDodo con justificaci\u00F3n en la pesta\u00F1a de Per\u00EDodos, o registrar la operaci\u00F3n en el per\u00EDodo corriente."] })] })), _jsxs("div", { style: { paddingTop: '.65rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }, children: [_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '.5rem',
                                    marginBottom: '.75rem',
                                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '1rem' }, children: "\uD83D\uDCB0" }), _jsx("strong", { style: { fontSize: '.9rem', color: 'var(--text-normal)' }, children: "Importes de la Factura y Desglose Fiscal" })] }), _jsxs("div", { style: {
                                            display: 'flex',
                                            gap: '.3rem',
                                            background: 'rgba(255, 255, 255, 0.04)',
                                            padding: '3px',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border)',
                                        }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${modoCaptura === 'rapido' ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.78rem', padding: '3px 12px', borderRadius: '6px' }, onClick: () => setModoCaptura('rapido'), children: "\u26A1 Modo R\u00E1pido (Totales directos)" }), _jsx("button", { type: "button", className: `btn btn-sm ${modoCaptura === 'valery' ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.78rem', padding: '3px 12px', borderRadius: '6px' }, onClick: () => {
                                                    setModoCaptura('valery');
                                                    if (renglonesValery.length === 0 && ordenSeleccionadaObj?.items && ordenSeleccionadaObj.items.length > 0) {
                                                        cargarRenglonesDesdeOc();
                                                    }
                                                }, children: "\uD83D\uDEE0\uFE0F Modo Avanzado (Ensamblar Factura)" })] })] }), modoCaptura === 'valery' ? (_jsxs("div", { style: {
                                    background: 'rgba(255, 255, 255, 0.02)',
                                    borderRadius: '8px',
                                    padding: '.75rem',
                                    border: '1px solid var(--border)',
                                    marginBottom: '.6rem',
                                }, children: [_jsxs("div", { style: {
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '.5rem',
                                            marginBottom: '.6rem',
                                        }, children: [_jsxs("small", { className: "muted", style: { fontSize: '.78rem' }, children: ["\uD83D\uDCA1 ", _jsx("strong", { children: "Ensamblador detallado de factura:" }), " Ingresa o importa renglones. Las bases imponibles, montos exentos y el IVA se calculan autom\u00E1ticamente con exactitud al centavo."] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: [ordenSeleccionadaObj?.items && ordenSeleccionadaObj.items.length > 0 && (_jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: cargarRenglonesDesdeOc, style: { fontSize: '.75rem', color: 'var(--primary)', borderColor: 'var(--primary)' }, children: ["\uD83D\uDCE5 Cargar renglones desde OC (", ordenSeleccionadaObj.items.length, ")"] })), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: agregarRenglon, style: { fontSize: '.75rem' }, children: "+ Agregar rengl\u00F3n" })] })] }), _jsx("div", { style: { overflowX: 'auto', marginBottom: '.6rem' }, children: _jsxs("table", { className: "table", style: { width: '100%', fontSize: '.82rem', borderCollapse: 'collapse' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }, children: [_jsx("th", { style: { width: '32px', textAlign: 'center', padding: '6px' }, children: "#" }), _jsx("th", { style: { padding: '6px' }, children: "Descripci\u00F3n / Concepto" }), _jsx("th", { style: { width: '75px', textAlign: 'right', padding: '6px' }, children: "Cant." }), _jsxs("th", { style: { width: '110px', textAlign: 'right', padding: '6px' }, children: ["Precio Unit. (", moneda, ")"] }), _jsx("th", { style: { width: '130px', padding: '6px' }, children: "Al\u00EDcuota IVA" }), _jsx("th", { style: { width: '110px', textAlign: 'right', padding: '6px' }, children: "Total Rengl\u00F3n" }), _jsx("th", { style: { width: '36px', textAlign: 'center', padding: '6px' } })] }) }), _jsxs("tbody", { children: [renglonesValery.map((r, i) => {
                                                            const tot = (Number(r.cantidad) || 0) * (Number(r.precioUnitario) || 0);
                                                            return (_jsxs("tr", { style: { borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }, children: [_jsx("td", { style: { textAlign: 'center', color: 'var(--text-muted)', padding: '4px' }, children: i + 1 }), _jsx("td", { style: { padding: '4px' }, children: _jsx("input", { className: "input", style: { fontSize: '.8rem', padding: '3px 7px' }, value: r.descripcion, onChange: (e) => actualizarRenglon(r.id, { descripcion: e.target.value }), placeholder: "Ej. Tornillos 3/8, Filtro de aceite, Servicio t\u00E9cnico\u2026" }) }), _jsx("td", { style: { padding: '4px' }, children: _jsx("input", { className: "input mono", type: "number", step: "any", min: "0", style: { fontSize: '.8rem', padding: '3px 7px', textAlign: 'right' }, value: r.cantidad, onChange: (e) => actualizarRenglon(r.id, { cantidad: Math.max(0, parseFloat(e.target.value) || 0) }) }) }), _jsx("td", { style: { padding: '4px' }, children: _jsx("input", { className: "input mono", type: "number", step: "any", min: "0", style: { fontSize: '.8rem', padding: '3px 7px', textAlign: 'right' }, value: r.precioUnitario, onChange: (e) => actualizarRenglon(r.id, { precioUnitario: Math.max(0, parseFloat(e.target.value) || 0) }) }) }), _jsx("td", { style: { padding: '4px' }, children: _jsxs("select", { className: "select", style: { fontSize: '.78rem', padding: '3px 5px' }, value: r.alicuota, onChange: (e) => actualizarRenglon(r.id, { alicuota: Number(e.target.value) }), children: [_jsx("option", { value: 16, children: "16% (General)" }), _jsx("option", { value: 8, children: "8% (Reducido)" }), _jsx("option", { value: 0, children: "Exento (0% - No genera IVA)" })] }) }), _jsx("td", { style: { textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', padding: '4px', fontSize: '.82rem' }, children: money(tot, moneda) }), _jsx("td", { style: { textAlign: 'center', padding: '4px' }, children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '2px 5px', color: 'var(--danger, #ef4444)', fontSize: '.85rem' }, onClick: () => eliminarRenglon(r.id), title: "Eliminar rengl\u00F3n", children: "\u2715" }) })] }, r.id));
                                                        }), renglonesValery.length === 0 && (_jsx("tr", { children: _jsxs("td", { colSpan: 7, style: { textAlign: 'center', padding: '1.2rem', color: 'var(--text-muted)' }, children: ["No hay renglones cargados. Haz clic en ", _jsx("strong", { children: "+ Agregar rengl\u00F3n" }), " o pulsa ", _jsx("strong", { children: "\uD83D\uDCE5 Cargar renglones desde OC" }), " para ensamblar la factura autom\u00E1ticamente."] }) }))] })] }) }), _jsxs("div", { style: {
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                                            gap: '.5rem',
                                            padding: '.6rem',
                                            borderRadius: '6px',
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            border: '1px solid var(--border)',
                                        }, children: [_jsxs("div", { children: [_jsx("small", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: "Base Gravada 16%" }), _jsx("strong", { className: "mono", style: { fontSize: '.85rem' }, children: money(calculoValery.base16, moneda) })] }), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: "IVA 16% Calculado" }), _jsx("strong", { className: "mono", style: { fontSize: '.85rem', color: 'var(--primary)' }, children: money(calculoValery.iva16, moneda) })] }), calculoValery.base8 > 0 && (_jsxs("div", { children: [_jsx("small", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: "Base 8% / IVA 8%" }), _jsxs("strong", { className: "mono", style: { fontSize: '.85rem' }, children: [money(calculoValery.base8, moneda), " / ", money(calculoValery.iva8, moneda)] })] })), _jsxs("div", { children: [_jsx("small", { className: "muted", style: { fontSize: '.72rem', display: 'block' }, children: "Subtotal Exento" }), _jsx("strong", { className: "mono", style: { fontSize: '.85rem' }, children: money(calculoValery.exento, moneda) })] }), _jsxs("div", { style: { borderLeft: '1px solid var(--border)', paddingLeft: '.6rem' }, children: [_jsx("small", { style: { fontSize: '.72rem', display: 'block', color: 'var(--success, #22c55e)', fontWeight: 700 }, children: "Total Factura Ensamblada" }), _jsx("strong", { className: "mono", style: { fontSize: '.98rem', color: 'var(--success, #22c55e)' }, children: money(calculoValery.totalFactura, moneda) })] })] }), _jsx("div", { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '.5rem' }, children: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--primary, #f59e0b)', borderColor: 'rgba(245, 158, 11, 0.4)', fontSize: '.78rem' }, onClick: async () => {
                                                if (archivoFacturaUrl) {
                                                    setSoporteOrigenUrl(archivoFacturaUrl);
                                                }
                                                else if (soporteActivo) {
                                                    try {
                                                        const u = await urlFacturaDeOrigen(soporteActivo);
                                                        setSoporteOrigenUrl(u);
                                                    }
                                                    catch {
                                                        setSoporteOrigenUrl(null);
                                                    }
                                                }
                                                else {
                                                    setSoporteOrigenUrl(null);
                                                }
                                                setVerComparativaEnsamblada(true);
                                            }, disabled: renglonesValery.length === 0, title: "Ver y comparar la factura ensamblada lado a lado con el soporte f\u00EDsico original", children: "\uD83D\uDC41\uFE0F Comparar factura ensamblada vs original" }) })] })) : (_jsxs("div", { style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'flex-start' }, children: [_jsxs("div", { className: "form-row", style: { flex: '2 1 180px' }, children: [_jsxs("label", { style: { fontWeight: 700, color: 'var(--text-normal)' }, children: ["Total de la factura ", _jsx("span", { style: { color: 'var(--danger)' }, children: "*" })] }), _jsx("input", { className: "input mono", value: facturaTotal, readOnly: !!documento, onChange: (e) => {
                                                    marcarSucio();
                                                    setConfirmarIvaBajo(false);
                                                    setFacturaTotal(limpiarEntradaMonto(e.target.value));
                                                }, inputMode: "decimal", placeholder: "0,00" }), _jsx(SeLeyo, { texto: facturaTotal }), _jsx("small", { className: "hint muted", children: "Monto total bruto a pagar (con IVA y exento incluidos)." }), totalPareceSubtotal && !documento && (_jsxs("div", { style: { marginTop: '.3rem', padding: '.4rem .55rem', borderRadius: '6px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.35)', fontSize: '.74rem', display: 'grid', gap: '.3rem' }, children: [_jsxs("span", { style: { color: 'var(--warning, #f59e0b)' }, children: ["\uD83D\uDCA1 ", totalPareceSubtotal.mensaje] }), _jsx("div", { children: _jsxs("button", { type: "button", className: "btn btn-sm btn-primary", style: { fontSize: '.72rem', padding: '2px 8px' }, onClick: () => {
                                                                marcarSucio();
                                                                setConfirmarIvaBajo(false);
                                                                setFacturaTotal(numeroATexto(totalPareceSubtotal.totalSugerido));
                                                            }, children: ["Usar Total ", money(totalPareceSubtotal.totalSugerido, moneda)] }) })] }))] }), _jsxs("div", { className: "form-row", style: { flex: '2 1 220px' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap', marginBottom: '.25rem' }, children: [_jsx("label", { style: { fontWeight: 600, margin: 0 }, children: modoIvaRapido === 'porcentaje' ? `% Alícuota IVA (calcula)` : `Monto del IVA en ${moneda} (${aliIvaPct}%)` }), !documento && (_jsxs("div", { style: { display: 'inline-flex', gap: '2px', background: 'rgba(255,255,255,0.05)', padding: '2px', borderRadius: '6px', border: '1px solid var(--border)' }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${modoIvaRapido === 'monto' ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.68rem', padding: '1px 6px' }, onClick: () => setModoIvaRapido('monto'), children: "Monto" }), _jsx("button", { type: "button", className: `btn btn-sm ${modoIvaRapido === 'porcentaje' ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.68rem', padding: '1px 6px' }, onClick: () => {
                                                                    setConfirmarIvaBajo(false);
                                                                    setModoIvaRapido('porcentaje');
                                                                }, children: "% Calcula" })] }))] }), modoIvaRapido === 'porcentaje' && !documento ? (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', gap: '.3rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("input", { className: "input mono", style: { width: '90px' }, value: porcentajeIvaStr, onChange: (e) => {
                                                                    marcarSucio();
                                                                    setConfirmarIvaBajo(false);
                                                                    setPorcentajeIvaStr(limpiarEntradaMonto(e.target.value));
                                                                }, inputMode: "decimal", placeholder: "16", "aria-label": "Porcentaje de IVA" }), _jsx("span", { className: "muted", style: { fontWeight: 700 }, children: "%" }), [16, 8, 0].map((p) => (_jsx("button", { type: "button", className: `btn btn-sm ${pctIvaRapidoNum === p ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.72rem', padding: '2px 7px' }, onClick: () => {
                                                                    marcarSucio();
                                                                    setConfirmarIvaBajo(false);
                                                                    setPorcentajeIvaStr(String(p));
                                                                }, children: p === 0 ? '0% Exenta' : `${p}%` }, p)))] }), _jsxs("small", { className: "hint", style: { color: 'var(--primary)', fontWeight: 600 }, children: ["IVA calculado (", pctIvaRapidoNum, "%): ", _jsx("span", { className: "mono", children: money(ivaFacturaNum, moneda) }), " \u00B7 Base: ", _jsx("span", { className: "mono", children: money(baseNetaGravable, moneda) })] }), _jsx("small", { className: "hint muted", children: "El sistema desglosa el IVA a partir del Total bruto menos el exento." })] })) : (_jsxs(_Fragment, { children: [_jsx("input", { className: "input mono", value: ivaFacturaStr, readOnly: !!documento, onChange: (e) => {
                                                            marcarSucio();
                                                            setConfirmarIvaBajo(false);
                                                            setIvaFacturaStr(limpiarEntradaMonto(e.target.value));
                                                        }, inputMode: "decimal", placeholder: "0,00" }), _jsx(SeLeyo, { texto: ivaFacturaStr }), _jsxs("small", { className: "hint muted", children: ["Monto en ", moneda, " impreso en la factura (no ", aliIvaPct, "; usa \u00AB% Calcula\u00BB si prefieres ingresar %)."] }), ivaParecePct && (_jsxs("div", { style: { marginTop: '.3rem', padding: '.4rem .55rem', borderRadius: '6px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.35)', fontSize: '.74rem', display: 'grid', gap: '.3rem' }, children: [_jsxs("span", { style: { color: 'var(--warning, #f59e0b)' }, children: ["\u26A0\uFE0F ", ivaParecePct.mensaje] }), !documento && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsxs("button", { type: "button", className: "btn btn-sm btn-primary", style: { fontSize: '.72rem', padding: '2px 8px' }, onClick: () => {
                                                                            marcarSucio();
                                                                            setConfirmarIvaBajo(false);
                                                                            setIvaFacturaStr(numeroATexto(ivaParecePct.ivaSugerido));
                                                                        }, children: ["Usar ", money(ivaParecePct.ivaSugerido, moneda)] }), _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.72rem', padding: '2px 8px' }, onClick: () => {
                                                                            marcarSucio();
                                                                            setConfirmarIvaBajo(false);
                                                                            setPorcentajeIvaStr(String(ivaFacturaNum));
                                                                            setModoIvaRapido('porcentaje');
                                                                        }, children: ["Calcular como ", ivaFacturaNum, "%"] })] })), _jsxs("label", { style: { display: 'flex', gap: '.35rem', alignItems: 'center', cursor: 'pointer', margin: 0, fontWeight: 400 }, children: [_jsx("input", { type: "checkbox", checked: confirmarIvaBajo, onChange: (e) => setConfirmarIvaBajo(e.target.checked) }), _jsxs("span", { children: ["Confirmo que el IVA impreso es exactamente ", money(ivaFacturaNum, moneda)] })] })] }))] }))] }), _jsxs("div", { className: "form-row", style: { flex: '1 1 175px' }, children: [_jsx("label", { children: "Monto exento / Sin derecho IVA" }), _jsx("input", { className: "input mono", value: exentoStr, readOnly: !!documento, onChange: (e) => { marcarSucio(); setConfirmarIvaBajo(false); setExentoStr(limpiarEntradaMonto(e.target.value)); }, inputMode: "decimal", placeholder: "0,00" }), _jsx(SeLeyo, { texto: exentoStr }), desgloseExcede
                                                ? _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: desgloseExcede })
                                                : _jsx("small", { className: "hint muted", children: "Compras exentas o sin derecho a cr\u00E9dito fiscal IVA (se resta de la base y va al comprobante)." })] })] })), totalFacturaNum > 0 && (_jsxs("div", { style: { marginTop: '.6rem', display: 'grid', gap: '.4rem' }, children: [_jsxs("div", { style: {
                                            padding: '.55rem .75rem',
                                            borderRadius: '8px',
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            border: '1px solid var(--border)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '.5rem',
                                        }, children: [_jsxs("div", { style: { fontSize: '.84rem' }, children: [_jsx("span", { className: "muted", children: "Total factura: " }), _jsx("strong", { className: "mono", children: money(totalFacturaNum, moneda) }), _jsx("span", { className: "muted", children: " \u2212 IVA: " }), _jsx("strong", { className: "mono", children: money(ivaFacturaNum, moneda) }), exentoNum > 0 && (_jsxs(_Fragment, { children: [_jsx("span", { className: "muted", children: " \u2212 Exento: " }), _jsx("strong", { className: "mono", children: money(exentoNum, moneda) })] })), _jsx("span", { style: { color: 'var(--primary)', fontWeight: 700 }, children: " = Base gravable sujeta a retenci\u00F3n: " }), _jsx("strong", { className: "mono", style: { color: 'var(--primary)', fontSize: '.95rem' }, children: money(baseNetaGravable, moneda) })] }), _jsxs("small", { className: "muted", style: { fontSize: '.75rem' }, children: ["\u2696\uFE0F Decreto 1.808: el ISLR se deduce sobre la ", _jsxs("strong", { children: ["Base Gravable (", money(baseNetaGravable, moneda), ")"] }), "."] })] }), totalRetenido > 0 && (_jsxs("div", { style: {
                                            padding: '.55rem .75rem',
                                            borderRadius: '8px',
                                            background: modalidadLiquidacion === 'deduccion_pago' ? 'rgba(34, 197, 94, 0.06)' : 'rgba(56, 189, 248, 0.07)',
                                            border: `1px solid ${modalidadLiquidacion === 'deduccion_pago' ? 'rgba(34, 197, 94, 0.25)' : 'rgba(56, 189, 248, 0.3)'}`,
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '.5rem',
                                        }, children: [_jsxs("div", { style: { fontSize: '.84rem' }, children: [_jsx("span", { className: "muted", children: "Total Factura: " }), _jsx("strong", { className: "mono", children: money(totalFacturaNum, moneda) }), _jsx("span", { className: "muted", children: " \u2212 Retenci\u00F3n: " }), _jsxs("strong", { className: "mono", style: { color: 'var(--danger, #ef4444)' }, children: ["\u2212 ", money(totalRetenido, moneda)] }), modalidadLiquidacion === 'deduccion_pago' ? (_jsxs(_Fragment, { children: [_jsx("span", { style: { color: 'var(--success, #22c55e)', fontWeight: 700 }, children: " = Neto a pagar al proveedor: " }), _jsx("strong", { className: "mono", style: { color: 'var(--success, #22c55e)', fontSize: '1.02rem' }, children: money(Math.max(0, totalFacturaNum - totalRetenido), moneda) })] })) : (_jsxs(_Fragment, { children: [_jsx("span", { style: { color: '#38bdf8', fontWeight: 700 }, children: " = Por recuperar de reintegro: " }), _jsx("strong", { className: "mono", style: { color: '#38bdf8', fontSize: '1.02rem' }, children: money(totalRetenido, moneda) })] }))] }), _jsx("small", { className: "muted", style: { fontSize: '.75rem' }, children: modalidadLiquidacion === 'deduccion_pago'
                                                    ? '💡 Pago neto transferido al proveedor (retención descontada al pagar).'
                                                    : '🔄 Pago realizado al 100%. El proveedor debe devolver la retención a banco o caja.' })] }))] }))] }), direccion === 'practicada' && (_jsxs("div", { style: {
                            marginTop: '.65rem',
                            padding: '.7rem .85rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            background: 'rgba(255, 255, 255, 0.02)',
                        }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.45rem', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.45rem' }, children: [_jsx("span", { style: { fontSize: '.95rem' }, children: "\u2696\uFE0F" }), _jsx("strong", { style: { fontSize: '.84rem', color: 'var(--text-normal)' }, children: "Modalidad de liquidaci\u00F3n del pago al proveedor:" })] }), _jsx("span", { className: "muted", style: { fontSize: '.74rem' }, children: modalidadLiquidacion === 'deduccion_pago' ? '🔻 Retiene ahora (pago neto)' : '🔺 Retiene después (reembolso post-pago)' })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '.5rem' }, children: [_jsxs("label", { style: {
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '.55rem',
                                            padding: '.55rem .75rem',
                                            borderRadius: '6px',
                                            border: modalidadLiquidacion === 'deduccion_pago' ? '1.5px solid var(--primary, #f59e0b)' : '1px solid var(--border)',
                                            background: modalidadLiquidacion === 'deduccion_pago' ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                                            cursor: 'pointer',
                                        }, children: [_jsx("input", { type: "radio", name: "modalidad_retencion", checked: modalidadLiquidacion === 'deduccion_pago', onChange: () => setModalidadLiquidacion('deduccion_pago'), style: { marginTop: '2px' } }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.82rem', color: modalidadLiquidacion === 'deduccion_pago' ? 'var(--primary, #f59e0b)' : 'var(--text-normal)' }, children: "\uD83D\uDD3B Deducci\u00F3n al pagar (Pago neto)" }), _jsx("div", { style: { fontSize: '.74rem', color: 'var(--text-muted)', lineHeight: 1.35, marginTop: '2px' }, children: "Se descont\u00F3 la retenci\u00F3n al pagarle al proveedor. Monto neto cancelado. La cuenta queda saldada inmediatamente (sin reintegro pendiente)." })] })] }), _jsxs("label", { style: {
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '.55rem',
                                            padding: '.55rem .75rem',
                                            borderRadius: '6px',
                                            border: modalidadLiquidacion === 'espera_reintegro' ? '1.5px solid #38bdf8' : '1px solid var(--border)',
                                            background: modalidadLiquidacion === 'espera_reintegro' ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
                                            cursor: 'pointer',
                                        }, children: [_jsx("input", { type: "radio", name: "modalidad_retencion", checked: modalidadLiquidacion === 'espera_reintegro', onChange: () => setModalidadLiquidacion('espera_reintegro'), style: { marginTop: '2px' } }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 700, fontSize: '.82rem', color: modalidadLiquidacion === 'espera_reintegro' ? '#38bdf8' : 'var(--text-normal)' }, children: "\uD83D\uDD3A Espera reintegro del proveedor (Pago 100%)" }), _jsx("div", { style: { fontSize: '.74rem', color: 'var(--text-muted)', lineHeight: 1.35, marginTop: '2px' }, children: "Se cancel\u00F3 el 100% de la factura antes de retener. La emisi\u00F3n genera una devoluci\u00F3n pendiente en el m\u00F3dulo de Reintegros para cobranza y conciliaci\u00F3n." })] })] })] })] }))] }), _jsxs("div", { className: "card", style: { marginTop: '.4rem', background: 'rgba(255, 255, 255, 0.02)' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.6rem', flexWrap: 'wrap', gap: '.6rem' }, children: [_jsxs("div", { children: [_jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: _jsx("strong", { style: { fontSize: '.92rem', color: 'var(--text-normal)' }, children: "\uD83D\uDEE1\uFE0F Impuestos a retener al proveedor (Retenciones practicadas)" }) }), _jsxs("small", { className: "hint muted", style: { display: 'block', marginTop: '.15rem', fontSize: '.76rem' }, children: ["Indica qu\u00E9 tributos se le van a deducir al proveedor al momento de liquidar la factura. El IVA facturado (", aliIvaPct, "%) ya fue registrado en la cabecera superior."] })] }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsx("span", { style: { fontSize: '.75rem', color: 'var(--text-muted)', fontWeight: 600 }, children: "Tributos a retener:" }), soloImpuestosActivos(TIPOS_IMPUESTO, impuestosActivos ?? null)
                                        .filter((t) => admiteDireccion(fichasImpuesto?.get(t.key), direccion))
                                        .filter((t) => direccion === 'recibida' || puedePracticarEmpresa(t.key, config))
                                        .map((t) => {
                                        const activo = lineas.some((l) => l.tipo === t.key);
                                        const etq = t.key === 'islr'
                                            ? (activo ? '✓ ISLR activo' : '+ Retener ISLR')
                                            : t.key === 'municipal'
                                                ? (activo ? '✓ ISAE activo' : '+ Retener ISAE (Municipal)')
                                                : t.key === 'iva'
                                                    ? (activo ? '✓ Retener IVA activo' : '+ Retener IVA (Especial)')
                                                    : t.key === 'regional'
                                                        ? (activo ? '✓ Estadal activo' : '+ Timbre Estadal')
                                                        : (activo ? '✓ IGTF activo' : '+ Percibir IGTF');
                                        return (_jsx("button", { type: "button", className: `btn btn-sm ${activo ? 'btn-primary' : 'btn-ghost'}`, style: { fontSize: '.76rem', padding: '2px 8px' }, title: activo ? `${t.label} activo (clic para quitar)` : `Activar ${t.label} para esta factura`, onClick: () => toggleImpuesto(t.key), children: etq }, t.key));
                                    })] })] }), lineas.map((l) => {
                        const calc = calculoDe(l);
                        const monto = montoDe(l);
                        const sugerido = l.tipo === 'islr' ? sugerirSujetoPorRif(rif) : null;
                        const noPuede = direccion === 'practicada' && !puedePracticarEmpresa(l.tipo, config);
                        const etiquetaTitulo = l.tipo === 'islr'
                            ? '🏷️ Retención de Impuesto Sobre la Renta (ISLR · Decreto 1.808)'
                            : l.tipo === 'municipal'
                                ? '🏛️ Retención Municipal de Actividades Económicas (ISAE)'
                                : l.tipo === 'iva'
                                    ? '🧾 Retención de IVA (Solo contribuyentes especiales agentes de retención)'
                                    : rotuloImpuesto(l.tipo);
                        return (_jsxs("div", { className: "card", style: { margin: '.35rem 0', background: 'var(--bg-2)', border: '1px solid var(--border)' }, children: [_jsxs("div", { style: {
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '.5rem',
                                        marginBottom: '.45rem',
                                        paddingBottom: '.35rem',
                                        borderBottom: '1px solid var(--border)',
                                    }, children: [_jsxs("div", { style: { display: 'inline-flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { style: { fontSize: '.86rem', color: 'var(--text)' }, children: etiquetaTitulo }), direccion === 'practicada' && l.tipo !== 'igtf' && monto > 0 && (_jsxs("span", { style: {
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '.35rem',
                                                        fontSize: '.74rem',
                                                        padding: '.15rem .5rem',
                                                        borderRadius: '4px',
                                                        background: 'rgba(255, 138, 0, 0.12)',
                                                        border: '1px solid rgba(255, 138, 0, 0.3)',
                                                        color: 'var(--brand, #ff8a00)',
                                                        fontWeight: 600,
                                                    }, title: correlativos[l.tipo]?.explicacion || 'Correlativo asignado según el impuesto', children: [_jsx("span", { children: "Correlativo:" }), _jsx("strong", { className: "mono", style: { letterSpacing: '.02em' }, children: correlativos[l.tipo]?.comprobante ?? 'Calculando…' }), _jsxs("span", { className: "muted", style: { fontSize: '.68rem', fontWeight: 400 }, children: ["(#", correlativos[l.tipo]?.numero ?? 1, ")"] })] })), direccion === 'practicada' && l.tipo === 'igtf' && (_jsx("span", { style: { fontSize: '.72rem', color: 'var(--text-muted)' }, children: "(Percepci\u00F3n sobre pago \u00B7 Sin comprobante propio)" }))] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger)', padding: '2px 6px', fontSize: '.75rem' }, title: "Quitar esta retenci\u00F3n de la factura", onClick: () => toggleImpuesto(l.tipo), children: "\u2715 Quitar retenci\u00F3n" })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'flex-start' }, children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 130px' }, children: [_jsx("label", { children: "Impuesto" }), _jsx("select", { className: "select", value: l.tipo, onChange: (e) => {
                                                        const nuevoTipo = e.target.value;
                                                        if (lineas.some((otra) => otra.id !== l.id && otra.tipo === nuevoTipo)) {
                                                            toast(`Esta factura ya tiene una retención de ${labelImpuesto(nuevoTipo)}. Una factura admite una sola retención por impuesto.`, 'warning');
                                                            return;
                                                        }
                                                        const baseActual = nDec(l.baseStr);
                                                        const baseAjustada = (nuevoTipo === 'islr' || nuevoTipo === 'municipal')
                                                            && (baseActual === totalFacturaNum || baseActual === 0)
                                                            && baseNetaGravable > 0
                                                            ? numeroATexto(baseNetaGravable)
                                                            : l.baseStr;
                                                        const sujetoVal = sugerirSujetoPorRif(rif)?.sujeto ?? l.sujeto;
                                                        const conceptoAjustado = sugerirConceptoParaLinea(conceptos, nuevoTipo, sujetoVal);
                                                        setLinea(l.id, { tipo: nuevoTipo, baseStr: baseAjustada, conceptoId: conceptoAjustado });
                                                    }, children: tiposDeLinea(impuestosActivos, fichasImpuesto, direccion, l.tipo).map((t) => {
                                                        const ocupadoPorOtra = lineas.some((otra) => otra.id !== l.id && otra.tipo === t.key);
                                                        return (_jsxs("option", { value: t.key, disabled: ocupadoPorOtra, children: [t.corto, ocupadoPorOtra ? ' (ya agregado)' : ''] }, t.key));
                                                    }) })] }), l.tipo === 'islr' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 180px' }, children: [_jsx("label", { children: "Sujeto pasivo" }), _jsx("select", { className: "select", value: l.sujeto, onChange: (e) => {
                                                        const nuevoSujeto = e.target.value;
                                                        const cSugerido = sugerirConceptoParaLinea(conceptos, l.tipo, nuevoSujeto);
                                                        setLinea(l.id, { sujeto: nuevoSujeto, conceptoId: cSugerido || l.conceptoId });
                                                    }, children: SUJETOS.filter((x) => x.key !== 'todos').map((x) => _jsx("option", { value: x.key, children: x.label }, x.key)) })] })), l.tipo !== 'iva' && l.tipo !== 'igtf' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '2 1 200px' }, children: [_jsx("label", { children: l.tipo === 'municipal' ? 'Actividad económica (ordenanza)' : 'Concepto de retención' }), l.tipo === 'municipal' ? (_jsx(SearchSelect, { options: conceptosDeLinea(l).map((c) => ({
                                                        value: c.id,
                                                        label: `${c.codigo ? `${c.codigo} · ` : ''}${c.nombre} — ${c.porcentaje}%`,
                                                    })), value: l.conceptoId, onChange: (v) => setLinea(l.id, { conceptoId: v }), placeholder: "Buscar actividad econ\u00F3mica por c\u00F3digo, rubro o %\u2026", emptyText: "Sin actividades econ\u00F3micas coincidentes" })) : (_jsxs("select", { className: "select", value: l.conceptoId, onChange: (e) => setLinea(l.id, { conceptoId: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014 Seleccionar concepto \u2014" }), conceptosDeLinea(l).map((c) => _jsxs("option", { value: c.id, children: [c.codigo ? `${c.codigo} · ` : '', c.nombre, " \u2014 ", c.porcentaje, "%"] }, c.id))] }))] })), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 150px' }, children: [_jsx("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: _jsx("label", { style: { margin: 0 }, children: l.tipo === 'islr'
                                                            ? 'Base gravable ISLR (sin IVA)'
                                                            : l.tipo === 'municipal'
                                                                ? 'Base gravable ISAE (sin IVA)'
                                                                : l.tipo === 'iva'
                                                                    ? 'Base imponible IVA'
                                                                    : 'Monto del pago' }) }), _jsx("input", { className: "input mono", value: l.baseStr, onChange: (e) => setLinea(l.id, { baseStr: limpiarEntradaMonto(e.target.value) }), inputMode: "decimal" }), _jsx(SeLeyo, { texto: l.baseStr }), (l.tipo === 'islr' || l.tipo === 'municipal') && baseNetaGravable > 0 && Math.abs(nDec(l.baseStr) - baseNetaGravable) > 0.01 && (_jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", style: { fontSize: '.7rem', padding: '1px 4px', color: 'var(--primary)', marginTop: '2px', textAlign: 'left' }, onClick: () => setLinea(l.id, { baseStr: numeroATexto(baseNetaGravable) }), title: "Usar la base gravable neta de la factura (descontando IVA)", children: ["\uD83D\uDCA1 Usar base sin IVA (Bs ", numeroATexto(baseNetaGravable), ")"] }))] }), l.tipo === 'iva' && (_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 110px' }, children: [_jsx("label", { children: "IVA de la factura" }), _jsx("input", { className: "input mono", value: l.ivaStr, onChange: (e) => setLinea(l.id, { ivaStr: limpiarEntradaMonto(e.target.value) }), inputMode: "decimal" }), _jsx(SeLeyo, { texto: l.ivaStr })] })), esManual && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 140px' }, children: [_jsx("label", { children: "N\u00B0 de comprobante" }), _jsx("input", { className: "input mono", value: l.numeroStr, onChange: (e) => setLinea(l.id, { numeroStr: e.target.value }), placeholder: "El del cliente" })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '0 1 90px' }, children: [_jsx("label", { children: "% ret." }), _jsx("input", { className: "input mono", value: l.pctStr, onChange: (e) => setLinea(l.id, { pctStr: limpiarEntradaMonto(e.target.value) }), inputMode: "decimal" })] }), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 120px' }, children: [_jsx("label", { children: "Monto retenido" }), _jsx("input", { className: "input mono", value: l.montoStr, onChange: (e) => setLinea(l.id, { montoStr: limpiarEntradaMonto(e.target.value) }), inputMode: "decimal", placeholder: "Vac\u00EDo = base \u00D7 %" }), _jsx(SeLeyo, { texto: l.montoStr })] })] })), _jsxs("div", { className: "form-row", style: { margin: 0, flex: '1 1 135px', textAlign: 'right' }, children: [_jsxs("label", { children: ["Retenido (", calc.porcentaje, "%)"] }), _jsx("div", { className: "mono", style: { fontWeight: 700, paddingTop: '.42rem', color: monto > 0 ? 'var(--primary)' : 'var(--text-muted)' }, children: money(monto, moneda) }), !esManual && calc.sustraendo > 0 && (_jsxs("div", { className: "mono muted", style: { fontSize: '.72rem', marginTop: '.2rem', lineHeight: 1.35 }, children: [_jsxs("div", { children: ["Bruto: ", money(Math.round((monto + calc.sustraendo) * 100) / 100, moneda)] }), _jsxs("div", { children: ["Sustraendo: \u2212", money(calc.sustraendo, moneda)] })] })), !esManual && l.tipo === 'islr' && l.sujeto === 'pn_residente' && calc.sustraendo === 0 && config.valorUt <= 0 && (_jsx("div", { style: { fontSize: '.71rem', color: 'var(--warning)', marginTop: '.2rem' }, children: "Falta valor UT para sustraendo" }))] })] }), l.tipo === 'islr' && sugerido && sugerido.sujeto !== l.sujeto && (_jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '.25rem' }, children: [_jsxs("small", { className: "hint muted", children: ["Seg\u00FAn la letra del RIF ser\u00EDa \u00AB", labelSujeto(sugerido.sujeto), "\u00BB. Verifica antes de registrar: el porcentaje cambia con el sujeto."] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setLinea(l.id, { sujeto: sugerido.sujeto }), children: "Usar la sugerencia" })] })), direccion === 'practicada' && l.tipo === 'iva' && (_jsx(SupuestosIvaAcordeon, { motivos: l.motivos, supuestosIva: supuestosIva, pctGeneral: config.pctIvaGeneral, pctActual: calc.porcentaje, ivaFactura: nDec(l.ivaStr), moneda: moneda, onLimpiarMotivos: () => setLinea(l.id, { motivos: {}, ivaDerivadoConfirmado: false }), onChange: (codigo, valor) => setLinea(l.id, codigo === 'ivaNoDiscriminado' && !valor
                                        ? { motivos: { ...l.motivos, [codigo]: valor }, ivaDerivadoConfirmado: false }
                                        : { motivos: { ...l.motivos, [codigo]: valor } }) })), direccion === 'practicada' && l.tipo === 'iva' && l.motivos.ivaNoDiscriminado && (() => {
                                    const d = desglosarIvaDeTotal(nDec(facturaTotal), nDec(exentoStr), aliIvaPct);
                                    const confirmado = !!l.ivaDerivadoConfirmado && Math.abs(nDec(l.ivaStr) - d.iva) <= 0.01;
                                    return (_jsxs("div", { className: "aviso info sm", style: { marginTop: '.35rem', display: 'grid', gap: '.35rem' }, children: [_jsxs("div", { children: [_jsx("strong", { children: "IVA no discriminado en la factura." }), " Se deriva del total (\u00F7", divisorIvaTxt, "):", ' ', "base ", _jsx("strong", { className: "mono", children: money(d.base, moneda) }), " \u00B7 IVA ", _jsx("strong", { className: "mono", children: money(d.iva, moneda) }), ".", nDec(facturaTotal) <= 0 && _jsx("span", { children: " Escribe primero el total de la factura." })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", disabled: d.iva <= 0, onClick: () => setLinea(l.id, { baseStr: numeroATexto(d.base), ivaStr: numeroATexto(d.iva), ivaDerivadoConfirmado: true }), children: "Aplicar y confirmar IVA derivado" }), confirmado
                                                        ? _jsx("small", { style: { color: 'var(--success)' }, children: "\u2713 Confirmado" })
                                                        : _jsx("small", { style: { color: 'var(--warning)' }, children: "Conf\u00EDrmalo antes de guardar." })] })] }));
                                })(), noPuede && _jsx("small", { className: "hint", style: { color: 'var(--warning)' }, children: empresaFicha ? `La empresa no practica retención de ${labelImpuesto(l.tipo)} según su régimen (Parámetros → Régimen).` : motivoNoPuedePracticar(l.tipo, configEfectiva) }), !esManual && _jsx("small", { className: "hint muted", children: calc.explicacion }), monto === 0 && (_jsxs("div", { className: "form-row", style: { margin: '.3rem 0 0' }, children: [_jsx("label", { style: { color: 'var(--warning)', fontSize: '.76rem' }, children: "Motivo del 0 % (obligatorio si el monto a retener es 0)" }), _jsx("input", { className: "input", value: l.descripcion, onChange: (e) => setLinea(l.id, { descripcion: e.target.value }), placeholder: "Ej.: el pago no supera el m\u00EDnimo exento / actividad exenta" })] }))] }, l.id));
                    })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nota de la factura" }), _jsx("input", { className: "input", value: nota, onChange: (e) => { marcarSucio(); setNota(e.target.value); }, placeholder: sinDocumento ? 'De dónde viene esta factura (obligatorio fuera del sistema)' : 'P. ej.: la compra incluye 2 facturas' })] }), moneda !== 'Bs' && tasa > 0 && (_jsxs("small", { className: "hint muted", children: ["Total retenido en bol\u00EDvares: Bs ", totalRetenidoBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), " (a ", tasa, " Bs por $)."] })), avisoRecibida && _jsx("div", { className: "lfv8-alerta-media", style: { marginTop: '.5rem' }, children: _jsxs("span", { children: ["\u26A0\uFE0F ", avisoRecibida] }) }), verComparativaEnsamblada && (_jsx(FacturaEnsambladaModal, { facturaNro: facturaNro, facturaControl: facturaControl, facturaFecha: facturaFecha, proveedorNombre: contraparte, proveedorRif: rif, moneda: moneda, renglones: renglonesValery, calculoValery: calculoValery, archivoUrl: archivoFacturaUrl || soporteRemotoUrl || soporteOrigenUrl, archivoNombre: archivoFactura?.name || soporteActivo?.nombre, onClose: () => setVerComparativaEnsamblada(false) }))] }));
}
