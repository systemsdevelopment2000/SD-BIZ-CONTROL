import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { Modal } from './../../shared/ui/Modal.js';
import { toast } from './../../shared/ui/Toast.js';
import { date, money } from './../../shared/lib/format.js';
import { useRealtime } from '#fiscal-producto';
import { formatearRif } from './../../shared/lib/rif.js';
import { getFotoPersonalUrl } from './personal.repository.js';
import { listFamiliares } from './familiares.repository.js';
import { antiguedad, edad, labelEmpresa, labelEstadoCivil, labelGenero, labelParentesco, } from './fichaPersonal.js';
import { descargarFichaTecnicaPdf } from './fichaTecnicaPdf.js';
import { etiquetaFicha } from './fichaNro.js';
import { textoCondicion } from './saludPersonal.js';
import { labelGrado } from './instruccionYTrabajo.js';
import { leerFichaNominaPersonal } from './cargaMasivaNomina.js';
function Dato({ label, children }) {
    return (_jsxs("div", { style: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '.75rem',
            padding: '.45rem 0', borderBottom: '1px solid var(--border)',
        }, children: [_jsx("span", { className: "muted", style: { fontSize: '.82rem', flexShrink: 0 }, children: label }), _jsx("strong", { style: { fontSize: '.88rem', textAlign: 'right', wordBreak: 'break-word' }, children: children })] }));
}
const vacio = _jsx("span", { className: "muted", style: { fontWeight: 400 }, children: "\u2014" });
const oVacio = (v) => (v?.trim() ? v : vacio);
function Seccion({ titulo, children }) {
    return (_jsxs("div", { className: "card", style: { padding: '.9rem 1rem', marginBottom: '.7rem' }, children: [_jsx("div", { style: {
                    color: 'var(--primary)', fontWeight: 700, fontSize: '.78rem',
                    textTransform: 'uppercase', letterSpacing: '.08em',
                    borderBottom: '1px solid var(--primary)', paddingBottom: '.4rem', marginBottom: '.5rem',
                }, children: titulo }), children] }));
}
export function FichaTecnicaPersonal({ persona, onClose, onEditar, }) {
    const [familiares, setFamiliares] = useState([]);
    const [foto, setFoto] = useState(null);
    const [generando, setGenerando] = useState(false);
    const recargar = useCallback(async () => {
        try {
            setFamiliares(await listFamiliares(persona.id));
        }
        catch {
            setFamiliares([]);
        }
    }, [persona.id]);
    useEffect(() => { void recargar(); }, [recargar]);
    useRealtime(['personal_familiares'], () => { void recargar(); });
    useEffect(() => {
        let vivo = true;
        if (!persona.foto_path) {
            setFoto(null);
            return;
        }
        getFotoPersonalUrl(persona.foto_path)
            .then((u) => { if (vivo)
            setFoto(u); })
            .catch(() => { if (vivo)
            setFoto(null); });
        return () => { vivo = false; };
    }, [persona.foto_path]);
    const nombre = `${persona.nombre} ${persona.apellido ?? ''}`.trim();
    const anios = edad(persona.fecha_nacimiento);
    const anti = antiguedad(persona.fecha_ingreso);
    const fnBancaria = leerFichaNominaPersonal(persona.datos_pago);
    const tieneDomicilioDetallado = Boolean(fnBancaria.calle_avenida ||
        fnBancaria.casa_edificio ||
        fnBancaria.apto_local ||
        fnBancaria.zona_postal ||
        fnBancaria.telefono_local);
    async function pdf() {
        setGenerando(true);
        try {
            await descargarFichaTecnicaPdf(persona, familiares);
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'No se pudo generar la ficha', 'error');
        }
        finally {
            setGenerando(false);
        }
    }
    return (_jsxs(Modal, { title: `Ficha técnica · ${nombre}`, size: "lg", onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-ghost", onClick: onClose, children: "Cerrar" }), onEditar && _jsx("button", { className: "btn btn-ghost", onClick: onEditar, children: "\u270E Editar datos" }), _jsx("button", { className: "btn btn-primary", disabled: generando, onClick: () => void pdf(), children: generando ? 'Generando…' : '↓ PDF (vista previa)' })] }), children: [_jsxs("div", { style: { display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '.8rem' }, children: [_jsx("div", { style: {
                            width: 110, height: 130, flexShrink: 0, borderRadius: 'var(--r-md)',
                            border: '1px solid var(--border-strong)', background: 'var(--surface-3)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                        }, children: foto
                            ? _jsx("img", { src: foto, alt: `Foto de ${nombre}`, style: { width: '100%', height: '100%', objectFit: 'cover' } })
                            : _jsx("span", { className: "muted", style: { fontSize: '1.8rem' }, children: "\uD83D\uDC64" }) }), _jsxs("div", { style: { flex: '1 1 240px', minWidth: 0 }, children: [_jsx("h3", { style: { margin: 0, fontSize: '1.15rem' }, children: nombre }), _jsxs("div", { className: "muted", style: { fontSize: '.84rem', marginTop: '.2rem' }, children: [etiquetaFicha(persona.ficha_nro) || 'Sin número de ficha', persona.cargo ? ` · ${persona.cargo}` : '', persona.departamento ? ` · ${persona.departamento}` : ''] }), _jsxs("div", { style: { display: 'flex', gap: '.4rem', marginTop: '.45rem', flexWrap: 'wrap' }, children: [_jsx("span", { className: `badge ${persona.activo ? 'success' : ''}`, children: persona.activo ? 'Activo' : 'Inactivo' }), _jsx("span", { className: "badge primary", children: labelEmpresa(persona.empresa) }), anios !== null && _jsxs("span", { className: "badge", children: [anios, " a\u00F1os"] }), anti && _jsxs("span", { className: "badge", children: [anti.texto, " en la empresa"] })] })] })] }), _jsx(Seccion, { titulo: "Identificaci\u00F3n", children: _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '1.2rem' }, children: [_jsx(Dato, { label: "C\u00E9dula", children: oVacio(persona.cedula) }), _jsx(Dato, { label: "RIF", children: persona.rif ? formatearRif(persona.rif) : vacio }), _jsx(Dato, { label: "Fecha de nacimiento", children: persona.fecha_nacimiento ? date(persona.fecha_nacimiento) : vacio }), _jsx(Dato, { label: "Edad", children: anios !== null ? `${anios} años` : vacio }), _jsx(Dato, { label: "Grupo sangu\u00EDneo", children: oVacio(persona.grupo_sanguineo) }), _jsx(Dato, { label: "G\u00E9nero", children: persona.genero ? labelGenero(persona.genero) : vacio }), _jsx(Dato, { label: "Nacionalidad", children: oVacio(persona.nacionalidad) }), _jsx(Dato, { label: "Estado civil", children: persona.estado_civil ? labelEstadoCivil(persona.estado_civil) : vacio })] }) }), _jsxs(Seccion, { titulo: "Contacto y Domicilio", children: [_jsx(Dato, { label: "Tel\u00E9fono celular", children: oVacio(persona.telefono) }), fnBancaria.telefono_local && _jsx(Dato, { label: "Tel\u00E9fono local", children: oVacio(fnBancaria.telefono_local) }), _jsx(Dato, { label: "Correo", children: oVacio(persona.correo) }), _jsx(Dato, { label: "En una emergencia, llamar a", children: persona.contacto_emergencia?.trim()
                            ? `${persona.contacto_emergencia}${persona.telefono_emergencia ? ` · ${persona.telefono_emergencia}` : ''}`
                            : vacio }), _jsx(Dato, { label: "Direcci\u00F3n", children: oVacio(persona.direccion) }), tieneDomicilioDetallado && (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', columnGap: '1.2rem' }, children: [fnBancaria.calle_avenida && _jsx(Dato, { label: "Calle / Avenida", children: fnBancaria.calle_avenida }), fnBancaria.casa_edificio && _jsx(Dato, { label: "Casa / Edificio", children: fnBancaria.casa_edificio }), fnBancaria.piso_nivel && _jsx(Dato, { label: "Piso / Nivel", children: fnBancaria.piso_nivel }), fnBancaria.apto_local && _jsx(Dato, { label: "N\u00B0 Casa / Apto / Local", children: fnBancaria.apto_local }), fnBancaria.referencia && _jsx(Dato, { label: "Punto de referencia", children: fnBancaria.referencia }), fnBancaria.zona_postal && _jsx(Dato, { label: "Zona postal", children: fnBancaria.zona_postal })] }))] }), _jsxs(Seccion, { titulo: "Condiciones de salud", children: [_jsx(Dato, { label: "Alergias", children: textoCondicion(persona.tiene_alergias, persona.alergias_detalle) }), _jsx(Dato, { label: "Enfermedad", children: textoCondicion(persona.tiene_enfermedad, persona.enfermedad_detalle) })] }), _jsx(Seccion, { titulo: "Instrucci\u00F3n y experiencia", children: _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '1.2rem' }, children: [_jsx(Dato, { label: "Grado de instrucci\u00F3n", children: persona.grado_instruccion ? labelGrado(persona.grado_instruccion) : vacio }), _jsx(Dato, { label: "T\u00EDtulo obtenido", children: oVacio(persona.titulo_obtenido) }), _jsx(Dato, { label: "\u00DAltimo trabajo", children: oVacio(persona.trabajo_anterior_empresa) }), _jsx(Dato, { label: "Cargo que ocupaba", children: oVacio(persona.trabajo_anterior_cargo) }), _jsx(Dato, { label: "\u00BFCu\u00E1nto dur\u00F3?", children: oVacio(persona.trabajo_anterior_duracion) }), _jsx(Dato, { label: "\u00DAltimo sueldo", children: persona.trabajo_anterior_sueldo != null ? money(persona.trabajo_anterior_sueldo) : vacio })] }) }), _jsx(Seccion, { titulo: "Datos laborales", children: _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '1.2rem' }, children: [_jsx(Dato, { label: "Cargo", children: oVacio(persona.cargo) }), _jsx(Dato, { label: "Departamento", children: oVacio(persona.departamento) }), _jsx(Dato, { label: "Fecha de ingreso", children: persona.fecha_ingreso ? date(persona.fecha_ingreso) : vacio }), _jsx(Dato, { label: "Antig\u00FCedad", children: anti ? anti.texto : vacio }), _jsx(Dato, { label: "N\u00F3mina", children: labelEmpresa(persona.empresa) }), _jsx(Dato, { label: "Sueldo base mensual", children: Number(persona.sueldo_base) > 0 ? money(persona.sueldo_base) : vacio })] }) }), _jsxs(Seccion, { titulo: `Carga familiar${familiares.length ? ` · ${familiares.length}` : ''}`, children: [!familiares.length && (_jsxs("p", { className: "muted", style: { fontSize: '.85rem', margin: 0 }, children: ["Sin carga familiar cargada. Se agrega desde ", _jsx("strong", { children: "\u270E Editar" }), "."] })), !!familiares.length && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table", style: { fontSize: '.82rem' }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nombre" }), _jsx("th", { children: "Parentesco" }), _jsx("th", { children: "Nacimiento" }), _jsx("th", { style: { textAlign: 'right' }, children: "Edad" }), _jsx("th", { children: "Observaci\u00F3n" })] }) }), _jsx("tbody", { children: familiares.map((f) => {
                                        const e = edad(f.fecha_nacimiento);
                                        const marcas = [f.estudia ? 'estudia' : '', f.discapacidad ? 'discapacidad' : '']
                                            .filter(Boolean).join(' · ');
                                        return (_jsxs("tr", { children: [_jsxs("td", { children: [f.nombre, f.cedula ? _jsxs("span", { className: "muted", children: [" \u00B7 ", f.cedula] }) : null] }), _jsx("td", { children: labelParentesco(f.parentesco) }), _jsx("td", { className: "mono", children: f.fecha_nacimiento ? date(f.fecha_nacimiento) : '—' }), _jsx("td", { className: "mono", style: { textAlign: 'right' }, children: e !== null ? e : '—' }), _jsx("td", { className: "muted", style: { fontSize: '.78rem' }, children: [marcas, f.observacion].filter(Boolean).join(' · ') || '—' })] }, f.id));
                                    }) })] }) }))] })] }));
}
