const CACHE_NAME = "100ni-shell-v30";
const APP_FILES = ["./", "./index.html", "./styles.css", "./upgrade-2.css", "./upgrade-3.css", "./upgrade-3.js", "./upgrade-4.css", "./upgrade-4.js", "./upgrade-5.css", "./upgrade-5.js", "./selection-tools.js", "./data/words-01.json", "./data/words-manifest.json", "./app.js", "./library-tools.js", "./config.js", "./language-engine.js", "./audio-library.js", "./manifest.webmanifest", "./offline.html", "./icon.svg", "./topics/daily-use-english-sentences-in-hindi.html", "./topics/job-interview-english.html", "./topics/common-grammar-mistakes.html", "./topics/workplace-english-in-hindi.html", "./topics/phone-customer-service-english.html", "./topics/hinglish-to-natural-english.html", "./sitemap.xml", "./robots.txt"];
// PNG icons are generated separately (scripts/generate-icons.py) and may be
// absent on some deployments. They are best-effort only: a 404 here must
// never fail service-worker install or break the offline shell.
const OPTIONAL_ICON_FILES = ["./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        await cache.addAll(APP_FILES);
        await Promise.all(OPTIONAL_ICON_FILES.map(icon =>
          cache.add(icon).catch(error => console.warn("Optional PWA icon could not be cached.", icon, error))
        ));
        // Audio is optional for installation, but is cached when the pack is available.
        try {
          const manifestResponse = await fetch("./audio/manifest.json", { cache: "no-cache" });
          if (manifestResponse.ok) {
            await cache.put("./audio/manifest.json", manifestResponse.clone());
            const manifest = await manifestResponse.json();
            const audioFiles = [...new Set(Object.values(manifest))];
            // Download in small batches so a large first-wave audio library does not
            // exceed a browser's request or cache limits during service-worker install.
            for (let index = 0; index < audioFiles.length; index += 20) {
              try {
                await cache.addAll(audioFiles.slice(index, index + 20));
              } catch (error) {
                console.warn("Some offline audio clips could not be cached in this batch.", error);
              }
            }
          }
        } catch (error) {
          console.warn("Offline audio could not be fully preloaded.", error);
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("100ni-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always try the network first while online. This prevents a long-lived
  // cache-first shell from hiding new lessons, fixes or styles after release.
  // The last successful same-origin response remains available offline.
  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: "no-cache" });
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;

      if (request.mode === "navigate") {
        return (await caches.match("./index.html"))
          || (await caches.match("./offline.html"))
          || Response.error();
      }
      return Response.error();
    }
  })());
});
