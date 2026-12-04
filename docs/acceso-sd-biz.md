# Acceso y modos de SD-BIZ

## Primer administrador en entorno local

1. Inicia un Supabase local de SD-BIZ. Usa su URL y sus claves en un archivo local ignorado por Git. Evita reutilizar la configuración de producción para esta comprobación.
2. Aplica `database/administracion.sql` y luego `database/acceso.sql`. La segunda migración conserva los perfiles existentes e inicia el modo Pro.
3. Ejecuta `node --env-file=.env.local scripts/crear-admin.js tu-correo@empresa.com`. El correo se vincula a Supabase Auth y sirve para recuperar la cuenta. El nombre de ingreso es `administrador`. El valor inicial local es `123456` y el primer inicio bloquea las operaciones hasta cambiarlo. Opcionalmente define `SD_ADMIN_NAME` para personalizar el perfil.

El script comprueba que el usuario inicial no exista. Las altas remotas exigen autorización explícita en la configuración del operador y una clave temporal fuerte. El cambio de contraseña se completa en Auth, no mediante una marca del navegador.

## Recuperación

Configura `SD_RECOVERY_URL` con la URL de SD-BIZ terminada en `/?recuperacion=1` y agrega exactamente esa URL en los destinos permitidos de Supabase Auth. Configura el proveedor de correo para el proyecto que vaya a enviar los enlaces. Usa el buzón de pruebas del Supabase local al verificar.

En Ajustes, el usuario registra dos respuestas tras confirmar su contraseña. Las respuestas se guardan con sal y scrypt en un esquema privado, fuera del respaldo SQL del esquema público. Tras registrarlas, se exigen ambas para que SD-BIZ solicite un enlace. El enlace de Supabase, entregado al correo asociado, es el que habilita el restablecimiento. Las cuentas activas que todavía no configuraron preguntas conservan la recuperación por correo. Las que tienen una clave temporal pendiente deben terminar el primer ingreso o solicitar un restablecimiento administrativo.

El formulario de solicitud devuelve el mismo aviso para cuentas inexistentes, respuestas incorrectas y solicitudes aceptadas. El servidor limita a cinco intentos por cuenta durante 30 minutos. El flujo de enlace y correo requiere un proyecto de Auth configurado.

## Lite y Pro

Lite muestra el panel, Facturación, POS, Inventario, Clientes, Ayuda y ajustes personales. Pro muestra todas las funciones que autorice el rol, entre ellas compras, proveedores, finanzas, fiscal, contabilidad, reportes, administración y el simulador de facturación. El selector afecta la presentación y se guarda por usuario. Los permisos se verifican independientemente en el backend. Cambiar a Pro no concede permisos.

Prueba local: `npm test`. El alta de producción, la plantilla de correo y la configuración de Supabase Auth se aplican mediante el proceso de despliegue autorizado.
