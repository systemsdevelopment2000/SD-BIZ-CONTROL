export function vistaCorrelativoCero(estimado) {
    const estimadoTxt = estimado
        ? `Siguiente estimado: ${estimado.comprobante} (#${estimado.numero})`
        : 'Calculando el siguiente estimado…';
    return {
        valor: `Sin comprobante · retención en 0 · ${estimadoTxt}`,
        titulo: `El monto retenido es 0, así que no se consume la serie. ${estimadoTxt}. El número se asigna al guardar.`,
        hint: 'No consume correlativo porque el monto retenido es 0 (aunque el % sea mayor). El número mostrado es un estimado, no está reservado.',
    };
}
