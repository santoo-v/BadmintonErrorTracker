// Bump the version whenever the shell changes. A waiting worker swaps the
// complete cache after old tabs close, without interrupting an active set.
const prefix = 'shuttlelog-' + self.registration.scope + '-'
const version = prefix + '1'
const files = [
  './', './index.html', './style.css', './app.js', './tracker.mjs', './icons.mjs',
  './icon.svg', './flight.svg', './manifest.webmanifest'
]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(file => new Request(file, {cache:'reload'})))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(event.request, {ignoreSearch:true})) || fetch(event.request)))
})
