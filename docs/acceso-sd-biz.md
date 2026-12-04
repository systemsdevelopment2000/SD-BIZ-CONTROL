# Acceso y modos de SD-BIZ

## Primer administrador

1. Aplica en orden `database/administracion.sql`, `database/acceso.sql` y `database/recuperacion-por-usuario.sql`.
2. Usa la URL y la clave privada de un Supabase local en un archivo de entorno ignorado por Git.
3. Ejecuta `node --env-file=.env.local scripts/crear-admin.js`. El usuario es `administrador`. En local su clave inicial es `123456` y el primer ingreso bloquea las operaciones hasta que la cambies. Opcionalmente define `SD_ADMIN_NAME` para personalizar el perfil.

El script evita crear un administrador duplicado. En producción, el operador autoriza el alta remota mediante `SD_ALLOW_REMOTE_BOOTSTRAP` y proporciona una clave temporal fuerte mediante `SD_ADMIN_PASSWORD`. El navegador muestra el nombre de usuario. Auth conserva un identificador sintético sin buzón detrás de cada cuenta. Las cuentas anteriores sin alias reciben un nombre generado que el administrador puede consultar y editar desde Usuarios.

## Recuperación por usuario

En Ajustes, registra las dos respuestas confirmando tu contraseña actual. Usa frases distintas de al menos 16 caracteres que solo tú conozcas. SD-BIZ guarda hashes con sal mediante scrypt en un esquema privado, fuera de la exportación SQL pública.

Selecciona **¿Olvidaste tu contraseña?** en la pantalla de acceso. Indica el usuario, las dos respuestas y la clave nueva. El servidor verifica las respuestas, limita a cinco intentos por cuenta en 30 minutos y, si ambas coinciden, actualiza la contraseña en Supabase Auth. Las cuentas sin preguntas registradas requieren un restablecimiento administrado. Las respuestas cortas guardadas con la variante anterior deben registrarse otra vez. El flujo no necesita SMTP, redirecciones ni un correo del usuario.

## Lite y Pro

Lite muestra el panel, Facturación, POS, Inventario, Clientes, Ayuda y ajustes personales. Pro muestra todas las funciones que autorice el rol, entre ellas compras, proveedores, finanzas, fiscal, contabilidad, reportes, administración y el simulador de facturación. El selector afecta la presentación y se guarda por usuario. Los permisos se verifican independientemente en el backend. Cambiar a Pro no concede permisos.

Las pruebas locales se ejecutan con `npm test`. El alta de producción y el despliegue se realizan mediante su proceso autorizado.
