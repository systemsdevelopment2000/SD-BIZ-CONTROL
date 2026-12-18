import { tipoDeGt } from './retencionesFiscal.repository.js';
export function periodosAplicables(periodos, activos, practicaClaves, anio, anioActual) {
    return periodos.filter((p) => {
        const clave = String(p.tipo ?? '').toUpperCase();
        if (activos && !activos.claves.has(tipoDeGt(clave)))
            return false;
        if (practicaClaves && anio === anioActual && !practicaClaves.has(clave))
            return false;
        return true;
    });
}
