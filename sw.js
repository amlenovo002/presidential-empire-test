// Service worker: menyimpan seluruh aset aplikasi (kode, MapLibre, data peta)
// agar game bisa dibuka tanpa internet setelah kunjungan pertama (ADR-0010).
// Daftar aset dan versi diisi otomatis oleh scripts/build-client.mjs.
const VERSION = 'b925b2255787';
const ASSETS = ["./","./ATTRIBUTION.md","./LICENSE-maplibre-gl.txt","./data/countries-50m.geojson","./data/countries-50m.manifest.json","./index.html","./main.js","./maplibre-gl-worker.mjs","./maplibre-gl.css","./sim.worker.js"];
const CACHE = `pe-assets-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pe-assets-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit ?? fetch(req)),
  );
});
