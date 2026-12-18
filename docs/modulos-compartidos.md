# Catálogo de módulos compartidos

Consulta la [instalación y publicación de SD-CORE](linea-productos.md). El inventario completo de módulos y versiones está en [sd-core.lock.json](../sd-core.lock.json). Las rutas de los módulos corresponden al árbol instalado.

| Módulo | Fuente | Contrato y versión adoptada | Consumidores |
| --- | --- | --- | --- |
| Totales de venta | `packages/totales-venta` | Contrato y cambios en la instalación privada, [cambios](../packages/totales-venta/CHANGELOG.md), `0.1.0` fijada en el lockfile de SD-BIZ | Facturación y POS de SD-BIZ, a través de `src/services/fiscalEngine.ts`, y el servidor en `server/operaciones.js` para recalcular ventas y compras sin percepción en compras. MGG y GT siguen como referencias sin adopción. |
| Retenciones GT | Golden-Touch-1127-CA, revisión 3f776a84e3d240024e14f12969aced55f49983ab | [Contrato fiscal 1.3.0](fiscal-gt.md), distribución en packages/fiscal-gt con huellas de fuentes, módulos y migraciones | Escritorio, móvil, compras y tesorería de SD-BIZ. GT sigue siendo la referencia de solo lectura. |
| RRHH, inventario móvil y salidas | Misma revisión de GT | [Adaptadores y migración](ampliacion.md), versión 1.3.0 | SD-BIZ instala RRHH, el menú móvil y las reglas compartidas de movimientos. CRM y tienda usan el contrato propio de SD-BIZ. |

Sistemas es responsable de la política fiscal y del contrato. El equipo de SD-BIZ conserva el adaptador, la interfaz, la emisión y sus datos. El núcleo recibe valores explícitos, devuelve importes y compila sin dependencias de la aplicación. RIF, ISLR, persistencia, permisos, acceso e identidad de producto quedan fuera del paquete.

## Instalación y comprobación local

Desde la raíz del repositorio, con Node.js 24 y npm:

```sh
npm ci
npm test
npm run build
npm run verificar:totales-version
```

`npm ci` instala el `.tgz` de `releases/` mediante la ruta y la integridad registradas en `package-lock.json`. Las pruebas del núcleo y del adaptador comparan resultados completos contra 12 casos sintéticos capturados del motor anterior. Las pruebas de pantalla montan los componentes reales y verifican el documento entregado por Facturación y POS. Usan un servidor Vite sin escucha de red ni carga de archivos de entorno, y bloquean `fetch`. El piloto no tiene requisitos de esquema.

La demostración crea una copia temporal con las dependencias del caché local de npm. Empaqueta la versión de prueba `0.1.1`, la instala, verifica el lockfile y repite las pruebas del consumidor. Luego vuelve a `0.1.0` y vuelve a probar. La copia temporal excluye credenciales y se elimina al terminar. `0.1.1` es un ejercicio local, no una versión publicada ni adoptada.

## Publicación, adopción y reversión

1. Clasificar si la regla cambia para todos los consumidores o pertenece al producto. Corregir el núcleo o el adaptador correspondiente y declarar los consumidores afectados.
2. Actualizar el contrato cuando proceda, añadir los casos de regresión, subir la versión y registrar el cambio. Probar las reglas, la API pública, el límite de dependencias y los consumidores disponibles.
3. Empaquetar una versión nueva sin sobrescribir los artefactos publicados:

   ```sh
   npm pack ./packages/totales-venta --pack-destination ./packages/totales-venta/releases
   ```

4. Proponer su adopción en el consumidor actualizando el manifiesto y el lockfile. Por ejemplo, para un artefacto nuevo con versión `0.1.1`:

   ```sh
   npm install ./packages/totales-venta/releases/sd-totales-venta-0.1.1.tgz
   npm test
   npm run build
   ```

5. Verificar compatibilidad en cada producto antes de un despliegue autorizado. Registrar la versión publicada, la adoptada y las actualizaciones pendientes. Para volver a la versión anterior, reinstalar su artefacto y repetir las comprobaciones. Los módulos futuros con cambios de esquema deben especificar por separado el orden de migración, la compatibilidad entre aplicaciones antiguas y nuevas y la recuperación de datos.

La distribución actual es local al repositorio. Cuando se apruebe otro consumidor, evaluar un registro privado y trasladar allí la publicación de artefactos inmutables. Antes de adoptar en MGG o GT, comparar casos de venta y compra, especialmente el IVA incluido, la base de IGTF y los redondeos. El piloto no certifica esos flujos ni cambia sus repositorios.

## Reglas para agentes

Consulta este catálogo antes de implementar una capacidad. Trabaja en la fuente dueña de la regla y usa únicamente las exportaciones públicas. Declara consumidores, cambios de contrato, migraciones y pruebas en cada propuesta. Mantén la documentación y el registro de cambios junto con la versión. Si la aplicación requiere una variación, ubícala en el adaptador o la configuración con una prueba que la justifique. La comprobación automática de límites está en `tests/limites-totales-venta.test.mjs`.
