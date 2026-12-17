export function sujetoDesdePersona(tipo, residencia) {
    if (tipo === 'natural')
        return residencia === 'residente' ? 'pn_residente' : 'pn_no_residente';
    return residencia === 'residente' ? 'pj_domiciliada' : 'pj_no_domiciliada';
}
export function sugerirSujetoPorRif(rif) {
    const letra = (rif ?? '').trim().charAt(0).toUpperCase();
    if (!letra)
        return null;
    switch (letra) {
        case 'J':
        case 'G':
            return { tipo: 'juridica', residencia: 'residente', sujeto: 'pj_domiciliada', confianza: 'alta' };
        case 'V':
        case 'C':
            return { tipo: 'natural', residencia: 'residente', sujeto: 'pn_residente', confianza: 'alta' };
        case 'E':
            return { tipo: 'natural', residencia: 'no_residente', sujeto: 'pn_no_residente', confianza: 'media' };
        case 'P':
            return { tipo: 'natural', residencia: 'no_residente', sujeto: 'pn_no_residente', confianza: 'media' };
        default:
            return null;
    }
}
export function labelTipoPersona(tipo) {
    return tipo === 'natural' ? 'Persona natural' : 'Persona jurídica';
}
export function labelResidencia(r, tipo) {
    if (tipo === 'natural')
        return r === 'residente' ? 'Residente' : 'No residente';
    return r === 'residente' ? 'Domiciliada' : 'No domiciliada';
}
