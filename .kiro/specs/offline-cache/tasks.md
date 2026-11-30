# Tasks — offline-cache

Do one task per request. Tick the checkbox when its checks pass. Every task ends with
`npm run build && npm test` (plus `npm run e2e` when UI changed) passing.

- [ ] 1. Add bundle assembly to the build and enforce the 102400-byte budget
  - In `scripts/build.mjs`, add `buildBundle(lang, pageFiles)`: sort page files by page number
    then subpage, join their trimmed text with `\x1e`, write to `dist/bundle.<lang>.txt`.
  - Add `checkBundleBudget(bundle)`: measure UTF-8 byte length; if > 102400, print the file
    name and measured size, then `process.exit(1)`.
  - Call `buildBundle` for both `'en'` and `'ko'` after all per-page budget checks pass.
  - Ensure output is deterministic: same `pages/` inputs produce byte-identical bundles.
  - Update the final `BUILD OK` summary line to include bundle sizes.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 8.1, 8.3, 8.4_

- [ ] 2. Add pure-function bundle parser and unit tests
  - Export `parseBundle(text, lang)` from `src/viewer.js` as a pure function (no DOM, no
    globals): split on `\x1e`, call existing `parseMeta` on each entry's first line, build and
    return a `Map<string, string>` keyed by `"<lang>/<number>[.<sub>]"`.
  - Export `pageFromBundle(bundleMap, lang, number, sub)`: looks up the key; returns the page
    text string or `null`.
  - Create `tests/unit/offline.test.mjs`: test `parseBundle` with one entry, multiple entries,
    empty string, and entries with trailing whitespace; test `pageFromBundle` for a present and
    a missing key; test `checkBundleBudget` at the boundary (102400 passes, 102 401 fails);
    add properties P10-P12 from design.md using `fast-check`.
  - _Requirements: 2.3, 4.5, 8.2, 8.3_

- [ ] 3. Write `src/sw.js` — install, activate, and stale-while-revalidate fetch handler
  - Create `src/sw.js` with `CACHE_NAME = 'gt-v1'`.
  - `install` event: open the cache, `addAll` the shell URLs (`/index.html`, `/sw.js`) plus
    `/bundle.en.txt` and `/bundle.ko.txt`; call `self.skipWaiting()`.
  - `activate` event: delete all caches whose key is not `CACHE_NAME`; call
    `self.clients.claim()`.
  - `fetch` event: for requests whose pathname starts with `/bundle.`, call
    `staleWhileRevalidate(request)`; all other requests fall through to the network.
  - `staleWhileRevalidate`: return cached response immediately if present, then fetch from
    network in the background; on success store the new response in cache; on network error
    swallow silently.
  - The build must copy `src/sw.js` to `dist/sw.js` unchanged.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.4, 5.1, 5.2, 5.3, 5.4, 7.1, 7.2_

- [ ] 4. Inline page 100 and register service worker in `dist/index.html`
  - In `scripts/build.mjs`, read `pages/en/100.txt`; strip the meta line; JSON-encode the body
    text and emit it as `window.__P100__ = <json>;` in the inlined script block.
  - Add `registerSW()` to the inlined bootstrap: call
    `navigator.serviceWorker.register('/sw.js', { scope: '/' })` inside a try/catch;
    registration failure is non-fatal.
  - Confirm the shell gzip budget (≤ 8 192 bytes) still passes after adding the inlined page
    100 content and SW registration code.
  - E2E: count requests fired before any user interaction; assert the count is exactly 1 (the
    document itself).
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.3_

- [ ] 5. Load bundle from cache in the viewer after first render
  - In `src/viewer.js` DOM layer, after rendering page 100 from `window.__P100__`, call
    `loadBundle(settings.language)` asynchronously.
  - `loadBundle(lang)`: check `caches` API first; if a cached response exists set
    `bundleFromCache = true`; otherwise fetch from network.
  - Parse the response with `parseBundle`; store result in a module-level `bundleCache` map.
  - Extend `fetchPage` (or the equivalent page-fetching function): call `pageFromBundle`
    before fetching from `dist/p/<lang>/`; if found, use the bundle text and record
    `fromCache = bundleFromCache`.
  - Pass `fromCache` to `updateStatusRow` after each page render.
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 6.4_

- [ ] 6. Cache-status indicator in the status row
  - Export `updateStatusRow(statusText, fromCache)` from `src/viewer.js` as a pure function:
    takes the existing status row text string and a boolean; appends ` SAVED` when `fromCache`
    is true; removes any existing ` SAVED` suffix when false; returns the updated string.
  - In the DOM layer, call `updateStatusRow` with the result of the page render and the current
    `fromCache` flag; write the result to the status row element.
  - The word `SAVED` is always plain text; it is never the sole content of the row.
  - Unit tests: `updateStatusRow('P100 SOURCE - 12:00', true)` ends with `SAVED`;
    `updateStatusRow('P100 SOURCE - 12:00 SAVED', false)` does not contain `SAVED`;
    calling with `true` twice does not duplicate `SAVED`.
  - E2E: navigate to page 110 after bundle is cached; assert the status row contains `SAVED`.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 7. Language-switch bundle loading
  - When the language is toggled (page 903 confirm), call `loadBundle(newLang)` before calling
    `route(currentPage)` so the new language bundle is in memory when the page reloads.
  - If the alternate language bundle is already in `bundleCache` (same language loaded earlier
    in the session), skip the network/cache fetch and reuse the existing map.
  - E2E: load the app in English; switch to Korean; navigate to a page that exists in both
    languages; assert the Korean text is displayed and the status row contains `SAVED` (bundle
    was fetched during SW install).
  - _Requirements: 4.3, 4.2_

- [ ] 8. Offline E2E test: full session without network
  - In `tests/e2e/offline.spec.mjs`: load the app once (online) so the SW installs and the
    bundle is cached; set `context.setOffline(true)`; navigate to pages 110 and 150; assert
    both pages render, the grid is non-empty, and the status rows contain `SAVED`; assert zero
    network-error events during offline navigation.
  - Add a cross-origin request assertion: `page.on('request', ...)` checks that no request
    URL has a different origin than `http://localhost:4173`; assert the list is empty after
    the full session.
  - _Requirements: 4.1, 4.2, 1.3, 6.1_

- [ ] 9. Measurements integration
  - In `scripts/measure.mjs`, add bundle size measurements: read `dist/bundle.en.txt` and
    `dist/bundle.ko.txt`, record their byte lengths as `bundle_en_bytes` and `bundle_ko_bytes`
    in the JSON output written to `docs/measurements.json`.
  - Also record `shell_gz_bytes` (gzip size of `dist/index.html`) if not already present.
  - Verify that `npm run measure` completes without error and that the JSON contains all three
    new keys with numeric values ≤ their respective limits.
  - _Requirements: 8.2_
