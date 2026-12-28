/* Service worker: permite instalar la app y abrirla con mal wifi */
const CACHE = 'interaj-18';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const BASE = ['./', 'index.html', 'admin.html', 'estilo.css', 'motor.js', 'nube.js', 'app.js', 'bases.js', 'admin.js', 'pdf.js', 'ensayo.html', 'pruebas.html', 'manifest.json', 'cartel.jpg',
  'fuentes/titulos.woff2', 'fuentes/texto.woff2', 'iconos/icono.svg', 'iconos/caballo.svg', 'iconos/icon-192.png',
  ...['siurot', 'carmen', 'salesiano', 'condado', 'club', 'deportes'].map(n => `logos/${n}.png`),
  ...['app', 'auth', 'firestore'].map(n => `${SDK}firebase-${n}-compat.js`)];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => Promise.allSettled(BASE.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('interaj-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), propio = u.origin === location.origin, sdk = e.request.url.startsWith(SDK);
  if (e.request.method !== 'GET' || (!propio && !sdk)) return;       // los datos de Firebase no se guardan aquí
  const guardar = r => { if (r.ok || r.type === 'opaque') { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); } return r; };
  const enCache = () => caches.match(e.request, { ignoreSearch: true });
  // La app: primero la red, para recibir los cambios. El SDK no cambia: primero la copia.
  e.respondWith(sdk ? enCache().then(r => r || fetch(e.request).then(guardar))
    : fetch(e.request, { cache: 'no-cache' }).then(guardar).catch(() => enCache().then(r => r || Response.error())));
});
