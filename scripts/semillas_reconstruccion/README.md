# Semillas de reconstrucción (fuera de las rutas públicas)

Estas dos páginas generaban por código un «Muro» (Moscow Hive) y un «Tótem» y los guardaban en Firestore. Estaban publicadas en `/seed-hive` y `/seed-totem`: cualquiera que las visitara escribía un proyecto en la base de datos.

Se sacaron de `src/app/` para que no tengan ruta. Se conservan como referencia. Lo que generan son **reconstrucciones**, no registros de las sesiones de noviembre de 2025: no deben presentarse como capturas de las sesiones.

Para usarlas de nuevo en local, copiar el archivo a `src/app/<ruta>/page.tsx`.
