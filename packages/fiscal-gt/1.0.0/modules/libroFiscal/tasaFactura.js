import { getTasaUsdDeFecha } from './../../../../../src/services/gtAdapter.js';
import { fechaTasaBcv } from './retencionesCalculo.js';
import { fechaCorta } from './parametrosR1.js';
export async function consultarTasaFactura(fechaFactura, hoy) {
    const inicial = !fechaFactura;
    const fecha = inicial ? hoy : fechaTasaBcv(fechaFactura);
    if (!fecha)
        return { tasa: null, nota: 'Indica una fecha válida para consultar la tasa BCV.' };
    const valor = await getTasaUsdDeFecha(fecha);
    const tasa = valor != null && Number.isFinite(valor) && valor > 0 ? valor : null;
    const cuando = fechaCorta(fecha) + (!inicial && fecha !== fechaFactura ? ', el lunes siguiente' : '');
    if (tasa == null)
        return { tasa: null, nota: `No hay tasa BCV disponible del ${cuando}. Puedes escribirla manualmente.` };
    return { tasa, nota: inicial
            ? `Tasa BCV de hoy (${cuando}), como valor inicial. Al indicar la fecha de factura se consulta la correspondiente.`
            : `Tasa BCV del ${cuando}, por la fecha de la factura.` };
}
