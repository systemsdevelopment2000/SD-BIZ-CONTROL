export function admiteDireccion(ficha, direccion) {
    if (!ficha)
        return true;
    return direccion === 'practicada' ? ficha.admitePracticada : ficha.admiteSufrida;
}
export function soloImpuestosActivos(fijos, activos) {
    if (!activos)
        return [...fijos];
    return fijos
        .filter((t) => activos.claves.has(t.key))
        .sort((a, b) => (activos.orden.get(a.key) ?? 0) - (activos.orden.get(b.key) ?? 0));
}
export function filtrarActivos(keys, activos) {
    return activos ? keys.filter((k) => activos.claves.has(k)) : [...keys];
}
