const CP1252_ALTOS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ\u2018\u2019\u201C\u201D•–—˜™š›œžŸ';
const REEMPLAZOS = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '⁰': '0', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '→': '->', '←': '<-', '↔': '<->', '⇒': '=>',
    '≈': '~', '≤': '<=', '≥': '>=', '≠': '!=',
    '⁄': '/', '∙': '·', '∞': 'inf',
    '−': '-', '‒': '-', '―': '-', '∓': '-/+',
    '\u00A0': ' ', '\u2007': ' ', '\u202F': ' ', '\u2009': ' ', '\u200B': '',
};
const escribible = (ch) => ch.charCodeAt(0) < 256 || CP1252_ALTOS.includes(ch);
export function textoPdf(v) {
    if (v == null)
        return '';
    const s = String(v);
    let out = '';
    for (const ch of s) {
        const directo = REEMPLAZOS[ch];
        if (directo !== undefined) {
            out += directo;
            continue;
        }
        if (escribible(ch)) {
            out += ch;
            continue;
        }
        const desc = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
        for (const c of desc)
            if (escribible(c))
                out += c;
    }
    return out;
}
export function filaPdf(fila) {
    return fila.map((c) => textoPdf(c));
}
