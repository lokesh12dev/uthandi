// Forge service worker. It keeps the app shell available and lets the game
// install on Android and iOS without touching the streamed world assets: those
// stay network-only so a phone is never asked to store hundreds of megabytes.
const VERSION = 'forge-shell-v1'
const SHELL = [
  './',
  './index.html',
  './download.html',
  './manifest.webmanifest',
  './gym.css',
  './style.css',
  './touch.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/screenshot-flight.jpg',
  './icons/screenshot-wheel.jpg',
  './assets/stream/cover.webp',
  './assets/power-art.webp',
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION)
    await Promise.all(SHELL.map(url => cache.add(url).catch(() => {})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key)
    await self.clients.claim()
  })())
})

const SHELL_PATHS = new Set(SHELL.map(entry => new URL(entry, location.href).pathname))
const VENDOR_PATH = new URL('./vendor/', location.href).pathname

const timeout = (promise, ms) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('slow network')), ms)),
])

self.addEventListener('fetch', event => {
  const {request} = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== location.origin) return
  // Cache entries are keyed without the ?v= cache-buster so a version bump
  // still finds the precached shell file.
  const keyUrl = new URL(request.url)
  keyUrl.search = ''
  const key = keyUrl.href

  // Pages: fresh when the network answers, cached shell when it does not.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await timeout(fetch(request), 4500)
        if (fresh.ok) {
          const cache = await caches.open(VERSION)
          cache.put(request, fresh.clone())
        }
        return fresh
      } catch {
        const cache = await caches.open(VERSION)
        return (await cache.match(request)) || (await cache.match('./index.html')) ||
          new Response('<!doctype html><meta name=viewport content="width=device-width"><body style="margin:0;background:#08141d;color:#dff;font:16px system-ui;padding:12vh 8vw">Forge needs a connection the first time it opens.<br><br><a style="color:#aaf9da" href="./">Try again</a>', {status: 503, headers: {'Content-Type': 'text/html'}})
      }
    })())
    return
  }

  // Engine files and shell artwork: instant from cache, refreshed in the background.
  const path = url.pathname
  if (path.startsWith(VENDOR_PATH) || SHELL_PATHS.has(path)) {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION)
      const hit = await cache.match(key)
      const network = fetch(request).then(response => {
        if (response.ok) cache.put(key, response.clone())
        return response
      }).catch(() => hit)
      return hit || network
    })())
  }
})

self.addEventListener('message', event => {
  if (event.data === 'clear-cache') event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => caches.delete(key)))))
})
