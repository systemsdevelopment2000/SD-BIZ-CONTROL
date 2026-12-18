import { norm } from './../../shared/lib/texto.js';
export function nominaCerrada(p) {
    return p.estado === 'pagada';
}
export function enPapelera(p) {
    return !!p.eliminado_en;
}
export function quincenaAbierta(periodos, empresa) {
    const abiertas = periodos.filter((p) => (p.empresa ?? 'SD') === empresa
        && (p.tipo ?? 'quincena') === 'quincena'
        && !nominaCerrada(p)
        && !enPapelera(p));
    if (!abiertas.length)
        return null;
    return [...abiertas].sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')))[0];
}
export function coincideTrabajador(p, consulta) {
    const palabras = norm(consulta).split(/\s+/).filter(Boolean);
    if (!palabras.length)
        return true;
    const cedula = norm(p.cedula).replace(/[.\-\s]/g, '');
    const texto = [p.nombre, p.apellido, p.cedula, p.cargo, p.departamento].map(norm).join(' ') + ' ' + cedula;
    return palabras.every((w) => texto.includes(w.replace(/[.-]/g, '')) || texto.includes(w));
}
export function aplicarA(filas, ids, idDe, cambio) {
    return filas.map((f) => (ids.has(idDe(f)) ? cambio(f) : f));
}
