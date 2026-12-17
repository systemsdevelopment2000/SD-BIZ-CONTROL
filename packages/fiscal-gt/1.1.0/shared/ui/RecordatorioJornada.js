import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './Modal.js';
import { toast } from './Toast.js';
import { notify } from '#fiscal-producto';
import { useRealtime } from '#fiscal-producto';
import { activarNotificaciones, estadoPermisoNotif, emitirWebPush } from '#fiscal-producto';
import { CONFIG_DEFECTO_JORNADA, DESTINATARIOS_DEFECTO_JORNADA, EVENTO_RECORDATORIO_JORNADA, esDestinatarioReporteJornada, evaluarRecordatorioJornada, formatearHora12, guardarConfigRecordatorio, guardarEstadoDia, instanteEnCaracas, leerConfigRecordatorio, leerEstadoDia, limpiarEstadoDia, normalizarTextoDepto, puedeConfigurarRecordatorioJornada, } from './../lib/recordatorioJornada.js';
import { cargarDestinatariosJornada, guardarDestinatariosModulo } from './../lib/recordatorioJornada.repo.js';
import { getDepartamentos, listUsuarios } from '#fiscal-producto';
import './whatsappEjecutivoModal.css';
const LABEL_MODULO = {
    retenciones: { titulo: 'Retenciones', link: '/app/retenciones', notifModulo: 'retenciones' },
    administracion: { titulo: 'Administración', link: '/app/administracion', notifModulo: 'administracion' },
    acopio: { titulo: 'Centro de Costo PERAMANAL', link: '/app/acopio', notifModulo: 'acopio' },
};
export function useRecordatorioJornada({ modulo, tieneEscritura, isAdmin = false, departamento = null, esDemo = false, }) {
    const [config, setConfig] = useState(() => leerConfigRecordatorio(modulo));
    const [mapaDest, setMapaDest] = useState(() => DESTINATARIOS_DEFECTO_JORNADA);
    const [, setTick] = useState(0);
    const recargarTick = useCallback(() => setTick((t) => t + 1), []);
    const recargarDestinatarios = useCallback(async () => {
        if (esDemo)
            return;
        const m = await cargarDestinatariosJornada();
        setMapaDest(m);
    }, [esDemo]);
    useEffect(() => {
        setConfig(leerConfigRecordatorio(modulo));
    }, [modulo]);
    useEffect(() => {
        void recargarDestinatarios();
    }, [recargarDestinatarios]);
    useRealtime(['sd_fiscal_config', 'usuarios'], () => {
        void recargarDestinatarios();
    }, { enabled: !esDemo });
    const habilitado = esDemo
        ? tieneEscritura
        : esDestinatarioReporteJornada({
            modulo,
            tieneEscritura,
            isAdmin,
            departamento,
            destinatarios: mapaDest,
        });
    useEffect(() => {
        const syncLocal = () => {
            setConfig(leerConfigRecordatorio(modulo));
            recargarTick();
        };
        const onEvento = (e) => {
            const det = e.detail;
            if (!det?.modulo || det.modulo === modulo)
                syncLocal();
        };
        window.addEventListener(EVENTO_RECORDATORIO_JORNADA, onEvento);
        window.addEventListener('storage', syncLocal);
        return () => {
            window.removeEventListener(EVENTO_RECORDATORIO_JORNADA, onEvento);
            window.removeEventListener('storage', syncLocal);
        };
    }, [modulo, recargarTick]);
    useEffect(() => {
        if (!habilitado)
            return;
        const id = window.setInterval(recargarTick, 2000);
        const onFocus = () => recargarTick();
        const onVis = () => recargarTick();
        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVis);
        return () => {
            window.clearInterval(id);
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVis);
        };
    }, [habilitado, recargarTick]);
    const ahora = new Date();
    const { fechaVe } = instanteEnCaracas(ahora);
    const estadoDia = leerEstadoDia(modulo, fechaVe);
    const evalRec = habilitado
        ? evaluarRecordatorioJornada(ahora, config, estadoDia)
        : {
            fechaVe,
            diaSemana: 1,
            minutosActuales: 0,
            esDiaHabil: false,
            hitoAlcanzado: 0,
            avisoActivo: false,
            mostrarBanner: false,
            hitoANotificar: null,
        };
    useEffect(() => {
        if (!habilitado || !evalRec.hitoANotificar)
            return;
        const hito = evalRec.hitoANotificar;
        const actual = leerEstadoDia(modulo, evalRec.fechaVe);
        if (actual.enviado)
            return;
        if ((hito === 1 && actual.hito1Notificado) || (hito === 2 && actual.hito2Notificado))
            return;
        const next = {
            ...actual,
            hito1Notificado: actual.hito1Notificado || hito >= 1,
            hito2Notificado: actual.hito2Notificado || hito === 2,
        };
        guardarEstadoDia(modulo, evalRec.fechaVe, next);
        const meta = LABEL_MODULO[modulo];
        const horaTexto = hito === 2 ? formatearHora12(config.hora2) : formatearHora12(config.hora1);
        const titulo = `📲 ${meta.titulo} · Reporte del día (${horaTexto})`;
        const detalle = hito === 2
            ? 'Segundo recordatorio: recuerda enviar el reporte diario al grupo antes de finalizar la jornada.'
            : 'Casi termina la jornada: recuerda generar y enviar el reporte del día al grupo de WhatsApp.';
        notify(titulo, 'warning', {
            persist: false,
            push: true,
            modulo: meta.notifModulo,
            link: meta.link,
            detail: detalle,
        });
        setTick((t) => t + 1);
    }, [habilitado, evalRec.hitoANotificar, evalRec.fechaVe, modulo, config.hora1, config.hora2]);
    const actualizarConfig = useCallback((next, opts) => {
        guardarConfigRecordatorio(modulo, next);
        if (opts?.reiniciarEstadoHoy) {
            const f = instanteEnCaracas(new Date()).fechaVe;
            limpiarEstadoDia(modulo, f);
        }
        setConfig(next);
        setTick((t) => t + 1);
    }, [modulo]);
    const guardarDestinatarios = useCallback(async (next, actorEmail) => {
        const actualizado = await guardarDestinatariosModulo(modulo, next, actorEmail);
        setMapaDest(actualizado);
        setTick((t) => t + 1);
    }, [modulo]);
    const marcarEnviado = useCallback(() => {
        const f = instanteEnCaracas(new Date()).fechaVe;
        const actual = leerEstadoDia(modulo, f);
        guardarEstadoDia(modulo, f, { ...actual, enviado: true, hito1Notificado: true, hito2Notificado: true });
        setTick((t) => t + 1);
    }, [modulo]);
    const posponerBannerHoy = useCallback(() => {
        const f = instanteEnCaracas(new Date()).fechaVe;
        const actual = leerEstadoDia(modulo, f);
        const hito = evalRec.hitoAlcanzado === 2 ? 2 : 1;
        guardarEstadoDia(modulo, f, { ...actual, pospuestoHito: hito });
        setTick((t) => t + 1);
    }, [modulo, evalRec.hitoAlcanzado]);
    const reiniciarHoy = useCallback(() => {
        const f = instanteEnCaracas(new Date()).fechaVe;
        limpiarEstadoDia(modulo, f);
        setTick((t) => t + 1);
    }, [modulo]);
    const probarAvisoPush = useCallback(async () => {
        const f = instanteEnCaracas(new Date()).fechaVe;
        limpiarEstadoDia(modulo, f);
        if (estadoPermisoNotif() === 'default') {
            const res = await activarNotificaciones();
            if (!res.ok && res.motivo)
                toast(res.motivo, 'info');
        }
        const meta = LABEL_MODULO[modulo];
        const okPush = await emitirWebPush({
            titulo: `📲 Prueba · Reporte del día (${meta.titulo})`,
            cuerpo: 'Así se verá y sonará el recordatorio de fin de jornada antes de salir.',
            url: meta.link,
            modulo: meta.notifModulo,
            tag: `gt-prueba-jornada-${modulo}`,
            vibrar: true,
        });
        toast(okPush
            ? 'Aviso de prueba activado y notificación Push enviada.'
            : 'Aviso visual activado en pantalla (permiso Push del navegador no concedido o no soportado).', okPush ? 'success' : 'info');
        setTick((t) => t + 1);
    }, [modulo]);
    return {
        habilitadoAviso: habilitado,
        avisoActivo: evalRec.avisoActivo,
        mostrarBanner: evalRec.mostrarBanner,
        hitoAlcanzado: evalRec.hitoAlcanzado,
        config,
        destinatariosModulo: mapaDest[modulo] ?? DESTINATARIOS_DEFECTO_JORNADA[modulo],
        puedeConfigurar: !esDemo && puedeConfigurarRecordatorioJornada({ isAdmin, departamento }),
        puedeEditarDestinatarios: isAdmin && !esDemo,
        actualizarConfig,
        guardarDestinatarios,
        marcarEnviado,
        posponerBannerHoy,
        probarAvisoPush,
        reiniciarHoy,
    };
}
export function BotonReporteDia({ avisoActivo, onClick, onConfigClick, sizeClass = '', }) {
    return (_jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '.25rem' }, children: [_jsxs("button", { type: "button", className: `btn btn-ghost ${sizeClass} btn-reporte-dia ${avisoActivo ? 'aviso-activo' : ''}`.trim(), onClick: onClick, title: avisoActivo
                    ? 'Recordatorio de cierre de jornada activo: genera y envía el reporte del día'
                    : 'Generar Reporte del día para WhatsApp', children: [_jsx("span", { children: "\uD83D\uDCF2 Reporte del d\u00EDa" }), avisoActivo && _jsx("span", { className: "btn-reporte-dia-dot", "aria-hidden": "true" })] }), onConfigClick && (_jsx("button", { type: "button", className: `btn btn-ghost ${sizeClass}`.trim(), onClick: onConfigClick, title: "Configurar hora, departamentos y probar aviso Push de fin de jornada", "aria-label": "Configurar aviso de reporte diario", children: "\u2699" }))] }));
}
export function BannerRecordatorioJornada({ moduloLabel, rec, onAbrirReporte, onAbrirConfig, }) {
    if (!rec.mostrarBanner)
        return null;
    const esSegundo = rec.hitoAlcanzado === 2;
    const horaLabel = esSegundo ? formatearHora12(rec.config.hora2) : formatearHora12(rec.config.hora1);
    return (_jsxs("div", { className: "banner-jornada", role: "status", children: [_jsxs("div", { className: "banner-jornada-txt", children: [_jsx("span", { style: { fontSize: '1.15rem' }, "aria-hidden": "true", children: esSegundo ? '⏰' : '🔔' }), _jsxs("div", { children: [_jsxs("strong", { children: [esSegundo ? 'Segundo aviso de jornada' : 'Recordatorio de fin de jornada', " (", horaLabel, ")"] }), ' · ', _jsxs("span", { className: "muted", children: ["No olvides enviar el ", _jsx("strong", { children: "\uD83D\uDCF2 Reporte del d\u00EDa" }), " de ", moduloLabel, " al grupo de WhatsApp antes de finalizar la jornada."] })] })] }), _jsxs("div", { className: "banner-jornada-actions", children: [_jsx("button", { type: "button", className: "btn btn-sm btn-wsp", onClick: onAbrirReporte, children: "\uD83D\uDCF2 Reporte del d\u00EDa" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: rec.marcarEnviado, children: "\u2713 Ya envi\u00E9 el reporte" }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: rec.posponerBannerHoy, title: "Ocultar aviso hasta el pr\u00F3ximo hito", children: "Ocultar" }), onAbrirConfig && (_jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: onAbrirConfig, title: "Configurar y probar aviso", children: "\u2699" }))] })] }));
}
export function ConfigRecordatorioJornadaModal({ modulo, rec, onClose, }) {
    const [hora1, setHora1] = useState(rec.config.hora1);
    const [hora2, setHora2] = useState(rec.config.hora2);
    const [incluirDomingo, setIncluirDomingo] = useState(rec.config.incluirDomingo);
    const [probando, setProbando] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [deptosDisponibles, setDeptosDisponibles] = useState([]);
    const [deptosSel, setDeptosSel] = useState(rec.destinatariosModulo.departamentos);
    const [incluirAdmins, setIncluirAdmins] = useState(rec.destinatariosModulo.incluirAdmins);
    const [permisoPush, setPermisoPush] = useState(() => estadoPermisoNotif());
    const fechaHoy = instanteEnCaracas(new Date()).fechaVe;
    const estadoHoy = leerEstadoDia(modulo, fechaHoy);
    useEffect(() => {
        setDeptosSel(rec.destinatariosModulo.departamentos);
        setIncluirAdmins(rec.destinatariosModulo.incluirAdmins);
    }, [rec.destinatariosModulo]);
    useEffect(() => {
        if (!rec.puedeEditarDestinatarios)
            return;
        let cancel = false;
        void (async () => {
            try {
                const usrs = await listUsuarios().catch(() => []);
                const lista = await getDepartamentos(usrs);
                if (!cancel)
                    setDeptosDisponibles(lista);
            }
            catch { }
        })();
        return () => { cancel = true; };
    }, [rec.puedeEditarDestinatarios]);
    const todosDeptos = Array.from(new Set([...deptosDisponibles, ...deptosSel])).sort((a, b) => a.localeCompare(b, 'es-VE'));
    function toggleDepto(d) {
        const dNorm = normalizarTextoDepto(d);
        setDeptosSel((prev) => {
            const existe = prev.some((x) => normalizarTextoDepto(x) === dNorm);
            if (existe)
                return prev.filter((x) => normalizarTextoDepto(x) !== dNorm);
            return [...prev, d];
        });
    }
    async function guardar() {
        setGuardando(true);
        try {
            const cambioHorario = hora1 !== rec.config.hora1 || hora2 !== rec.config.hora2 || incluirDomingo !== rec.config.incluirDomingo;
            rec.actualizarConfig({ hora1, hora2, incluirDomingo }, { reiniciarEstadoHoy: cambioHorario || estadoHoy.enviado });
            if (rec.puedeEditarDestinatarios) {
                await rec.guardarDestinatarios({ departamentos: deptosSel, incluirAdmins });
            }
            toast(cambioHorario || estadoHoy.enviado
                ? 'Configuración guardada y aviso de hoy reactivado'
                : 'Configuración de recordatorio guardada', 'success');
            onClose();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo guardar la configuración de destinatarios.', 'error');
        }
        finally {
            setGuardando(false);
        }
    }
    function restaurar() {
        setHora1(CONFIG_DEFECTO_JORNADA.hora1);
        setHora2(CONFIG_DEFECTO_JORNADA.hora2);
        setIncluirDomingo(CONFIG_DEFECTO_JORNADA.incluirDomingo);
        rec.actualizarConfig({ ...CONFIG_DEFECTO_JORNADA }, { reiniciarEstadoHoy: true });
        toast('Horario restaurado (4:00 p. m. y 4:30 p. m., Lun–Sáb)', 'info');
    }
    async function activarPermisoPush() {
        const res = await activarNotificaciones();
        setPermisoPush(estadoPermisoNotif());
        if (res.ok)
            toast('Notificaciones Push activadas en este navegador', 'success');
        else if (res.motivo)
            toast(res.motivo, 'warning');
    }
    async function probarAhora() {
        setProbando(true);
        try {
            const inst = instanteEnCaracas(new Date());
            const minAhora = Math.max(0, inst.minutosActuales - 1);
            const hh = String(Math.floor(minAhora / 60)).padStart(2, '0');
            const mm = String(minAhora % 60).padStart(2, '0');
            const horaPrueba = `${hh}:${mm}`;
            setHora1(horaPrueba);
            setIncluirDomingo(true);
            rec.actualizarConfig({ hora1: horaPrueba, hora2, incluirDomingo: true }, { reiniciarEstadoHoy: true });
            await rec.probarAvisoPush();
            setPermisoPush(estadoPermisoNotif());
        }
        finally {
            setProbando(false);
        }
    }
    const resumenDestinatarios = [
        ...(deptosSel.length ? deptosSel : ['Ningún departamento']),
        ...(incluirAdmins ? ['Administradores'] : []),
    ].join(' · ');
    return (_jsx(Modal, { title: `⚙ Aviso de Reporte Diario · ${LABEL_MODULO[modulo].titulo}`, compact: true, style: { maxWidth: 560, width: '95vw' }, onClose: onClose, footer: _jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', width: '100%', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost btn-sm", onClick: restaurar, children: "Restaurar 4:00 / 4:30 p. m." }), _jsxs("div", { style: { display: 'flex', gap: '.4rem' }, children: [_jsx("button", { type: "button", className: "btn btn-ghost", onClick: onClose, children: "Cancelar" }), _jsx("button", { type: "button", className: "btn btn-primary", disabled: guardando, onClick: () => void guardar(), children: guardando ? 'Guardando…' : 'Guardar configuración' })] })] }), children: _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.85rem' }, children: [_jsxs("p", { className: "muted", style: { margin: 0, fontSize: '.83rem' }, children: ["Configura los horarios de aviso (hora Venezuela) para recordar el env\u00EDo del ", _jsx("strong", { children: "\uD83D\uDCF2 Reporte del d\u00EDa" }), " y realiza pruebas de banner y notificaci\u00F3n Push."] }), rec.puedeEditarDestinatarios ? (_jsxs("div", { className: "card", style: { padding: '.7rem', background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', gap: '.5rem' }, children: [_jsx("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: _jsx("strong", { style: { fontSize: '.83rem' }, children: "\uD83D\uDC65 Departamentos que reciben este aviso (sincronizado en vivo)" }) }), _jsx("div", { className: "wsp-empresas-grid", children: todosDeptos.map((d) => {
                                const checked = deptosSel.some((x) => normalizarTextoDepto(x) === normalizarTextoDepto(d));
                                return (_jsxs("label", { className: `wsp-emp-chip ${checked ? 'checked' : ''}`, children: [_jsx("input", { type: "checkbox", checked: checked, onChange: () => toggleDepto(d) }), _jsx("span", { children: d })] }, d));
                            }) }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.8rem', cursor: 'pointer', marginTop: '.15rem' }, children: [_jsx("input", { type: "checkbox", checked: incluirAdmins, onChange: (e) => setIncluirAdmins(e.target.checked) }), _jsxs("span", { children: ["Incluir tambi\u00E9n a los ", _jsx("strong", { children: "Administradores del sistema" })] })] }), _jsx("small", { className: "muted", style: { fontSize: '.74rem' }, children: "Si renombras un departamento en Usuarios, esta regla se actualiza autom\u00E1ticamente." })] })) : (_jsxs("div", { className: "muted", style: { fontSize: '.76rem', padding: '.35rem .55rem', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', border: '1px solid var(--border)' }, children: ["\uD83D\uDC65 Destinatarios actuales del aviso: ", _jsx("strong", { children: resumenDestinatarios })] })), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem' }, children: [_jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.82rem' }, children: [_jsx("span", { children: "1er aviso (ideal 4:00 p. m.)" }), _jsx("input", { type: "time", className: "input", value: hora1, onChange: (e) => setHora1(e.target.value) })] }), _jsxs("label", { style: { display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.82rem' }, children: [_jsx("span", { children: "2do aviso (ideal 4:30 p. m.)" }), _jsx("input", { type: "time", className: "input", value: hora2, onChange: (e) => setHora2(e.target.value) })] })] }), _jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.82rem', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: incluirDomingo, onChange: (e) => setIncluirDomingo(e.target.checked) }), _jsx("span", { children: "Incluir domingos (activar solo para pruebas en domingo)" })] }), _jsxs("div", { className: "card", style: { padding: '.75rem', background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', gap: '.55rem' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' }, children: [_jsx("strong", { style: { fontSize: '.84rem' }, children: "\uD83E\uDDEA Zona de pruebas (aviso + contorno + Push)" }), _jsxs("div", { style: { display: 'flex', gap: '.35rem', alignItems: 'center', flexWrap: 'wrap' }, children: [_jsxs("span", { className: "badge", style: { fontSize: '.72rem' }, children: ["Hoy: ", rec.avisoActivo ? '🔔 Aviso activo' : estadoHoy.enviado ? '✅ Ya enviado (se reactivará al guardar)' : '⏳ En espera de hora'] }), _jsxs("span", { className: "badge", style: { fontSize: '.72rem' }, children: ["Push: ", permisoPush === 'granted' ? '✅ Permitido' : permisoPush === 'denied' ? '⛔ Bloqueado' : permisoPush === 'default' ? '⚠ Sin pedir' : 'No soportado'] })] })] }), _jsxs("div", { style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap' }, children: [permisoPush === 'default' && (_jsx("button", { type: "button", className: "btn btn-sm btn-primary", onClick: () => void activarPermisoPush(), children: "\uD83D\uDD13 Activar Push en este navegador" })), _jsx("button", { type: "button", className: "btn btn-sm btn-wsp", disabled: probando, onClick: () => void probarAhora(), children: probando ? 'Probando…' : '🔔 Probar aviso + Push ahora' }), _jsx("button", { type: "button", className: "btn btn-sm btn-ghost", onClick: () => {
                                        rec.reiniciarHoy();
                                        toast('Estado de hoy reiniciado', 'info');
                                    }, children: "\u21BA Reiniciar estado de hoy" })] }), _jsx("small", { className: "muted", style: { fontSize: '.75rem' }, children: "\u00ABProbar aviso + Push ahora\u00BB ajusta temporalmente el 1er aviso a tu hora actual, muestra el banner, resalta el bot\u00F3n y env\u00EDa una notificaci\u00F3n Push nativa. Al terminar, usa \u00ABRestaurar 4:00 / 4:30 p. m.\u00BB." })] })] }) }));
}
