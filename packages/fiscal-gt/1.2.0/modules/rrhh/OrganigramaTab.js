import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from './../../shared/ui/Toast.js';
import { Modal } from './../../shared/ui/Modal.js';
import { listDepartamentos } from './catalogos.js';
import { listPersonal } from './personal.repository.js';
import { construirOrganigramaDesdeNomina, contarIntegrantesOrganigrama, eliminarNodoYSubarbol, esDescendiente, estructuraComparacionDepartamento, hijosDe, moverNodoOrden, nombreCompletoPersonal, resumirCambioOrganigrama, rutaJerarquiaNodo, sincronizarOrganigramaConNomina, } from './organigrama.js';
import { cargarOrganigrama, guardarOrganigrama } from './organigrama.repository.js';
import { exportarOrganigramaImagen, exportarOrganigramaPdf, } from './organigramaExport.js';
const PALETA_NODOS = {
    amber: {
        border: 'rgba(245, 158, 11, 0.72)',
        headerBg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(217, 119, 6, 0.16))',
        badgeBg: 'rgba(245, 158, 11, 0.2)',
        text: '#fbbf24',
    },
    blue: {
        border: 'rgba(59, 130, 246, 0.55)',
        headerBg: 'linear-gradient(135deg, rgba(59, 130, 246, 0.24), rgba(37, 99, 235, 0.12))',
        badgeBg: 'rgba(59, 130, 246, 0.18)',
        text: '#60a5fa',
    },
    emerald: {
        border: 'rgba(16, 185, 129, 0.55)',
        headerBg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(5, 150, 105, 0.12))',
        badgeBg: 'rgba(16, 185, 129, 0.18)',
        text: '#34d399',
    },
    purple: {
        border: 'rgba(168, 85, 247, 0.55)',
        headerBg: 'linear-gradient(135deg, rgba(168, 85, 247, 0.24), rgba(147, 51, 234, 0.12))',
        badgeBg: 'rgba(168, 85, 247, 0.18)',
        text: '#c084fc',
    },
    rose: {
        border: 'rgba(244, 63, 94, 0.55)',
        headerBg: 'linear-gradient(135deg, rgba(244, 63, 94, 0.24), rgba(225, 29, 72, 0.12))',
        badgeBg: 'rgba(244, 63, 94, 0.18)',
        text: '#fb7185',
    },
    slate: {
        border: 'rgba(148, 163, 184, 0.45)',
        headerBg: 'linear-gradient(135deg, rgba(148, 163, 184, 0.2), rgba(100, 116, 139, 0.1))',
        badgeBg: 'rgba(148, 163, 184, 0.18)',
        text: '#cbd5e1',
    },
};
const LABEL_NIVEL = {
    direccion: 'Dirección General',
    gerencia: 'Gerencia / División',
    departamento: 'Departamento',
    subarea: 'Sub-área / Equipo',
};
function formatearFechaHora(iso) {
    if (!iso)
        return '—';
    try {
        return new Intl.DateTimeFormat('es-VE', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(new Date(iso));
    }
    catch {
        return iso;
    }
}
export function OrganigramaTab({ empresa, empresaNombre, canWrite, actor, actorName }) {
    const [data, setData] = useState(null);
    const [personalActivo, setPersonalActivo] = useState([]);
    const [departamentos, setDepartamentos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [estilo, setEstilo] = useState('jerarquico');
    const [modoEdicion, setModoEdicion] = useState(false);
    const [sinGuardar, setSinGuardar] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [exportando, setExportando] = useState(null);
    const [zoom, setZoom] = useState(1);
    const [notaCambio, setNotaCambio] = useState('');
    const [focoNodoId, setFocoNodoId] = useState(null);
    const [mostrarEquipos, setMostrarEquipos] = useState(true);
    const [modoComparar, setModoComparar] = useState(false);
    const [compararIds, setCompararIds] = useState([]);
    const [nodoEditando, setNodoEditando] = useState(null);
    const [esNuevoNodo, setEsNuevoNodo] = useState(false);
    const [verHistorial, setVerHistorial] = useState(false);
    const [verVistaPrevia, setVerVistaPrevia] = useState(false);
    const [confirmacion, setConfirmacion] = useState(null);
    const lienzoRef = useRef(null);
    const cargarTodo = useCallback(async () => {
        setCargando(true);
        try {
            const [guardado, listaPersonal, listaDeptos] = await Promise.all([
                cargarOrganigrama(empresa),
                listPersonal(true, empresa).catch(() => []),
                listDepartamentos().catch(() => []),
            ]);
            setPersonalActivo(listaPersonal);
            setDepartamentos(listaDeptos);
            if (guardado) {
                setData(guardado);
                setEstilo(guardado.estiloPreferido || 'jerarquico');
            }
            else {
                const auto = construirOrganigramaDesdeNomina(empresa, listaPersonal, listaDeptos);
                setData(auto);
                setEstilo(auto.estiloPreferido);
            }
            setSinGuardar(false);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo cargar el organigrama', 'error');
        }
        finally {
            setCargando(false);
        }
    }, [empresa]);
    useEffect(() => {
        void cargarTodo();
    }, [cargarTodo]);
    const actualizarData = (updater) => {
        setData((prev) => (prev ? updater(prev) : prev));
        setSinGuardar(true);
    };
    const cambiarEstilo = (nuevo) => {
        setEstilo(nuevo);
        setData((prev) => (prev ? { ...prev, estiloPreferido: nuevo } : prev));
        if (modoEdicion)
            setSinGuardar(true);
    };
    const handleSincronizarNomina = () => {
        if (!data)
            return;
        const { data: synced, agregados } = sincronizarOrganigramaConNomina(data, personalActivo, departamentos);
        setData(synced);
        if (agregados > 0) {
            setSinGuardar(true);
            toast(`Se incorporaron ${agregados} elemento(s) nuevo(s) desde la nómina activa.`, 'success');
        }
        else {
            toast('El organigrama ya incluye a todo el personal activo de la nómina.', 'info');
        }
    };
    const handleRestablecerDesdeNomina = () => {
        if (!data)
            return;
        setConfirmacion({
            titulo: '↺ Restablecer desde nómina',
            mensaje: '¿Reconstruir el organigrama desde cero usando la nómina activa (con el responsable de gerencia como Director General)? Podrás revisar antes de guardar.',
            labelConfirmar: 'Sí, reconstruir',
            onConfirm: () => {
                const auto = construirOrganigramaDesdeNomina(empresa, personalActivo, departamentos);
                setData({
                    ...auto,
                    estiloPreferido: estilo,
                    historial: data.historial,
                    updatedAt: data.updatedAt,
                    updatedBy: data.updatedBy,
                    updatedByName: data.updatedByName,
                });
                setSinGuardar(true);
                toast('Organigrama reconstruido desde la nómina. Pulsa "Guardar modificación" para confirmar.', 'info');
            },
        });
    };
    const handleGuardar = async () => {
        if (!data)
            return;
        setGuardando(true);
        try {
            const resumen = resumirCambioOrganigrama(data.nodos, notaCambio);
            const { data: guardado, remotoOk } = await guardarOrganigrama(empresa, { ...data, estiloPreferido: estilo }, actor, actorName, resumen);
            setData(guardado);
            setSinGuardar(false);
            setNotaCambio('');
            toast(remotoOk
                ? 'Organigrama guardado y registrado en el historial.'
                : 'Guardado localmente (no se pudo sincronizar con Supabase).', remotoOk ? 'success' : 'info');
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar el organigrama', 'error');
        }
        finally {
            setGuardando(false);
        }
    };
    const abrirNuevoNodo = (parentId, nivel = 'departamento') => {
        if (!data)
            return;
        const orden = hijosDe(data.nodos, parentId).length;
        setEsNuevoNodo(true);
        setNodoEditando({
            id: `area-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            parentId,
            nivel,
            departamento: '',
            tituloCargo: 'RESPONSABLE DE ÁREA',
            responsable: 'POR ASIGNAR',
            responsablePersonalId: null,
            color: 'blue',
            orden,
            integrantes: [],
            nota: null,
        });
    };
    const abrirEditarNodo = (nodo) => {
        setEsNuevoNodo(false);
        setNodoEditando({
            ...nodo,
            integrantes: nodo.integrantes.map((i) => ({ ...i })),
        });
    };
    const guardarNodoModal = (nodo) => {
        if (!nodo.departamento.trim()) {
            toast('Indica el nombre del departamento o área.', 'error');
            return;
        }
        const limpio = {
            ...nodo,
            departamento: nodo.departamento.trim().toUpperCase(),
            tituloCargo: nodo.tituloCargo.trim().toUpperCase() || 'RESPONSABLE',
            responsable: nodo.responsable.trim().toUpperCase() || 'POR ASIGNAR',
            nota: nodo.nota?.trim() || null,
        };
        actualizarData((prev) => ({
            ...prev,
            nodos: esNuevoNodo
                ? [...prev.nodos, limpio]
                : prev.nodos.map((n) => (n.id === limpio.id ? limpio : n)),
        }));
        setNodoEditando(null);
    };
    const eliminarNodo = (nodo) => {
        if (nodo.parentId === null) {
            toast('El nodo raíz (Dirección General) no se puede eliminar; puedes editarlo.', 'error');
            return;
        }
        setConfirmacion({
            titulo: '🗑 Eliminar área',
            mensaje: `¿Eliminar "${nodo.departamento}" y sus sub-áreas del organigrama?`,
            labelConfirmar: 'Eliminar',
            peligro: true,
            onConfirm: () => {
                actualizarData((prev) => ({
                    ...prev,
                    nodos: eliminarNodoYSubarbol(prev.nodos, nodo.id),
                }));
            },
        });
    };
    const capturarParaExportar = async (fn, tipo) => {
        if (!lienzoRef.current)
            return;
        setExportando(tipo);
        const zoomPrevio = zoom;
        try {
            if (zoom !== 1)
                setZoom(1);
            await new Promise((r) => setTimeout(r, 120));
            await fn(lienzoRef.current);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo exportar el organigrama', 'error');
        }
        finally {
            if (zoomPrevio !== 1)
                setZoom(zoomPrevio);
            setExportando(null);
        }
    };
    const fechaArchivo = new Date().toISOString().slice(0, 10);
    const baseArchivo = `Organigrama_${empresa}_${fechaArchivo}`;
    const handleVistaPrevia = () => {
        setVerVistaPrevia(true);
    };
    const handleDescargarPng = () => capturarParaExportar((el) => exportarOrganigramaImagen(el, `${baseArchivo}.png`), 'png');
    const handleDescargarPdf = () => capturarParaExportar((el) => exportarOrganigramaPdf(el, `${baseArchivo}.pdf`), 'pdf');
    const raices = useMemo(() => (data ? hijosDe(data.nodos, null) : []), [data]);
    const totalAreas = data?.nodos.length ?? 0;
    const totalColaboradores = useMemo(() => (data ? contarIntegrantesOrganigrama(data.nodos) : 0), [data]);
    const rutaFoco = useMemo(() => (data ? rutaJerarquiaNodo(data.nodos, focoNodoId) : rutaJerarquiaNodo([], null)), [data, focoNodoId]);
    const nodosComparables = useMemo(() => {
        if (!data)
            return [];
        return data.nodos
            .filter((n) => n.parentId !== null)
            .sort((a, b) => a.orden - b.orden || a.departamento.localeCompare(b.departamento, 'es-VE'));
    }, [data]);
    const comparaciones = useMemo(() => {
        if (!data || !modoComparar)
            return [];
        return compararIds
            .map((id) => estructuraComparacionDepartamento(data.nodos, id))
            .filter((x) => x !== null);
    }, [data, modoComparar, compararIds]);
    useEffect(() => {
        if (!focoNodoId)
            return;
        const onKey = (e) => {
            if (e.key === 'Escape' && !nodoEditando && !verHistorial && !verVistaPrevia) {
                setFocoNodoId(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [focoNodoId, nodoEditando, verHistorial, verVistaPrevia]);
    const toggleCompararModo = () => {
        setModoComparar((prev) => {
            const next = !prev;
            if (next && compararIds.length === 0 && nodosComparables.length >= 2) {
                setCompararIds([nodosComparables[0].id, nodosComparables[1].id]);
            }
            else if (next && compararIds.length === 0 && nodosComparables.length === 1) {
                setCompararIds([nodosComparables[0].id]);
            }
            return next;
        });
    };
    const toggleNodoComparacion = (id) => {
        setCompararIds((prev) => {
            if (prev.includes(id))
                return prev.filter((x) => x !== id);
            if (prev.length >= 3)
                return [...prev.slice(1), id];
            return [...prev, id];
        });
    };
    const toggleFocoNodo = (id) => {
        setFocoNodoId((prev) => (prev === id ? null : id));
    };
    if (cargando || !data) {
        return (_jsx("div", { className: "card", style: { padding: '1.5rem' }, children: _jsx("p", { className: "muted", children: "Cargando organigrama de departamentos desde la n\u00F3mina\u2026" }) }));
    }
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '1rem' }, children: [_jsxs("div", { className: "card", style: { padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '.85rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }, children: [_jsxs("div", { children: [_jsxs("h2", { style: { margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '.5rem' }, children: [_jsx("span", { children: "\uD83C\uDFDB" }), _jsxs("span", { children: ["ORGANIGRAMA DE DEPARTAMENTOS \u00B7 ", empresa] })] }), _jsxs("div", { className: "muted", style: { fontSize: '.85rem', marginTop: '.25rem', display: 'flex', gap: '.75rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsxs("span", { children: [totalAreas, " \u00E1reas / niveles"] }), _jsx("span", { children: "\u00B7" }), _jsxs("span", { children: [totalColaboradores, " colaboradores en estructura"] }), _jsx("span", { children: "\u00B7" }), data.updatedAt ? (_jsxs("span", { style: { color: '#fbbf24' }, children: ["\uD83D\uDD52 \u00DAltima modificaci\u00F3n: ", _jsx("strong", { children: data.updatedByName || data.updatedBy || 'Sistema' }), " \u00B7 ", formatearFechaHora(data.updatedAt)] })) : (_jsx("span", { children: "Generado autom\u00E1ticamente desde la n\u00F3mina activa" }))] })] }), _jsxs("div", { style: { display: 'flex', gap: '.45rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsxs("div", { className: "view-toggle", role: "group", "aria-label": "Estilo del organigrama", style: { margin: 0 }, children: [_jsx("button", { type: "button", className: estilo === 'jerarquico' ? 'active' : '', onClick: () => cambiarEstilo('jerarquico'), children: "\uD83C\uDFDB Jer\u00E1rquico" }), _jsx("button", { type: "button", className: estilo === 'escalar' ? 'active' : '', onClick: () => cambiarEstilo('escalar'), children: "\uD83E\uDE9C Escalar" })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: handleVistaPrevia, disabled: exportando !== null, children: "\uD83D\uDC41 Vista previa" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void handleDescargarPng(), disabled: exportando !== null, children: exportando === 'png' ? '⏳ PNG…' : '🖼 Imagen (PNG)' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void handleDescargarPdf(), disabled: exportando !== null, children: exportando === 'pdf' ? '⏳ PDF…' : '📄 PDF' }), _jsxs("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setVerHistorial(true), children: ["\uD83D\uDCDC Registro (", data.historial.length, ")"] }), _jsx("button", { type: "button", className: `btn btn-sm ${modoComparar ? 'btn-primary' : 'btn-ghost'}`, onClick: toggleCompararModo, disabled: nodosComparables.length === 0, title: "Comparar estructura jer\u00E1rquica y n\u00F3mina de departamentos lado a lado", children: "\u2696\uFE0F Comparar" }), canWrite && (_jsx("button", { type: "button", className: `btn btn-sm ${modoEdicion ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoEdicion((v) => !v), children: modoEdicion ? '✓ Listo' : '✏ Modificar' }))] })] }), (modoEdicion || sinGuardar) && canWrite && (_jsxs("div", { style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '.75rem',
                            flexWrap: 'wrap',
                            padding: '.75rem .9rem',
                            borderRadius: '10px',
                            background: sinGuardar ? 'rgba(245, 158, 11, 0.12)' : 'rgba(148, 163, 184, 0.08)',
                            border: `1px solid ${sinGuardar ? 'rgba(245, 158, 11, 0.45)' : 'var(--border)'}`,
                        }, children: [_jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => abrirNuevoNodo(raices[0]?.id ?? null, 'departamento'), children: "\u2795 Agregar departamento / \u00E1rea" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: handleSincronizarNomina, children: "\u21BB Sincronizar n\u00F3mina" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: handleRestablecerDesdeNomina, children: "\u21BA Restablecer desde n\u00F3mina" })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 280px', justifyContent: 'flex-end' }, children: [_jsx("input", { type: "text", className: "input", value: notaCambio, onChange: (e) => setNotaCambio(e.target.value), placeholder: "Detalle opcional del cambio (para el registro)\u2026", style: { minWidth: '220px', maxWidth: '340px', flex: '1 1 200px', fontSize: '.85rem' } }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => void handleGuardar(), disabled: guardando, children: guardando ? '⏳ Guardando…' : sinGuardar ? '💾 Guardar modificación*' : '💾 Guardar modificación' })] })] })), _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap', fontSize: '.82rem' }, children: [_jsx("span", { className: "muted", children: estilo === 'jerarquico'
                                    ? 'Vista macro → micro · Haz clic en cualquier departamento para resaltar su ruta jerárquica y atenuar el resto.'
                                    : 'Vista escalar · Haz clic en un área para resaltar su cadena de mando y sub-áreas.' }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setMostrarEquipos((v) => !v), title: "Mostrar u ocultar listas de integrantes dentro de las tarjetas", children: mostrarEquipos ? '👥 Ocultar equipos' : '👥 Ver equipos' }), _jsx("span", { className: "muted", style: { marginLeft: '.2rem' }, children: "Zoom:" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setZoom((z) => Math.max(0.55, +(z - 0.1).toFixed(2))), children: "\u2212" }), _jsxs("span", { className: "mono", style: { minWidth: '44px', textAlign: 'center' }, children: [Math.round(zoom * 100), "%"] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2))), children: "+" }), zoom !== 1 && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setZoom(1), children: "100%" }))] })] }), rutaFoco.activo && rutaFoco.nodoSeleccionado && (_jsxs("div", { style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '.65rem',
                            flexWrap: 'wrap',
                            padding: '.6rem .85rem',
                            borderRadius: '10px',
                            background: 'rgba(245, 158, 11, 0.12)',
                            border: '1px solid rgba(245, 158, 11, 0.45)',
                        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap', fontSize: '.84rem' }, children: [_jsx("span", { style: { fontWeight: 700, color: '#fbbf24' }, children: "\uD83C\uDFAF Ruta jer\u00E1rquica:" }), rutaFoco.breadcrumb.map((b, idx) => (_jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem' }, children: [idx > 0 && _jsx("span", { className: "muted", children: "\u203A" }), _jsx("button", { type: "button", onClick: () => setFocoNodoId(b.id), style: {
                                                    background: b.id === rutaFoco.nodoSeleccionado?.id ? 'rgba(245, 158, 11, 0.28)' : 'rgba(148, 163, 184, 0.14)',
                                                    color: b.id === rutaFoco.nodoSeleccionado?.id ? '#fde68a' : '#e2e8f0',
                                                    border: `1px solid ${b.id === rutaFoco.nodoSeleccionado?.id ? 'rgba(245, 158, 11, 0.65)' : 'rgba(148, 163, 184, 0.25)'}`,
                                                    borderRadius: '999px',
                                                    padding: '.15rem .55rem',
                                                    fontSize: '.78rem',
                                                    fontWeight: 700,
                                                    cursor: 'pointer',
                                                }, children: b.departamento })] }, b.id))), rutaFoco.descendientesIds.size > 0 && (_jsxs("span", { className: "muted", style: { fontSize: '.78rem', marginLeft: '.25rem' }, children: ["(+", rutaFoco.descendientesIds.size, " sub-\u00E1rea", rutaFoco.descendientesIds.size === 1 ? '' : 's', ")"] }))] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setFocoNodoId(null), children: "\u2715 Mostrar todo" })] }))] }), modoComparar && (_jsxs("div", { className: "card", style: { padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '.85rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap' }, children: [_jsxs("div", { children: [_jsx("h3", { style: { margin: 0, fontSize: '1rem', fontWeight: 700 }, children: "\u2696\uFE0F Comparador de Estructura por Departamento" }), _jsx("div", { className: "muted", style: { fontSize: '.82rem', marginTop: '.15rem' }, children: "Selecciona hasta 3 departamentos o \u00E1reas para comparar su cadena de mando, liderazgo, sub-\u00E1reas y n\u00F3mina." })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setModoComparar(false), children: "\u2715 Cerrar comparador" })] }), _jsx("div", { style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' }, children: nodosComparables.map((n) => {
                            const activo = compararIds.includes(n.id);
                            const pal = PALETA_NODOS[n.color] ?? PALETA_NODOS.blue;
                            return (_jsxs("button", { type: "button", onClick: () => toggleNodoComparacion(n.id), style: {
                                    padding: '.28rem .65rem',
                                    borderRadius: '999px',
                                    fontSize: '.78rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    border: `1px solid ${activo ? pal.border : 'var(--border)'}`,
                                    background: activo ? pal.badgeBg : 'rgba(148, 163, 184, 0.08)',
                                    color: activo ? pal.text : '#cbd5e1',
                                }, children: [activo ? '✓ ' : '', n.departamento] }, n.id));
                        }) }), comparaciones.length === 0 ? (_jsx("div", { className: "muted", style: { fontSize: '.85rem' }, children: "Elige al menos un departamento arriba para ver su estructura comparativa." })) : (_jsx("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                            gap: '.85rem',
                        }, children: comparaciones.map((comp) => {
                            const pal = PALETA_NODOS[comp.nodo.color] ?? PALETA_NODOS.blue;
                            return (_jsxs("div", { style: {
                                    background: '#0f172a',
                                    border: `1.5px solid ${pal.border}`,
                                    borderRadius: '10px',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    flexDirection: 'column',
                                }, children: [_jsxs("div", { style: { padding: '.65rem .85rem', background: pal.headerBg, borderBottom: `1px solid ${pal.border}` }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.68rem', fontWeight: 700, textTransform: 'uppercase', color: pal.text }, children: LABEL_NIVEL[comp.nodo.nivel] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.15rem .45rem', fontSize: '.72rem' }, onClick: () => setFocoNodoId(comp.nodo.id), children: "\uD83C\uDFAF Enfocar" })] }), _jsx("div", { style: { fontWeight: 800, fontSize: '1rem', color: '#f8fafc', marginTop: '.15rem' }, children: comp.nodo.departamento }), _jsxs("div", { style: { fontSize: '.72rem', color: '#cbd5e1', marginTop: '.2rem' }, children: ["Ruta: ", comp.ruta.map((r) => r.departamento).join(' › ')] })] }), _jsxs("div", { style: { padding: '.75rem .85rem', display: 'flex', flexDirection: 'column', gap: '.65rem', fontSize: '.82rem' }, children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '.4rem', textAlign: 'center' }, children: [_jsxs("div", { style: { background: 'rgba(148,163,184,0.08)', borderRadius: '8px', padding: '.4rem .3rem' }, children: [_jsx("div", { style: { fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }, children: comp.totalColaboradores }), _jsx("div", { className: "muted", style: { fontSize: '.7rem' }, children: "Colaboradores" })] }), _jsxs("div", { style: { background: 'rgba(148,163,184,0.08)', borderRadius: '8px', padding: '.4rem .3rem' }, children: [_jsx("div", { style: { fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }, children: comp.nivelesProfundidad }), _jsx("div", { className: "muted", style: { fontSize: '.7rem' }, children: "Niveles" })] }), _jsxs("div", { style: { background: 'rgba(148,163,184,0.08)', borderRadius: '8px', padding: '.4rem .3rem' }, children: [_jsx("div", { style: { fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }, children: comp.subareas.length }), _jsx("div", { className: "muted", style: { fontSize: '.7rem' }, children: "Sub-\u00E1reas" })] })] }), _jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.7rem', textTransform: 'uppercase' }, children: "Liderazgo principal" }), _jsx("div", { style: { fontWeight: 700, color: '#f8fafc' }, children: comp.nodo.responsable }), _jsx("div", { style: { fontSize: '.75rem', color: '#94a3b8' }, children: comp.nodo.tituloCargo })] }), _jsxs("div", { children: [_jsxs("div", { className: "muted", style: { fontSize: '.7rem', textTransform: 'uppercase', marginBottom: '.25rem' }, children: ["Jerarqu\u00EDa interna (", comp.totalNodos, " ", comp.totalNodos === 1 ? 'nodo' : 'nodos', ")"] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem' }, children: [_jsxs("div", { style: { fontSize: '.76rem', fontWeight: 700, color: pal.text }, children: ["\u2022 ", comp.nodo.departamento, " (", comp.nodo.integrantes.length + (comp.nodo.responsable !== 'POR ASIGNAR' ? 1 : 0), " pers.)"] }), comp.subareas.map((s) => (_jsxs("div", { style: {
                                                                    paddingLeft: `${s.profundidad * 12}px`,
                                                                    fontSize: '.75rem',
                                                                    color: '#cbd5e1',
                                                                }, children: ["\u21B3 ", _jsx("strong", { children: s.nodo.departamento }), " \u00B7 ", s.nodo.responsable, " (", s.totalPersonas, " pers.)"] }, s.nodo.id)))] })] }), comp.cargosResumen.length > 0 && (_jsxs("div", { children: [_jsx("div", { className: "muted", style: { fontSize: '.7rem', textTransform: 'uppercase', marginBottom: '.25rem' }, children: "Cargos en n\u00F3mina" }), _jsx("div", { style: { display: 'flex', gap: '.3rem', flexWrap: 'wrap' }, children: comp.cargosResumen.map((c) => (_jsxs("span", { style: {
                                                                fontSize: '.72rem',
                                                                padding: '.15rem .45rem',
                                                                borderRadius: '6px',
                                                                background: 'rgba(148, 163, 184, 0.12)',
                                                                color: '#e2e8f0',
                                                            }, children: [c.cargo, " ", _jsxs("strong", { children: ["\u00D7", c.cantidad] })] }, c.cargo))) })] }))] })] }, comp.nodo.id));
                        }) }))] })), _jsx("div", { className: "card", style: {
                    padding: '1rem',
                    overflowX: 'auto',
                    background: '#0b1220',
                    border: '1px solid var(--border)',
                }, children: _jsxs("div", { ref: lienzoRef, style: {
                        transform: `scale(${zoom})`,
                        transformOrigin: 'top left',
                        width: zoom < 1 ? `${(100 / zoom).toFixed(2)}%` : '100%',
                        minWidth: '100%',
                        padding: '1.4rem 1.6rem',
                        background: '#0b1220',
                        color: '#f8fafc',
                        borderRadius: '12px',
                    }, children: [_jsxs("div", { style: {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '1rem',
                                flexWrap: 'wrap',
                                paddingBottom: '1rem',
                                marginBottom: '1.4rem',
                                borderBottom: '2px solid rgba(245, 158, 11, 0.55)',
                            }, children: [_jsxs("div", { children: [_jsxs("div", { style: { fontSize: '.75rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#fbbf24', fontWeight: 700 }, children: [empresaNombre, " (", empresa, ") \u00B7 RECURSOS HUMANOS"] }), _jsx("h3", { style: { margin: '.15rem 0 0', fontSize: '1.35rem', fontWeight: 800, letterSpacing: '.02em', color: '#f8fafc' }, children: "ORGANIGRAMA DE DEPARTAMENTOS" })] }), _jsxs("div", { style: { textAlign: 'right', fontSize: '.78rem', color: '#94a3b8' }, children: [_jsxs("div", { children: [totalAreas, " \u00E1reas \u00B7 ", totalColaboradores, " colaboradores"] }), _jsx("div", { children: data.updatedAt
                                                ? `Modificado por ${data.updatedByName || data.updatedBy} · ${formatearFechaHora(data.updatedAt)}`
                                                : `Generado desde nómina · ${formatearFechaHora(new Date().toISOString())}` })] })] }), estilo === 'jerarquico' ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '1rem', width: '100%' }, children: raices.map((raiz) => (_jsx(RamaJerarquica, { nodo: raiz, todos: data.nodos, modoEdicion: modoEdicion, mostrarEquipos: mostrarEquipos, focoNodoId: focoNodoId, cadenaFocoIds: rutaFoco.activo ? rutaFoco.cadenaIds : null, onToggleFoco: toggleFocoNodo, onEditar: abrirEditarNodo, onAgregarHijo: (pId) => abrirNuevoNodo(pId, 'subarea'), onMover: (id, dir) => actualizarData((prev) => ({ ...prev, nodos: moverNodoOrden(prev.nodos, id, dir) })), onEliminar: eliminarNodo }, raiz.id))) })) : (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '.6rem', maxWidth: '1050px', margin: '0 auto' }, children: raices.map((raiz) => (_jsx(RamaEscalar, { nodo: raiz, todos: data.nodos, profundidad: 0, modoEdicion: modoEdicion, mostrarEquipos: mostrarEquipos, focoNodoId: focoNodoId, cadenaFocoIds: rutaFoco.activo ? rutaFoco.cadenaIds : null, onToggleFoco: toggleFocoNodo, onEditar: abrirEditarNodo, onAgregarHijo: (pId) => abrirNuevoNodo(pId, 'subarea'), onMover: (id, dir) => actualizarData((prev) => ({ ...prev, nodos: moverNodoOrden(prev.nodos, id, dir) })), onEliminar: eliminarNodo }, raiz.id))) }))] }) }), nodoEditando && (_jsx(EditorNodoModal, { nodo: nodoEditando, todos: data.nodos, personalActivo: personalActivo, departamentos: departamentos, esNuevo: esNuevoNodo, onClose: () => setNodoEditando(null), onSave: guardarNodoModal })), verHistorial && (_jsx(Modal, { title: "\uD83D\uDCDC Registro de modificaciones del organigrama", size: "lg", onClose: () => setVerHistorial(false), footer: _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setVerHistorial(false), children: "Cerrar" }), children: data.historial.length === 0 ? (_jsx("p", { className: "muted", style: { margin: 0 }, children: "Todav\u00EDa no se han guardado modificaciones manuales. El organigrama actual fue generado autom\u00E1ticamente desde la n\u00F3mina." })) : (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.88rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha y hora" }), _jsx("th", { children: "Modificado por" }), _jsx("th", { children: "Detalle" })] }) }), _jsx("tbody", { children: data.historial.map((h) => (_jsxs("tr", { children: [_jsx("td", { style: { whiteSpace: 'nowrap' }, children: formatearFechaHora(h.fecha) }), _jsxs("td", { children: [_jsx("div", { style: { fontWeight: 600 }, children: h.usuario }), h.correo && h.correo !== h.usuario && _jsx("div", { className: "muted", style: { fontSize: '.76rem' }, children: h.correo })] }), _jsx("td", { children: h.resumen })] }, h.id))) })] }) })) })), verVistaPrevia && (_jsx(Modal, { title: `👁 Vista previa · Organigrama de Departamentos (${empresa})`, size: "xl", onClose: () => setVerVistaPrevia(false), footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => void handleDescargarPng(), disabled: exportando !== null, children: exportando === 'png' ? '⏳ Generando PNG…' : '⬇ Descargar Imagen (PNG)' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => void handleDescargarPdf(), disabled: exportando !== null, children: exportando === 'pdf' ? '⏳ Generando PDF…' : '📄 Descargar / Imprimir PDF' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setVerVistaPrevia(false), children: "Cerrar" })] }), children: _jsx("div", { style: { background: '#0b1220', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)', overflow: 'auto', maxHeight: '72vh' }, children: _jsxs("div", { style: { minWidth: 'max-content', color: '#f8fafc' }, children: [_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    flexWrap: 'wrap',
                                    paddingBottom: '.85rem',
                                    marginBottom: '1.1rem',
                                    borderBottom: '2px solid rgba(245, 158, 11, 0.55)',
                                }, children: [_jsxs("div", { children: [_jsxs("div", { style: { fontSize: '.74rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#fbbf24', fontWeight: 700 }, children: [empresaNombre, " (", empresa, ") \u00B7 RECURSOS HUMANOS"] }), _jsx("h3", { style: { margin: '.15rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }, children: "ORGANIGRAMA DE DEPARTAMENTOS" })] }), _jsxs("div", { style: { textAlign: 'right', fontSize: '.76rem', color: '#94a3b8' }, children: [_jsxs("div", { children: [totalAreas, " \u00E1reas \u00B7 ", totalColaboradores, " colaboradores"] }), _jsx("div", { children: data.updatedAt
                                                    ? `Modificado por ${data.updatedByName || data.updatedBy} · ${formatearFechaHora(data.updatedAt)}`
                                                    : `Generado desde nómina · ${formatearFechaHora(new Date().toISOString())}` })] })] }), estilo === 'jerarquico' ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 'max-content' }, children: raices.map((raiz) => (_jsx(RamaJerarquica, { nodo: raiz, todos: data.nodos, modoEdicion: false, mostrarEquipos: mostrarEquipos, focoNodoId: null, cadenaFocoIds: null, onToggleFoco: () => { }, onEditar: () => { }, onAgregarHijo: () => { }, onMover: () => { }, onEliminar: () => { } }, raiz.id))) })) : (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '.6rem', maxWidth: '1050px', margin: '0 auto' }, children: raices.map((raiz) => (_jsx(RamaEscalar, { nodo: raiz, todos: data.nodos, profundidad: 0, modoEdicion: false, mostrarEquipos: mostrarEquipos, focoNodoId: null, cadenaFocoIds: null, onToggleFoco: () => { }, onEditar: () => { }, onAgregarHijo: () => { }, onMover: () => { }, onEliminar: () => { } }, raiz.id))) }))] }) }) })), confirmacion && (_jsx(Modal, { compact: true, title: confirmacion.titulo, onClose: () => setConfirmacion(null), footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => setConfirmacion(null), children: "Cancelar" }), _jsx("button", { type: "button", className: `btn btn-sm ${confirmacion.peligro ? 'btn-danger' : 'btn-primary'}`, onClick: () => { confirmacion.onConfirm(); setConfirmacion(null); }, children: confirmacion.labelConfirmar })] }), children: _jsx("p", { style: { margin: 0, fontSize: '.92rem', lineHeight: 1.45 }, children: confirmacion.mensaje }) }))] }));
}
function calcularFocoEstado(nodoId, focoNodoId, cadenaFocoIds) {
    if (!focoNodoId || !cadenaFocoIds)
        return 'normal';
    if (nodoId === focoNodoId)
        return 'seleccionado';
    if (cadenaFocoIds.has(nodoId))
        return 'en_ruta';
    return 'atenuado';
}
function TarjetaNodo({ nodo, modoEdicion, esPrimero, esUltimo, anchoMinimo = 240, anchoCompleto = false, mostrarEquipos, focoEstado, cantidadSubareas = 0, onToggleFoco, onEditar, onAgregarHijo, onMover, onEliminar, }) {
    const [equipoOverride, setEquipoOverride] = useState(null);
    const pal = PALETA_NODOS[nodo.color] ?? PALETA_NODOS.blue;
    const esRaiz = nodo.parentId === null;
    const verIntegrantes = equipoOverride !== null
        ? equipoOverride
        : mostrarEquipos || focoEstado === 'seleccionado' || focoEstado === 'en_ruta';
    const boxShadowPorEstado = focoEstado === 'seleccionado'
        ? '0 0 0 2px #f59e0b, 0 12px 28px rgba(245, 158, 11, 0.28)'
        : focoEstado === 'en_ruta'
            ? '0 0 0 1.5px rgba(245, 158, 11, 0.55), 0 6px 18px rgba(0, 0, 0, 0.35)'
            : esRaiz
                ? '0 8px 24px rgba(245, 158, 11, 0.14)'
                : '0 4px 14px rgba(0, 0, 0, 0.28)';
    const boxStyle = {
        minWidth: anchoCompleto ? 0 : `${anchoMinimo}px`,
        width: anchoCompleto ? '100%' : undefined,
        maxWidth: anchoCompleto ? '100%' : esRaiz ? '380px' : '320px',
        background: '#111827',
        border: `1.5px solid ${focoEstado === 'seleccionado' ? '#f59e0b' : pal.border}`,
        borderRadius: '10px',
        overflow: 'hidden',
        boxShadow: boxShadowPorEstado,
        textAlign: 'left',
        cursor: 'pointer',
        opacity: focoEstado === 'atenuado' ? 0.2 : 1,
        filter: focoEstado === 'atenuado' ? 'grayscale(0.55)' : 'none',
        transform: focoEstado === 'atenuado' ? 'scale(0.985)' : 'none',
        transition: 'opacity .22s ease, filter .22s ease, transform .2s ease, box-shadow .2s ease',
    };
    return (_jsxs("div", { style: boxStyle, onClick: () => onToggleFoco(nodo.id), title: focoEstado === 'seleccionado'
            ? 'Clic para mostrar todo el organigrama'
            : 'Clic para resaltar la ruta jerárquica de este departamento', children: [_jsxs("div", { style: { padding: '.55rem .75rem', background: pal.headerBg, borderBottom: `1px solid ${pal.border}` }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem' }, children: [_jsx("span", { style: { fontSize: '.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: pal.text }, children: LABEL_NIVEL[nodo.nivel] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.3rem' }, children: [cantidadSubareas > 0 && (_jsxs("span", { style: {
                                            fontSize: '.66rem',
                                            padding: '.1rem .38rem',
                                            borderRadius: '999px',
                                            background: 'rgba(148, 163, 184, 0.16)',
                                            color: '#e2e8f0',
                                            fontWeight: 600,
                                        }, children: [cantidadSubareas, " sub"] })), _jsxs("span", { style: {
                                            fontSize: '.68rem',
                                            padding: '.1rem .4rem',
                                            borderRadius: '999px',
                                            background: pal.badgeBg,
                                            color: pal.text,
                                            fontWeight: 600,
                                        }, children: [nodo.integrantes.length + (nodo.responsable && nodo.responsable !== 'POR ASIGNAR' ? 1 : 0), " pers."] })] })] }), _jsx("div", { style: { fontWeight: 800, fontSize: esRaiz ? '1rem' : '.92rem', color: '#f8fafc', marginTop: '.15rem', lineHeight: 1.2 }, children: nodo.departamento })] }), _jsxs("div", { style: { padding: '.6rem .75rem', display: 'flex', flexDirection: 'column', gap: '.4rem' }, children: [_jsxs("div", { style: { paddingBottom: nodo.integrantes.length > 0 ? '.35rem' : 0, borderBottom: nodo.integrantes.length > 0 ? '1px solid rgba(148,163,184,0.16)' : 'none' }, children: [_jsx("div", { style: { fontSize: '.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.04em' }, children: nodo.tituloCargo }), _jsx("div", { style: { fontWeight: 700, fontSize: '.88rem', color: '#f8fafc', marginTop: '.08rem' }, children: nodo.responsable })] }), nodo.integrantes.length > 0 && (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: (e) => {
                                    e.stopPropagation();
                                    setEquipoOverride((prev) => (prev === null ? !verIntegrantes : !prev));
                                }, style: {
                                    background: 'transparent',
                                    border: 'none',
                                    padding: 0,
                                    color: '#94a3b8',
                                    fontSize: '.73rem',
                                    fontWeight: 600,
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '.3rem',
                                }, children: [_jsx("span", { children: verIntegrantes ? '▾' : '▸' }), _jsxs("span", { children: ["Equipo en n\u00F3mina (", nodo.integrantes.length, ")"] })] }), verIntegrantes && (_jsx("ul", { style: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '.28rem' }, children: nodo.integrantes.map((i) => (_jsxs("li", { style: {
                                        display: 'flex',
                                        flexDirection: 'column',
                                        padding: '.25rem .4rem',
                                        borderRadius: '6px',
                                        background: 'rgba(148, 163, 184, 0.07)',
                                        fontSize: '.76rem',
                                    }, children: [_jsx("span", { style: { fontWeight: 600, color: '#e2e8f0', lineHeight: 1.2 }, children: i.nombre }), _jsx("span", { style: { fontSize: '.68rem', color: '#94a3b8' }, children: i.cargo })] }, i.id))) }))] })), nodo.nota && (_jsx("div", { style: { fontSize: '.72rem', color: '#94a3b8', fontStyle: 'italic' }, children: nodo.nota })), modoEdicion && (_jsxs("div", { style: { display: 'flex', gap: '.25rem', flexWrap: 'wrap', paddingTop: '.35rem', borderTop: '1px dashed rgba(148,163,184,0.22)' }, onClick: (e) => e.stopPropagation(), children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.2rem .45rem', fontSize: '.74rem' }, onClick: () => onEditar(nodo), children: "\u270F Editar" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.2rem .45rem', fontSize: '.74rem' }, onClick: () => onAgregarHijo(nodo.id), children: "\u2795 Sub-\u00E1rea" }), !esRaiz && !esPrimero && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.2rem .4rem', fontSize: '.74rem' }, onClick: () => onMover(nodo.id, -1), title: "Mover antes", children: "\u25C0" })), !esRaiz && !esUltimo && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.2rem .4rem', fontSize: '.74rem' }, onClick: () => onMover(nodo.id, 1), title: "Mover despu\u00E9s", children: "\u25B6" })), !esRaiz && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { padding: '.2rem .4rem', fontSize: '.74rem', color: '#fb7185' }, onClick: () => onEliminar(nodo), title: "Eliminar \u00E1rea", children: "\uD83D\uDDD1" }))] }))] })] }));
}
function RamaJerarquica({ nodo, todos, modoEdicion, mostrarEquipos, focoNodoId, cadenaFocoIds, esPrimero = true, esUltimo = true, onToggleFoco, onEditar, onAgregarHijo, onMover, onEliminar, }) {
    const hijos = hijosDe(todos, nodo.id);
    const focoEstado = calcularFocoEstado(nodo.id, focoNodoId, cadenaFocoIds);
    const esNivelMacro = nodo.nivel === 'direccion' || nodo.nivel === 'gerencia';
    const colorLinea = focoEstado === 'atenuado' ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.4)';
    if (esNivelMacro) {
        return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }, children: [_jsx(TarjetaNodo, { nodo: nodo, modoEdicion: modoEdicion, esPrimero: esPrimero, esUltimo: esUltimo, anchoMinimo: 270, mostrarEquipos: mostrarEquipos, focoEstado: focoEstado, cantidadSubareas: hijos.length, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }), hijos.length > 0 && (_jsxs(_Fragment, { children: [_jsx("div", { style: { width: '2px', height: '20px', background: colorLinea } }), _jsx("div", { style: {
                                width: '100%',
                                borderTop: `2px solid ${colorLinea}`,
                                paddingTop: '1rem',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(295px, 1fr))',
                                gap: '1rem',
                                alignItems: 'start',
                            }, children: hijos.map((hijo, idx) => (_jsx("div", { style: { display: 'flex', flexDirection: 'column', width: '100%' }, children: _jsx(RamaJerarquica, { nodo: hijo, todos: todos, modoEdicion: modoEdicion, mostrarEquipos: mostrarEquipos, focoNodoId: focoNodoId, cadenaFocoIds: cadenaFocoIds, esPrimero: idx === 0, esUltimo: idx === hijos.length - 1, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }) }, hijo.id))) })] }))] }));
    }
    const filas = [];
    const porFila = 5;
    for (let i = 0; i < hijos.length; i += porFila) {
        filas.push(hijos.slice(i, i + porFila));
    }
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', width: '100%' }, children: [_jsx(TarjetaNodo, { nodo: nodo, modoEdicion: modoEdicion, esPrimero: esPrimero, esUltimo: esUltimo, anchoCompleto: true, mostrarEquipos: mostrarEquipos, focoEstado: focoEstado, cantidadSubareas: hijos.length, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }), hijos.length > 0 && (_jsx("div", { style: {
                    marginLeft: '14px',
                    paddingLeft: '14px',
                    borderLeft: `2px solid ${colorLinea}`,
                    marginTop: '.55rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '.55rem',
                }, children: hijos.map((hijo, idx) => (_jsx(RamaJerarquica, { nodo: hijo, todos: todos, modoEdicion: modoEdicion, mostrarEquipos: mostrarEquipos, focoNodoId: focoNodoId, cadenaFocoIds: cadenaFocoIds, esPrimero: idx === 0, esUltimo: idx === hijos.length - 1, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }, hijo.id))) }))] }));
}
function RamaEscalar({ nodo, todos, profundidad, modoEdicion, mostrarEquipos, focoNodoId, cadenaFocoIds, esPrimero = true, esUltimo = true, onToggleFoco, onEditar, onAgregarHijo, onMover, onEliminar, }) {
    const hijos = hijosDe(todos, nodo.id);
    const focoEstado = calcularFocoEstado(nodo.id, focoNodoId, cadenaFocoIds);
    const colorLinea = focoEstado === 'atenuado' ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.45)';
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.5rem' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'flex-start' }, children: [profundidad > 0 && (_jsx("div", { style: {
                            width: `${profundidad * 34}px`,
                            flexShrink: 0,
                            display: 'flex',
                            justifyContent: 'flex-end',
                            paddingTop: '18px',
                        }, children: _jsx("div", { style: {
                                width: '26px',
                                height: '22px',
                                marginTop: '-22px',
                                borderLeft: `2px solid ${colorLinea}`,
                                borderBottom: `2px solid ${colorLinea}`,
                                borderBottomLeftRadius: '10px',
                            } }) })), _jsx("div", { style: { flex: '0 1 460px' }, children: _jsx(TarjetaNodo, { nodo: nodo, modoEdicion: modoEdicion, esPrimero: esPrimero, esUltimo: esUltimo, anchoMinimo: 300, mostrarEquipos: mostrarEquipos, focoEstado: focoEstado, cantidadSubareas: hijos.length, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }) })] }), hijos.map((hijo, idx) => (_jsx(RamaEscalar, { nodo: hijo, todos: todos, profundidad: profundidad + 1, modoEdicion: modoEdicion, mostrarEquipos: mostrarEquipos, focoNodoId: focoNodoId, cadenaFocoIds: cadenaFocoIds, esPrimero: idx === 0, esUltimo: idx === hijos.length - 1, onToggleFoco: onToggleFoco, onEditar: onEditar, onAgregarHijo: onAgregarHijo, onMover: onMover, onEliminar: onEliminar }, hijo.id)))] }));
}
function EditorNodoModal({ nodo, todos, personalActivo, departamentos, esNuevo, onClose, onSave }) {
    const [form, setForm] = useState(nodo);
    const [personaAgregarId, setPersonaAgregarId] = useState('');
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [nuevoCargo, setNuevoCargo] = useState('');
    const esRaiz = form.parentId === null && !esNuevo;
    const posiblesPadres = useMemo(() => todos.filter((n) => n.id !== form.id && !esDescendiente(todos, n.id, form.id)), [todos, form.id]);
    const elegirResponsableDeNomina = (personalId) => {
        const p = personalActivo.find((x) => x.id === personalId);
        if (!p) {
            setForm((prev) => ({ ...prev, responsablePersonalId: null }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            responsablePersonalId: p.id,
            responsable: nombreCompletoPersonal(p).toUpperCase(),
            tituloCargo: p.cargo?.trim().toUpperCase() || prev.tituloCargo,
        }));
    };
    const agregarIntegranteDesdeNomina = () => {
        const p = personalActivo.find((x) => x.id === personaAgregarId);
        if (!p)
            return;
        const nuevo = {
            id: `int-${p.id}-${Date.now().toString(36).slice(-3)}`,
            personalId: p.id,
            nombre: nombreCompletoPersonal(p).toUpperCase(),
            cargo: p.cargo?.trim().toUpperCase() || 'COLABORADOR',
        };
        setForm((prev) => ({ ...prev, integrantes: [...prev.integrantes, nuevo] }));
        setPersonaAgregarId('');
    };
    const agregarIntegranteManual = () => {
        if (!nuevoNombre.trim())
            return;
        const nuevo = {
            id: `int-man-${Date.now().toString(36)}`,
            personalId: null,
            nombre: nuevoNombre.trim().toUpperCase(),
            cargo: nuevoCargo.trim().toUpperCase() || 'COLABORADOR',
        };
        setForm((prev) => ({ ...prev, integrantes: [...prev.integrantes, nuevo] }));
        setNuevoNombre('');
        setNuevoCargo('');
    };
    const quitarIntegrante = (id) => {
        setForm((prev) => ({ ...prev, integrantes: prev.integrantes.filter((i) => i.id !== id) }));
    };
    return (_jsx(Modal, { title: esNuevo ? '➕ Agregar departamento / área' : `✏ Editar · ${form.departamento}`, size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onClose, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => onSave(form), children: esNuevo ? 'Agregar área' : 'Aplicar cambios' })] }), children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.85rem' }, children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '.75rem' }, children: [_jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Departamento / \u00C1rea *" }), _jsx("input", { type: "text", className: "input", list: "org-deptos-sugeridos", value: form.departamento, onChange: (e) => setForm((p) => ({ ...p, departamento: e.target.value })), placeholder: "Ej. ADMINISTRACI\u00D3N" }), _jsx("datalist", { id: "org-deptos-sugeridos", children: departamentos.map((d) => _jsx("option", { value: d }, d)) })] }), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Nivel" }), _jsxs("select", { className: "select", value: form.nivel, onChange: (e) => setForm((p) => ({ ...p, nivel: e.target.value })), children: [_jsx("option", { value: "direccion", children: "Direcci\u00F3n General" }), _jsx("option", { value: "gerencia", children: "Gerencia / Divisi\u00F3n" }), _jsx("option", { value: "departamento", children: "Departamento" }), _jsx("option", { value: "subarea", children: "Sub-\u00E1rea / Equipo" })] })] }), !esRaiz && (_jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Depende de (Superior)" }), _jsx("select", { className: "select", value: form.parentId ?? '', onChange: (e) => setForm((p) => ({ ...p, parentId: e.target.value || null })), children: posiblesPadres.map((p) => (_jsxs("option", { value: p.id, children: [p.departamento, " (", p.responsable, ")"] }, p.id))) })] })), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Color de tarjeta" }), _jsxs("select", { className: "select", value: form.color, onChange: (e) => setForm((p) => ({ ...p, color: e.target.value })), children: [_jsx("option", { value: "amber", children: "\u00C1mbar / Dorado (Direcci\u00F3n)" }), _jsx("option", { value: "blue", children: "Azul" }), _jsx("option", { value: "emerald", children: "Verde Esmeralda" }), _jsx("option", { value: "purple", children: "Morado" }), _jsx("option", { value: "rose", children: "Rojo / Coral" }), _jsx("option", { value: "slate", children: "Gris Pizarra" })] })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '.75rem' }, children: [_jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Seleccionar responsable de n\u00F3mina (opcional)" }), _jsxs("select", { className: "select", value: form.responsablePersonalId ?? '', onChange: (e) => elegirResponsableDeNomina(e.target.value), children: [_jsx("option", { value: "", children: "\u2014 Escribir manualmente \u2014" }), personalActivo.map((p) => (_jsxs("option", { value: p.id, children: [nombreCompletoPersonal(p), " \u00B7 ", p.cargo || 'Sin cargo'] }, p.id)))] })] }), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Nombre del responsable" }), _jsx("input", { type: "text", className: "input", value: form.responsable, onChange: (e) => setForm((p) => ({ ...p, responsable: e.target.value, responsablePersonalId: null })), placeholder: "Ej. Gerencia" })] }), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Cargo del responsable" }), _jsx("input", { type: "text", className: "input", value: form.tituloCargo, onChange: (e) => setForm((p) => ({ ...p, tituloCargo: e.target.value })), placeholder: "Ej. DIRECTOR GENERAL" })] }), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.84rem' }, children: [_jsx("span", { children: "Nota breve (opcional)" }), _jsx("input", { type: "text", className: "input", value: form.nota ?? '', onChange: (e) => setForm((p) => ({ ...p, nota: e.target.value })), placeholder: "Ej. Turno administrativo / Operaciones" })] })] }), _jsxs("div", { style: { borderTop: '1px solid var(--border)', paddingTop: '.75rem', display: 'flex', flexDirection: 'column', gap: '.55rem' }, children: [_jsxs("strong", { style: { fontSize: '.88rem' }, children: ["Colaboradores / Puestos del \u00E1rea (", form.integrantes.length, ")"] }), _jsxs("div", { style: { display: 'flex', gap: '.45rem', flexWrap: 'wrap' }, children: [_jsxs("select", { className: "select", value: personaAgregarId, onChange: (e) => setPersonaAgregarId(e.target.value), style: { flex: '1 1 240px', fontSize: '.84rem' }, children: [_jsx("option", { value: "", children: "+ Agregar desde n\u00F3mina activa\u2026" }), personalActivo.map((p) => (_jsxs("option", { value: p.id, children: [nombreCompletoPersonal(p), " (", p.cargo || 'Sin cargo', ")"] }, p.id)))] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: agregarIntegranteDesdeNomina, disabled: !personaAgregarId, children: "\u2795 A\u00F1adir de n\u00F3mina" })] }), _jsxs("div", { style: { display: 'flex', gap: '.45rem', flexWrap: 'wrap' }, children: [_jsx("input", { type: "text", className: "input", value: nuevoNombre, onChange: (e) => setNuevoNombre(e.target.value), placeholder: "Nombre manual\u2026", style: { flex: '1 1 180px', fontSize: '.84rem' } }), _jsx("input", { type: "text", className: "input", value: nuevoCargo, onChange: (e) => setNuevoCargo(e.target.value), placeholder: "Cargo\u2026", style: { flex: '1 1 160px', fontSize: '.84rem' } }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: agregarIntegranteManual, disabled: !nuevoNombre.trim(), children: "\u2795 A\u00F1adir manual" })] }), form.integrantes.length > 0 && (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '.3rem', maxHeight: '180px', overflowY: 'auto' }, children: form.integrantes.map((i) => (_jsxs("div", { style: {
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '.5rem',
                                    padding: '.35rem .55rem',
                                    borderRadius: '6px',
                                    background: 'rgba(148,163,184,0.08)',
                                    fontSize: '.82rem',
                                }, children: [_jsxs("div", { children: [_jsx("strong", { children: i.nombre }), " ", _jsxs("span", { className: "muted", children: ["\u00B7 ", i.cargo] })] }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", style: { color: '#fb7185', padding: '.1rem .4rem' }, onClick: () => quitarIntegrante(i.id), children: "\u2715" })] }, i.id))) }))] })] }) }));
}
