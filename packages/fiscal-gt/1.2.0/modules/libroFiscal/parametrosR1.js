import { sugerirSujetoPorRif } from './residenciaSujeto.js';
import { sujetoDelPerfil } from './perfilesFiscales.repository.js';
import { rotuloImpuesto, rotuloTipoEnte } from './rotulos.js';
export const labelClave = (c) => rotuloImpuesto(c);
export const TIPOS_ENTE = [
    { key: 'nacional', label: 'Nacional' },
    { key: 'estadal', label: 'Estadal' },
    { key: 'municipal', label: 'Municipal' },
];
export const TIPOS_CONTRIBUYENTE = [
    { key: 'ordinario', label: 'Ordinario' },
    { key: 'especial', label: 'Especial' },
    { key: 'formal', label: 'Formal' },
];
export const CLASES_AGENTE = [
    { key: 'logo', label: 'Logo de la empresa', ayuda: 'Va en el encabezado del comprobante.' },
    { key: 'firma', label: 'Firma', ayuda: 'De quien firma los comprobantes, con su nombre y cargo.' },
    { key: 'sello', label: 'Sello', ayuda: 'El sello húmedo de la empresa, escaneado.' },
];
export const labelTipoEnte = (t) => TIPOS_ENTE.find((x) => x.key === t)?.label ?? rotuloTipoEnte(t);
export const labelContribuyente = (t) => TIPOS_CONTRIBUYENTE.find((x) => x.key === t)?.label ?? '—';
export function territorio(e) {
    if (e.tipo === 'municipal')
        return [e.municipio, e.estado].filter(Boolean).join(', ') || '—';
    if (e.tipo === 'estadal')
        return e.estado || '—';
    return 'Todo el país';
}
export function fechaCorta(iso) {
    const [y, m, d] = String(iso ?? '').slice(0, 10).split('-');
    return y && m && d ? `${d}/${m}/${y}` : '—';
}
export function filtrarPorCompleto(filas, f) {
    if (f === 'incompletos')
        return filas.filter((r) => !r.completo);
    if (f === 'completos')
        return filas.filter((r) => r.completo);
    return filas;
}
export function perfilInicial(vigente) {
    if (vigente) {
        return {
            tipoPersona: vigente.tipoPersona, residente: vigente.residente,
            tipoContribuyente: vigente.tipoContribuyente, esAgenteRetencion: vigente.esAgenteRetencion,
            licenciaTipo: vigente.licenciaTipo, licenciaNumero: vigente.licenciaNumero,
            licenciaEstado: vigente.licenciaEstado, licenciaVence: vigente.licenciaVence,
            licenciaEnteId: vigente.licenciaEnteId, observacion: vigente.observacion,
        };
    }
    return {
        tipoPersona: 'juridica', residente: true, tipoContribuyente: 'ordinario', esAgenteRetencion: false,
        licenciaTipo: null, licenciaNumero: null, licenciaEstado: 'por_solicitar', licenciaVence: null,
        licenciaEnteId: null, observacion: null,
    };
}
export function sugerenciaDistinta(rif, p) {
    const s = sugerirSujetoPorRif(rif ?? '');
    if (!s)
        return null;
    return s.sujeto === sujetoDelPerfil(p) ? null : s;
}
export function desdeMinimo(vigente) {
    if (!vigente?.desde)
        return null;
    const d = new Date(`${vigente.desde}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}
export const LABEL_LICENCIA = {
    por_solicitar: 'Por solicitar', solicitada: 'Solicitada', vigente: 'Vigente', vencida: 'Vencida', no_aplica: 'No aplica',
};
