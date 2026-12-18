import { filaAcuerdoVacia, filaAvanceVacia, filaParticipanteVacia, hoyVE, } from './minutaModelo.js';
function conUnaFila(lista, vacia) {
    return lista && lista.length ? lista : [vacia()];
}
export function borradorDesdeMinuta(m, ahora = new Date()) {
    if (!m) {
        return {
            fecha: hoyVE(ahora), lugar: '', hora_inicio: '', objetivo: '',
            orden_dia: [''], participantes: [filaParticipanteVacia()],
            acuerdos: [filaAcuerdoVacia()], otros_asuntos: '', proxima_fecha: null,
            proximos_puntos: [''], avances: [filaAvanceVacia()], observaciones: '',
            estado: 'borrador', anexar_adjuntos_pdf: false,
        };
    }
    return {
        fecha: m.fecha,
        lugar: m.lugar ?? '',
        hora_inicio: m.hora_inicio ?? '',
        objetivo: m.objetivo ?? '',
        orden_dia: conUnaFila(m.orden_dia, () => ''),
        participantes: conUnaFila(m.participantes, filaParticipanteVacia).map((p) => ({ ...p })),
        acuerdos: conUnaFila(m.acuerdos, filaAcuerdoVacia).map((a) => ({ ...a })),
        otros_asuntos: m.otros_asuntos ?? '',
        proxima_fecha: m.proxima_fecha ?? null,
        proximos_puntos: conUnaFila(m.proximos_puntos, () => ''),
        avances: conUnaFila(m.avances, filaAvanceVacia).map((a) => ({ ...a })),
        observaciones: m.observaciones ?? '',
        estado: m.estado,
        anexar_adjuntos_pdf: !!m.anexar_adjuntos_pdf,
    };
}
export function participanteDesdePersonal(p) {
    return {
        personal_id: p.id,
        nombre: `${p.nombre} ${p.apellido ?? ''}`.trim(),
        cargo: p.cargo ?? '',
    };
}
export function filaTieneContenido(campos) {
    return campos.some((v) => !(v === null || v === undefined || (typeof v === 'string' && v.trim() === '')));
}
