// Service worker: menyimpan seluruh aset aplikasi (kode, MapLibre, data peta)
// agar game bisa dibuka tanpa internet setelah kunjungan pertama (ADR-0010).
// Daftar aset dan versi diisi otomatis oleh scripts/build-client.mjs.
//
// Audit F1: aset diunduh dengan cache: 'reload' agar cache HTTP browser (misalnya
// GitHub Pages: max-age=600) tidak memasukkan file versi lama ke cache versi baru,
// dan respons hanya diambil dari cache versi aktif.
// Save pemain ada di IndexedDB, bukan di cache ini: pembaruan tidak menyentuh save.
const VERSION = '6a0352ffecfc';
const ASSETS = ["./","./ATTRIBUTION.md","./LICENSE-maplibre-gl.txt","./build-info.json","./data/countries-50m.geojson","./data/countries-50m.manifest.json","./index.html","./main.js","./maplibre-gl-worker.mjs","./maplibre-gl.css","./sim.worker.js"];
const CACHE = `pe-assets-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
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
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (err) {
        // Offline dan alamat halaman sedikit berbeda (misalnya tanpa "/" di akhir): pakai index.
        if (req.mode === 'navigate') {
          const index = await cache.match('./index.html');
          if (index) return index;
        }
        throw err;
      }
    })(),
  );
});
