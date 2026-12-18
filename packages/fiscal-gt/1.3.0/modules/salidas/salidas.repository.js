export const MOTIVO_SALIDA_MINIMO = 3;
export function exigeMotivoSalida(scope, tipo) {
    return scope === 'salida' && tipo === 'material';
}
export const MSG_MOTIVO_SALIDA = 'Escribe el motivo de la salida de material. Queda en el historial del producto y es lo que permite explicarla después.';
