export const MENSAJE_CATEGORIA_OBLIGATORIA = 'Elige la categoría del producto. GENERAL ya no es una categoría.';
export function esCategoriaReal(categoria) {
    const c = (categoria ?? '').trim().toLowerCase();
    return c !== '' && c !== 'general';
}
