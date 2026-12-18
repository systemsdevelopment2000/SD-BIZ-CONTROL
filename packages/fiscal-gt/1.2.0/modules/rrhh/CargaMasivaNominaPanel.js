import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { formatearBs } from './personalMoldeable.js';
import { CATALOGO_CIUDADES_PRINCIPALES, CATALOGO_CONDICION_INMUEBLE, CATALOGO_ESTADOS, CATALOGO_FUENTE_INGRESO, CATALOGO_MUNICIPIOS_PRINCIPALES, CATALOGO_OFICINAS_TESORO, CATALOGO_PARROQUIAS_PRINCIPALES, CATALOGO_REGIONES, CATALOGO_TIEMPO_CONTRATO, CATALOGO_TIPO_CUENTA, CATALOGO_TIPO_NOMINA, CATALOGO_TIPO_SOLICITUD, CATALOGO_TIPO_VIVIENDA, COLUMNAS_CARGA_MASIVA_NOMINA, } from './cargaMasivaNomina.js';
export function CargaMasivaNominaPanel({ filasLote, totalCandidatos, excluidosIds, onToggleTrabajador, onSeleccionarTodos, onLimpiarSeleccion, filtroCuenta0163, onChangeFiltroCuenta0163, conteoSin0163, conteoCon0163, orden, onChangeOrden, config, onChangeConfig, tasaBsSistema, tasaBsFecha, busqueda, onChangeBusqueda, }) {
    const [mostrarUbicacionAvanzada, setMostrarUbicacionAvanzada] = useState(false);
    const [modoVista, setModoVista] = useState('sabana_44');
    const [soloConAlertas, setSoloConAlertas] = useState(false);
    const filasActivas = useMemo(() => filasLote.filter((f) => !excluidosIds.has(f.personalId)), [filasLote, excluidosIds]);
    const resumen = useMemo(() => {
        const totalBs = filasActivas.reduce((acc, f) => acc + f.montoBs, 0);
        const totalUsd = filasActivas.reduce((acc, f) => acc + f.sueldoUsd, 0);
        const conAlertas = filasActivas.filter((f) => f.alertas.length > 0).length;
        const primerCorr = filasActivas[0]?.campos.correlativo_cliente ?? '—';
        const ultimoCorr = filasActivas[filasActivas.length - 1]?.campos.correlativo_cliente ?? '—';
        return {
            seleccionados: filasActivas.length,
            totalBs,
            totalUsd,
            conAlertas,
            completos: filasActivas.length - conAlertas,
            primerCorr,
            ultimoCorr,
        };
    }, [filasActivas]);
    const filasVisibles = useMemo(() => {
        let lista = filasLote;
        if (soloConAlertas) {
            lista = lista.filter((f) => f.alertas.length > 0);
        }
        if (busqueda.trim()) {
            const q = busqueda.trim().toLowerCase();
            lista = lista.filter((f) => f.nombreCompleto.toLowerCase().includes(q) ||
                f.cedulaLegible.toLowerCase().includes(q) ||
                f.campos.numero_cedula.includes(q) ||
                f.campos.correlativo_cliente.includes(q) ||
                f.cargoOriginal.toLowerCase().includes(q) ||
                f.campos.tipo_cargo.toLowerCase().includes(q) ||
                f.campos.profesion.toLowerCase().includes(q) ||
                f.departamento.toLowerCase().includes(q));
        }
        return lista;
    }, [filasLote, soloConAlertas, busqueda]);
    const labelStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '.2rem',
        fontSize: '.73rem',
        color: 'var(--text-muted, #94a3b8)',
    };
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '.75rem' }, children: [_jsxs("div", { style: {
                    background: 'var(--surface-2, #182230)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '.65rem .8rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '.5rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.8rem', fontWeight: 600, marginRight: '.2rem' }, children: "\uD83C\uDFE6 Filtro Cuenta 0163:" }), _jsxs("button", { type: "button", className: `btn btn-xs ${filtroCuenta0163 === 'todos' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => onChangeFiltroCuenta0163('todos'), children: ["\uD83C\uDF10 Todos (", conteoSin0163 + conteoCon0163, ")"] }), _jsxs("button", { type: "button", className: `btn btn-xs ${filtroCuenta0163 === 'sin_0163' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => onChangeFiltroCuenta0163('sin_0163'), title: "Ideal para aperturas masivas de cuenta n\u00F3mina en Banco del Tesoro", children: ["\uD83C\uDD95 Sin cuenta 0163 (", conteoSin0163, ")"] }), _jsxs("button", { type: "button", className: `btn btn-xs ${filtroCuenta0163 === 'con_0163' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => onChangeFiltroCuenta0163('con_0163'), children: ["\u2705 Con cuenta 0163 (", conteoCon0163, ")"] })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.78rem' }, children: [_jsx("span", { style: { fontWeight: 600 }, children: "Ordenar correlativos por:" }), _jsxs("select", { className: "input input-xs", value: orden, onChange: (e) => onChangeOrden(e.target.value), style: { width: 'auto' }, children: [_jsx("option", { value: "alfabetico", children: "\uD83D\uDD24 Nombres y Apellidos (A-Z)" }), _jsx("option", { value: "cedula", children: "\uD83C\uDD94 C\u00E9dula de Identidad" }), _jsx("option", { value: "antiguedad_desc", children: "\u23F3 Mayor Antig\u00FCedad" }), _jsx("option", { value: "sueldo_desc", children: "\uD83D\uDCB5 Sueldo Base (Mayor a menor)" }), _jsx("option", { value: "sueldo_asc", children: "\uD83D\uDCB5 Sueldo Base (Menor a mayor)" })] })] })] }), _jsxs("div", { style: {
                    background: 'var(--surface-2, #182230)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '.7rem .85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '.65rem',
                }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.4rem' }, children: [_jsxs("div", { children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 700, color: 'var(--text, #f1f5f9)' }, children: "\u2699\uFE0F Par\u00E1metros Bancarios, Correlativos y C\u00F3digos (Plantilla 44 Columnas \u00B7 Moneda Nacional)" }), _jsx("div", { style: { fontSize: '.72rem', color: 'var(--text-muted, #94a3b8)' }, children: "Los c\u00F3digos de profesi\u00F3n, cargo, estado civil, educaci\u00F3n, dependientes y ubicaci\u00F3n se asignan autom\u00E1ticamente por trabajador." })] }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: () => setMostrarUbicacionAvanzada((v) => !v), children: mostrarUbicacionAvanzada ? '▲ Ocultar códigos de domicilio y TXT' : '▼ Códigos de domicilio / formato TXT' })] }), _jsxs("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
                            gap: '.55rem',
                        }, children: [_jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Correlativo Inicial (Col. B)" }), _jsx("input", { type: "number", min: 1, step: 1, className: "input input-xs", value: config.correlativoInicial, onChange: (e) => onChangeConfig({ correlativoInicial: Math.max(1, Number(e.target.value) || 1) }) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Base Sueldo B\u00E1sico Bs (Col. AM)" }), _jsxs("select", { className: "input input-xs", value: config.porcionSueldo, onChange: (e) => onChangeConfig({ porcionSueldo: e.target.value }), children: [_jsx("option", { value: "bs_100", children: "100% Sueldo en Bs (USD \u00D7 Tasa)" }), _jsx("option", { value: "bs_20", children: "20% Porci\u00F3n N\u00F3mina en Bs" }), _jsx("option", { value: "bs_80", children: "80% Complemento en Bs" }), _jsx("option", { value: "monto_fijo_bs", children: "Monto fijo Bs igual para todos" })] })] }), config.porcionSueldo === 'monto_fijo_bs' ? (_jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Monto Fijo Sueldo (Bs)" }), _jsx("input", { type: "number", min: 0, step: "0.01", className: "input input-xs", value: config.montoFijoBs || '', placeholder: "Ej. 130.00", onChange: (e) => onChangeConfig({ montoFijoBs: Math.max(0, Number(e.target.value) || 0) }) })] })) : (_jsxs("label", { style: labelStyle, children: [_jsxs("span", { children: ["Tasa BCV (Bs/USD)", tasaBsFecha ? ` · ${tasaBsFecha}` : ''] }), _jsxs("div", { style: { display: 'flex', gap: '.25rem' }, children: [_jsx("input", { type: "number", min: 0, step: "0.01", className: "input input-xs", value: config.tasaBs || '', placeholder: "Tasa Bs", onChange: (e) => onChangeConfig({ tasaBs: Math.max(0, Number(e.target.value) || 0) }), style: { flex: 1 } }), tasaBsSistema && tasaBsSistema > 0 && Math.abs(config.tasaBs - tasaBsSistema) > 0.001 && (_jsx("button", { type: "button", className: "btn btn-ghost btn-xs", title: "Restaurar tasa BCV del d\u00EDa", onClick: () => onChangeConfig({ tasaBs: tasaBsSistema }), children: "\u21BA" }))] })] })), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Formato Trama Sueldo (15 d\u00EDg.)" }), _jsxs("select", { className: "input input-xs", value: config.modoDecimalesSueldo, onChange: (e) => onChangeConfig({ modoDecimalesSueldo: e.target.value }), children: [_jsx("option", { value: "centimos", children: "C\u00E9ntimos impl\u00EDcitos \u00D7100 (Est\u00E1ndar)" }), _jsx("option", { value: "entero", children: "Entero redondeado sin decimales" })] })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Oficina Principal (Col. AP)" }), _jsx("select", { className: "input input-xs", value: config.oficinaPrincipal, onChange: (e) => onChangeConfig({
                                            oficinaPrincipal: e.target.value,
                                            oficinaSecundaria: config.oficinaSecundaria === config.oficinaPrincipal
                                                ? e.target.value
                                                : config.oficinaSecundaria,
                                        }), children: CATALOGO_OFICINAS_TESORO.map((of) => (_jsxs("option", { value: of.codigo, children: [of.codigo, " \u00B7 ", of.descripcion] }, of.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Oficina Secundaria (Col. AQ)" }), _jsx("select", { className: "input input-xs", value: config.oficinaSecundaria, onChange: (e) => onChangeConfig({ oficinaSecundaria: e.target.value }), children: CATALOGO_OFICINAS_TESORO.map((of) => (_jsxs("option", { value: of.codigo, children: [of.codigo, " \u00B7 ", of.descripcion] }, of.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Tipo de Cuenta (Col. AL)" }), _jsx("select", { className: "input input-xs", value: config.tipoCuenta, onChange: (e) => onChangeConfig({ tipoCuenta: e.target.value }), children: CATALOGO_TIPO_CUENTA.map((c) => (_jsxs("option", { value: c.codigo, children: [c.codigo, " \u00B7 ", c.descripcion] }, c.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Tipo de N\u00F3mina (Col. AK)" }), _jsx("select", { className: "input input-xs", value: config.tipoNomina, onChange: (e) => onChangeConfig({ tipoNomina: e.target.value }), children: CATALOGO_TIPO_NOMINA.map((n) => (_jsxs("option", { value: n.codigo, children: [n.codigo, " \u00B7 ", n.descripcion] }, n.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Contrato (Col. AJ)" }), _jsx("select", { className: "input input-xs", value: config.tipoContrato, onChange: (e) => onChangeConfig({ tipoContrato: e.target.value }), children: CATALOGO_TIEMPO_CONTRATO.map((c) => (_jsxs("option", { value: c.codigo, children: [c.codigo, " \u00B7 ", c.descripcion] }, c.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Solicitud (Col. AR)" }), _jsx("select", { className: "input input-xs", value: config.tipoSolicitud, onChange: (e) => onChangeConfig({ tipoSolicitud: e.target.value }), children: CATALOGO_TIPO_SOLICITUD.map((s) => (_jsxs("option", { value: s.codigo, children: [s.codigo, " \u00B7 ", s.descripcion] }, s.codigo))) })] })] }), mostrarUbicacionAvanzada && (_jsxs("div", { style: {
                            borderTop: '1px solid var(--border)',
                            paddingTop: '.6rem',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
                            gap: '.55rem',
                        }, children: [_jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Regi\u00F3n respaldo (Col. T)" }), _jsx("select", { className: "input input-xs", value: config.regionDefecto, onChange: (e) => onChangeConfig({ regionDefecto: e.target.value }), children: CATALOGO_REGIONES.map((r) => (_jsxs("option", { value: r.codigo, children: [r.codigo, " \u00B7 ", r.descripcion] }, r.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Estado respaldo (Col. U)" }), _jsx("select", { className: "input input-xs", value: config.estadoDefecto, onChange: (e) => onChangeConfig({ estadoDefecto: e.target.value }), children: CATALOGO_ESTADOS.map((es) => (_jsxs("option", { value: es.codigo, children: [es.codigo, " \u00B7 ", es.descripcion] }, es.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Ciudad respaldo (Col. V)" }), _jsx("select", { className: "input input-xs", value: config.ciudadDefecto, onChange: (e) => {
                                            const sel = CATALOGO_CIUDADES_PRINCIPALES.find((c) => c.codigo === e.target.value);
                                            onChangeConfig({
                                                ciudadDefecto: e.target.value,
                                                ...(sel ? { zonaPostalDefecto: sel.zonaPostal } : {}),
                                            });
                                        }, children: CATALOGO_CIUDADES_PRINCIPALES.map((c) => (_jsxs("option", { value: c.codigo, children: [c.codigo, " \u00B7 ", c.descripcion] }, c.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Municipio respaldo (Col. W)" }), _jsx("select", { className: "input input-xs", value: config.municipioDefecto, onChange: (e) => onChangeConfig({ municipioDefecto: e.target.value }), children: CATALOGO_MUNICIPIOS_PRINCIPALES.map((m) => (_jsxs("option", { value: m.codigo, children: [m.codigo, " \u00B7 ", m.descripcion] }, m.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Parroquia respaldo (Col. X)" }), _jsx("select", { className: "input input-xs", value: config.parroquiaDefecto, onChange: (e) => onChangeConfig({ parroquiaDefecto: e.target.value }), children: CATALOGO_PARROQUIAS_PRINCIPALES.map((p) => (_jsxs("option", { value: p.codigo, children: [p.codigo, " \u00B7 ", p.descripcion] }, p.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Zona Postal (Col. Y \u00B7 10 d\u00EDg.)" }), _jsx("input", { type: "text", className: "input input-xs", value: config.zonaPostalDefecto, onChange: (e) => onChangeConfig({ zonaPostalDefecto: e.target.value }), placeholder: "8050" })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Cond. Inmueble (Col. AB)" }), _jsx("select", { className: "input input-xs", value: config.condicionInmuebleDefecto, onChange: (e) => onChangeConfig({ condicionInmuebleDefecto: e.target.value }), children: CATALOGO_CONDICION_INMUEBLE.map((i) => (_jsxs("option", { value: i.codigo, children: [i.codigo, " \u00B7 ", i.descripcion] }, i.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Vivienda (Col. AC)" }), _jsx("select", { className: "input input-xs", value: config.tipoViviendaDefecto, onChange: (e) => onChangeConfig({ tipoViviendaDefecto: e.target.value }), children: CATALOGO_TIPO_VIVIENDA.map((v) => (_jsxs("option", { value: v.codigo, children: [v.codigo, " \u00B7 ", v.descripcion] }, v.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Fuente Ingreso (Col. AI)" }), _jsx("select", { className: "input input-xs", value: config.fuenteIngreso, onChange: (e) => onChangeConfig({ fuenteIngreso: e.target.value }), children: CATALOGO_FUENTE_INGRESO.map((f) => (_jsxs("option", { value: f.codigo, children: [f.codigo, " \u00B7 ", f.descripcion] }, f.codigo))) })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Estructura Archivo TXT" }), _jsxs("select", { className: "input input-xs", value: config.modoContenidoTxt, onChange: (e) => onChangeConfig({ modoContenidoTxt: e.target.value }), children: [_jsx("option", { value: "resumen_hoja1", children: "Resumen Hoja 1 (Ref \u00B7 C\u00E9dula \u00B7 Cuenta \u00B7 Monto)" }), _jsx("option", { value: "sabana_44", children: "S\u00E1bana Completa 44 Columnas (Apertura)" })] })] }), _jsxs("label", { style: labelStyle, children: [_jsx("span", { children: "Separador Archivo TXT" }), _jsxs("select", { className: "input input-xs", value: config.separadorTxt, onChange: (e) => onChangeConfig({ separadorTxt: e.target.value }), children: [_jsx("option", { value: '\t', children: "Tabulaci\u00F3n (TAB \u00B7 Hoja 1 Excel)" }), _jsx("option", { value: "ancho_fijo", children: "Sin separador (trama fija continua)" }), _jsx("option", { value: ";", children: "Punto y coma (;)" }), _jsx("option", { value: "|", children: "Barra vertical (|)" })] })] }), _jsxs("label", { style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '.4rem',
                                    fontSize: '.76rem',
                                    cursor: 'pointer',
                                    alignSelf: 'end',
                                    paddingBottom: '.3rem',
                                }, children: [_jsx("input", { type: "checkbox", checked: config.incluirEncabezadoPlano, onChange: (e) => onChangeConfig({ incluirEncabezadoPlano: e.target.checked }) }), _jsx("span", { children: "Incluir encabezados en CSV / TXT" })] })] }))] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '.6rem' }, children: [_jsxs("div", { style: {
                            background: 'var(--surface-2, #182230)',
                            border: '1px solid var(--border)',
                            borderTop: '3px solid #ff8a00',
                            borderRadius: '6px',
                            padding: '.5rem .7rem',
                        }, children: [_jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontWeight: 600 }, children: "TRABAJADORES EN LOTE" }), _jsxs("div", { style: { fontSize: '1.2rem', fontWeight: 700, color: '#ff8a00' }, children: [resumen.seleccionados, ' ', _jsxs("span", { style: { fontSize: '.78rem', fontWeight: 500, color: '#94a3b8' }, children: ["de ", totalCandidatos] })] }), _jsx("div", { style: { fontSize: '.68rem', color: '#64748b' }, children: "44 columnas oficiales (A..AR)" })] }), _jsxs("div", { style: {
                            background: 'var(--surface-2, #182230)',
                            border: '1px solid var(--border)',
                            borderTop: '3px solid #38bdf8',
                            borderRadius: '6px',
                            padding: '.5rem .7rem',
                        }, children: [_jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontWeight: 600 }, children: "RANGO CORRELATIVO CLIENTE" }), _jsxs("div", { style: { fontSize: '1.05rem', fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }, children: [resumen.primerCorr, " \u2192 ", resumen.ultimoCorr] }), _jsxs("div", { style: { fontSize: '.68rem', color: '#64748b' }, children: ["Banco ", config.numeroBanco, " \u00B7 Ofic. ", config.oficinaPrincipal, " \u00B7 Cta ", config.tipoCuenta] })] }), _jsxs("div", { style: {
                            background: 'var(--surface-2, #182230)',
                            border: '1px solid var(--border)',
                            borderTop: '3px solid #22c55e',
                            borderRadius: '6px',
                            padding: '.5rem .7rem',
                        }, children: [_jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontWeight: 600 }, children: "MASA SALARIAL LOTE (BS)" }), _jsx("div", { style: { fontSize: '1.15rem', fontWeight: 700, color: '#22c55e' }, children: formatearBs(resumen.totalBs) }), _jsxs("div", { style: { fontSize: '.68rem', color: '#64748b' }, children: ["Base USD $", resumen.totalUsd.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })] })] }), _jsxs("div", { style: {
                            background: 'var(--surface-2, #182230)',
                            border: '1px solid var(--border)',
                            borderTop: `3px solid ${resumen.conAlertas > 0 ? '#f59e0b' : '#22c55e'}`,
                            borderRadius: '6px',
                            padding: '.5rem .7rem',
                        }, children: [_jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontWeight: 600 }, children: "ESTADO DE DATOS" }), _jsxs("div", { style: {
                                    fontSize: '1.1rem',
                                    fontWeight: 700,
                                    color: resumen.conAlertas > 0 ? '#f59e0b' : '#22c55e',
                                }, children: [resumen.completos, " OK \u00B7 ", resumen.conAlertas, " con alerta"] }), _jsx("div", { style: { fontSize: '.68rem', color: '#64748b' }, children: resumen.conAlertas > 0 ? 'Revisa nac., celular o correo faltante' : 'Listo para carga bancaria' })] })] }), _jsxs("div", { style: {
                    background: 'var(--surface-2, #182230)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '.65rem .8rem',
                }, children: [_jsxs("div", { style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '.45rem',
                            marginBottom: '.55rem',
                        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: '.84rem', fontWeight: 600 }, children: "\uD83D\uDC41\uFE0F Vista Previa \u00B7 Carga Masiva" }), _jsxs("span", { className: "badge badge-sm", children: [filasVisibles.length, " visibles"] }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: onSeleccionarTodos, children: "Marcar todos" }), _jsx("button", { type: "button", className: "btn btn-ghost btn-xs", onClick: onLimpiarSeleccion, children: "Desmarcar" }), resumen.conAlertas > 0 && (_jsxs("button", { type: "button", className: `btn btn-xs ${soloConAlertas ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setSoloConAlertas((v) => !v), children: ["\u26A0\uFE0F Solo alertas (", resumen.conAlertas, ")"] }))] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap' }, children: [_jsxs("div", { style: { display: 'inline-flex', gap: '.25rem', flexWrap: 'wrap' }, children: [_jsx("button", { type: "button", className: `btn btn-xs ${modoVista === 'sabana_44' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoVista('sabana_44'), children: "\uD83C\uDFE6 S\u00E1bana 44 Cols (A\u2013AR)" }), _jsx("button", { type: "button", className: `btn btn-xs ${modoVista === 'resumen_txt' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoVista('resumen_txt'), title: "Datos tipo resumen de la Hoja 1 del Excel que se exportan en el TXT", children: "\uD83D\uDCDD Resumen TXT (Hoja 1)" }), _jsx("button", { type: "button", className: `btn btn-xs ${modoVista === 'legible' ? 'btn-primary' : 'btn-ghost'}`, onClick: () => setModoVista('legible'), children: "\uD83D\uDCCB Resumen Legible" })] }), _jsx("input", { type: "search", placeholder: "Buscar nombre, c\u00E9dula, cargo, c\u00F3digo\u2026", className: "input input-xs", value: busqueda, onChange: (e) => onChangeBusqueda(e.target.value), style: { width: '240px' } })] })] }), _jsx("div", { style: { maxHeight: '300px', overflow: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }, children: filasVisibles.length === 0 ? (_jsx("div", { style: { textAlign: 'center', padding: '2rem 1rem', color: '#94a3b8', fontSize: '.84rem' }, children: "No hay trabajadores que coincidan con los filtros actuales." })) : modoVista === 'resumen_txt' ? (_jsxs("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: '.76rem' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'var(--surface-3, #334155)', color: '#fff', position: 'sticky', top: 0, zIndex: 2 }, children: [_jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "\u2713" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "A \u00B7 Referencia (10 d\u00EDg.)" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "B \u00B7 C\u00E9dula (V+9 d\u00EDg.)" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "C \u00B7 Cuenta Bancaria N\u00F3mina (20 d\u00EDg.)" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'right' }, children: "D \u00B7 Monto TXT (15 d\u00EDg.)" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Trabajador (Referencia visual)" })] }) }), _jsx("tbody", { children: filasVisibles.map((f, idx) => {
                                        const incluido = !excluidosIds.has(f.personalId);
                                        const sinCuenta = !f.resumenTxt.cuenta20;
                                        return (_jsxs("tr", { style: {
                                                background: idx % 2 === 1 ? 'rgba(255,255,255,0.025)' : 'transparent',
                                                borderBottom: '1px solid var(--border)',
                                                opacity: incluido ? 1 : 0.45,
                                            }, children: [_jsx("td", { style: { padding: '.38rem .5rem', textAlign: 'center' }, children: _jsx("input", { type: "checkbox", checked: incluido, onChange: () => onToggleTrabajador(f.personalId) }) }), _jsx("td", { style: { padding: '.38rem .5rem', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }, children: f.resumenTxt.referencia10 }), _jsx("td", { style: { padding: '.38rem .5rem', textAlign: 'center', fontFamily: 'monospace' }, children: f.resumenTxt.cedula10 }), _jsx("td", { style: {
                                                        padding: '.38rem .5rem',
                                                        textAlign: 'center',
                                                        fontFamily: 'monospace',
                                                        color: sinCuenta ? '#f59e0b' : '#e2e8f0',
                                                    }, children: f.resumenTxt.cuenta20 || '—' }), _jsxs("td", { style: { padding: '.38rem .5rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#22c55e' }, children: [f.resumenTxt.monto15, _jsx("div", { style: { fontSize: '.66rem', color: '#94a3b8', fontFamily: 'sans-serif', fontWeight: 500 }, children: formatearBs(f.montoBs) })] }), _jsxs("td", { style: { padding: '.38rem .5rem' }, children: [_jsx("div", { style: { fontWeight: 600 }, children: f.nombreCompleto }), _jsx("div", { style: { fontSize: '.68rem', color: sinCuenta ? '#f59e0b' : '#94a3b8' }, children: sinCuenta
                                                                ? '⚠ Cuenta nómina vacía (no se copia de transferencias)'
                                                                : '✓ Cuenta nómina cargada en la ficha' })] })] }, f.personalId));
                                    }) })] })) : modoVista === 'sabana_44' ? (_jsxs("table", { style: { width: 'max-content', minWidth: '100%', borderCollapse: 'collapse', fontSize: '.74rem' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'var(--surface-3, #334155)', color: '#fff', position: 'sticky', top: 0, zIndex: 2 }, children: [_jsx("th", { style: { padding: '.4rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "\u2713" }), _jsx("th", { style: { padding: '.4rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Estado" }), COLUMNAS_CARGA_MASIVA_NOMINA.map((col) => (_jsxs("th", { title: col.tituloPlanilla, style: {
                                                    padding: '.4rem .55rem',
                                                    borderBottom: '2px solid #ff8a00',
                                                    textAlign: col.alineacion,
                                                    whiteSpace: 'nowrap',
                                                }, children: [_jsx("span", { style: { color: '#fbbf24', marginRight: '.25rem', fontFamily: 'monospace' }, children: col.colLetra }), col.etiquetaCorta] }, col.clave)))] }) }), _jsx("tbody", { children: filasVisibles.map((f, idx) => {
                                        const incluido = !excluidosIds.has(f.personalId);
                                        return (_jsxs("tr", { style: {
                                                background: idx % 2 === 1 ? 'rgba(255,255,255,0.025)' : 'transparent',
                                                borderBottom: '1px solid var(--border)',
                                                opacity: incluido ? 1 : 0.45,
                                            }, children: [_jsx("td", { style: { padding: '.35rem .5rem', textAlign: 'center' }, children: _jsx("input", { type: "checkbox", checked: incluido, onChange: () => onToggleTrabajador(f.personalId) }) }), _jsx("td", { style: { padding: '.35rem .5rem', whiteSpace: 'nowrap' }, children: f.alertas.length === 0 ? (_jsx("span", { style: { color: '#22c55e', fontWeight: 600, fontSize: '.7rem' }, children: "\u25CF OK" })) : (_jsxs("span", { title: f.alertas.join(' · '), style: { color: '#f59e0b', fontWeight: 600, fontSize: '.7rem', cursor: 'help' }, children: ["\u26A0 ", f.alertas[0], f.alertas.length > 1 ? ` (+${f.alertas.length - 1})` : ''] })) }), COLUMNAS_CARGA_MASIVA_NOMINA.map((col, cIdx) => {
                                                    const val = f.celdas[cIdx];
                                                    const esMonospace = col.mascara.startsWith('0') || col.mascara === 'ddmmyyyy' || col.anchoFijo <= 6;
                                                    return (_jsx("td", { style: {
                                                            padding: '.35rem .55rem',
                                                            textAlign: col.alineacion,
                                                            whiteSpace: 'nowrap',
                                                            fontFamily: esMonospace ? 'monospace' : 'inherit',
                                                            color: val ? 'inherit' : '#64748b',
                                                        }, children: val || '—' }, col.clave));
                                                })] }, f.personalId));
                                    }) })] })) : (_jsxs("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: '.76rem' }, children: [_jsx("thead", { children: _jsxs("tr", { style: { background: 'var(--surface-3, #334155)', color: '#fff', position: 'sticky', top: 0, zIndex: 2 }, children: [_jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "\u2713" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "Correlativo" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "Doc / C\u00E9dula 15 d\u00EDg." }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Trabajador" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Cargo \u2192 C\u00F3d." }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Educ / Prof." }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'center' }, children: "Ubicaci\u00F3n" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'right' }, children: "Sueldo Bs / Trama" }), _jsx("th", { style: { padding: '.42rem .5rem', borderBottom: '2px solid #ff8a00', textAlign: 'left' }, children: "Alertas" })] }) }), _jsx("tbody", { children: filasVisibles.map((f, idx) => {
                                        const incluido = !excluidosIds.has(f.personalId);
                                        return (_jsxs("tr", { style: {
                                                background: idx % 2 === 1 ? 'rgba(255,255,255,0.025)' : 'transparent',
                                                borderBottom: '1px solid var(--border)',
                                                opacity: incluido ? 1 : 0.45,
                                            }, children: [_jsx("td", { style: { padding: '.38rem .5rem', textAlign: 'center' }, children: _jsx("input", { type: "checkbox", checked: incluido, onChange: () => onToggleTrabajador(f.personalId) }) }), _jsx("td", { style: { padding: '.38rem .5rem', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }, children: incluido ? f.campos.correlativo_cliente : '—' }), _jsxs("td", { style: { padding: '.38rem .5rem', textAlign: 'center', fontFamily: 'monospace' }, children: [f.campos.tipo_documento, "-", f.campos.numero_cedula] }), _jsxs("td", { style: { padding: '.38rem .5rem' }, children: [_jsx("div", { style: { fontWeight: 600 }, children: f.nombreCompleto }), _jsxs("div", { style: { fontSize: '.68rem', color: '#94a3b8' }, children: [f.empresa, " \u00B7 ", f.departamento, ' ', f.tieneCuenta0163 ? '· 🏦 0163 en transferencias' : ''] })] }), _jsxs("td", { style: { padding: '.38rem .5rem' }, children: [_jsx("div", { children: f.cargoOriginal }), _jsxs("div", { style: { fontSize: '.68rem', color: '#fbbf24', fontFamily: 'monospace' }, children: [f.campos.tipo_cargo, " \u00B7 ", f.cargoCatalogoDesc] })] }), _jsxs("td", { style: { padding: '.38rem .5rem' }, children: [_jsxs("div", { style: { fontFamily: 'monospace' }, children: ["Ed:", f.campos.nivel_educacion, " \u00B7 Prof:", f.campos.profesion] }), _jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8' }, children: f.profesionCatalogoDesc })] }), _jsxs("td", { style: { padding: '.38rem .5rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '.7rem' }, children: [f.campos.region, "\u00B7", f.campos.estado, "\u00B7", f.campos.ciudad, "\u00B7", f.campos.municipio, "\u00B7", f.campos.parroquia] }), _jsxs("td", { style: { padding: '.38rem .5rem', textAlign: 'right' }, children: [_jsx("div", { style: { fontWeight: 700, color: '#22c55e' }, children: formatearBs(f.montoBs) }), _jsx("div", { style: { fontSize: '.68rem', color: '#94a3b8', fontFamily: 'monospace' }, children: f.campos.sueldo_basico })] }), _jsx("td", { style: { padding: '.38rem .5rem' }, children: f.alertas.length === 0 ? (_jsx("span", { style: { color: '#22c55e', fontWeight: 600, fontSize: '.72rem' }, children: "Completo" })) : (_jsx("span", { style: { color: '#f59e0b', fontSize: '.7rem' }, children: f.alertas.join(', ') })) })] }, f.personalId));
                                    }) })] })) })] })] }));
}
