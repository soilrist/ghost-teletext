# Design — offline-cache

## Overview
The offline-cache feature has three parts that work together:

1. **Build** (`scripts/build.mjs`): inlines CSS, JS, and page 100 into `dist/index.html`;
   assembles `dist/bundle.<lang>.txt` from all per-language page files; enforces byte budgets.
2. **Service worker** (`src/sw.js`): caches the shell and bundles on install; serves bundle
   requests from cache (stale-while-revalidate); cleans old caches on activate.
3. **Viewer** (`src/viewer.js`): registers the service worker; fetches the bundle once after
   the first screen; parses pages from the in-memory bundle; writes `SAVED` to the status row
   when the page came from cache.

```
src/index.html  pages/<lang>/  data/raw/
       |               |            |
       v               v            v
  build.mjs  ---------> dist/index.html   (inline CSS + JS + page 100, ≤ 8 192 bytes gzip)
                     -> dist/bundle.en.txt (≤ 102400 bytes)
                     -> dist/bundle.ko.txt (≤ 102400 bytes)
                     -> dist/p/<lang>/NNN.txt (individual page files, unchanged)
                     -> dist/sw.js

Browser first load:
  GET /                         -> dist/index.html   (1 request, renders page 100)
  SW install: GET /bundle.en.txt -> cached in gt-v1
  SW install: GET /index.html    -> cached in gt-v1

Subsequent navigations:
  viewer.js parses bundle (in memory) -> 0 requests
```

## Bundle format

A bundle is a plain UTF-8 text file. Each page entry is the full contents of the page's
`.txt` file (including its GT1 meta line). Entries are separated by `\x1e` (ASCII Record
Separator, U+001E). No trailing separator after the last entry.

```
GT1 100 1/1 static - -\n...\x1eGT1 101 1/1 static - -\n...\x1e...
```

The build assembles entries in ascending page-number order, with subpages in ascending
subpage order. This ordering is deterministic given the same `pages/` directory contents.

The viewer loads the bundle once and builds a `Map<string, string>` keyed by
`"<lang>/<number>[.<sub>]"` (for example `"en/110"`, `"en/110.2"`). Page lookups are O(1).

## Service worker (`src/sw.js`)

### Cache name and versioning
```js
const CACHE_NAME = 'gt-v1';
const SHELL_URLS = ['/index.html', '/sw.js'];
const bundleUrl = (lang) => `/bundle.${lang}.txt`;
```

The cache name is bumped (`gt-v2`, etc.) only when the bundle format changes in a
backward-incompatible way. Format changes within the same record-separator convention are
handled by the stale-while-revalidate update mechanism, not by a cache-name bump.

### Install event
```js
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([...SHELL_URLS, bundleUrl('en'), bundleUrl('ko')])
    )
  );
  self.skipWaiting();
});
```

`skipWaiting()` ensures the new service worker activates immediately without waiting for
existing tabs to close.

### Activate event
```js
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});
```

`clients.claim()` takes control of all open pages immediately, so the same tab that
registered the worker is controlled by it without a reload.

### Fetch event (stale-while-revalidate for bundles)
```js
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isBundle = url.pathname.startsWith('/bundle.');
  if (isBundle) {
    event.respondWith(staleWhileRevalidate(event.request));
  }
  // All other requests fall through to the network (index.html is pre-cached
  // by install and served by the browser's normal HTTP fetch mechanism when
  // navigating to the root; no special handling needed here).
});

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkFetch = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => { /* silently ignore network errors during revalidation */ });
  return cached ?? await networkFetch;
}
```

If the cache has an entry the cached response is returned immediately; the network fetch
runs in the background and updates the cache for the next session. If there is no cached
entry the function awaits the network fetch.

## Viewer integration (`src/viewer.js`)

### Service worker registration
Called from the DOM bootstrap (after `DOMContentLoaded`):

```js
async function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch (_) {
    // registration failure is non-fatal; viewer works without SW
  }
}
```

### Bundle loading
After rendering page 100 from inlined content, the viewer fetches the bundle:

```js
let bundleCache = null;   // Map<string, {text: string, fromCache: boolean}>
let bundleFromCache = false;

async function loadBundle(lang) {
  const url = `/bundle.${lang}.txt`;
  let fromCache = false;
  let response;
  if ('caches' in window) {
    const cache = await caches.open('gt-v1');
    const cached = await cache.match(url);
    if (cached) { response = cached; fromCache = true; }
  }
  if (!response) response = await fetch(url);
  const text = await response.text();
  bundleFromCache = fromCache;
  bundleCache = parseBundle(text, lang);
}
```

### Bundle parser (pure function)
```js
function parseBundle(text, lang) {
  const map = new Map();
  for (const entry of text.split('\x1e')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const meta = parseMeta(trimmed.split('\n')[0]);  // existing parseMeta()
    if (!meta) continue;
    const key = `${lang}/${meta.number}` + (meta.sub > 1 ? `.${meta.sub}` : '');
    map.set(key, trimmed);
  }
  return map;
}
```

`parseBundle` is a pure function (no DOM, no globals) so it can be unit-tested under Node.

### Page lookup
```js
function pageFromBundle(lang, number, sub) {
  if (!bundleCache) return null;
  const key = `${lang}/${number}` + (sub > 1 ? `.${sub}` : '');
  return bundleCache.get(key) ?? null;
}
```

The existing `fetchPage` function is extended: if `pageFromBundle` returns a non-null value,
use it and set a local `fromCache = true` flag for the status-row update; otherwise fall back
to fetching the individual file from `dist/p/<lang>/`.

### Cache-status indicator
```js
function updateStatusRow(pageEl, fromCache) {
  const statusEl = pageEl.querySelector('.status-row');
  if (!statusEl) return;
  const existing = statusEl.textContent;
  if (fromCache) {
    statusEl.textContent = existing.replace(/SAVED ?/, '') + ' SAVED';
  } else {
    statusEl.textContent = existing.replace(/SAVED ?/, '').trim();
  }
}
```

`SAVED` is plain text appended to the status row content; it is never the only content in the
row (source and retrieval time are still present), satisfying the "not colour alone" rule.
The indicator is updated on every page render; it does not persist across renders.

## Build changes (`scripts/build.mjs`)

### Page 100 inlining
The build reads `pages/en/100.txt` (and `pages/ko/100.txt`), strips the meta line, and writes
the body as a JSON string into the shell template:

```html
<script>window.__P100__ = "…escaped page 100 body…";</script>
```

The viewer bootstraps by reading `window.__P100__` and rendering it before any fetch.

### Bundle assembly
```js
async function buildBundle(lang, pageFiles) {
  const entries = [];
  for (const file of pageFiles.sort(byPageOrder)) {
    const text = await fs.readFile(file, 'utf8');
    checkBudgets(file, text);  // existing per-page checks
    entries.push(text.trimEnd());
  }
  const bundle = entries.join('\x1e');
  checkBundleBudget(bundle);  // new: fail if > 102400 bytes
  await fs.writeFile(`dist/bundle.${lang}.txt`, bundle, 'utf8');
}

function checkBundleBudget(bundle) {
  const bytes = Buffer.byteLength(bundle, 'utf8');
  if (bytes > 102_400) {
    console.error(`bundle too large: ${bytes} bytes (limit 102400)`);
    process.exit(1);
  }
}
```

`byPageOrder` sorts by page number then subpage number, ensuring deterministic output.

## Data flow summary

```
First visit (online):
  browser   -> GET /             -> index.html (1 req)
  viewer.js -> renders page 100 from __P100__
  SW install -> GET /bundle.en.txt, GET /index.html -> cached
  viewer.js -> loadBundle('en')  -> reads from cache (fromCache=true) or network

Second visit (offline):
  browser   -> GET /             -> index.html (from SW cache)
  viewer.js -> renders page 100 from __P100__
  viewer.js -> loadBundle('en')  -> reads from SW cache
  page nav  -> pageFromBundle()  -> 0 network requests
  status row -> "… SAVED"
```

## Property-based tests
- **P10 parseBundle round-trip:** for any array of valid GT1 page strings, joining with `\x1e`
  and parsing with `parseBundle` produces a map whose size equals the input array length and
  whose values match the original strings.
- **P11 parseBundle key format:** every key in the map returned by `parseBundle` matches
  `/^(en|ko)\/\d{3}(\.\d+)?$/`.
- **P12 bundle budget:** `checkBundleBudget` throws/exits for any string whose UTF-8 byte
  length exceeds 102400, and passes for any string at or below that limit.

## Testing strategy
- Unit (`tests/unit/offline.test.mjs`, `node --test`):
  - `parseBundle` with one entry, multiple entries, and empty string.
  - `parseBundle` with entries separated by `\x1e` with and without trailing whitespace.
  - `pageFromBundle` returns null for missing page; returns correct text for present page.
  - `checkBundleBudget` fails at 102 401 bytes and passes at 102400 bytes.
  - Properties P10-P12 using `fast-check`.
- E2E (`tests/e2e/offline.spec.mjs`, Playwright, Chromium):
  - Load the app; confirm first screen loads in exactly 1 request (count via `page.on('request')`
    before any page navigation).
  - After load, go offline (`context.setOffline(true)`); navigate to pages 110 and 150;
    assert both render without network errors and status rows contain `SAVED`.
  - Come back online; navigate to a page; assert no `SAVED` indicator if the page was freshly
    fetched (cache-miss scenario tested with a custom fixture server that never pre-warms cache).
  - Confirm zero cross-origin requests throughout the test session.

## Out of scope for this spec
Accessibility settings, data-driven page generation, measurement command internals, push
notifications, server-side rendering.
