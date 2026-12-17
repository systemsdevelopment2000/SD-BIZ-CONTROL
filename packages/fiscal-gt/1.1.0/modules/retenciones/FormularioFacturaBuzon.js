import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { money } from './../../shared/lib/format.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
import { completarRif, formatearRif } from './../../shared/lib/rif.js';
import { getTasaHoy, getTasaUsdDeFecha } from '#fiscal-producto';
import { fechaTasaBcv } from './../libroFiscal/retencionesCalculo.js';
import { leerMonto, numeroATexto } from './../libroFiscal/validarCarga.js';
import { SeLeyo } from './../libroFiscal/SeLeyo.js';
import { reproducirSonidoFacturaNueva } from './soundRetenciones.js';
import { actualizarFacturaBuzon, cargarFacturaBuzon, faltaEnFacturaBuzon, TIPOS_DOCUMENTO_BUZON, } from './facturasBuzon.repository.js';
import { clasificarArchivos, obtenerUrlAdjunto, prepararAdjuntosBuzon, previsualizarAdjuntoBuzon, REGLA_BUZON, validarAdjuntosBuzon, } from './adjuntosBuzon.js';
const motivoDe = (e, porDefecto) => (e instanceof Error && e.message ? e.message : porDefecto);
export function FormularioFacturaBuzon(props) {
    const esEdicion = props.modo === 'editar';
    const facturaOriginal = esEdicion ? props.factura : null;
    const hoy = hoyVenezuela();
    const empresasActivas = useMemo(() => (props.modo === 'crear' ? props.empresas.filter((e) => e.activo) : []), [props]);
    const [empresaId, setEmpresaId] = useState(() => esEdicion ? (facturaOriginal?.empresaId ?? '') : (empresasActivas[0]?.id ?? ''));
    const [proveedorNombre, setProveedorNombre] = useState(() => esEdicion ? (facturaOriginal?.proveedorNombre ?? '') : '');
    const [proveedorRif, setProveedorRif] = useState(() => esEdicion ? (facturaOriginal?.proveedorRif ?? '') : '');
    const [rifAviso, setRifAviso] = useState(null);
    const [tipoDocumento, setTipoDocumento] = useState(() => esEdicion ? (facturaOriginal?.tipoDocumento ?? 'factura') : 'factura');
    const [numeroFactura, setNumeroFactura] = useState(() => esEdicion ? (facturaOriginal?.facturaNumero ?? '') : '');
    const [numeroControl, setNumeroControl] = useState(() => esEdicion ? (facturaOriginal?.facturaControl ?? '') : '');
    const [fechaFactura, setFechaFactura] = useState(() => esEdicion ? (facturaOriginal?.facturaFecha ?? '') : hoy);
    const [moneda, setMoneda] = useState(() => esEdicion ? (facturaOriginal?.moneda ?? 'USD') : 'USD');
    const [montoTotal, setMontoTotal] = useState(() => esEdicion && facturaOriginal ? numeroATexto(facturaOriginal.montoTotal) : '');
    const [tasa, setTasa] = useState(() => esEdicion && facturaOriginal?.tasa != null && facturaOriginal.tasa > 0
        ? numeroATexto(facturaOriginal.tasa)
        : '');
    const [descripcion, setDescripcion] = useState(() => esEdicion ? (facturaOriginal?.descripcion ?? '') : '');
    const [observaciones, setObservaciones] = useState(() => esEdicion ? (facturaOriginal?.observaciones ?? '') : '');
    const [adjuntosConservados, setAdjuntosConservados] = useState(() => esEdicion && facturaOriginal ? facturaOriginal.adjuntos : []);
    const [archivos, setArchivos] = useState([]);
    const [previews, setPreviews] = useState([]);
    const [urlsExistentes, setUrlsExistentes] = useState({});
    const [guardando, setGuardando] = useState(false);
    const [consultandoTasa, setConsultandoTasa] = useState(false);
    const [progresoMsg, setProgresoMsg] = useState('');
    const [errorForm, setErrorForm] = useState('');
    const inputFotosRef = useRef(null);
    const inputPdfsRef = useRef(null);
    const montoEditadoRef = useRef(false);
    const fechaAnteriorRef = useRef(fechaFactura);
    const primerMontajeRef = useRef(true);
    const reqTasaIdRef = useRef(0);
    const propsEditDirty = esEdicion ? props.onDirtyChange : undefined;
    const propsEditSaving = esEdicion ? props.onSavingChange : undefined;
    const propsEditProgreso = esEdicion ? props.onProgresoChange : undefined;
    const avisarCambio = () => {
        setErrorForm('');
        propsEditDirty?.();
    };
    const cambiarGuardando = (v) => {
        setGuardando(v);
        propsEditSaving?.(v);
    };
    const reportarProgreso = (msg) => {
        setProgresoMsg(msg);
        propsEditProgreso?.(msg);
    };
    const buscarTasaParaFecha = async (fecha, opts) => {
        const fEfectiva = fechaTasaBcv(fecha) || fecha;
        if (!fEfectiva)
            return;
        const reqId = ++reqTasaIdRef.current;
        setConsultandoTasa(true);
        try {
            let tasaHallada = await getTasaUsdDeFecha(fEfectiva);
            if ((tasaHallada == null || Number(tasaHallada) <= 0) && fEfectiva === hoy) {
                const th = await getTasaHoy().catch(() => null);
                if (th?.usd && Number(th.usd) > 0)
                    tasaHallada = th.usd;
            }
            if (reqId !== reqTasaIdRef.current)
                return;
            if (tasaHallada != null && Number(tasaHallada) > 0) {
                setTasa(numeroATexto(tasaHallada));
                if (opts?.marcarSucio)
                    propsEditDirty?.();
            }
            else if (opts?.mostrarAvisoSiNoHay) {
                toast('No hay tasa BCV registrada para esa fecha; escríbela manualmente.', 'warning');
            }
        }
        catch {
            if (opts?.mostrarAvisoSiNoHay) {
                toast('No se pudo consultar la tasa BCV para esa fecha.', 'warning');
            }
        }
        finally {
            if (reqId === reqTasaIdRef.current)
                setConsultandoTasa(false);
        }
    };
    useEffect(() => {
        if (primerMontajeRef.current) {
            primerMontajeRef.current = false;
            fechaAnteriorRef.current = fechaFactura;
            if (!esEdicion && fechaFactura) {
                void buscarTasaParaFecha(fechaFactura);
            }
            return;
        }
        if (fechaAnteriorRef.current !== fechaFactura) {
            fechaAnteriorRef.current = fechaFactura;
            if (fechaFactura) {
                void buscarTasaParaFecha(fechaFactura, { marcarSucio: esEdicion });
            }
        }
    }, [fechaFactura, esEdicion]);
    const crearEmpresaRecienCreada = props.modo === 'crear' ? props.empresaRecienCreada : undefined;
    useEffect(() => {
        if (esEdicion)
            return;
        if (!empresasActivas.some((e) => e.id === empresaId) && empresasActivas.length > 0) {
            setEmpresaId(empresasActivas[0].id);
        }
    }, [esEdicion, empresasActivas, empresaId]);
    useEffect(() => {
        if (esEdicion)
            return;
        if (crearEmpresaRecienCreada && empresasActivas.some((e) => e.id === crearEmpresaRecienCreada)) {
            setEmpresaId(crearEmpresaRecienCreada);
        }
    }, [esEdicion, crearEmpresaRecienCreada, empresasActivas]);
    useEffect(() => {
        const urlsToRevoke = [];
        const list = archivos.map((f, idx) => {
            const esImg = f.type.startsWith('image/');
            const url = esImg ? URL.createObjectURL(f) : '';
            if (url)
                urlsToRevoke.push(url);
            return {
                id: `${f.name}-${f.size}-${idx}`,
                file: f,
                url,
                tipo: esImg ? 'imagen' : 'pdf',
            };
        });
        setPreviews(list);
        return () => {
            urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
        };
    }, [archivos]);
    useEffect(() => {
        if (!esEdicion || !facturaOriginal?.adjuntos.length) {
            setUrlsExistentes({});
            return;
        }
        let cancel = false;
        const paths = facturaOriginal.adjuntos.map((a) => a.path).filter(Boolean);
        void Promise.all(paths.map(async (path) => {
            try {
                return { path, url: await obtenerUrlAdjunto(path) };
            }
            catch {
                return { path, url: null };
            }
        })).then((res) => {
            if (cancel)
                return;
            const mapa = {};
            for (const r of res)
                if (r.url)
                    mapa[r.path] = r.url;
            setUrlsExistentes(mapa);
        });
        return () => { cancel = true; };
    }, [esEdicion, facturaOriginal]);
    const onRifChange = (e) => {
        const val = e.target.value.toUpperCase().replace(/[^JGVEPC0-9-]/g, '').slice(0, 15);
        setProveedorRif(val);
        setRifAviso(null);
        avisarCambio();
    };
    const onFacturaChange = (e) => {
        const val = e.target.value.toUpperCase().replace(/[^0-9A-Z-]/g, '').slice(0, 40);
        setNumeroFactura(val);
        avisarCambio();
    };
    const onControlChange = (e) => {
        const val = e.target.value.replace(/[^0-9-]/g, '').slice(0, 40);
        setNumeroControl(val);
        avisarCambio();
    };
    const onMontoChange = (e) => {
        const val = e.target.value.replace(/[^0-9.,]/g, '').slice(0, 20);
        montoEditadoRef.current = true;
        setMontoTotal(val);
        avisarCambio();
    };
    const onTasaChange = (e) => {
        const val = e.target.value.replace(/[^0-9.,]/g, '').slice(0, 15);
        setTasa(val);
        avisarCambio();
    };
    const cambiarMoneda = (nueva) => {
        setMoneda(nueva);
        avisarCambio();
        if (nueva === 'USD' && !tasa.trim() && fechaFactura) {
            void buscarTasaParaFecha(fechaFactura, { marcarSucio: esEdicion });
        }
    };
    const { imagenes, pdfs } = clasificarArchivos(archivos);
    const imgsConservadas = esEdicion ? adjuntosConservados.filter((a) => a.tipo === 'imagen').length : 0;
    const pdfsConservados = esEdicion ? adjuntosConservados.filter((a) => a.tipo === 'pdf').length : 0;
    const totalImagenes = imgsConservadas + imagenes.length;
    const totalPdfs = pdfsConservados + pdfs.length;
    const totalSoportes = (esEdicion ? adjuntosConservados.length : 0) + archivos.length;
    const removidosCount = esEdicion && facturaOriginal ? facturaOriginal.adjuntos.length - adjuntosConservados.length : 0;
    const empresaSeleccionada = empresasActivas.find((e) => e.id === empresaId);
    const montoLeido = montoTotal.trim() ? leerMonto(montoTotal) : null;
    const tasaLeida = tasa.trim() ? leerMonto(tasa) : null;
    const equivalenteBs = moneda === 'USD' && montoLeido != null && montoLeido > 0 && tasaLeida != null && tasaLeida > 0
        ? Math.round(montoLeido * tasaLeida * 100) / 100
        : null;
    const equivalenteUsd = moneda === 'Bs' && montoLeido != null && montoLeido > 0 && tasaLeida != null && tasaLeida > 0
        ? Math.round((montoLeido / tasaLeida) * 100) / 100
        : null;
    const handleSeleccionarArchivos = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length)
            return;
        const candidatas = [...archivos, ...files];
        const val = validarAdjuntosBuzon(candidatas, imgsConservadas, pdfsConservados);
        if (!val.valido) {
            toast(val.error || 'Revisa los soportes: hay más archivos de los que se admiten.', 'warning');
            e.target.value = '';
            return;
        }
        setArchivos(candidatas);
        avisarCambio();
        e.target.value = '';
    };
    const quitarArchivo = (index) => {
        setArchivos((prev) => prev.filter((_, i) => i !== index));
        avisarCambio();
    };
    const quitarAdjuntoExistente = (idAdjunto) => {
        setAdjuntosConservados((prev) => prev.filter((a) => a.id !== idAdjunto));
        avisarCambio();
    };
    const restaurarAdjuntosOriginales = () => {
        if (!facturaOriginal)
            return;
        setAdjuntosConservados(facturaOriginal.adjuntos);
        avisarCambio();
    };
    const revisarRif = () => {
        const escrito = proveedorRif.trim();
        if (!escrito) {
            setRifAviso(null);
            return;
        }
        const completo = completarRif(escrito);
        if (!completo) {
            setRifAviso('Ese RIF no es válido: letra (J, G, V, E, P o C), 8 dígitos y el verificador.');
            return;
        }
        setRifAviso(null);
        setProveedorRif(formatearRif(completo));
    };
    const reportarError = (msg, tipoToast = 'warning') => {
        setErrorForm(msg);
        toast(msg, tipoToast);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (guardando)
            return;
        setErrorForm('');
        if (esEdicion && !montoTotal.trim()) {
            reportarError('Escribe el monto de la factura (0 si todavía no aplica).');
            return;
        }
        const monto = montoTotal.trim() ? leerMonto(montoTotal) : undefined;
        if (monto == null && montoTotal.trim()) {
            reportarError('No se entiende el monto total: escribe 1.234,56 o 1234,56.');
            return;
        }
        if (monto != null && monto < 0) {
            reportarError('El monto no puede ser negativo.');
            return;
        }
        const tasaNum = tasa.trim() ? leerMonto(tasa) : null;
        if (tasa.trim() && (tasaNum == null || tasaNum <= 0)) {
            reportarError('No se entiende la tasa (Bs por $): debe ser un número mayor que 0.');
            return;
        }
        if (moneda === 'USD' && monto != null && monto > 0 && (tasaNum == null || tasaNum <= 0)) {
            reportarError('Falta la tasa del día (Bs por $): sin ella el monto no pasa a bolívares, que es como se informa. Escríbela o consúltala con el botón BCV antes de guardar.');
            return;
        }
        const rifEscrito = proveedorRif.trim();
        const rifCompleto = rifEscrito ? completarRif(rifEscrito) : null;
        const rifParaGuardar = rifCompleto ? formatearRif(rifCompleto) : null;
        if (rifEscrito && !rifParaGuardar) {
            if (esEdicion) {
                setRifAviso('Ese RIF no es válido: letra (J, G, V, E, P o C), 8 dígitos y el verificador.');
                reportarError('El RIF escrito no es válido: corrígelo o déjalo vacío antes de guardar.');
                return;
            }
            toast('El RIF escrito no es válido; la factura se guardará SIN RIF. Corrígelo si quieres incluirlo.', 'warning');
        }
        const input = {
            empresaId,
            empresaNombre: esEdicion ? (facturaOriginal?.empresaNombre ?? '') : (empresaSeleccionada?.nombre ?? ''),
            tipoDocumento,
            proveedorNombre: proveedorNombre.trim(),
            proveedorRif: rifParaGuardar,
            facturaNumero: numeroFactura.trim() || null,
            facturaControl: numeroControl.trim() || null,
            facturaFecha: fechaFactura || null,
            montoTotal: monto ?? undefined,
            moneda,
            tasa: tasaNum,
            descripcion: descripcion.trim() || null,
            observaciones: observaciones.trim() || null,
        };
        const falta = faltaEnFacturaBuzon(input);
        if (falta) {
            reportarError(falta);
            return;
        }
        if (totalSoportes === 0) {
            reportarError(esEdicion
                ? 'La factura debe conservar o cargar al menos un soporte (una foto o un PDF).'
                : 'Agrega al menos un soporte: una foto o un PDF de la factura.');
            return;
        }
        if (archivos.length > 0) {
            const val = validarAdjuntosBuzon(archivos, imgsConservadas, pdfsConservados);
            if (!val.valido) {
                reportarError(val.error || 'Revisa los soportes adjuntos.');
                return;
            }
        }
        cambiarGuardando(true);
        try {
            let preparados = [];
            if (archivos.length > 0) {
                reportarProgreso(`Preparando ${archivos.length} soporte(s)…`);
                preparados = await prepararAdjuntosBuzon(archivos);
            }
            if (esEdicion && facturaOriginal) {
                const cambioAdjuntos = removidosCount > 0 || preparados.length > 0;
                const actualizada = await actualizarFacturaBuzon(facturaOriginal, {
                    tipoDocumento: input.tipoDocumento,
                    proveedorNombre: input.proveedorNombre,
                    proveedorRif: input.proveedorRif,
                    facturaNumero: input.facturaNumero,
                    facturaControl: input.facturaControl,
                    facturaFecha: input.facturaFecha,
                    montoTotal: input.montoTotal ?? 0,
                    moneda: input.moneda,
                    tasa: input.tasa,
                    descripcion: input.descripcion,
                    observaciones: input.observaciones,
                }, cambioAdjuntos
                    ? {
                        adjuntosConservados,
                        archivosNuevos: preparados,
                        alAvanzar: reportarProgreso,
                    }
                    : undefined);
                toast(cambioAdjuntos
                    ? 'Factura y soportes actualizados. La fecha de carga se conservó.'
                    : 'Factura corregida. Los soportes y la fecha de carga se conservaron.', 'success');
                props.onGuardada(actualizada);
            }
            else {
                const fac = await cargarFacturaBuzon(input, preparados, reportarProgreso);
                reproducirSonidoFacturaNueva();
                toast('Factura cargada', 'success');
                props.onGuardada(fac);
            }
        }
        catch (err) {
            reportarError(motivoDe(err, esEdicion ? 'No se pudo corregir la factura.' : 'No se pudo guardar la factura.'), 'error');
        }
        finally {
            cambiarGuardando(false);
            reportarProgreso('');
        }
    };
    const abrirSoporteExistente = (adj) => {
        void previsualizarAdjuntoBuzon(adj).catch((e) => toast(motivoDe(e, 'No se pudo abrir el soporte.'), 'error'));
    };
    return (_jsxs("form", { id: esEdicion ? props.formId : undefined, onSubmit: handleSubmit, className: esEdicion ? 'surtidor buzon-form-en-modal' : 'surtidor surt-form', style: esEdicion ? undefined : { marginTop: '0.5rem' }, noValidate: true, children: [!esEdicion ? (_jsxs("div", { className: "surt-form-titulo", children: [_jsx("span", { className: "icono", "aria-hidden": true, children: "\uD83E\uDDFE" }), _jsxs("div", { children: [_jsx("strong", { children: "Cargar Factura Externa" }), _jsxs("small", { className: "muted", style: { display: 'block' }, children: ["Registrada por ", props.actorName] })] })] })) : (_jsxs("div", { className: "buzon-empresa-fija", children: [_jsxs("div", { children: [_jsx("small", { className: "muted", style: { display: 'block', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }, children: "Empresa receptora" }), _jsxs("strong", { style: { fontSize: '1rem' }, children: ["\uD83C\uDFE2 ", facturaOriginal?.empresaNombre || 'Empresa receptora'] })] }), _jsx("small", { className: "muted", style: { fontSize: '0.8rem' }, children: "La fecha de carga y el autor se conservan. Puedes corregir datos o reemplazar soportes." })] })), errorForm && (_jsx("div", { role: "alert", style: {
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    background: 'rgba(239, 68, 68, 0.12)',
                    color: '#fca5a5',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                }, children: errorForm })), props.modo === 'crear' && (_jsxs("div", { className: "surt-campo", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }, children: [_jsx("label", { style: { margin: 0 }, children: "Empresa que recibe la factura *" }), empresaSeleccionada && (_jsx("span", { style: { fontSize: '0.78rem', color: 'var(--primary-2)', fontWeight: 700 }, children: empresaSeleccionada.nombreCorto || empresaSeleccionada.nombre }))] }), _jsxs("div", { className: "buzon-selector-tactil", children: [empresasActivas.map((emp) => {
                                const esSel = emp.id === empresaId;
                                return (_jsxs("button", { type: "button", className: `buzon-tactil-btn ${esSel ? 'sel' : ''}`, onClick: () => setEmpresaId(emp.id), children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.35rem', width: '100%' }, children: [_jsx("span", { style: { color: emp.colorBadge || 'var(--info)', fontSize: '0.9rem' }, children: "\u25CF" }), _jsx("div", { className: "emp-nom", style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: emp.nombreCorto || emp.nombre })] }), _jsx("div", { className: "emp-rif", children: emp.rif || 'Sin RIF' })] }, emp.id));
                            }), props.canWrite && (_jsxs("button", { type: "button", className: "buzon-tactil-btn-otra", onClick: props.onAbrirNuevaEmpresa, title: "Agregar otra empresa que recibe facturas", children: [_jsx("span", { style: { fontSize: '1.2rem', marginBottom: '0.1rem' }, children: "\u270F\uFE0F" }), _jsx("span", { children: "Escribir otra" })] }))] })] })), _jsxs("div", { className: "buzon-grid2", children: [_jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-proveedor", children: "Nombre del proveedor *" }), _jsx("input", { id: "buzon-proveedor", type: "text", className: "input surt-input", placeholder: "Ej. Ferreter\u00EDa El Tornillo C.A.", value: proveedorNombre, onChange: (e) => {
                                    setProveedorNombre(e.target.value.slice(0, 200));
                                    avisarCambio();
                                }, maxLength: 200, required: true })] }), _jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-rif", children: "RIF del proveedor" }), _jsx("input", { id: "buzon-rif", type: "text", className: "input surt-input mono", placeholder: "Ej. J-12345678-9", value: proveedorRif, onChange: onRifChange, onBlur: revisarRif, maxLength: 15, autoCapitalize: "characters" }), rifAviso && _jsx("small", { className: "hint", style: { color: 'var(--danger)' }, children: rifAviso })] })] }), _jsxs("div", { className: "surt-campo", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }, children: [_jsx("label", { style: { margin: 0 }, children: "Tipo de documento *" }), _jsxs("span", { style: { fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary, #f59e0b)' }, children: ["\u25CF ", TIPOS_DOCUMENTO_BUZON.find((t) => t.valor === tipoDocumento)?.etiqueta || 'Factura'] })] }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: `repeat(${TIPOS_DOCUMENTO_BUZON.length}, 1fr)`, gap: '0.4rem' }, children: TIPOS_DOCUMENTO_BUZON.map((t) => {
                            const esSel = tipoDocumento === t.valor;
                            return (_jsxs("button", { type: "button", className: `buzon-doc-btn ${esSel ? 'sel' : ''}`, onClick: () => {
                                    setTipoDocumento(t.valor);
                                    avisarCambio();
                                }, title: t.etiqueta, children: [esSel && _jsx("span", { className: "doc-dot" }), _jsx("span", { children: t.etiqueta })] }, t.valor));
                        }) })] }), _jsxs("div", { className: "buzon-grid2", children: [_jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-factura-nro", children: "N\u00FAmero de factura" }), _jsx("input", { id: "buzon-factura-nro", type: "text", className: "input surt-input mono", placeholder: "Ej. 00045812", value: numeroFactura, onChange: onFacturaChange, maxLength: 40 })] }), _jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-control-nro", children: "N\u00FAmero de control" }), _jsx("input", { id: "buzon-control-nro", type: "text", className: "input surt-input mono", placeholder: "Ej. 00-123456", value: numeroControl, onChange: onControlChange, maxLength: 40 })] })] }), _jsxs("div", { className: "buzon-grid2", children: [_jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-fecha", children: "Fecha de la factura" }), _jsx("input", { id: "buzon-fecha", type: "date", className: "input surt-input", value: fechaFactura, max: hoy, onChange: (e) => {
                                    setFechaFactura(e.target.value);
                                    avisarCambio();
                                } })] }), _jsxs("div", { className: "surt-campo", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }, children: [_jsx("label", { style: { margin: 0 }, children: "Moneda *" }), _jsxs("span", { style: { fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary, #f59e0b)' }, children: ["\u25CF ", moneda === 'USD' ? 'Dólares ($)' : 'Bolívares (Bs)'] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }, children: [_jsxs("button", { type: "button", className: `buzon-moneda-btn ${moneda === 'USD' ? 'sel' : ''}`, onClick: () => cambiarMoneda('USD'), children: [moneda === 'USD' && _jsx("span", { className: "moneda-dot" }), _jsx("span", { children: "\uD83D\uDCB5 D\u00F3lares ($)" })] }), _jsxs("button", { type: "button", className: `buzon-moneda-btn ${moneda === 'Bs' ? 'sel' : ''}`, onClick: () => cambiarMoneda('Bs'), children: [moneda === 'Bs' && _jsx("span", { className: "moneda-dot" }), _jsx("span", { children: "\uD83C\uDDFB\uD83C\uDDEA Bol\u00EDvares (Bs)" })] })] })] })] }), _jsxs("div", { className: "buzon-grid2", children: [_jsxs("div", { className: "surt-campo", children: [_jsxs("label", { htmlFor: "buzon-monto", children: ["Monto total (", moneda === 'USD' ? '$' : 'Bs', ")"] }), _jsx("input", { id: "buzon-monto", type: "text", inputMode: "decimal", className: "input surt-input mono", placeholder: "Ej. 1.234,56", value: montoTotal, onChange: onMontoChange, maxLength: 20 }), _jsx(SeLeyo, { texto: montoTotal })] }), _jsxs("div", { className: "surt-campo", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.4rem' }, children: [_jsx("label", { htmlFor: "buzon-tasa", style: { margin: 0 }, children: "Tasa del d\u00EDa (Bs por $)" }), _jsx("button", { type: "button", className: "buzon-tasa-btn", disabled: !fechaFactura || consultandoTasa || guardando, onClick: () => {
                                            if (fechaFactura) {
                                                void buscarTasaParaFecha(fechaFactura, { marcarSucio: esEdicion, mostrarAvisoSiNoHay: true });
                                            }
                                        }, title: "Consultar tasa oficial BCV para la fecha de la factura", children: consultandoTasa ? 'Consultando…' : '🔄 BCV' })] }), _jsx("input", { id: "buzon-tasa", type: "text", inputMode: "decimal", className: "input surt-input mono", placeholder: "Ej. 36,50", value: tasa, onChange: onTasaChange, maxLength: 15 }), _jsx(SeLeyo, { texto: tasa, decimales: 4 })] })] }), (esEdicion || equivalenteBs != null || equivalenteUsd != null) && (_jsxs("div", { className: "buzon-equivalente-card", children: [_jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.4rem' }, children: [_jsxs("strong", { style: { fontSize: '0.95rem' }, children: [esEdicion ? 'Total corregido: ' : 'Resumen: ', moneda === 'USD' ? '$' : 'Bs', ' ', montoLeido == null
                                        ? '—'
                                        : montoLeido.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })] }), equivalenteBs != null && (_jsxs("span", { style: { fontSize: '0.88rem', color: 'var(--primary-2)', fontWeight: 700 }, children: ["Equivale a ", money(equivalenteBs, 'Bs')] })), equivalenteUsd != null && (_jsxs("span", { style: { fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 600 }, children: ["Equivale a ", money(equivalenteUsd, 'USD')] }))] }), esEdicion && (_jsx("small", { className: "muted", style: { fontSize: '0.78rem' }, children: "Cambiar la moneda conserva el n\u00FAmero escrito; revisa ambos contra el soporte antes de guardar." }))] })), _jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-descripcion", children: "Descripci\u00F3n / Concepto de la compra" }), _jsx("textarea", { id: "buzon-descripcion", className: "input surt-input", style: { minHeight: '80px', paddingTop: '0.5rem' }, placeholder: "Ej. Compra de repuestos para el tractor D8K, lubricantes y filtros...", value: descripcion, maxLength: 1000, onChange: (e) => {
                            setDescripcion(e.target.value.slice(0, 1000));
                            avisarCambio();
                        } })] }), _jsxs("div", { className: "surt-campo", children: [_jsx("label", { htmlFor: "buzon-notas", children: "Notas / Observaciones" }), _jsx("textarea", { id: "buzon-notas", className: "input surt-input", style: { minHeight: '64px', paddingTop: '0.5rem' }, placeholder: "Ej. Entregado por chofer Pedro, factura original en sobre...", value: observaciones, maxLength: 1000, onChange: (e) => {
                            setObservaciones(e.target.value.slice(0, 1000));
                            avisarCambio();
                        } })] }), _jsxs("div", { className: "buzon-adjuntos-cont", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem', flexWrap: 'wrap' }, children: [_jsxs("strong", { style: { fontSize: '0.95rem' }, children: ["\uD83D\uDCCE Soportes y Adjuntos * (", totalSoportes, " de ", REGLA_BUZON.maxTotal, ")"] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }, children: [removidosCount > 0 && (_jsxs("button", { type: "button", className: "buzon-tasa-btn", onClick: restaurarAdjuntosOriginales, disabled: guardando, title: "Volver a incluir los soportes quitados", children: ["\u21A9 Restaurar (", removidosCount, ")"] })), _jsxs("span", { style: { fontSize: '0.8rem', color: 'var(--text-muted)' }, children: ["M\u00E1x ", REGLA_BUZON.maxImagenes, " fotos y ", REGLA_BUZON.maxPdfs, " PDFs"] })] })] }), _jsx("input", { ref: inputFotosRef, type: "file", accept: "image/*", multiple: true, style: { display: 'none' }, onChange: handleSeleccionarArchivos }), _jsx("input", { ref: inputPdfsRef, type: "file", accept: "application/pdf", multiple: true, style: { display: 'none' }, onChange: handleSeleccionarArchivos }), _jsxs("div", { className: "buzon-adjuntos-botones", children: [_jsxs("button", { type: "button", className: "buzon-adjunto-btn-upload", onClick: () => inputFotosRef.current?.click(), disabled: totalImagenes >= REGLA_BUZON.maxImagenes || guardando, children: [_jsx("span", { className: "icono", "aria-hidden": true, children: "\uD83D\uDCF7" }), _jsx("span", { children: "Foto / Galer\u00EDa" }), _jsxs("small", { style: { color: totalImagenes >= REGLA_BUZON.maxImagenes ? 'var(--danger)' : 'var(--text-muted)' }, children: ["(", totalImagenes, "/", REGLA_BUZON.maxImagenes, ")"] })] }), _jsxs("button", { type: "button", className: "buzon-adjunto-btn-upload", onClick: () => inputPdfsRef.current?.click(), disabled: totalPdfs >= REGLA_BUZON.maxPdfs || guardando, children: [_jsx("span", { className: "icono", "aria-hidden": true, children: "\uD83D\uDCC4" }), _jsx("span", { children: "Documento PDF" }), _jsxs("small", { style: { color: totalPdfs >= REGLA_BUZON.maxPdfs ? 'var(--danger)' : 'var(--text-muted)' }, children: ["(", totalPdfs, "/", REGLA_BUZON.maxPdfs, ")"] })] })] }), totalSoportes === 0 && (_jsx("small", { className: "hint", style: { color: 'var(--danger)', display: 'block', marginBottom: '0.4rem' }, children: esEdicion
                            ? 'Quitaste los soportes anteriores: sube al menos una foto o un PDF nuevo para guardar.'
                            : 'Agrega al menos una foto o un PDF de la factura.' })), (adjuntosConservados.length > 0 || previews.length > 0) && (_jsxs("div", { className: "buzon-thumbs-grid", children: [adjuntosConservados.map((adj) => {
                                const url = urlsExistentes[adj.path];
                                const nombre = adj.nombreOriginal || adj.nombre || 'Soporte';
                                const esImg = adj.tipo === 'imagen';
                                return (_jsxs("div", { className: "buzon-thumb-item", children: [_jsx("button", { type: "button", className: "buzon-thumb-link", title: `Ver ${nombre}`, onClick: () => abrirSoporteExistente(adj), children: esImg && url ? (_jsx("img", { src: url, alt: nombre })) : (_jsxs("div", { className: "buzon-thumb-pdf", children: [_jsx("span", { "aria-hidden": true, children: esImg ? '🖼' : '📄' }), _jsx("small", { children: nombre })] })) }), _jsx("button", { type: "button", className: "buzon-thumb-del", onClick: () => quitarAdjuntoExistente(adj.id), title: `Quitar ${nombre}`, disabled: guardando, children: "\u2715" })] }, adj.id));
                            }), previews.map((item, idx) => (_jsxs("div", { className: "buzon-thumb-item", children: [item.tipo === 'imagen' ? (_jsx("img", { src: item.url, alt: item.file.name })) : (_jsxs("div", { className: "buzon-thumb-pdf", children: [_jsx("span", { "aria-hidden": true, children: "\uD83D\uDCC4" }), _jsx("small", { children: item.file.name })] })), esEdicion && _jsx("span", { className: "buzon-thumb-badge", children: "Nuevo" }), _jsx("button", { type: "button", className: "buzon-thumb-del", onClick: () => quitarArchivo(idx), title: "Quitar soporte", disabled: guardando, children: "\u2715" })] }, item.id)))] }))] }), (!esEdicion || !props.formId) && (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.6rem', marginTop: '0.5rem' }, children: [_jsx("button", { type: "button", className: "btn", style: { minHeight: '62px', fontSize: '1.05rem' }, onClick: props.onCancelar, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "submit", className: "btn primario surt-guardar", disabled: guardando || totalSoportes === 0, title: totalSoportes === 0 ? 'Agrega al menos un soporte (foto o PDF)' : undefined, children: guardando
                            ? progresoMsg || (esEdicion ? 'Guardando corrección…' : 'Guardando…')
                            : esEdicion
                                ? '💾 Guardar corrección'
                                : '💾 Guardar y Enviar' })] }))] }));
}
