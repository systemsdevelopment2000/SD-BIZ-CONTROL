export const PREFIJOS_RIF = [
    { letra: 'J', desc: 'Jurídico (empresa)' },
    { letra: 'V', desc: 'Venezolano (natural)' },
    { letra: 'E', desc: 'Extranjero' },
    { letra: 'P', desc: 'Pasaporte' },
    { letra: 'G', desc: 'Gubernamental' },
    { letra: 'C', desc: 'Consejo comunal' },
];
export const LETRAS_RIF = PREFIJOS_RIF.map((p) => p.letra);
export function partirRif(rif) {
    const limpio = (rif ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const letra = LETRAS_RIF.includes(limpio[0]) ? limpio[0] : 'J';
    const numero = limpio.replace(/^[A-Z]/, '').slice(0, 10);
    return { letra, numero };
}
export function normalizarRif(rif) {
    return String(rif ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
export function rifValido(rif) {
    const v = normalizarRif(rif);
    if (!/^[JGVEPC]\d{9}$/.test(v))
        return false;
    return digitoVerificadorRif(v[0], v.slice(1, 9)) === Number(v[9]);
}
export function digitoVerificadorRif(letra, ocho) {
    const pesos = [3, 2, 7, 6, 5, 4, 3, 2];
    const letras = { V: 1, E: 2, J: 3, P: 4, G: 5, C: 3 };
    let suma = (letras[letra] ?? 0) * 4;
    for (let i = 0; i < 8; i += 1)
        suma += Number(ocho[i]) * pesos[i];
    const dv = 11 - (suma % 11);
    return dv === 11 || dv === 10 ? 0 : dv;
}
export function completarRif(rif) {
    const v = normalizarRif(rif);
    if (rifValido(v))
        return v;
    const m = /^([JGVEPC])(\d{1,8})$/.exec(v);
    if (!m)
        return null;
    const ocho = m[2].padStart(8, '0');
    return `${m[1]}${ocho}${digitoVerificadorRif(m[1], ocho)}`;
}
export function formatearRif(rif) {
    const v = normalizarRif(rif);
    if (!/^[A-Z]\d{9}$/.test(v))
        return String(rif ?? '');
    return `${v[0]}-${v.slice(1, 9)}-${v[9]}`;
}
export function documentoIdentidad(raw, rifProveedor) {
    const texto = String(raw ?? '').trim();
    if (!texto)
        return null;
    const m = /^([JGVEPC])?(\d{5,10})$/.exec(normalizarRif(texto));
    if (!m)
        return { etiqueta: 'CI/RIF', valor: texto };
    const digitos = m[2];
    let letra = m[1];
    if (!letra) {
        const prov = normalizarRif(rifProveedor);
        if (/^[JGVEPC]\d+$/.test(prov) && (prov.slice(1) === digitos || prov.slice(1, 9) === digitos))
            letra = prov[0];
        else
            letra = digitos.length >= 9 ? 'J' : 'V';
    }
    if (letra === 'P')
        return { etiqueta: 'Pasaporte', valor: `P-${digitos}` };
    if (digitos.length === 9)
        return { etiqueta: 'RIF', valor: `${letra}-${digitos.slice(0, 8)}-${digitos[8]}` };
    if (letra === 'J' || letra === 'G' || letra === 'C')
        return { etiqueta: 'RIF', valor: `${letra}-${digitos}` };
    return { etiqueta: 'CI', valor: `${letra}-${digitos}` };
}
