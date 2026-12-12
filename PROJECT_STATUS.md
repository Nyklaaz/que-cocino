# Estado del proyecto: ¿Qué Cocino?

Actualizado: 12-12-2026.

## Decisiones técnicas
- PWA en HTML, CSS y JS planos (módulos ES), sin dependencias ni compilación.
- Datos en IndexedDB (`js/db.js`, versión 2), almacenes: ajustes, recetas (propias), registros, plan, despensa, compras, marcas (favorita, por probar, etiquetas por receta) y fotos (JPEG ≤1280 px). Se pide almacenamiento persistente.
- Service worker con red primero y caché sin conexión (`sw.js`). Al cambiar archivos base, subir `VERSION`.
- Publicada en GitHub Pages: https://nyklaaz.github.io/que-cocino/ (rama main, raíz; repositorio público `Nyklaaz/que-cocino`). Sin datos personales en el repositorio.
- Sincronización de pareja (etapa 7): propuesta Supabase plan gratis; requiere que el usuario cree la cuenta. No se simula antes.
- Nuestra Cocina (etapa 9): SVG 2.5D + animaciones CSS (maqueta aprobada en `maqueta/cocina.html`); Rive como mejora opcional.
- Fotos de recetas base: ilustraciones SVG propias (decisión del usuario 12-12-2026); la foto de la pareja las reemplazará.
- Fuentes: por ahora las del sistema (Georgia / Segoe UI). Pendiente autoalojar Cormorant Garamond e Inter.
- Prueba local: servidor `que-cocino` en `C:\Users\josen\GitHub\.claude\launch.json` (puerto 5173).

## Etapas
| Etapa | Estado |
|---|---|
| 1. Arquitectura y diseño | Hecha (maquetas aprobadas) |
| 2. Inicio y navegación | Hecha: bienvenida con nombres, inicio con datos reales y estados vacíos, navegación, PWA instalable |
| 3. Explorador y ficha de recetas | Hecha: 21 recetas base (`js/recetas-base.js`), portadas SVG por tipo de plato (`js/portadas.js`), búsqueda, categorías, 7 filtros, "ingredientes que tenemos", ficha con porciones, checks, temporizador y favoritas |
| 4. Recetario y memoria gastronómica | Hecha: pestañas (favoritas, por probar, nuestras, cocinadas, para repetir), etiquetas, crear/editar/duplicar/eliminar recetas, fotos comprimidas en IndexedDB, registro "La cocinamos" con estrellas, opinión, quién cocinó y foto; historial en la ficha e inicio |
| 5. Calendario y planificación | Hecha: vista mensual (con foto del día) y semanal por comidas, panel del día, planificar/editar/mover/quitar, "La cocinamos" desde un plan (lo reemplaza por el registro), estadísticas del mes |
| 6. Despensa y compras | Hecha: despensa con vencimientos, lista por categorías (automáticas), marcar/editar/eliminar, generar desde lo planificado (7 días, descontando la despensa de forma acumulada, rehace lo generado antes), "A compras" desde la ficha, pasar comprados a la despensa, "Con lo que tenemos" usa la despensa |
| 7–9 | Pendientes |

## Pendientes conocidos
- Planes en el almacén `plan` {recetaId, nombre, fecha, comida, comentario}.
- Recomendaciones del inicio: etapa 8 (por ahora estado vacío honesto).
- Sin información nutricional: no hay fuente confiable cargada.
- Ajuste de animaciones (automático / siempre / nunca) por hacer.
- No probado en un Android real.
