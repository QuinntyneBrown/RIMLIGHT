// Keep the installed game playable without a connection. The build prepends PRECACHE. See issue 134.

const { version, files, music } = self.PRECACHE;
const scope = self.registration.scope;
// Every deployment on an origin shares its caches. The scope tells them apart.
const prefix = `rimlight:${scope}:`;
const appCache = `${prefix}app:${version}`;
const musicCache = `${prefix}music`;
const page = scope;
const urlOf = file => new URL(file, scope).href;
const appUrls = new Set(files.map(urlOf));
const musicUrls = new Set(music.map(urlOf));
// Hosts add Vary: Origin to files that pages request in different ways. The content is the same.
const matching = { ignoreVary: true };

async function store(cache, url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`${response.status} for ${url}`);
  }
  // A browser refuses to open a page from a response that was redirected.
  await cache.put(url, response.redirected ? new self.Response(await response.blob(), { headers: response.headers }) : response);
}
async function fromCache(name, url) {
  return (await self.caches.open(name)).match(url, matching);
}
// Tracks have a hash in their names, so a stored one never goes stale.
async function musicTrack(request) {
  const stored = await fromCache(musicCache, request.url);
  if (stored) {
    return stored;
  }
  const response = await fetch(request);
  if (response.status === 200) {
    const copy = response.clone();
    // A full disk must not stop the song.
    self.caches.open(musicCache).then(cache => cache.put(request.url, copy)).catch(() => {});
  }
  return response;
}
// Fail the whole installation when one file is missing. The old version then stays in charge.
self.addEventListener("install", event => {
  event.waitUntil(self.caches.open(appCache).then(cache => Promise.all([page, ...appUrls].map(url => store(cache, url)))));
});
// A new version takes over only when the last window of the old one is gone, so files never mix.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await self.caches.keys()) {
      if (name.startsWith(`${prefix}app:`) && name !== appCache) {
        await self.caches.delete(name);
      }
    }
    const tracks = await self.caches.open(musicCache);
    for (const request of await tracks.keys()) {
      if (!musicUrls.has(request.url)) {
        await tracks.delete(request);
      }
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) {
    return;
  }
  const url = new URL(request.url);
  const bare = url.origin + url.pathname;
  if (request.mode === "navigate") {
    if (bare === page || bare === urlOf("index.html")) {
      event.respondWith(fromCache(appCache, page).then(stored => stored ?? fetch(request)));
    }
  } else if (musicUrls.has(bare)) {
    event.respondWith(musicTrack(request));
  } else if (appUrls.has(bare)) {
    event.respondWith(fromCache(appCache, bare).then(stored => stored ?? fetch(request)));
  }
});
