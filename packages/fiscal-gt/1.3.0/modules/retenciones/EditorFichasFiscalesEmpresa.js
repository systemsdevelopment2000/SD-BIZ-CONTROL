import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { Modal } from './../../shared/ui/Modal.js';
import { listEmpresasReceptoras, fichaFiscalEmpresaDisponible, guardarEmpresaReceptora, eliminarEmpresaReceptora, sincronizarEmpresasDesdeAdmin, } from './empresasReceptoras.repository.js';
import { esEmpresaGt } from './empresaActual.js';
import { EmpresaEditor } from './EmpresaEditor.js';
import { getConfigRetencion, guardarConfigRetencion } from './../libroFiscal/retencionesFiscal.repository.js';
import { listCondiciones, impuestosVigentesDeCondiciones, IMPUESTOS_CONFIG_EMPRESA, } from './../libroFiscal/agenteCondiciones.repository.js';
import { hoyVenezuela } from './../../shared/lib/rangosFecha.js';
export function EditorFichasFiscalesEmpresa({ puedeEditar, onEmpresaCambiada, }) {
    const [empresas, setEmpresas] = useState(null);
    const [disponible, setDisponible] = useState(null);
    const [sincronizando, setSincronizando] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [multiempresaActivo, setMultiempresaActivo] = useState(true);
    const [cfgRetencion, setCfgRetencion] = useState(null);
    const [condicionesTodas, setCondicionesTodas] = useState([]);
    const [creandoNueva, setCreandoNueva] = useState(false);
    const [empresaEditando, setEmpresaEditando] = useState(null);
    const [modoEditor, setModoEditor] = useState('completo');
    const cargar = useCallback(async () => {
        const [hay, lista, cfg, conds] = await Promise.all([
            fichaFiscalEmpresaDisponible().catch(() => false),
            listEmpresasReceptoras().catch(() => []),
            getConfigRetencion().catch(() => null),
            listCondiciones().catch(() => []),
        ]);
        setDisponible(hay);
        setCondicionesTodas(conds);
        if (cfg) {
            setMultiempresaActivo(cfg.multiempresaActivo !== false);
            setCfgRetencion(cfg);
        }
        const listaNormalizada = lista.map((e) => {
            if (esEmpresaGt(e) && cfg) {
                return {
                    ...e,
                    imprimirOriginalYCopia: cfg.imprimirOriginalYCopia === true,
                    esContribuyenteEspecial: cfg.esContribuyenteEspecial === true,
                };
            }
            return e;
        });
        setEmpresas(listaNormalizada);
    }, []);
    useEffect(() => {
        void cargar();
    }, [cargar]);
    const handleToggleMultiempresa = async (activo) => {
        try {
            const cfg = await getConfigRetencion();
            await guardarConfigRetencion({ ...cfg, multiempresaActivo: activo });
            setMultiempresaActivo(activo);
            toast(activo
                ? 'Modo Multi-Empresa activado: conmutador y buzones segregados disponibles.'
                : 'Modo Empresa Única activado: módulo anclado a SD-BIZ', 'info');
            onEmpresaCambiada?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al cambiar modo de operación.', 'error');
        }
    };
    const handleSincronizar = async () => {
        setSincronizando(true);
        try {
            const res = await sincronizarEmpresasDesdeAdmin();
            if (res.creadas > 0 || res.actualizadas > 0) {
                toast(`✅ ${res.creadas} empresa(s) importada(s) de Administración, ${res.actualizadas} actualizada(s).`, 'success');
            }
            else {
                toast(`Todas las empresas de Administración (${res.totalAdmin}) ya están sincronizadas.`, 'info');
            }
            await cargar();
            onEmpresaCambiada?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Error al sincronizar con Administración.', 'error');
        }
        finally {
            setSincronizando(false);
        }
    };
    const handleToggleActivo = async (emp) => {
        try {
            const nuevo = !emp.activo;
            await guardarEmpresaReceptora({
                id: emp.id,
                clave: emp.clave,
                nombre: emp.nombre,
                nombreCorto: emp.nombreCorto,
                rif: emp.rif,
                colorBadge: emp.colorBadge,
                activo: nuevo,
                orden: emp.orden,
            });
            setEmpresas((prev) => (prev ?? []).map((e) => (e.id === emp.id ? { ...e, activo: nuevo } : e)));
            toast(`Empresa ${emp.nombreCorto || emp.nombre} ${nuevo ? 'activada' : 'desactivada'}.`, 'info');
            onEmpresaCambiada?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cambiar el estado de la empresa.', 'error');
        }
    };
    const handleEliminar = async (emp) => {
        if (esEmpresaGt(emp)) {
            toast('SD-BIZ es la empresa base del sistema y no puede eliminarse.', 'warning');
            return;
        }
        if (!window.confirm(`¿Seguro que deseas eliminar a «${emp.nombreCorto || emp.nombre}»? Si tiene facturas asociadas en el buzón, la base requerirá desactivarla.`)) {
            return;
        }
        try {
            await eliminarEmpresaReceptora(emp.id);
            setEmpresas((prev) => (prev ?? []).filter((e) => e.id !== emp.id));
            toast(`Empresa ${emp.nombreCorto || emp.nombre} eliminada correctamente.`, 'success');
            onEmpresaCambiada?.();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo eliminar la empresa.', 'error');
        }
    };
    const empresasFiltradas = useMemo(() => {
        if (!empresas)
            return [];
        if (!busqueda.trim())
            return empresas;
        const q = busqueda.trim().toLowerCase();
        return empresas.filter((e) => e.nombre.toLowerCase().includes(q) ||
            (e.nombreCorto && e.nombreCorto.toLowerCase().includes(q)) ||
            e.rif.toLowerCase().includes(q) ||
            (e.municipio && e.municipio.toLowerCase().includes(q)));
    }, [empresas, busqueda]);
    if (empresas === null)
        return _jsx("p", { className: "muted", children: "Cargando empresas\u2026" });
    if (disponible === false) {
        return (_jsx("p", { className: "muted", children: "La configuraci\u00F3n fiscal por empresa estar\u00E1 disponible cuando la base traiga sus campos. Por ahora el m\u00F3dulo trabaja con una sola empresa." }));
    }
    return (_jsxs("div", { style: { display: 'grid', gap: '1rem' }, children: [_jsx("div", { className: "card", style: {
                    background: multiempresaActivo ? 'rgba(245, 158, 11, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                    border: `1.5px solid ${multiempresaActivo ? 'var(--primary, #f59e0b)' : 'var(--border)'}`,
                    padding: '.85rem 1.15rem',
                    borderRadius: '10px',
                }, children: _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.8rem' }, children: [_jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { style: { fontSize: '1.25rem' }, children: "\uD83C\uDF10" }), _jsxs("strong", { style: { fontSize: '.95rem', color: '#f8fafc' }, children: ["Gobernanza del Modo de Operaci\u00F3n: ", multiempresaActivo ? 'Multi-Empresa Activo' : 'Empresa Única (Single-Empresa)'] })] }), _jsx("p", { className: "muted", style: { margin: '.25rem 0 0', fontSize: '.8rem', maxWidth: '650px', lineHeight: 1.4 }, children: multiempresaActivo
                                        ? 'El módulo opera con selector de empresas, segregación de buzón móvil y libros fiscales independientes para cada RIF.'
                                        : 'El módulo opera anclado exclusivamente a SD-BIZ (Empresa Base). Se oculta el banner de cambio de empresa en la vista principal para simplificar la interfaz.' })] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', cursor: puedeEditar ? 'pointer' : 'default', fontWeight: 700, fontSize: '.88rem', color: '#f8fafc' }, children: [_jsx("input", { type: "checkbox", checked: multiempresaActivo, disabled: !puedeEditar, onChange: (e) => void handleToggleMultiempresa(e.target.checked), style: { width: '18px', height: '18px', accentColor: 'var(--primary, #f59e0b)', cursor: 'pointer' } }), _jsx("span", { children: multiempresaActivo ? 'Multi-Empresa Activado' : 'Empresa Única' })] })] }) }), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '.8rem' }, children: [_jsxs("div", { children: [_jsxs("h3", { style: { margin: '0 0 .3rem', fontSize: '1.05rem', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '.45rem' }, children: [_jsx("span", { children: "\uD83C\uDFE2" }), " Cat\u00E1logo y Fichas Fiscales de Empresas"] }), _jsxs("p", { className: "muted", style: { margin: 0, fontSize: '.84rem', maxWidth: '650px' }, children: ["Gestiona las empresas que act\u00FAan como agentes de retenci\u00F3n. Puedes preconfigurarlas trayendo en 1 clic las empresas de ", _jsx("strong", { style: { color: '#f8fafc' }, children: "Administraci\u00F3n" }), " o administrarlas individualmente."] })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }, children: [puedeEditar && (_jsx("button", { type: "button", className: "btn btn-sm", onClick: handleSincronizar, disabled: sincronizando, style: {
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '.35rem',
                                    background: 'rgba(245, 158, 11, 0.1)',
                                    border: '1px solid var(--primary, #f59e0b)',
                                    color: 'var(--primary, #f59e0b)',
                                    fontWeight: 600,
                                }, title: "Importar y actualizar autom\u00E1ticamente empresas desde el m\u00F3dulo de Administraci\u00F3n", children: _jsx("span", { children: sincronizando ? '⏳ Sincronizando…' : '🔄 Sincronizar desde Administración' }) })), puedeEditar && !creandoNueva && !empresaEditando && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => {
                                    setCreandoNueva(true);
                                    setEmpresaEditando(null);
                                    setModoEditor('completo');
                                }, children: "\u2795 Nueva empresa" }))] })] }), (creandoNueva || empresaEditando) && (_jsxs(Modal, { title: creandoNueva
                    ? '✨ Crear nueva empresa receptora'
                    : modoEditor === 'fiscal'
                        ? `🌐 Ficha fiscal · ${empresaEditando?.nombreCorto || empresaEditando?.nombre}`
                        : `✏️ Editar empresa · ${empresaEditando?.nombreCorto || empresaEditando?.nombre}`, size: "lg", className: "modal-empresa-popup", onClose: () => {
                    setCreandoNueva(false);
                    setEmpresaEditando(null);
                }, children: [_jsx("style", { children: `
            .modal-backdrop.modal-empresa-popup-backdrop {
              z-index: 10050 !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              padding: 1.5rem !important;
            }
            .modal.modal-empresa-popup {
              z-index: 10051 !important;
              width: min(740px, calc(100vw - 2.5rem)) !important;
              max-width: min(740px, calc(100vw - 2.5rem)) !important;
              height: auto !important;
              max-height: min(85vh, 680px) !important;
              border-radius: 14px !important;
              border: 1.5px solid var(--primary, #f59e0b) !important;
              box-shadow: 0 25px 70px rgba(0, 0, 0, 0.85) !important;
              margin: auto !important;
              display: flex !important;
              flex-direction: column !important;
              overflow: hidden !important;
            }
            .modal.modal-empresa-popup .modal-body {
              max-height: calc(85vh - 110px) !important;
              overflow-y: auto !important;
              padding: 1.25rem 1.4rem !important;
            }
          ` }), empresaEditando && (_jsxs("div", { style: {
                            display: 'flex',
                            gap: '.5rem',
                            marginBottom: '1rem',
                            paddingBottom: '.6rem',
                            borderBottom: '1px solid var(--border)',
                            flexWrap: 'wrap',
                        }, children: [_jsx("button", { type: "button", className: `btn btn-sm ${modoEditor === 'completo' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoEditor('completo'), children: "\u270F\uFE0F Identidad y Contacto" }), _jsx("button", { type: "button", className: `btn btn-sm ${modoEditor === 'fiscal' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoEditor('fiscal'), children: "\uD83C\uDF10 Ficha fiscal (ISAE, Licencia, Comprobantes)" })] })), _jsx(EmpresaEditor, { empresa: empresaEditando ?? undefined, modo: modoEditor, configGt: cfgRetencion, onGuardada: (guardada) => {
                            toast(`Empresa «${guardada.nombreCorto || guardada.nombre}» guardada con éxito.`, 'success');
                            setCreandoNueva(false);
                            setEmpresaEditando(null);
                            void cargar();
                            onEmpresaCambiada?.();
                        }, onClose: () => {
                            setCreandoNueva(false);
                            setEmpresaEditando(null);
                        } })] })), empresas.length > 0 && (_jsxs("div", { style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '.7rem',
                    flexWrap: 'wrap',
                    padding: '.55rem .8rem',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap' }, children: [_jsxs("span", { style: { fontSize: '.84rem', fontWeight: 600, color: '#f8fafc' }, children: [empresas.length, " ", empresas.length === 1 ? 'empresa configurada' : 'empresas configuradas'] }), _jsx("span", { style: { color: '#94a3b8', fontSize: '.78rem' }, children: "\u2022" }), _jsxs("span", { style: { fontSize: '.78rem', color: '#22c55e', fontWeight: 600 }, children: [empresas.filter((e) => e.activo).length, " activas"] }), empresas.some((e) => !e.activo) && (_jsxs("span", { style: { fontSize: '.78rem', color: '#94a3b8' }, children: ["(", empresas.filter((e) => !e.activo).length, " desactivadas)"] }))] }), _jsx("div", { style: { minWidth: '220px', flex: '0 1 280px' }, children: _jsx("input", { type: "text", className: "input sm", style: { width: '100%' }, placeholder: "\uD83D\uDD0D Buscar por nombre o RIF\u2026", value: busqueda, onChange: (e) => setBusqueda(e.target.value) }) })] })), empresas.length === 0 ? (_jsxs("div", { style: {
                    textAlign: 'center',
                    padding: '2.5rem 1rem',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '8px',
                    border: '1px dashed var(--border)',
                }, children: [_jsx("div", { style: { fontSize: '2rem', marginBottom: '.4rem' }, children: "\uD83C\uDFE2" }), _jsx("p", { style: { fontWeight: 600, margin: '0 0 .5rem', color: '#f8fafc' }, children: "No hay empresas cargadas en el m\u00F3dulo de Retenciones" }), _jsx("p", { className: "muted", style: { fontSize: '.84rem', margin: '0 0 1rem' }, children: "Puedes preconfigurarlas autom\u00E1ticamente trayendo las empresas ya existentes en Administraci\u00F3n." }), puedeEditar && (_jsx("button", { type: "button", className: "btn btn-primary", onClick: handleSincronizar, disabled: sincronizando, children: "\uD83D\uDD04 Sincronizar desde Administraci\u00F3n" }))] })) : empresasFiltradas.length === 0 ? (_jsxs("div", { style: { textAlign: 'center', padding: '2rem', color: '#94a3b8' }, children: ["No se encontraron empresas con el t\u00E9rmino \u00AB", busqueda, "\u00BB."] })) : (_jsx("div", { style: { display: 'grid', gap: '.7rem' }, children: empresasFiltradas.map((e) => {
                    const esGt = esEmpresaGt(e);
                    const esActiva = e.activo;
                    return (_jsxs("div", { className: "card", style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '.8rem',
                            flexWrap: 'wrap',
                            padding: '.85rem 1rem',
                            opacity: esActiva ? 1 : 0.65,
                        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.75rem', flex: '1 1 340px' }, children: [e.logoUrl ? (_jsx("div", { style: {
                                            width: '44px',
                                            height: '28px',
                                            borderRadius: '4px',
                                            background: '#ffffff',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            overflow: 'hidden',
                                            border: '1px solid rgba(255, 255, 255, 0.15)',
                                            padding: '1px',
                                            flexShrink: 0,
                                        }, title: "Logo propio cargado", children: _jsx("img", { src: e.logoUrl, alt: "Logo", style: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' } }) })) : (_jsx("div", { style: {
                                            width: '12px',
                                            height: '12px',
                                            borderRadius: '50%',
                                            background: e.colorBadge || '#2563eb',
                                            flexShrink: 0,
                                        }, title: `Color identificador: ${e.colorBadge}` })), _jsxs("div", { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { style: { fontSize: '.94rem', color: '#f8fafc' }, children: e.nombreCorto || e.nombre }), !esActiva && (_jsx("span", { style: {
                                                            fontSize: '.66rem',
                                                            color: '#94a3b8',
                                                            background: 'rgba(255, 255, 255, 0.05)',
                                                            padding: '1px 6px',
                                                            borderRadius: '4px',
                                                        }, children: "Desactivada" })), _jsx("span", { style: {
                                                            fontSize: '.68rem',
                                                            color: esGt ? '#94a3b8' : 'var(--info, #38bdf8)',
                                                            background: esGt ? 'rgba(255, 255, 255, 0.03)' : 'rgba(56, 189, 248, 0.1)',
                                                            padding: '1px 6px',
                                                            borderRadius: '4px',
                                                        }, children: esGt ? '🛒 Compras + 📱 Buzón' : '📱 Solo Buzón Móvil' }), _jsx("span", { style: {
                                                            fontSize: '.68rem',
                                                            color: e.imprimirOriginalYCopia === false ? 'var(--primary, #f59e0b)' : '#94a3b8',
                                                            background: e.imprimirOriginalYCopia === false ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                                                            border: `1px solid ${e.imprimirOriginalYCopia === false ? 'rgba(245, 158, 11, 0.3)' : 'rgba(255, 255, 255, 0.06)'}`,
                                                            padding: '1px 6px',
                                                            borderRadius: '4px',
                                                        }, title: e.imprimirOriginalYCopia === false ? 'Comprobante configurado en Solo Original (1 página)' : 'Comprobante configurado en Original y Copia (2 páginas)', children: e.imprimirOriginalYCopia === false ? '📄 Solo Original' : '📑 Original y Copia' })] }), _jsxs("div", { style: { fontSize: '.78rem', color: '#94a3b8', marginTop: '.2rem' }, children: [_jsx("span", { children: e.nombre }), " \u00B7 ", _jsx("code", { style: { fontSize: '.75rem', color: '#cbd5e1' }, children: e.rif }), e.municipio && _jsxs("span", { children: [" \u00B7 Municipio: ", e.municipio] }), e.alicuotaMunicipal != null && _jsxs("span", { children: [" \u00B7 ISAE: ", e.alicuotaMunicipal, "%"] })] }), (() => {
                                                const condsEmp = condicionesTodas.filter((c) => esGt
                                                    ? (!c.empresaId || esEmpresaGt({ id: c.empresaId }))
                                                    : (c.empresaId === e.id || c.empresaId === e.clave));
                                                const impEmp = impuestosVigentesDeCondiciones(condsEmp, e.esContribuyenteEspecial === true, hoyVenezuela(), esGt && cfgRetencion ? {
                                                    ISLR: cfgRetencion.retieneIslr !== false,
                                                    MUNICIPAL: cfgRetencion.retieneMunicipal === true,
                                                    IVA: cfgRetencion.esContribuyenteEspecial === true,
                                                    IGTF: cfgRetencion.esContribuyenteEspecial === true,
                                                    ESTADAL: cfgRetencion.retieneEstadal === true,
                                                } : undefined);
                                                const activosLista = IMPUESTOS_CONFIG_EMPRESA.filter((x) => impEmp[x.clave]);
                                                const mismatch = e.esContribuyenteEspecial !== true && (impEmp.IVA || impEmp.IGTF);
                                                return (_jsxs("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '.3rem' }, children: [_jsx("span", { style: {
                                                                fontSize: '.66rem',
                                                                fontWeight: 700,
                                                                padding: '1px 6px',
                                                                borderRadius: 4,
                                                                background: e.esContribuyenteEspecial ? 'rgba(234, 179, 8, 0.14)' : 'rgba(56, 189, 248, 0.1)',
                                                                color: e.esContribuyenteEspecial ? '#eab308' : '#38bdf8',
                                                            }, children: e.esContribuyenteEspecial ? '⭐ Especial' : '🏢 Ordinario' }), activosLista.map((x) => (_jsx("span", { style: {
                                                                fontSize: '.65rem',
                                                                fontWeight: 600,
                                                                padding: '1px 6px',
                                                                borderRadius: 4,
                                                                background: mismatch && x.requiereEspecialHabitual ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.12)',
                                                                color: mismatch && x.requiereEspecialHabitual ? '#f59e0b' : '#10b981',
                                                                border: mismatch && x.requiereEspecialHabitual ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(16, 185, 129, 0.25)',
                                                            }, children: x.corto }, x.clave))), mismatch && (_jsx("span", { style: { fontSize: '.66rem', color: '#f59e0b', fontWeight: 600 }, children: "\u26A0\uFE0F Revisar en Ficha fiscal" }))] }));
                                            })()] })] }), puedeEditar && (_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-xs", onClick: () => {
                                            setEmpresaEditando(e);
                                            setCreandoNueva(false);
                                            setModoEditor('completo');
                                        }, title: "Editar RIF, Raz\u00F3n Social, datos de contacto y ficha fiscal", children: "\u270F\uFE0F Editar datos" }), _jsx("button", { type: "button", className: "btn btn-xs", onClick: () => {
                                            setEmpresaEditando(e);
                                            setCreandoNueva(false);
                                            setModoEditor('fiscal');
                                        }, title: "Configuraci\u00F3n de al\u00EDcuota municipal (ISAE), licencia y comprobantes", children: "\uD83C\uDF10 Ficha fiscal" }), _jsx("button", { type: "button", className: "btn btn-xs", onClick: () => void handleToggleActivo(e), title: esActiva ? 'Desactivar empresa' : 'Activar empresa', children: esActiva ? 'Desactivar' : 'Activar' }), !esGt && (_jsx("button", { type: "button", className: "btn btn-xs", style: { color: '#ef4444' }, onClick: () => void handleEliminar(e), title: "Eliminar empresa (solo si no tiene facturas)", children: "\uD83D\uDDD1\uFE0F" }))] }))] }, e.id));
                }) }))] }));
}
