import {empresaActual as empresaPrincipal} from '#fiscal-producto';
import { esEmpresaGt } from './empresaActual.js';
import { ordenarCargasBuzon } from './mesesBuzon.js';
import { diaVE } from '#fiscal-producto';
export function facturasCargadasMes(filas, mes, empresaId) {
    if (mes && !/^\d{4}-\d{2}$/.test(mes))
        return [];
    return ordenarCargasBuzon(filas, mes).filter((f) => !empresaId || (esEmpresaGt({ id: empresaId })
        ? esEmpresaGt({ id: f.empresaId || empresaPrincipal().id }) : f.empresaId === empresaId));
}
export function tablaFacturasCargadas(filas) {
    const estados = { recibida: 'Recibida', en_revision: 'En revisión', retenida: 'Retención hecha', descartada: 'Descartada' };
    return {
        encabezados: ['Carga (VE)', 'Fecha factura', 'Empresa', 'Proveedor', 'RIF', 'Factura', 'Control', 'Moneda', 'Total factura', 'Estado'],
        filas: filas.map((f) => [diaVE(f.createdAt), f.facturaFecha || '', f.empresaNombre, f.proveedorNombre, f.proveedorRif,
            f.facturaNumero, f.facturaControl || '', f.moneda, f.montoTotal, estados[f.estatus]]),
        numeros: [8], totales: [],
    };
}
export function totalizarFacturasBuzon(facs) {
    const vigentes = facs.filter((f) => f.estatus !== 'descartada');
    const bs = vigentes.reduce((s, f) => s + (Number(f.montoBs) || 0), 0);
    const todasConUsd = vigentes.every((f) => f.montoUsd != null);
    const usd = todasConUsd ? vigentes.reduce((s, f) => s + (Number(f.montoUsd) || 0), 0) : null;
    return { bs, usd, vigentes: vigentes.length };
}
