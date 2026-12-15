# Estado del proyecto: ¿Qué Cocino?

Actualizado: 13-12-2026.

## Decisiones técnicas
- PWA en HTML, CSS y JS planos (módulos ES), sin dependencias ni compilación.
- Datos en IndexedDB (`js/db.js`, versión 2), almacenes: ajustes, recetas (propias), registros, plan, despensa, compras, marcas (favorita, por probar, etiquetas por receta) y fotos (JPEG ≤1280 px). Se pide almacenamiento persistente.
- Service worker con red primero y caché sin conexión (`sw.js`). Al cambiar archivos base, subir `VERSION`.
- Publicada en GitHub Pages: https://nyklaaz.github.io/que-cocino/ (rama main, raíz; repositorio público `Nyklaaz/que-cocino`). Sin datos personales en el repositorio.
- Sincronización (etapa 7): Supabase `baxgyjkcbufksqtottdf` (São Paulo), API REST sin dependencias (`js/nube.js`). Tabla `documentos` (hogar, almacén, id, datos jsonb, borrado, actualizado por el servidor); RLS por membresía; última escritura gana; los pendientes locales ganan al bajar. Esquema en `supabase/esquema.sql`.
- Ajustes solo locales: `sesion`, `nube`, `dispositivo`.
- Nuestra Cocina (etapa 9): SVG 2.5D + animaciones CSS (maqueta aprobada en `maqueta/cocina.html`); Rive queda como mejora opcional. Ojo: no poner animaciones CSS `transform` en el mismo elemento que lleva el atributo `transform` SVG (lo pisan).
- Fotos de recetas base: ilustraciones SVG propias (decisión del usuario 12-12-2026); la foto de la pareja las reemplazará.
- Fuentes: las del sistema (Georgia / Segoe UI). Autoalojar Cormorant Garamond e Inter requiere descargar archivos: pendiente de permiso del usuario.
- Prueba local: servidor `que-cocino` en `C:\Users\josen\GitHub\.claude\launch.json` (puerto 5173).

## Etapas
| Etapa | Estado |
|---|---|
| 1. Arquitectura y diseño | Hecha (maquetas aprobadas) |
| 2. Inicio y navegación | Hecha: bienvenida con nombres, inicio con datos reales y estados vacíos, navegación, PWA instalable |
| 3. Explorador y ficha de recetas | Hecha: 21 recetas base (hoy 60, ver Fase 5) (`js/recetas-base.js`), portadas SVG por tipo de plato (`js/portadas.js`), búsqueda, categorías, 7 filtros, "ingredientes que tenemos", ficha con porciones, checks, temporizador y favoritas |
| 4. Recetario y memoria gastronómica | Hecha: pestañas (favoritas, por probar, nuestras, cocinadas, para repetir), etiquetas, crear/editar/duplicar/eliminar recetas, fotos comprimidas en IndexedDB, registro "La cocinamos" con estrellas, opinión, quién cocinó y foto; historial en la ficha e inicio |
| 5. Calendario y planificación | Hecha: vista mensual (con foto del día) y semanal por comidas, panel del día, planificar/editar/mover/quitar, "La cocinamos" desde un plan (lo reemplaza por el registro), estadísticas del mes |
| 6. Despensa y compras | Hecha: despensa con vencimientos, lista por categorías (automáticas), marcar/editar/eliminar, generar desde lo planificado (7 días, descontando la despensa de forma acumulada, rehace lo generado antes), "A compras" desde la ficha, pasar comprados a la despensa, "Con lo que tenemos" usa la despensa |
| 7. Modo pareja y sincronización | Hecha: cuentas correo+contraseña (Supabase, sin confirmación por correo), hogar con código de 6 caracteres (máx. 2), sincronización local-first de todos los datos y fotos (bucket privado), pantalla "Nuestro hogar" (tocar los avatares del inicio), edición de nombres. Probada contra el proyecto real con 2 cuentas de prueba |
| 8. Recomendaciones y pulido | Hecha: recomendaciones por reglas con razón (`js/recomendar.js`, listo para otro proveedor), buscador global con historial, vistas recientes, modo cocina (Wake Lock), conversión taza/cda/cdta/kg/l a g/ml, ajuste de animaciones por teléfono, contraste AA de textos grises |
| 10. Cocinar juntos (mejora) | Hecha: el modo cocina muestra la cocina con los dos personajes; cada paso se convierte en una acción (`js/poses.js`: lavar, cortar, hervir, saltear, mezclar, hornear, emplatar y la genérica "preparar"), uno cocina y el otro ayuda y se turnan por paso, "Siguiente" marca el paso en la ficha, ingredientes del paso con cantidades por porciones, panel de ingredientes, temporizador que sigue fuera del modo, celebración final con el plato, soporte de movimiento reducido. Sin dependencias nuevas (se evaluó Rive: necesita animador y pantalla de presentación en el plan gratis) |
| 9. Nuestra Cocina | Hecha: personajes 2.5D en SVG por capas (`js/avatar.js`; piel, peinado, color de pelo, barba, ropa, accesorio, contextura), editor, escena animada por CSS con poses (revolver, picar, servir, celebrar) y parallax, vista previa en el inicio, 10 logros por eventos reales que desbloquean decoraciones, colección de platos. Los avatares viajan en `ajustes/perfil` y se sincronizan |

## Flujo de cocinar (ajuste del 12-12-2026)
- Empezar a cocinar abre siempre la escena con los personajes: ficha ("Cocinar juntos"), calendario (plan), Nuestra Cocina (plan de hoy) e inicio (botón principal si hay plan hoy). Ruta `#/cocinar/<id>?fecha=&plan=`.
- El registro (`#/cocinamos/<id>`) es el cierre: "Guardar en nuestra memoria" desde el final de la escena, con fecha y plan; "Ya la cocinamos (solo registrar)" en la ficha sirve para registrar sin cocinar ahora.

## Repisa de platos y movimiento (ajuste del 12-12-2026)
- Nuestra Cocina conserva la escena pero ahora es una repisa: cada receta distinta que cocinan sube un plato (color de la comida, enlaza a la receta), hasta 20 en pantalla (`js/repisa.js`). El plato nuevo sube con animación al guardar el registro.
- En la escena de cocinar hay dos repisas con los últimos platos; al terminar, el plato nuevo aparece como "por subir" (fantasma) y queda fijo solo cuando lo guardan en la memoria.
- Si el sistema tiene el movimiento reducido, las escenas con personajes muestran un botón "Activar movimiento" que guarda la preferencia en ese teléfono (`js/animaciones.js`).

## Escena en tiempo real (ajuste del 12-12-2026)
- La escena de cocinar ya no cambia "a saltos" con el botón: cada paso tiene un reloj propio que parte al entrar (o al iniciar el temporizador, que lo sincroniza) y dura lo que dice el temporizador; sin temporizador se usa un estimado por acción (`duracionPaso`, `js/poses.js`).
- El avance de la comida (verdura entera → trozos, masa cruda → dorada, plato que se llena, vapor que sube, etc.) usa animaciones CSS con retraso negativo (`.pg-*`, variables `--D` y `--E` en la pantalla), así corren solas aunque se pasen minutos. En movimiento reducido solo se ve el estado inicial.
- Turnos por acción (`estaActivo`): hornear = meter la bandeja, esperar y sacarla; hervir = revolver cada tanto; sartén = casi siempre revolviendo; al terminar el tiempo esperan (pose `espera`).
- "Siguiente" difumina la escena y reaparece más adelantada (manchas en los delantales según el avance de la receta).
- Nota de pruebas: el panel del navegador casi no dibuja cuadros, así que el avance se verificó adelantando el reloj de las animaciones con la API Web Animations, no esperando minutos reales.

## Fase de maduración (aprobada el 13-12-2026)
Plan aprobado: conservar lo existente, pulir y probar. Orden: 1) iPhone/Android base, 2) seguridad, 3) modo cocina (7 pasos genéricos), 4) pulido, 5) catálogo (~60 recetas, redacción propia sin APIs), 6) libro de recuerdos (solo propuesta).
Catálogo: se comparó TheMealDB, Spoonacular y Edamam con sus términos; ninguna da recetas en español y Spoonacular/Edamam no permiten guardar instrucciones, así que no se integra ninguna API.

### Fase 1: iPhone y Android base (hecha 13-12-2026)
- `index.html`: etiquetas de aplicación web de Apple (título, modo, barra de estado), `mobile-web-app-capable` y ícono de Apple de 180 px opaco (`iconos/apple-touch-icon.png`).
- `manifest.json`: `id: "./"` (mismo identificador que ya tenía por la dirección de inicio, no cambia la app instalada) y categorías.
- `css/app.css`: en iPhone los campos pasan a 16 px (evita el zoom al tocarlos; Android y escritorio no cambian), `touch-action: manipulation`, márgenes laterales seguros en horizontal, `overscroll-behavior` en el modo cocina.
- `js/instalar.js`: detección de iPhone/iPad/Android/instalada (probada con 7 navegadores simulados), guía "Instalar en iPhone" en *Nuestro hogar* (se oculta en Android) y aviso descartable en la portada solo en iPhone sin instalar.
- Verificado: iconos y manifest responden, 13 pantallas sin errores ni desbordes, modo cocinar intacto.
- **No verificado:** iPhone y Android reales (falta ejecutar `PRUEBAS-MOVIL.md`), cómo queda la barra de estado en iPhone instalado y si "Abrir como aplicación web" aparece en esa versión de iOS.

### Fase 2: seguridad y respaldo (hecha en código 13-12-2026; SQL pendiente de que lo ejecute el usuario)
- `supabase/fase2-seguridad.sql`: quita el permiso de `es_miembro(uuid)` a usuarios sin sesión (hoy responde `false` por la API). **No se ha ejecutado**: lo pega el usuario en el SQL Editor. Después se verifica con `curl` que ya no responde sin sesión.
- Sincronización (`js/nube.js`): se piden los cambios desde 10 s antes de la última marca (la hora la pone el servidor al empezar la operación y un cambio podía llegar tarde y perderse); solo cuenta como "recibido" lo que de verdad cambió (comparación con claves ordenadas); los errores quedan guardados y visibles, y se limpian al recuperarse. Probado con un servidor simulado, no contra Supabase real.
- *Nuestro hogar*: muestra "N cambios por enviar", el último error de sincronización y la sección **Respaldo** (`js/respaldo.js`): descargar un `.json` (con o sin fotos; nunca incluye la sesión) y restaurar sin borrar nada (agrega o reemplaza por identificador y se sincroniza).
- Riesgos que siguen: conflictos por documento completo (si los dos editan lo mismo sin conexión gana el último); el código de hogar de 6 caracteres sin límite de intentos solo es explotable si el registro de cuentas está abierto y el hogar tiene una sola persona; el usuario debe cerrar "Allow new users to sign up".
- No verificado: descarga/restauración del respaldo en iPhone real (Safari guarda el archivo en Archivos).

### Fase 3: modo cocina (hecha 13-12-2026)
- Los 7 pasos que caían en la animación genérica quedaron resueltos con el campo opcional `accion` en cada paso (`js/recetas-base.js`): 5 con una acción concreta y 2 genéricas a propósito (enfriar; secar y enharinar). `accionDePaso()` da prioridad a ese campo y usa la lectura del texto si no existe.
- Reglas de lectura mejoradas (`js/poses.js`): si el paso tiene temporizador manda la cocción (olla, sartén u horno); "cocina en sartén/plancha" es sartén y no olla; "limpia" es lavar; los verbos de acabado (espolvorea, arma, retira…) solo deciden si no hay otra acción. En la revisión de los 81 pasos cambiaron 21 (todos mejoras: p. ej. "cocina el pollo a la plancha" mostraba una olla y "hornea… 12 min" mostraba mezclar). Los otros 60 quedaron igual.
- `pruebas/acciones.mjs` (`node pruebas/acciones.mjs --md`): comprueba que ningún paso caiga en la genérica por accidente y genera `pruebas/acciones-revision.md` para revisar la tabla completa. **Debe pasar antes de agregar recetas** (Fase 5).
- Turnos: alternancia por paso comprobada (Nico, Pía, Nico…). Temporizador: al volver de segundo plano recalcula con la hora real, avisa una sola vez y no suena si se canceló; la escena también se actualiza al volver.
- Robustez: una receta propia o un registro con datos incompletos ya no rompe las pantallas (se omiten con un aviso en consola); el respaldo tampoco restaura recetas incompletas.
- No verificado: el sonido y la vibración del temporizador en iPhone con la pantalla bloqueada (no es confiable en iOS).

### Fase 4: pulido (hecha 13-12-2026)
- **Medido, no supuesto:** auditoría de todas las pantallas. Estados vacíos: todos existen y explican qué hacer. Sin ids repetidos ni imágenes sin texto alternativo. Controles de 28–38 px: se amplió el área que responde al toque a ~44 px sin cambiar cómo se ven (`css/app.css`, bloque "Zonas táctiles"); de 156 controles pequeños 138 responden a 44 px en la medición y el resto son filas densas de chips que comparten el espacio y los campos de cantidad (a esos se les subió un poco el alto).
- **Error corregido:** en la portada, los platos de la repisa en la miniatura eran enlaces dentro de otro enlace; ahora son solo dibujo.
- **Recomendaciones** probadas con historiales simulados (12 corridas por escenario): sin historial lo dice; lo cocinado ayer no vuelve a salir; con "no les gustó" no recomienda recetas con ese ingrediente principal y sí sigue con las que les gustaron; la despensa, las "por probar" y las favoritas suben con su motivo. Solo se corrigió la redacción ("tienen todos los ingredientes principales en casa").
- **Carga y actualización:** GitHub Pages entrega con `Cache-Control: max-age=600`; el service worker pedía respetando esa caché, así que tras una publicación se podían mezclar archivos viejos y nuevos hasta 10 min. Ahora `fetch(..., {cache:'no-cache'})` (revalida con ETag, 304) y `index.html` precarga los 31 módulos (sin cascada de pedidos). Aviso "Hay una versión nueva" al cambiar de versión. Se descartó un tiempo límite de red con caché por riesgo de mezclar versiones.
- `pruebas/archivos.mjs` comprueba que todo módulo nuevo esté en `sw.js` e `index.html`. Código muerto eliminado (`vistaProxima`, pantallas "en construcción"); una ruta desconocida vuelve al inicio.
- No medido en red real (la carga en 3G/4G de un teléfono real no se probó).

### Fase 5: catálogo (hecha 13-12-2026; falta la revisión culinaria del usuario)
- **De 21 a 60 recetas** con texto propio en español (sin APIs, por las condiciones verificadas de TheMealDB/Spoonacular/Edamam). Archivos: `js/recetas-chilenas.js` (11), `js/recetas-latam.js` (12), `js/recetas-mundo.js` (9 internacionales, 4 postres, 3 rápidas), `js/receta-fabrica.js` (ayudas y campo `fuente`); las 21 originales siguen en `js/recetas-base.js`, que arma `RECETAS_BASE`.
- Distribución final: 20 de cocina chilena (19 con la categoría "Preparaciones chilenas"), 33 vegetarianas, 20 de ≤30 min, 31 de presupuesto bajo; cocinas: chilena, peruana, mexicana, venezolana, argentina, colombiana, costarricense, brasileña, italiana, francesa, española, china, griega, japonesa, de Medio Oriente, estadounidense y casera.
- Cada receta tiene nombre, descripción, ingredientes con cantidades, porciones, tiempos, pasos (con acción explícita donde hace falta), dificultad, categorías, ilustración SVG, consejos, sustituciones, utensilios y **fuente** ("Receta tradicional; redacción propia de ¿Qué Cocino?"), que se muestra al pie de la ficha. Sin fotografías (se mantienen las ilustraciones) y sin información nutricional.
- **Validación automática:** `node pruebas/recetas.mjs` (campos, rangos, unidades, vegetarianas sin carne, pasos coherentes, ningún paso genérico por accidente). Debe pasar antes de agregar recetas. En la app: las 60 fichas cargan con todos sus ingredientes y pasos, y el modo cocina muestra la acción esperada en 261 de 261 pasos, con los dos personajes alternándose.
- **No verificado:** que cada receta salga bien al cocinarla (cantidades y tiempos fueron escritos con criterio culinario, pero nadie las ha cocinado: el usuario debe revisarlas y avisar de cualquier ajuste). Ceviche y mousse llevan advertencia de seguridad (pescado fresco / huevo crudo).
- Recetas propias de los usuarios siguen en `IndexedDB` y son independientes del catálogo.

### Fase 6: libro de recuerdos (hecha 13-12-2026, aprobada por el usuario)
- Ruta `#/recuerdos` (`js/recuerdos.js`), con acceso desde *Nuestra cocina*. Vista derivada de los `registros`: línea de tiempo por mes, filtros (todo / destacados / con foto / favoritos), "un día como hoy", resumen del año. Fotos con carga diferida.
- Único dato nuevo: `destacado` (opcional) dentro del registro; se guarda con `guardar()`, así que se sincroniza. Registros antiguos funcionan sin él.
- Probado: meses y años mezclados, foto, filtros, destacar/quitar (también dentro del filtro), contador en vivo, estado vacío, sin errores de consola. `sw.js` qc-v21.
- No verificado: sincronización real del ♥ entre dos teléfonos.

### Corrección 15-12-2026
- El plato decorativo de la portada (`.hero`) usaba radios en % y se veía enorme en pantallas anchas (notebook). Ahora usa px, con las medidas que ya tenía en celular. Solo CSS; `sw.js` qc-v22.

## Acciones pendientes del usuario (13-12-2026)
1. Ejecutar `supabase/fase2-seguridad.sql` en el SQL Editor de Supabase (verificado hoy: `es_miembro` aún responde sin sesión).
2. Desactivar "Allow new users to sign up" en Authentication → Sign In / Providers (verificado hoy: sigue abierto).
3. Ejecutar `PRUEBAS-MOVIL.md` en el iPhone y en el Android; informar versión de iOS.
4. Revisar las 39 recetas nuevas (cantidades, tiempos, instrucciones) y la tabla `pruebas/acciones-revision.md`.

## Pendientes conocidos
- Regla texto→acción en `accionDe()` (el primer verbo gana; los de acabado como "espolvorea" solo si no hay otra acción). Del conjunto de 81 pasos de las recetas base, 7 usan la animación genérica.
- Cocinar juntos: sin decoraciones de logros en esa escena (encuadre cerrado); la escena de Nuestra Cocina sí las muestra.
- Supabase gratis pausa el proyecto tras 1 semana sin uso.
- Planes en el almacén `plan` {recetaId, nombre, fecha, comida, comentario}.
- Sin información nutricional: no hay fuente confiable cargada.
- Seguridad (hallazgos del 13-12-2026, pendientes de Fase 2): `es_miembro(uuid)` ejecutable sin sesión; registro de cuentas abierto; código de hogar de 6 caracteres sin límite de intentos; sincronización con posible pérdida si una hora de servidor llega tarde; sin respaldo exportable.
