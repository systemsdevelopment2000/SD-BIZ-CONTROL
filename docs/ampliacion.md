# SD-BIZ · Línea GT 1.2.0

## Cómo operar

- Lite muestra ventas, POS, clientes, catálogo y movimientos básicos. Pro añade la administración, impuestos, retenciones y RRHH. La selección guardada en cada perfil solo modifica la navegación. Los roles y el almacén siguen limitando las operaciones.
- En Catálogo, editar cada artículo, introducir el WhatsApp internacional, añadir foto HTTPS y descripción opcionales, marcar Publicar y guardar. Copiar enlace comparte la tienda del almacén. La visita pública lee precio USD, foto y disponibilidad vigente. La consulta abre WhatsApp y el cliente decide si envía el mensaje.
- En CRM, registrar contactos y propuestas sobre el cliente de facturación. El importe representa la oportunidad y no genera cobros. La última gestión fija la etapa actual.
- Las entradas manuales son ajustes de existencias. Registrar lotes y compras por Compras. Las salidas y traslados de material se solicitan con Crear, se aprueban o cancelan con Anular y se ejecutan con Crear. Al ejecutar se descuenta por vencimiento. El almacén receptor cuenta por lote y justifica faltantes. El saldo rechazado vuelve al origen. Las salidas temporales requieren retorno completo.
- Los fondos de Salidas y traslados son auxiliares internos por almacén en USD y VES. Su registro requiere Finanzas. El registro de nómina usa el saldo USD del almacén de la empresa con el mismo RIF y exige también Salidas y RRHH. El egreso, los abonos y el cierre se confirman juntos. No se ordenan transferencias bancarias ni se generan automáticamente asientos para estos ajustes internos.
- RRHH consolida empresas y exige cobertura de todas las sedes igual que el módulo fiscal. Asignar Ver para consultar, Crear y Editar para operar, Anular para borrar. Los logotipos de empresa son públicos. Fotos de personal, minutas, expedientes y comprobantes usan almacenamiento privado.

## Origen y variantes

GT es la referencia de solo lectura. La distribución instalada tiene las nueve pestañas de RRHH, retenciones y libro fiscal, el menú de teléfono de inventario y reglas de búsqueda, conteo y salidas temporales. SD-BIZ sustituye los depósitos fijos por sus almacenes y adapta las solicitudes al kardex transaccional. El puente a MGG, la conciliación minera y maquinaria son específicos de otras instalaciones. El catálogo y CRM son propios de SD-BIZ. No se copian expedientes, firmas ni cuentas.

El manifiesto en `packages/fiscal-gt/1.2.0` fija el commit y las huellas de los activos. Para revisar una futura actualización de RRHH ejecutar `node scripts/extraer-gt.mjs --rrhh` con acceso de lectura de metadatos, seguido de `node scripts/rrhh-gt.mjs RUTA_TEMP/sd-rrhh.json` en una copia de trabajo. Comparar el resultado y generar un incremento. Conservar la migración instalada. Para el consumidor seguir [el contrato fiscal](fiscal-gt.md).

## Migración y reversión

1. Ejecutar `npm test` y `npm run build`. La prueba aislada usa PGlite, roles y datos inventados. Comprueba publicación y retiro, pagos duplicados, transiciones de salida, permisos y lotes. Comparar las fuentes con `node scripts/verificar-fiscal.mjs RUTA_GT`.
2. Respaldar datos, Auth y Storage según [operaciones](operaciones.md). Simular con `node --env-file=.env.local scripts/migrate.js`. Aplicar con `--apply`. El orden final es comercial, rrhh-1.0 una vez y pagos-rrhh. Comprobar RLS, los cinco buckets, Realtime y que el catálogo comience vacío.
3. Publicar main y comprobar la versión en Vercel, el acceso anónimo a la tienda y el rechazo de operaciones sin sesión.
4. Si falla la migración la transacción revierte los cambios. Tras publicarla, retirar los artículos publicados y volver al despliegue anterior en Vercel. Conservar tablas y archivos para preservar la trazabilidad. Para reversión física detener escrituras, exportar primero las operaciones nuevas y restaurar la copia previa en un entorno aislado con el esquema anterior. Verificar saldos, permisos y archivos antes de conmutar. Evitar borrar tablas con movimientos reales.
