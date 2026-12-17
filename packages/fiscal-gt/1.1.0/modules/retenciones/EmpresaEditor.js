import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { completarRif, formatearRif } from './../../shared/lib/rif.js';
import { guardarEmpresaReceptora, faltaEnEmpresa, subirLogoEmpresaReceptora, } from './empresasReceptoras.repository.js';
import { esEmpresaGt } from './empresaActual.js';
import { getConfigRetencion, guardarConfigRetencion } from './../libroFiscal/retencionesFiscal.repository.js';
import { aplicarRegimenMaestro, impuestosVigentesDeCondiciones, listCondiciones, IMPUESTOS_CONFIG_EMPRESA, } from './../libroFiscal/agenteCondiciones.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
const COLOR_POR_DEFECTO = '#2563eb';
const esColorValido = (c) => /^#[0-9a-fA-F]{6}$/.test(String(c ?? ''));
export function EmpresaEditor({ empresa, modo, onGuardada, onClose, idForm, configGt }) {
    const esEdicion = !!empresa;
    const esGt = esEmpresaGt(empresa);
    const verContacto = modo === 'identidad' || modo === 'completo';
    const verFiscal = modo === 'fiscal' || modo === 'completo';
    const esModoCompleto = modo === 'completo';
    const [nombre, setNombre] = useState(empresa?.nombre ?? '');
    const [nombreCorto, setNombreCorto] = useState(empresa?.nombreCorto ?? '');
    const [rif, setRif] = useState(empresa?.rif ?? '');
    const [colorBadge, setColorBadge] = useState(esColorValido(empresa?.colorBadge) ? (empresa.colorBadge) : COLOR_POR_DEFECTO);
    const [activo, setActivo] = useState(empresa?.activo ?? true);
    const [email, setEmail] = useState(empresa?.email ?? '');
    const [telefono, setTelefono] = useState(empresa?.telefono ?? '');
    const [direccionFiscal, setDireccionFiscal] = useState(empresa?.direccionFiscal ?? '');
    const [municipio, setMunicipio] = useState(empresa?.municipio ?? '');
    const [estado, setEstado] = useState(empresa?.estado ?? '');
    const [alicuotaMunicipal, setAlicuotaMunicipal] = useState(empresa?.alicuotaMunicipal != null ? String(empresa.alicuotaMunicipal) : '');
    const [licenciaMunicipal, setLicenciaMunicipal] = useState(empresa?.licenciaMunicipal ?? '');
    const [imprimirOriginalYCopia, setImprimirOriginalYCopia] = useState(() => {
        if (esGt && configGt?.imprimirOriginalYCopia !== undefined) {
            return configGt.imprimirOriginalYCopia === true;
        }
        if (empresa?.imprimirOriginalYCopia !== undefined) {
            return empresa.imprimirOriginalYCopia === true;
        }
        return false;
    });
    const [esContribuyenteEspecial, setEsContribuyenteEspecial] = useState(empresa?.esContribuyenteEspecial === true);
    const [impuestosActivosEmp, setImpuestosActivosEmp] = useState(() => ({
        ISLR: true,
        MUNICIPAL: empresa?.esContribuyenteEspecial === true || (esGt && configGt?.retieneMunicipal === true) || (empresa?.alicuotaMunicipal != null && empresa.alicuotaMunicipal > 0),
        IVA: empresa?.esContribuyenteEspecial === true,
        IGTF: empresa?.esContribuyenteEspecial === true,
        ESTADAL: false,
    }));
    const [logoUrl, setLogoUrl] = useState(empresa?.logoUrl ?? '');
    const [subiendoLogo, setSubiendoLogo] = useState(false);
    useEffect(() => {
        if (!verFiscal || !empresa?.id)
            return;
        let vivo = true;
        const hoy = hoyVenezuela();
        listCondiciones(esGt ? null : empresa.id)
            .then((todas) => {
            if (!vivo)
                return;
            const propias = esGt ? todas.filter((c) => !c.empresaId || esEmpresaGt({ id: c.empresaId })) : todas;
            setImpuestosActivosEmp(impuestosVigentesDeCondiciones(propias, empresa.esContribuyenteEspecial === true, hoy, esGt && configGt ? {
                ISLR: configGt.retieneIslr !== false,
                MUNICIPAL: configGt.retieneMunicipal === true,
                IVA: configGt.esContribuyenteEspecial === true,
                IGTF: configGt.esContribuyenteEspecial === true,
                ESTADAL: configGt.retieneEstadal === true,
            } : undefined));
        })
            .catch(() => { });
        return () => { vivo = false; };
    }, [verFiscal, empresa?.id, empresa?.esContribuyenteEspecial, esGt, configGt]);
    useEffect(() => {
        if (empresa?.logoUrl !== undefined) {
            setLogoUrl(empresa.logoUrl || '');
        }
    }, [empresa?.logoUrl]);
    const manejarArchivoLogo = async (e) => {
        const arch = e.target.files?.[0];
        if (!arch)
            return;
        if (arch.size > 2 * 1024 * 1024) {
            toast('El logo debe pesar menos de 2 MB.', 'error');
            return;
        }
        setSubiendoLogo(true);
        try {
            const idClave = empresa?.id || empresa?.clave || 'temp_logo';
            const url = await subirLogoEmpresaReceptora(idClave, arch);
            setLogoUrl(url);
            toast('Logo cargado correctamente. Pulsa Guardar para aplicar.', 'success');
        }
        catch (err) {
            toast(err instanceof Error ? err.message : 'No se pudo cargar el logo.', 'error');
        }
        finally {
            setSubiendoLogo(false);
            e.target.value = '';
        }
    };
    useEffect(() => {
        if (esGt) {
            if (configGt?.imprimirOriginalYCopia !== undefined) {
                setImprimirOriginalYCopia(configGt.imprimirOriginalYCopia === true);
            }
            else {
                void getConfigRetencion().then((c) => {
                    if (c && c.imprimirOriginalYCopia !== undefined) {
                        setImprimirOriginalYCopia(c.imprimirOriginalYCopia === true);
                    }
                }).catch(() => { });
            }
        }
        else if (empresa?.imprimirOriginalYCopia !== undefined) {
            setImprimirOriginalYCopia(empresa.imprimirOriginalYCopia === true);
        }
    }, [esGt, configGt, empresa?.imprimirOriginalYCopia]);
    const [error, setError] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const revisarRif = () => {
        const escrito = rif.trim();
        if (!escrito)
            return;
        const completo = completarRif(escrito);
        if (completo)
            setRif(formatearRif(completo));
    };
    function construirInput() {
        const prev = empresa;
        if (esModoCompleto) {
            return {
                id: prev?.id,
                clave: prev?.clave,
                orden: prev?.orden,
                nombre: nombre.trim(),
                nombreCorto: nombreCorto.trim() || undefined,
                rif: rif.trim(),
                colorBadge: colorBadge,
                activo: activo,
                email: email.trim() || undefined,
                telefono: telefono.trim() || undefined,
                direccionFiscal: direccionFiscal.trim() || undefined,
                municipio: municipio.trim() || undefined,
                estado: estado.trim() || undefined,
                licenciaMunicipal: licenciaMunicipal.trim() || undefined,
                alicuotaMunicipal: alicuotaMunicipal.trim() === '' ? undefined : Number(alicuotaMunicipal),
                imprimirOriginalYCopia,
                esContribuyenteEspecial,
                logoUrl: logoUrl.trim() || undefined,
            };
        }
        if (verFiscal) {
            const e = prev;
            return {
                id: e.id, clave: e.clave, orden: e.orden,
                nombre: e.nombre, nombreCorto: e.nombreCorto, rif: e.rif,
                colorBadge: e.colorBadge, activo: e.activo,
                email: e.email, telefono: e.telefono, direccionFiscal: e.direccionFiscal,
                municipio: e.municipio, estado: e.estado,
                licenciaMunicipal: licenciaMunicipal.trim() || undefined,
                alicuotaMunicipal: alicuotaMunicipal.trim() === '' ? undefined : Number(alicuotaMunicipal),
                imprimirOriginalYCopia,
                esContribuyenteEspecial,
                logoUrl: logoUrl.trim() || undefined,
            };
        }
        const base = {
            id: prev?.id, clave: prev?.clave, orden: prev?.orden,
            nombre: nombre.trim(),
            nombreCorto: nombreCorto.trim() || undefined,
            rif: rif.trim(),
            colorBadge: prev?.colorBadge ?? COLOR_POR_DEFECTO,
            activo: prev?.activo ?? true,
            email: prev?.email,
            telefono: prev?.telefono,
            direccionFiscal: prev?.direccionFiscal,
            municipio: prev?.municipio,
            estado: prev?.estado,
            licenciaMunicipal: prev?.licenciaMunicipal,
            logoUrl: logoUrl.trim() || undefined,
        };
        if (verContacto) {
            base.colorBadge = colorBadge;
            base.activo = activo;
            base.email = email.trim() || undefined;
            base.telefono = telefono.trim() || undefined;
            base.direccionFiscal = direccionFiscal.trim() || undefined;
            base.municipio = municipio.trim() || undefined;
            base.estado = estado.trim() || undefined;
        }
        return base;
    }
    async function submit(e) {
        e.preventDefault();
        if (guardando)
            return;
        const input = construirInput();
        const falta = (verContacto && !esColorValido(colorBadge)) ? 'Elige el color de la empresa.' : faltaEnEmpresa(input);
        if (falta) {
            setError(falta);
            return;
        }
        setError(null);
        setGuardando(true);
        try {
            const emp = await guardarEmpresaReceptora(input);
            if (verFiscal || !esEdicion) {
                try {
                    await aplicarRegimenMaestro({
                        empresaId: esGt ? empresaPrincipal().id : emp.id,
                        esEspecial: verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true,
                        desde: verFiscal ? hoyVenezuela() : '2026-10-01',
                        motivo: (verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true)
                            ? `Ficha fiscal: Contribuyente Especial (${emp.nombreCorto || emp.nombre})`
                            : `Ficha fiscal: Contribuyente Ordinario (${emp.nombreCorto || emp.nombre})`,
                        fuente: (verFiscal ? esContribuyenteEspecial : emp.esContribuyenteEspecial === true) ? 'Ficha fiscal · Contribuyente Especial' : null,
                        impuestos: verFiscal ? impuestosActivosEmp : {
                            ISLR: true,
                            MUNICIPAL: true,
                            IVA: emp.esContribuyenteEspecial === true,
                            IGTF: emp.esContribuyenteEspecial === true,
                            ESTADAL: false,
                        },
                    });
                }
                catch {
                }
            }
            if (esGt) {
                try {
                    const cfgActual = await getConfigRetencion();
                    await guardarConfigRetencion({
                        ...cfgActual,
                        imprimirOriginalYCopia: emp.imprimirOriginalYCopia === true,
                        licenciaMunicipal: emp.licenciaMunicipal ?? cfgActual.licenciaMunicipal,
                        alicuotaMunicipal: emp.alicuotaMunicipal,
                        esContribuyenteEspecial: verFiscal ? esContribuyenteEspecial : cfgActual.esContribuyenteEspecial,
                        esAgenteRetencionIva: verFiscal ? impuestosActivosEmp.IVA : cfgActual.esAgenteRetencionIva,
                        retieneIslr: verFiscal ? impuestosActivosEmp.ISLR : cfgActual.retieneIslr,
                        retieneMunicipal: verFiscal ? impuestosActivosEmp.MUNICIPAL : cfgActual.retieneMunicipal,
                        retieneEstadal: verFiscal ? impuestosActivosEmp.ESTADAL : cfgActual.retieneEstadal,
                    });
                }
                catch {
                }
            }
            onGuardada(emp);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo guardar la empresa.');
            toast(err instanceof Error ? err.message : 'No se pudo guardar la empresa.', 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    const etq = { display: 'block', fontSize: '.8rem', fontWeight: 700, marginBottom: '.2rem' };
    return (_jsxs("form", { id: idForm, onSubmit: submit, style: { display: 'grid', gap: '.7rem' }, children: [verFiscal && !esModoCompleto && empresa && (_jsxs("div", { style: { fontWeight: 700 }, children: [empresa.nombreCorto || empresa.nombre, " ", _jsxs("span", { className: "muted mono", style: { fontWeight: 400 }, children: ["\u00B7 ", empresa.rif] })] })), (!verFiscal || esModoCompleto) && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "surt-grid2", style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }, children: [_jsxs("div", { children: [_jsx("label", { style: etq, children: "Raz\u00F3n social *" }), _jsx("input", { className: "input", style: { width: '100%' }, value: nombre, maxLength: 200, onChange: (e) => setNombre(e.target.value), placeholder: "Ej. Inversiones El Roble C.A.", required: true, autoFocus: !esEdicion })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Nombre corto" }), _jsx("input", { className: "input", style: { width: '100%' }, value: nombreCorto, maxLength: 60, onChange: (e) => setNombreCorto(e.target.value), placeholder: "Ej. El Roble" })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: verContacto ? '1fr 1fr' : '1fr', gap: '.6rem' }, children: [_jsxs("div", { children: [_jsx("label", { style: etq, children: "RIF *" }), _jsx("input", { className: "input mono", style: { width: '100%' }, value: rif, onChange: (e) => setRif(e.target.value), onBlur: revisarRif, autoCapitalize: "characters", placeholder: "J-XXXXXXXX-X", required: true })] }), verContacto && (_jsxs("div", { style: { display: 'flex', gap: '.8rem', alignItems: 'flex-end', flexWrap: 'wrap' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }, children: [_jsx("span", { style: etq, children: "Color" }), _jsx("input", { type: "color", value: colorBadge, onChange: (e) => setColorBadge(e.target.value) })] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: activo, onChange: (e) => setActivo(e.target.checked) }), _jsx("span", { children: "Activa (aparece al cargar facturas)" })] })] }))] })] })), verContacto && (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }, children: [_jsxs("div", { children: [_jsx("label", { style: etq, children: "Correo" }), _jsx("input", { className: "input", style: { width: '100%' }, type: "email", value: email, onChange: (e) => setEmail(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Tel\u00E9fono" }), _jsx("input", { className: "input", style: { width: '100%' }, value: telefono, onChange: (e) => setTelefono(e.target.value) })] })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Direcci\u00F3n fiscal" }), _jsx("input", { className: "input", style: { width: '100%' }, value: direccionFiscal, onChange: (e) => setDireccionFiscal(e.target.value) })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }, children: [_jsxs("div", { children: [_jsx("label", { style: etq, children: "Municipio" }), _jsx("input", { className: "input", style: { width: '100%' }, value: municipio, onChange: (e) => setMunicipio(e.target.value), placeholder: "Ej. Caron\u00ED" })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Estado" }), _jsx("input", { className: "input", style: { width: '100%' }, value: estado, onChange: (e) => setEstado(e.target.value), placeholder: "Ej. Bol\u00EDvar" })] })] }), _jsx("p", { className: "muted", style: { margin: 0, fontSize: '.78rem' }, children: "El r\u00E9gimen y los % de cada empresa se editan en Par\u00E1metros \u2192 R\u00E9gimen y Config fiscal por empresa." })] })), verFiscal && (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem' }, children: [_jsxs("div", { style: { gridColumn: '1 / -1', background: 'rgba(56, 189, 248, 0.06)', border: '1px solid rgba(56, 189, 248, 0.2)', padding: '.65rem .85rem', borderRadius: '8px', fontSize: '.78rem', color: '#94a3b8' }, children: [_jsx("strong", { style: { color: '#38bdf8' }, children: "\uD83D\uDCA1 \u00BFQu\u00E9 retiene esta empresa al crearse?" }), _jsxs("div", { style: { marginTop: '.25rem', lineHeight: 1.45 }, children: ["\u2022 ", _jsx("strong", { children: "ISLR:" }), " Habilitado de inmediato seg\u00FAn Decreto 1.808 (personas jur\u00EDdicas y naturales en compras y servicios).", _jsx("br", {}), "\u2022 ", _jsx("strong", { children: "IVA:" }), " Solo aplica si la empresa fue formalmente designada Sujeto Pasivo Especial por el SENIAT.", _jsx("br", {}), "\u2022 ", _jsx("strong", { children: "ISAE (Municipal):" }), " Requiere la al\u00EDcuota de la ordenanza municipal y el N\u00B0 de Licencia (RIM)."] })] }), _jsxs("div", { style: { gridColumn: '1 / -1', background: 'rgba(255, 255, 255, 0.03)', padding: '.75rem', borderRadius: '8px', border: '1px solid var(--border)' }, children: [_jsx("label", { style: etq, children: "R\u00E9gimen Tributario ante el SENIAT" }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '.5rem', marginTop: '.35rem' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .75rem', borderRadius: '6px', border: `1.5px solid ${!esContribuyenteEspecial ? 'var(--primary)' : 'var(--border)'}`, background: !esContribuyenteEspecial ? 'rgba(245, 158, 11, 0.08)' : 'transparent', cursor: 'pointer' }, children: [_jsx("input", { type: "radio", name: "regimen_seniat", checked: !esContribuyenteEspecial, onChange: () => {
                                                    setEsContribuyenteEspecial(false);
                                                    setImpuestosActivosEmp((prev) => ({ ...prev, IVA: false, IGTF: false }));
                                                } }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 600, fontSize: '.84rem', color: 'var(--text)' }, children: "\uD83C\uDFE2 Contribuyente Ordinario" }), _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: "Por defecto no retiene IVA ni percibe IGTF. Impuestos configurables abajo." })] })] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .75rem', borderRadius: '6px', border: `1.5px solid ${esContribuyenteEspecial ? '#eab308' : 'var(--border)'}`, background: esContribuyenteEspecial ? 'rgba(234, 179, 8, 0.1)' : 'transparent', cursor: 'pointer' }, children: [_jsx("input", { type: "radio", name: "regimen_seniat", checked: esContribuyenteEspecial, onChange: () => {
                                                    setEsContribuyenteEspecial(true);
                                                    setImpuestosActivosEmp((prev) => ({ ...prev, IVA: true, IGTF: true, ISLR: true, MUNICIPAL: true }));
                                                } }), _jsxs("div", { children: [_jsx("div", { style: { fontWeight: 600, fontSize: '.84rem', color: '#eab308' }, children: "\u2B50 Contribuyente Especial" }), _jsx("div", { className: "muted", style: { fontSize: '.74rem' }, children: "Designada por SENIAT. Retiene IVA (75/100%) y percibe IGTF." })] })] })] })] }), _jsxs("div", { style: { gridColumn: '1 / -1', background: 'rgba(255, 255, 255, 0.025)', padding: '.75rem', borderRadius: '8px', border: '1px solid var(--border)' }, children: [_jsx("label", { style: etq, children: "\uD83C\uDF9B\uFE0F Impuestos activos que practica esta empresa" }), _jsx("p", { className: "muted", style: { margin: '0 0 .5rem', fontSize: '.74rem' }, children: "Permite diferenciar exactamente qu\u00E9 tributos retiene esta empresa en Control de Retenciones y formularios (incluso entre empresas ordinarias)." }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '.45rem' }, children: IMPUESTOS_CONFIG_EMPRESA.map((imp) => {
                                    const marcado = impuestosActivosEmp[imp.clave];
                                    const avisoOrd = !esContribuyenteEspecial && imp.requiereEspecialHabitual && marcado;
                                    return (_jsxs("label", { style: {
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '.45rem',
                                            padding: '.45rem .6rem',
                                            borderRadius: 6,
                                            cursor: 'pointer',
                                            border: `1px solid ${avisoOrd ? '#f59e0b' : marcado ? 'rgba(16, 185, 129, 0.4)' : 'var(--border)'}`,
                                            background: avisoOrd ? 'rgba(245, 158, 11, 0.08)' : marcado ? 'rgba(16, 185, 129, 0.06)' : 'transparent',
                                        }, children: [_jsx("input", { type: "checkbox", checked: marcado, onChange: (e) => setImpuestosActivosEmp((p) => ({ ...p, [imp.clave]: e.target.checked })), style: { marginTop: '.15rem' } }), _jsxs("span", { style: { fontSize: '.78rem', lineHeight: 1.3 }, children: [_jsx("strong", { style: { display: 'block', color: 'var(--text)' }, children: imp.corto }), _jsx("span", { className: "muted", style: { fontSize: '.7rem' }, children: imp.titulo })] })] }, imp.clave));
                                }) })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Al\u00EDcuota del ISAE / Impuesto Municipal (%)" }), _jsx("input", { className: "input mono", type: "number", min: 0, max: 100, step: "any", value: alicuotaMunicipal, onChange: (e) => setAlicuotaMunicipal(e.target.value), placeholder: "Ej. 1" })] }), _jsxs("div", { children: [_jsx("label", { style: etq, children: "Licencia municipal (RIM)" }), _jsx("input", { className: "input", type: "text", maxLength: 60, value: licenciaMunicipal, onChange: (e) => setLicenciaMunicipal(e.target.value), placeholder: "N\u00B0 de licencia de actividad econ\u00F3mica" })] }), _jsxs("div", { style: { gridColumn: '1 / -1', display: 'grid', gap: '.25rem' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', cursor: 'pointer', fontSize: '.86rem' }, children: [_jsx("input", { type: "checkbox", checked: imprimirOriginalYCopia, onChange: (e) => setImprimirOriginalYCopia(e.target.checked) }), _jsx("span", { children: "Imprimir el comprobante en Original y Copia (P\u00E1gina 1: Sujeto Retenido \u00B7 P\u00E1gina 2: Agente)" })] }), !imprimirOriginalYCopia ? (_jsxs("div", { className: "muted", style: { fontSize: '.76rem', marginLeft: '1.45rem', color: 'var(--primary, #f59e0b)' }, children: ["\u2139\uFE0F Modalidad configurada: ", _jsx("strong", { children: "Solo Original" }), " (emite 1 p\u00E1gina est\u00E1ndar sin duplicado)."] })) : (_jsx("div", { className: "muted", style: { fontSize: '.76rem', marginLeft: '1.45rem' }, children: "\u2139\uFE0F Modalidad est\u00E1ndar: emite 2 p\u00E1ginas (Original para el proveedor + Copia para el archivo del agente)." }))] })] })), _jsxs("div", { style: { display: 'flex', gap: '1rem', alignItems: 'center', padding: '.75rem .9rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', border: '1px solid var(--border)' }, children: [_jsx("div", { style: { width: '90px', height: '52px', borderRadius: '6px', overflow: 'hidden', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)', flexShrink: 0 }, children: logoUrl ? (_jsx("img", { src: logoUrl, alt: "Logo", style: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' } })) : (_jsx("span", { style: { fontSize: '.72rem', color: '#64748b', textAlign: 'center', fontWeight: 500, padding: '0 4px' }, children: "Sin logo" })) }), _jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [_jsx("label", { style: etq, children: "Logo de la empresa (comprobantes de retenci\u00F3n emitidos)" }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '.25rem' }, children: [_jsxs("label", { className: "btn btn-sm btn-ghost", style: { cursor: 'pointer', margin: 0, border: '1px solid var(--border)', display: 'inline-flex', alignItems: 'center', gap: '.35rem' }, children: [_jsxs("span", { children: ["\uD83D\uDCC1 ", subiendoLogo ? 'Cargando…' : (logoUrl ? 'Cambiar logo' : 'Subir logo (PNG/JPG)')] }), _jsx("input", { type: "file", accept: "image/png,image/jpeg,image/webp", style: { display: 'none' }, disabled: subiendoLogo, onChange: manejarArchivoLogo })] }), logoUrl && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: 'var(--danger, #ef4444)', border: '1px solid rgba(239, 68, 68, 0.3)' }, onClick: () => setLogoUrl(''), children: "\u2715 Quitar logo" }))] }), _jsx("div", { className: "muted", style: { fontSize: '.72rem', marginTop: '.3rem' }, children: esGt
                                    ? 'Logo oficial de SD-BIZ'
                                    : 'Sustituye al logo de SD-BIZ en los comprobantes PDF que emita esta empresa receptora.' })] })] }), error && _jsxs("div", { className: "aviso error sm", children: [_jsx("span", { className: "aviso-icono", children: "\u26A0\uFE0F" }), _jsx("div", { children: error })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', justifyContent: 'flex-end' }, children: [onClose && _jsx("button", { type: "button", className: "btn", onClick: onClose, disabled: guardando, children: "Cancelar" }), _jsx("button", { type: "submit", className: "btn btn-primary", disabled: guardando, children: guardando ? 'Guardando…' : (esEdicion ? 'Guardar' : 'Crear empresa') })] })] }));
}
