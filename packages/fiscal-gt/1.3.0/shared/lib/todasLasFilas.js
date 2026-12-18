export async function todasLasFilas(construir, tam = 1000) {
    const out = [];
    for (let desde = 0;; desde += tam) {
        const { data, error } = await construir(desde, desde + tam - 1);
        if (error)
            throw error;
        const filas = data ?? [];
        out.push(...filas);
        if (filas.length < tam)
            break;
    }
    return out;
}
