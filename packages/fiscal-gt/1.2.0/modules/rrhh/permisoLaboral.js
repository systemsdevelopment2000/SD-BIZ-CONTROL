import { isoAVe } from './../../shared/lib/fechaVE.js';
import { identidadEmpresa } from '#fiscal-producto';
const definicionEmpresa = (e) => {
    const d = identidadEmpresa(e);
    return { ...d, razonSocial: d.nombre };
};
const VACIO_TRABAJADOR = {
    nombre: '', apellido: '', cedula: '', cargo: '', departamento: '', telefono: '',
};
export const COMPROMISO_TRABAJADOR = 'Me comprometo a coordinar previamente con mi equipo de trabajo para que mis responsables queden cubiertas durante mi ausencia y evitar cualquier afectación a las actividades del departamento. Asimismo, adjuntaré los soportes y justificativos correspondientes al momento.';
export function hoyIsoPermiso() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function diasInclusivePermiso(desde, hasta) {
    if (!desde || !hasta)
        return 0;
    const m1 = /^(\d{4})-(\d{2})-(\d{2})/.exec(desde);
    const m2 = /^(\d{4})-(\d{2})-(\d{2})/.exec(hasta);
    if (!m1 || !m2)
        return 0;
    const a = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
    const b = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
    const n = Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
    return n > 0 ? n : 0;
}
export function datosTrabajadorDe(p) {
    return {
        nombre: p.nombre ?? '',
        apellido: p.apellido ?? '',
        cedula: p.cedula ?? '',
        cargo: p.cargo ?? '',
        departamento: p.departamento ?? '',
        telefono: p.telefono ?? '',
    };
}
export function datosJefeDe(p) {
    return {
        personal_id: p.id,
        nombre: p.nombre ?? '',
        apellido: p.apellido ?? '',
        cedula: p.cedula ?? '',
        cargo: p.cargo ?? '',
        departamento: p.departamento ?? '',
    };
}
export function inicialSolicitudPermiso(personal, personalId, empresa, evento) {
    if (evento?.solicitud) {
        const p = personal.find((x) => x.id === evento.personal_id);
        return {
            ...evento.solicitud,
            personal_id: evento.personal_id,
            trabajador: p ? datosTrabajadorDe(p) : evento.solicitud.trabajador,
            empresa: evento.solicitud.empresa || evento.empresa || empresa,
            requiere_firma_jefe: evento.solicitud.requiere_firma_jefe ?? false,
            jefe_departamento: evento.solicitud.jefe_departamento ?? null,
        };
    }
    const id = evento?.personal_id || personalId;
    const p = personal.find((x) => x.id === id);
    const dias = evento?.dias ?? diasInclusivePermiso(evento?.fecha_desde, evento?.fecha_hasta);
    return {
        personal_id: id,
        fecha_solicitud: evento?.created_at?.slice(0, 10) || hoyIsoPermiso(),
        fecha_inicio: evento?.fecha_desde || '',
        fecha_fin: evento?.fecha_hasta || '',
        tiempo_solicitado: evento?.control_permiso?.unidad === 'horas'
            ? `${evento.control_permiso.cantidad} horas`
            : dias > 0 ? `${dias} día(s)` : '',
        horario: '',
        motivo: evento?.descripcion || '',
        compromiso: COMPROMISO_TRABAJADOR,
        trabajador: p ? datosTrabajadorDe(p) : { ...VACIO_TRABAJADOR },
        empresa: evento?.empresa || empresa,
        requiere_firma_jefe: false,
        jefe_departamento: null,
    };
}
export function solicitudSinPersonal(form) {
    const { personal_id, ...solicitud } = form;
    void personal_id;
    return solicitud;
}
export function hayCambioFirmaEnEdicion(evento, form) {
    const antes = evento?.solicitud ?? null;
    if (!!form.requiere_firma_jefe !== !!antes?.requiere_firma_jefe)
        return true;
    return JSON.stringify(form.jefe_departamento ?? null) !== JSON.stringify(antes?.jefe_departamento ?? null);
}
export function validarSolicitudPermiso(f) {
    if (!f.personal_id)
        return 'Elegí el trabajador de la lista.';
    if (!f.fecha_solicitud)
        return 'Indicá la fecha de solicitud.';
    if (!f.fecha_inicio)
        return 'Indicá la fecha de inicio.';
    if (!f.fecha_fin)
        return 'Indicá la fecha de fin.';
    if (f.fecha_fin < f.fecha_inicio)
        return 'La fecha de fin no puede ser antes de la fecha de inicio.';
    if (!f.tiempo_solicitado?.trim())
        return 'Indicá el tiempo solicitado.';
    if (!f.motivo?.trim())
        return 'Indicá el motivo de la ausencia.';
    if (!f.trabajador?.nombre?.trim() && !f.trabajador?.apellido?.trim())
        return 'Faltan los datos del trabajador.';
    if (f.compromiso !== COMPROMISO_TRABAJADOR)
        return 'Falta el compromiso del trabajador.';
    if (f.requiere_firma_jefe && (!f.jefe_departamento || (!f.jefe_departamento.nombre?.trim() && !f.jefe_departamento.personal_id))) {
        return 'Elegí el jefe de departamento para la firma.';
    }
    return null;
}
export function contenidoSolicitudPermiso(f, empresa) {
    const def = typeof empresa === 'string' ? definicionEmpresa(empresa) : empresa;
    const t = f.trabajador;
    const nombre = `${t.nombre ?? ''} ${t.apellido ?? ''}`.trim();
    const lineas = [
        `${def.nombre}${def.rif ? ` · RIF ${def.rif}` : ''}`,
        `Puerto Ordaz, ${isoAVe(f.fecha_solicitud) || '—'}`,
        'SOLICITUD DE PERMISO LABORAL',
        'DATOS DEL TRABAJADOR',
        `Nombre y apellido: ${nombre || '—'}`,
        `Cédula: ${t.cedula?.trim() || '—'}`,
        `Cargo: ${t.cargo?.trim() || '—'}`,
        `Departamento: ${t.departamento?.trim() || '—'}`,
        `Teléfono: ${t.telefono?.trim() || '—'}`,
        'DETALLES DEL PERMISO',
        `Fecha Inicio: ${isoAVe(f.fecha_inicio) || '—'}`,
        `Fecha fin: ${isoAVe(f.fecha_fin) || '—'}`,
        `Tiempo solicitado: ${f.tiempo_solicitado?.trim() || '—'}`,
    ];
    if (f.horario?.trim())
        lineas.push(`Horario (si aplica): ${f.horario.trim()}`);
    lineas.push(`Motivo de la Ausencia: ${f.motivo?.trim() || '—'}`, 'COMPROMISO DEL TRABAJADOR:', COMPROMISO_TRABAJADOR, 'Firma del trabajador', `${nombre || '—'} · Cédula: ${t.cedula?.trim() || '—'}`);
    if (f.requiere_firma_jefe && f.jefe_departamento) {
        const nomJefe = `${f.jefe_departamento.nombre ?? ''} ${f.jefe_departamento.apellido ?? ''}`.trim();
        lineas.push('Firma Jefe de Departamento', `${nomJefe || '—'}${f.jefe_departamento.cargo ? ` · ${f.jefe_departamento.cargo}` : ''}`);
    }
    lineas.push('Firma de RRHH');
    return lineas.join('\n');
}
