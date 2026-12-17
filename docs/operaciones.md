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
- La numeración A y POS corresponde a comprobantes internos. No hay conexión a impresoras fiscales, timbrado externo ni certificación de cumplimiento tributario. Los porcentajes del paquete fiscal existente no se han actualizado. Los productos con lotes, seriales y kits no se admiten en este flujo. Las tablas auxiliares del esquema general, como notas de crédito y retenciones ISLR, no tienen flujos nuevos en esta entrega.

## Reversión

Si la ejecución falla, el script revierte toda la transacción. Tras publicar, suspende nuevas escrituras y conserva los documentos generados. Para revertir la aplicación usa el despliegue anterior y deshabilita el login de sd_biz_api si se retira el servicio. La aplicación anterior no visualiza las nuevas operaciones. Conserva las tablas, RLS y sd_legado. Si se requiere restaurar el esquema anterior, restaura el respaldo previo en un entorno aislado y reconcilia las operaciones posteriores antes de cambiar la conexión. No sobrescribas datos de producción.
