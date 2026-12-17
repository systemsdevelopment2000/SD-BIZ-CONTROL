import { calcularConRegla, condicionesQueFallan } from './motorReglas.js';
import { r7Disponible, reglasVigentes } from './reglas.repository.js';
import { cargarDatosPrueba, contextoDePrueba, loQueUsa } from './probarRegla.js';
export async function calcularConReglaVigente(impuestoClave, entrada) {
    if (!(await r7Disponible()))
        return null;
    const reglas = (await reglasVigentes(impuestoClave, entrada.fecha, false))
        .filter((r) => r.estado === 'vigente')
        .sort((a, b) => a.prioridad - b.prioridad || a.nombre.localeCompare(b.nombre) || b.version - a.version);
    const cache = new Map();
    for (const regla of reglas) {
        const firma = JSON.stringify({ imp: regla.impuestoClave, usa: loQueUsa(regla) });
        let prom = cache.get(firma);
        if (!prom) {
            prom = cargarDatosPrueba(regla, entrada);
            cache.set(firma, prom);
        }
        const datos = await prom;
        const ctx = contextoDePrueba(entrada, datos);
        if (condicionesQueFallan(regla, ctx).length === 0)
            return { regla, resultado: calcularConRegla(regla, ctx) };
    }
    return null;
}
export function columnasDeRegla(c) {
    return { regla_id: c.regla.id, foto: { ...c.resultado.foto, base: c.resultado.base, baseBs: c.resultado.baseBs, pct: c.resultado.pct, sustraendo: c.resultado.sustraendo, monto: c.resultado.monto, montoBs: c.resultado.montoBs } };
}
