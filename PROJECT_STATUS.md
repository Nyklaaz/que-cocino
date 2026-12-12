# Estado del proyecto: ¿Qué Cocino?

Actualizado: 12-12-2026.

## Decisiones técnicas
- PWA en HTML, CSS y JS planos (módulos ES), sin dependencias ni compilación.
- Datos en IndexedDB (`js/db.js`), almacenes: ajustes, recetas, registros, plan, despensa, compras. Se pide almacenamiento persistente.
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
| 4–9 | Pendientes |

## Pendientes conocidos
- Favoritas se guardan en `ajustes/favoritas`; se mostrarán en el Recetario (etapa 4).
- Acciones Calendario, Compras y "La cocinamos" avisan su etapa (5, 6 y 4).
- Sin información nutricional: no hay fuente confiable cargada.
- "Lo último que cocinamos" muestra solo el estado vacío: las tarjetas con datos llegan con los registros (etapa 4).
- Ajuste de animaciones (automático / siempre / nunca) por hacer.
- No probado en un Android real.
