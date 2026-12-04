# @sd/totales-venta

`calcularTotalesVenta(entrada: EntradaTotalesVenta): TotalesVenta` calcula los importes de una venta. La entrada contiene líneas con cantidad, precio unitario en USD y clasificación fiscal, los indicadores fiscales del emisor y la tasa BCV. Se puede indicar el medio de cobro y el porcentaje pagado en divisas.

El medio de cobro por omisión es `DIVISA_EFECTIVO` y el porcentaje por omisión es 100. El porcentaje afecta el cálculo del IGTF para el medio `MIXTO`. La respuesta incluye bases, IVA, IGTF, total en USD y VES y montos referenciales de retención. La versión 0.1.0 conserva la aritmética y el redondeo del cálculo previo de SD-BIZ. Los llamadores suministran los datos y validan que sean aptos para una venta. El paquete no consulta tasas, no emite facturas y no valida la inscripción fiscal de la empresa.

Cada versión se consume como artefacto ESM con declaraciones TypeScript. Para preparar una versión desde SD-BIZ, instala primero las dependencias de la raíz para usar el compilador fijado por su lockfile. Las instrucciones de empaquetado y adopción están en `docs/modulos-compartidos.md`.
