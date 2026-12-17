# Operaciones de SD-BIZ CONTROL

La aplicación usa Supabase Auth y la API de administración. Cada operación valida el token y el estado de la cuenta. El servidor obtiene del usuario autenticado su rol, la pertenencia a la empresa y el permiso de almacén por UUID. Un rol sin autorización queda sin acceso. Los permisos por código de la demostración no se convierten automáticamente.

## Instalación y actualización

1. Usa Node 24 o 26 y ejecuta `npm ci`. Configura la URL y las claves de Supabase según `.env.example`. Nunca uses el prefijo VITE para la cadena de PostgreSQL ni la clave privada.
2. Conserva un respaldo de datos y esquema antes de migrar. Usa `DATABASE_URL` de administración en un archivo local ignorado. La conexión remota verifica el hostname y la CA de [Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement). Se admite una CA actualizada en `SUPABASE_CA`.
3. Ejecuta `node --env-file=.env.local scripts/migrate.js` para simular el cambio dentro de una transacción que termina en rollback. Revisa el recuento de tablas y cuentas. Usa el mismo comando con `--apply` para confirmar. No ejecutes solo schema.sql en un proyecto publicado. El orden canónico figura en el script y la prueba de integración.
4. La variante inicial de ocho tablas contenía tres tablas parciales vacías. La migración las mueve a sd_legado solo si siguen vacías. Ante datos preexistentes se detiene para mapearlos. La cuenta de administrador, sus credenciales de Auth y recuperación permanecen en su ubicación original.
5. El rol sd_biz_api se crea sin login. Habilita su login con una contraseña aleatoria mediante un canal privado de administración. En el servidor configura `SD_DATABASE_URL` como secreto con el usuario de Session pooler `sd_biz_api.rdyplxiwuodgsxziauzd`. El rol permite operaciones sobre las tablas indicadas en rol-api.sql. No debe entregarse al navegador. La selección de empresa, permisos y almacén ocurre en el backend. Para pruebas locales también se admite PostgreSQL local.
6. Verifica `npm test`, `npm run build` y `npm run verificar:totales-version`. La integración usa PGlite, datos sintéticos y el rol del servidor. Comprueba en el despliegue `GET /api/administracion?health=1` y el inicio de sesión. La comprobación pública devuelve solo disponibilidad, sin datos empresariales.

## Primer ingreso

- Si no hay empresas, el administrador registra la razón social, RIF, dirección, contacto, sucursal y almacén. Los datos de demostración están aislados.
- Registra la tasa USD/VES del día de Caracas en la barra superior. Se conserva en cada comprobante. El servidor rechaza importes calculados con una tasa anterior.
- En Usuarios y roles asigna la empresa al usuario y configura el módulo y el almacén de su rol. LECTURA impide registrar operaciones. TOTAL requiere además los permisos de ver y crear del módulo.
- Registra clientes, proveedores y productos. Una compra de bienes aumenta existencias y actualiza el promedio. Abre caja para el POS. El cierre registra el efectivo contado y su diferencia. Los abonos parciales se registran en Finanzas.
- Cada solicitud operativa incluye un identificador que permite repetir el envío tras fallos de red. Un error revierte la transacción completa. Los informes muestran los documentos del almacén seleccionado.
- Las series A, POS y NC son digitales. En Facturación abre Facturas digitales y notas de crédito y selecciona el documento. El POS permite descargar el PDF al cobrar. La aplicación no transmite a un proveedor de facturación ni acredita homologación tributaria.
- Para una devolución completa indica el saldo de cada línea. Para una parcial indica las unidades a devolver. Se requiere acceso TOTAL y permiso de anular ventas. Se usa la tasa y el costo de origen. La nota reduce la cuenta por cobrar y muestra por separado cualquier crédito del cliente. El abono a favor no genera un pago automático. La aplicación aún no compensa ese saldo contra otra factura.
- Activa los lotes al crear un bien con existencia inicial cero. Registra número y vencimiento en cada recepción. La venta selecciona por vencimiento y omite lotes vencidos. Una devolución repone la asignación de origen en el mismo orden. Seriales y kits permanecen fuera de este flujo.

## Retenciones GT 1.0.0

El administrador configura el régimen de la empresa y abre Fiscal para consultar el libro, los períodos, los reportes y la auditoría. Cada compra crea un documento vinculado. Selecciona concepto y sujeto para practicar ISLR. El IVA usa el régimen y la opción del artículo 5. El servidor recalcula y descuenta ambas retenciones del importe por pagar. Los cambios fiscales posteriores no deben reescribir importes contabilizados. Los permisos operativos del resto del personal se validan por almacén en el servidor. El administrador fiscal tiene alcance general sobre empresas, parámetros, períodos y auditoría. Los adjuntos usan buckets privados.

La distribución instalada contiene las pantallas y cálculos de GT. El adaptador usa la sesión, empresas, proveedores, tasa y permisos de SD-BIZ. No se importan cuentas, claves, documentos, archivos, órdenes, conciliación de tesorería ni avisos de jornada de GT. Las acciones que requieren esos sistemas externos quedan fuera de la integración. El módulo fiscal admite registro manual de documentos externos. Los catálogos reflejan la instantánea adoptada. Revisar su vigencia y el régimen de cada empresa antes de emitir.

Para reproducir la distribución usa node scripts/adoptar-gt.mjs con la ruta a la revisión limpia indicada en docs/modulos-compartidos.md. npm test valida las huellas, el contrato y los flujos. El despliegue usa exclusivamente la copia versionada. Para otra versión de esquema, extraer metadatos y catálogos aprobados con scripts/extraer-gt.mjs y SUPABASE_ACCESS_TOKEN temporal de lectura, revisar los cambios de scripts/esquema-gt.mjs y generar una nueva migración incremental. Conservar la versión publicada. El instalador crea la base GT una vez y reaplica database/ampliacion.sql. La prueba de PostgreSQL instala dos veces y valida la separación entre administración y almacén.

## Reversión

Si la ejecución falla, el script revierte toda la transacción. Tras publicar, suspende nuevas escrituras y conserva los documentos generados. Para revertir la aplicación usa el despliegue anterior y deshabilita el login de sd_biz_api si se retira el servicio. La aplicación anterior no visualiza las nuevas operaciones. Conserva las tablas, RLS y sd_legado. Si se requiere restaurar el esquema anterior, restaura el respaldo previo en un entorno aislado y reconcilia las operaciones posteriores antes de cambiar la conexión. No sobrescribas datos de producción.
