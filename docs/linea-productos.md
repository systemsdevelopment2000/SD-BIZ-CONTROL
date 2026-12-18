# SD-BIZ como consumidor de SD-CORE

SD-BIZ conserva marca, configuración de capacidades, integración de Supabase, API y despliegue. Los módulos compartidos se mantienen en [SD-CORE](https://github.com/systemsdevelopment2000/SD-CORE), privado. GT y MGG son referencias independientes. No comparten datos ni credenciales.

## Instalar

Con Node 24 y Git, clona SD-CORE junto a SD-BIZ-CONTROL o usa una cuenta con lectura del repositorio privado en Git. Ejecuta `npm ci`, `npm run core:private`, `npm test` y `npm run build`. El instalador comprueba la revisión y las huellas de los archivos antes de compilar. No edites las copias instaladas. Los cambios locales incompatibles interrumpen la actualización.

Vercel Production y GitHub Actions (entorno sd-core-read, rama main) usan claves de despliegue de solo lectura independientes en `SD_CORE_DEPLOY_KEY`, codificadas en base64. Al rotarlas reemplaza el secreto del entorno correspondiente y revoca su clave anterior. No habilites esas claves para forks o previews. El código anterior permanece en el historial público y el JavaScript servido al navegador es visible. Mantén secretos y reglas confidenciales del lado servidor.

## Publicar y revertir

1. Cambia el paquete en SD-CORE, actualiza las versiones y ejecuta `node scripts/release.mjs` y `npm test`. Publica el commit y etiqueta la versión.
2. Con el repositorio hermano limpio en esa revisión ejecuta `npm run core:update` en SD-BIZ. Revisa el lock y las exclusiones de Git, ejecuta los controles de instalación y prueba una clonación limpia antes de subir a main.
3. Para la primera instalación, respalda la base y simula con `node --env-file=.env.local scripts/migrate.js`. Tras verificar el destino y RLS repite con `--apply`. La migración de planes precede a la fiscal y conserva el plan existente. Verifica con `node --env-file=.env.local scripts/verificar-fiscal.mjs`.
4. Comprueba GitHub Actions, Vercel Production y la salud en `/api/administracion?health=1`. Para volver atrás restaura el commit del consumidor y su lock en una instalación limpia. Antes de regresar a una versión previa a los planes comprueba que el producto sea Pro. Conserva la tabla aditiva y las protecciones. Para revertir también el esquema restaura el respaldo en una base aislada y reconcilia escrituras posteriores antes del cambio.

## Plan y vista

El plan inicial es Pro. La vista Lite simplifica la navegación. El plan de la instalación limita las operaciones junto con los permisos del usuario. Lite admite una empresa. La aplicación no puede editar la suscripción.

El operador con acceso de migración consulta el plan mediante `node --env-file=.env.local scripts/plan.mjs`. Agrega `lite` o `pro` para simular y `--apply` para confirmar el cambio. Verifica el proyecto antes de aplicar y renueva las sesiones después.

