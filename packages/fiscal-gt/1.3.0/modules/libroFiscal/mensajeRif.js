export function textoRifInvalido(o) {
    const rif = o.rif.trim();
    const nombre = o.nombre?.trim();
    if (o.direccion === 'practicada') {
        return {
            error: `El RIF del proveedor ${nombre ? `«${nombre}» ` : ''}es «${rif}» y no es válido. Corrígelo en su ficha (Proveedores) y vuelve a intentarlo.`,
            hint: `El RIF «${rif}» no es válido: se corrige en la ficha del proveedor.`,
        };
    }
    return {
        error: `El RIF «${rif}» no es válido: revisa la letra, los números y el dígito verificador.`,
        hint: `«${rif}» no es válido: letra, 8 o 9 números y dígito verificador.`,
    };
}
export const rutaFichaProveedor = (proveedorId) => `/app/proveedores?detalle=${encodeURIComponent(proveedorId)}`;
