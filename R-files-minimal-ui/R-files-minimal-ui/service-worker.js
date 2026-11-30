/* Service Worker - The Rockstar Files (minimal-ui) */
const VERSION = "rockstar-files-minimal-ui-v2";

// Archivos propios de la app (App Shell)
const LOCAL = [
  "./",
  "./css/estilos.css",
  "./js/app.js",
  "./manifest.json",
  "./img/favicon.svg",
  "./img/hero.jpg",
  "./img/gta3.jpg",
  "./img/sanandreas.jpg",
  "./img/gta5.jpg",
  "./img/gta6.jpg",
  "./img/rdr.jpg",
  "./img/rdr2.jpg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

// Hojas de estilo externas (tipografías e iconos); se guardan junto con sus archivos de fuente
const EXTERNAL_CSS = [
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Lora:ital,wght@0,400;0,500;1,400&family=Playfair+Display:wght@600;700;800&display=swap",
  "https://fonts.googleapis.com/css2?family=Anton&family=Barlow:ital,wght@0,400;0,500;0,600;1,400&family=Barlow+Condensed:wght@500;600;700&display=swap",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
];

// Chrome no permite usar una respuesta redirigida para abrir una página (Vercel redirige /index.html a /),
// así que se vuelve a crear la respuesta sin la marca de redirección.
async function limpia(resp) {
  if (!resp.redirected) return resp;
  const body = await resp.blob();
  return new Response(body, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
}

async function cacheLocal(cache, url) {
  const resp = await fetch(url, { cache: "reload" });
  if (!resp.ok) throw new Error("No se pudo guardar " + url);
  await cache.put(url, await limpia(resp));
}

async function cacheExternalCss(cache, url) {
  const resp = await fetch(url, { mode: "cors" });
  if (!resp.ok) return;
  await cache.put(url, resp.clone());
  const text = await resp.text();
  const fuentes = new Set();
  for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    if (m[1].startsWith("data:")) continue;
    fuentes.add(new URL(m[1], url).href);
  }
  await Promise.all([...fuentes].map(async (f) => {
    try {
      const r = await fetch(f, { mode: "cors" });
      if (r.ok) await cache.put(f, r);
    } catch (e) { /* si falla una fuente, la app sigue funcionando */ }
  }));
}

// INSTALL: guarda el App Shell en Cache Storage
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(LOCAL.map((u) => cacheLocal(cache, u)));
    // Recursos externos: intento "best effort" para no romper la instalación sin internet
    await Promise.all(EXTERNAL_CSS.map((u) => cacheExternalCss(cache, u).catch(() => {})));
    await self.skipWaiting();
  })());
});

// ACTIVATE: elimina cachés de versiones anteriores
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// FETCH: primero caché, luego red (y se guarda lo nuevo); si no hay nada, vuelve al inicio
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const enCache = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (enCache) return enCache;

    try {
      const resp = await fetch(req);
      if (resp && resp.ok && !resp.redirected) {
        cache.put(req, resp.clone());
      } else if (resp && resp.type === "opaque") {
        cache.put(req, resp.clone());
      }
      return resp;
    } catch (err) {
      if (req.mode === "navigate") {
        const inicio = await cache.match("./");
        if (inicio) return inicio;
      }
      return new Response("Sin conexión", { status: 503, statusText: "Offline" });
    }
  })());
});
