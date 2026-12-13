// Red primero (siempre la versión más nueva con conexión, revalidada) y caché como respaldo sin conexión.
const VERSION = 'qc-v21';
const BASE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/iconos.js', 'js/inicio.js', 'js/util.js', 'js/descubrir.js', 'js/receta.js', 'js/recetas-base.js', 'js/receta-fabrica.js', 'js/recetas-chilenas.js', 'js/recetas-latam.js', 'js/recetas-mundo.js', 'js/portadas.js', 'js/datos.js', 'js/tarjeta.js', 'js/recetario.js', 'js/editor.js', 'js/registro.js', 'js/calendario.js', 'js/planificar.js', 'js/compras.js', 'js/nube.js', 'js/hogar.js', 'js/recomendar.js', 'js/buscar.js', 'js/recuerdos.js', 'js/avatar.js', 'js/poses.js', 'js/cocinar.js', 'js/instalar.js', 'js/respaldo.js', 'js/repisa.js', 'js/animaciones.js', 'js/cantidades.js', 'js/temporizador.js', 'js/cocina.js',
  'manifest.json', 'iconos/icono.svg', 'iconos/icono-192.png', 'iconos/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })   // revalida con el servidor (304 si no cambió): nunca mezcla archivos de versiones distintas
      .then(r => { if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
