# Retenciones compartidas 1.3.0

## Fuente y variantes

La referencia funcional es Golden-Touch-1127-CA en la revisión `3f776a84e3d240024e14f12969aced55f49983ab`. SD-BIZ consume una distribución de esa revisión, con un único catálogo de conceptos para navegador y servidor. GT permanece independiente. El despliegue de SD-BIZ no consulta el repositorio ni la base de GT.

| Activo | Implementación compartida | Adaptación de SD-BIZ |
| --- | --- | --- |
| Interfaz | RetencionesPage, RetencionesMovilView, libro, colas, editor de empresas, reportes, períodos, auditoría y buzón | FiscalGT monta las vistas y el selector móvil. El tema queda limitado al contenedor fiscal. |
| Cálculo | Conceptos, sujetos, mínimos, sustraendos, IVA y exportaciones XML y TXT | server/fiscal.js usa los mismos cálculos en compras. El motor de totales de venta sigue en su propia versión. |
| Persistencia | 39 tablas, 89 funciones, 71 disparadores fiscales, 3 vistas, 118 políticas por operación y 34 tablas en Realtime | Las tres referencias a órdenes, compras y servicios se resuelven contra la misma cabecera de compra. Hay un disparador de protección en esa cabecera y una clave adicional compra_sd. |
| Reintegros | Registro, revisión, vinculación y cobro con comprobante | Tres funciones de Tesorería utilizan cajas separadas para USD y VES por sucursal. Un cobro repetido con la misma referencia conserva el mismo movimiento. |
| Infraestructura | Los módulos importan el contrato `#fiscal-producto` | package.json resuelve ese contrato a src/services/gtAdapter.js. Se usan Auth, proveedores, tasa, archivos privados y avisos del navegador de SD-BIZ. Los avisos no utilizan el servidor push de GT. |

## Permisos

La interfaz consolidada requiere una cuenta activa sin cambio de clave pendiente y permiso de Retenciones sobre todas las empresas y almacenes. Los permisos parciales conservan los informes del almacén por la API. El servidor valida el alcance con la identidad autenticada. El botón de configuración por sí solo no otorga permisos.

- Las consultas consolidadas admiten LECTURA. Los cambios requieren TOTAL y la acción correspondiente de crear, editar o anular. El administrador tiene alcance global.
- El registro de un reintegro y la confirmación de ingreso son acciones distintas. El cobro requiere el permiso de crear de Finanzas o administración.
- Las políticas originales de GT que admitían cualquier sesión se traducen al permiso de módulo correspondiente. El rol técnico del servidor conserva sus propias políticas. Las retenciones ligadas a compras no permiten alterar importes contabilizados.
- Cada documento de SD-BIZ se conserva en sus propios buckets. Los archivos de GT, usuarios, firmas, cuentas, movimientos y secretos se excluyen de la distribución.

## Instalación y verificación

1. Seguir [la instalación general](operaciones.md). La secuencia de migración aplica el esquema fiscal base una vez, el adaptador de operaciones, fiscal-sd.sql, gt-1.1.0.sql y fiscal-enlaces.sql. No introducir un segundo juego de políticas al actualizar.
2. Ejecutar `npm test`, `npm run build` y `npm run verificar:totales-version`. La prueba de integración instala dos veces, recorre operaciones con datos sintéticos y comprueba las vistas de escritorio y móvil, roles, buzón, declaraciones, reapertura, caja, notas y exportaciones.
3. Ejecutar `node --env-file=.env.local scripts/verificar-fiscal.mjs "RUTA_GT"`. Comprueba las huellas SHA-256 de las fuentes de GT, la distribución, las migraciones compartidas y los recuentos de SD-BIZ en una transacción de solo lectura. Sin ruta omite la comparación local con GT. Sin DATABASE_URL omite la consulta de la base.
4. Para una nueva adopción revisar la versión en scripts/adoptar-gt.mjs y registrar diferencias antes de cambiar consumidores. Los metadatos y catálogos de referencia se extraen con scripts/extraer-gt.mjs y SUPABASE_ACCESS_TOKEN de lectura. El generador scripts/fiscal-paridad.mjs produce el incremento de la versión 1.1.0. Revisar cualquier cambio posterior en una nueva migración. Generar la distribución con `node scripts/adoptar-gt.mjs "RUTA_GT"` y revisar las huellas. La versión previa queda en Git.
5. Ante una falla de instalación se revierte la transacción. Después de publicar, suspender escrituras y volver al despliegue previo. Conservar el historial fiscal, archivos y saldos. Para revertir la base restaurar el respaldo previo sobre el esquema correspondiente en una instancia aislada y conciliar documentos posteriores antes de cambiar la conexión.
