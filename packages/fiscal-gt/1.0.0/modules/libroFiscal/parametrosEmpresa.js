import { completarRif, formatearRif, rifValido } from './../../shared/lib/rif.js';
export function rifEmpresaParaGuardar(rif) {
    const escrito = String(rif ?? '').trim();
    if (!escrito)
        return { rif: '', error: null };
    const completo = completarRif(escrito);
    if (!completo || !rifValido(completo)) {
        return { rif: escrito, error: `El RIF de la empresa «${escrito}» no es válido: letra (J, G, V, E, P o C), 8 dígitos y el verificador.` };
    }
    return { rif: formatearRif(completo), error: null };
}
export function faltaEnValoresSinR3(v) {
    if (!(v.valorUt > 0))
        return 'El valor de la UT tiene que ser mayor que 0.';
    if (v.pctIgtf < 0 || v.pctIgtf > 100)
        return 'El % de IGTF va de 0 a 100.';
    if (v.municipal < 0 || v.municipal > 100)
        return 'La alícuota municipal (ISAE) va de 0 a 100.';
    if (v.estadal < 0 || v.estadal > 100)
        return 'El timbre fiscal estadal va de 0 a 100.';
    return null;
}
export const faltaEnPctConcepto = (pct) => (pct < 0 || pct > 100 ? 'El porcentaje va de 0 a 100.' : null);
