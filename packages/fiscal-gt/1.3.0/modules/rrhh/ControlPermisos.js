import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { date } from './../../shared/lib/format.js';
const REFERENCIA_ANUAL = 7;
export function leerDuracionPermiso(texto) {
    const valor = texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
    const partes = /^(\d+(?:[.,]\d+)?)\s*(dia(?:s|\(s\))?|h(?:oras?|rs?\.?)?)$/.exec(valor);
    if (!partes)
        return null;
    const cantidad = Number(partes[1].replace(',', '.'));
    if (!Number.isFinite(cantidad) || cantidad <= 0)
        return null;
    return { cantidad, unidad: partes[2].startsWith('h') ? 'horas' : 'dias' };
}
export function duracionGuardada(evento) {
    return evento.control_permiso ?? leerDuracionPermiso(evento.solicitud?.tiempo_solicitado ?? '');
}
function anioPermiso(evento) {
    return (evento.fecha_desde || evento.fecha_hasta || evento.created_at).slice(0, 4);
}
function diasParaResumen(evento, anio) {
    if (evento.tipo !== 'permiso' || /^(anulad|cancelad|rechazad)/i.test(evento.estado) || anioPermiso(evento) !== anio)
        return 0;
    const duracion = duracionGuardada(evento);
    if (duracion?.unidad === 'horas')
        return 0;
    const dias = duracion?.cantidad ?? Number(evento.dias);
    return Number.isFinite(dias) && dias > 0 ? dias : 0;
}
export function detallePermisos(eventos, anio, trabajadorId) {
    return eventos.filter((evento) => evento.personal_id === trabajadorId).flatMap((evento) => {
        const dias = diasParaResumen(evento, anio);
        if (!dias)
            return [];
        const desde = evento.fecha_desde || evento.fecha_hasta || '';
        const hasta = evento.fecha_hasta || desde;
        const goce = evento.control_permiso?.sinGoce;
        return [{
                id: evento.id, dias, desde, hasta,
                motivo: evento.solicitud?.motivo?.trim() || evento.descripcion?.trim() || '—',
                remuneracion: goce === true ? 'Sin goce' : goce === false ? 'Con goce' : 'Por clasificar',
            }];
    }).sort((a, b) => b.desde.localeCompare(a.desde));
}
export function resumirPermisos(eventos, anio) {
    const resumen = new Map();
    for (const evento of eventos) {
        const dias = diasParaResumen(evento, anio);
        if (!dias)
            continue;
        const fila = resumen.get(evento.personal_id) ?? { dias: 0, sinGoce: 0, sinClasificar: 0 };
        fila.dias += dias;
        if (evento.control_permiso?.sinGoce === true)
            fila.sinGoce += dias;
        if (evento.control_permiso?.sinGoce == null)
            fila.sinClasificar += dias;
        resumen.set(evento.personal_id, fila);
    }
    return resumen;
}
const formatoDias = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
export function ResumenControlPermisos({ eventos, personal, loading, error }) {
    const actual = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'America/Caracas' }).format(new Date());
    const [anio, setAnio] = useState(actual);
    const [busqueda, setBusqueda] = useState('');
    const [trabajadorId, setTrabajadorId] = useState(null);
    const permisos = useMemo(() => {
        const personas = new Set(personal.map((p) => p.id));
        return eventos.filter((e) => e.tipo === 'permiso' && personas.has(e.personal_id));
    }, [eventos, personal]);
    const anios = useMemo(() => [...new Set([actual, anio, ...permisos.map(anioPermiso)])].sort().reverse(), [actual, anio, permisos]);
    const totales = useMemo(() => resumirPermisos(permisos, anio), [permisos, anio]);
    const trabajador = trabajadorId ? personal.find((p) => p.id === trabajadorId) : null;
    const detalle = trabajador ? detallePermisos(permisos, anio, trabajador.id) : [];
    const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
    const filas = personal.filter((p) => (p.activo || totales.has(p.id))
        && normalizar(`${p.nombre} ${p.apellido} ${p.cedula ?? ''}`).includes(normalizar(busqueda)))
        .sort((a, b) => `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`, 'es'));
    return (_jsxs("section", { className: "card", style: { padding: '.85rem', marginBottom: '1rem' }, "aria-label": "Resumen de permisos por d\u00EDas", children: [_jsx("h3", { className: "card-title", style: { marginBottom: '.35rem' }, children: "Resumen de permisos por d\u00EDas" }), _jsxs("p", { className: "muted", style: { margin: '0 0 .7rem' }, children: ["Referencia interna de ", REFERENCIA_ANUAL, " d\u00EDas sin goce por a\u00F1o de inicio del permiso. Los registros pendientes de clasificar requieren revisi\u00F3n de RRHH."] }), _jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '.65rem', marginBottom: '.65rem' }, children: [_jsxs("label", { children: ["A\u00F1o ", _jsx("select", { className: "select", value: anio, onChange: (e) => setAnio(e.target.value), children: anios.map((a) => _jsx("option", { children: a }, a)) })] }), _jsxs("label", { style: { flex: '1 1 240px' }, children: ["Trabajador", _jsx("input", { type: "search", className: "input", value: busqueda, onChange: (e) => setBusqueda(e.target.value), placeholder: "Buscar por nombre o c\u00E9dula" })] })] }), loading ? _jsx("p", { className: "muted", children: "Cargando permisos\u2026" }) : error ? _jsx("p", { role: "alert", children: "No se pudo cargar el resumen de permisos." }) : (_jsx("div", { className: "table-wrap", style: { maxHeight: '22rem', overflow: 'auto' }, children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Trabajador" }), _jsx("th", { children: "D\u00EDas solicitados" }), _jsx("th", { children: "Sin goce" }), _jsx("th", { children: "Por clasificar" }), _jsx("th", { children: "Saldo de referencia" })] }) }), _jsxs("tbody", { children: [filas.map((p) => {
                                    const total = totales.get(p.id);
                                    const saldo = REFERENCIA_ANUAL - (total?.sinGoce ?? 0);
                                    return _jsxs("tr", { children: [_jsx("td", { children: _jsxs("button", { type: "button", className: "btn btn-ghost btn-sm", style: { textAlign: 'left', whiteSpace: 'normal' }, onClick: () => setTrabajadorId(p.id), children: [p.nombre, " ", p.apellido] }) }), _jsx("td", { children: formatoDias.format(total?.dias ?? 0) }), _jsx("td", { children: formatoDias.format(total?.sinGoce ?? 0) }), _jsx("td", { children: formatoDias.format(total?.sinClasificar ?? 0) }), _jsx("td", { className: saldo <= 0 ? 'mono' : undefined, children: saldo < 0 ? `Excedido en ${formatoDias.format(-saldo)}` : formatoDias.format(saldo) })] }, p.id);
                                }), !filas.length && _jsx("tr", { children: _jsx("td", { colSpan: 5, children: "Sin trabajadores para mostrar." }) })] })] }) })), trabajador && !loading && !error && (_jsx(Modal, { title: `Permisos por días · ${trabajador.nombre} ${trabajador.apellido ?? ''} · ${anio}`, size: "lg", onClose: () => setTrabajadorId(null), children: detalle.length ? (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Fecha del permiso" }), _jsx("th", { children: "D\u00EDas" }), _jsx("th", { children: "Motivo" }), _jsx("th", { children: "Remuneraci\u00F3n" })] }) }), _jsx("tbody", { children: detalle.map((p) => (_jsxs("tr", { children: [_jsxs("td", { children: [p.desde ? date(p.desde) : '—', p.hasta !== p.desde ? ` → ${date(p.hasta)}` : ''] }), _jsx("td", { children: formatoDias.format(p.dias) }), _jsx("td", { children: p.motivo }), _jsx("td", { children: _jsx("span", { className: "badge", children: p.remuneracion }) })] }, p.id))) })] }) })) : _jsxs("p", { className: "muted", children: ["Sin permisos por d\u00EDas en ", anio, "."] }) }))] }));
}
