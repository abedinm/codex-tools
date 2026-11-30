/**
 * Codex Tools: registers the shared offline cache (../service-worker.js)
 * for the app page that loads this file.
 *
 * It is a separate file because every app's Content-Security-Policy is
 * `script-src 'self'`, which blocks inline <script> blocks, so the inline
 * registration the apps used to have never ran.
 *
 * Usage (at the end of <body>, next to the app's own script):
 *   <script src="../sw-register.js"></script>
 */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("../service-worker.js", { scope: "./" })
    .then(() => navigator.serviceWorker.ready)
    .then((registration) => {
      // This page and its files loaded before the worker was in control, so
      // hand their URLs over to be cached: the app then works offline after
      // the first visit instead of the second.
      const urls = [
        location.origin + location.pathname,
        ...performance.getEntriesByType("resource").map((entry) => entry.name)
      ];
      registration.active?.postMessage({ type: "precache", urls: [...new Set(urls)] });
    })
    .catch(() => {});
}
