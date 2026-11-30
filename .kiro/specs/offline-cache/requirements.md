# Requirements — offline-cache

## Introduction
Ghost Teletext is designed for use when mobile networks are congested. The offline-cache
feature ensures that after a user's first visit the entire content of their chosen language is
available without any further network access. It achieves this by inlining page 100 directly in
`dist/index.html` (so the first screen costs exactly one HTTP request) and by fetching a single
language bundle (`bundle.<lang>.txt`) through a service worker that caches it in the Cache
Storage API. All subsequent page navigations are served from that cache, making zero network
requests. If the server has a newer snapshot bundle, the service worker swaps it in silently on
the next visit. Source of truth: `docs/DESIGN.md` section 4.8.

The build enforces a hard limit of 102400 bytes per bundle file so the initial fetch remains
feasible on a 2G connection. The viewer's status row reports whether the page currently
displayed came from the live network or the saved copy.

## Glossary
- **Shell**: `dist/index.html` with inline CSS, JS, and page 100 body embedded as a data
  block; costs exactly one HTTP request to display the first screen.
- **Bundle**: `dist/bundle.<lang>.txt`, one file per language, containing every page of that
  language in GT1 format, separated by a record separator; ≤ 102400 bytes UTF-8.
- **Cache Storage**: the browser Cache Storage API managed by the service worker.
- **Service worker** (`src/sw.js`): the script installed at the app's root scope that
  intercepts `fetch` events and serves bundle requests from cache.
- **Cache name**: a versioned string such as `gt-v1`; bumped when the bundle format changes
  in a backward-incompatible way.
- **Stale-while-revalidate**: the caching strategy used for the bundle — serve the cached
  copy immediately, then fetch a fresh copy in the background; activate it on the next visit.
- **Cache hit**: the service worker returns the response from Cache Storage without a network
  round-trip.
- **Cache miss**: no entry in Cache Storage; the service worker fetches from the network,
  stores the response, and returns it.
- **Saved copy**: a bundle previously stored in Cache Storage, which may be older than the
  server's current version.
- **Status row**: the bottom row of the 40×24 grid that shows page metadata, source, and
  retrieval time; also used to display cache status.
- **Record separator**: the ASCII character `\x1e` (U+001E, INFORMATION SEPARATOR TWO) that
  delimits individual page entries in a bundle file.

## Requirement 1 — First screen in one request
**User story:** As a resident on a congested network, I want the first visible screen to arrive
in a single HTTP request, so that I see emergency information as fast as possible.

1. THE SYSTEM SHALL inline all CSS, all JavaScript, and the full body of page 100 into
   `dist/index.html` so that the first screen can be rendered without any additional requests.
2. THE SYSTEM SHALL ensure `dist/index.html` requires exactly 1 HTTP request to display its
   first screen, counting the document itself.
3. THE SYSTEM SHALL make zero cross-origin requests at any point during normal operation.
4. WHEN the build runs THE SYSTEM SHALL enforce that the gzip size of `dist/index.html`
   (including all inlined content) does not exceed 8 192 bytes, failing the build with a
   non-zero exit code if this limit is breached.
5. THE SYSTEM SHALL register the service worker from within the inlined JavaScript in
   `dist/index.html` so no extra request is needed before the worker is registered.

## Requirement 2 — Bundle file format and build
**User story:** As a builder, I want a single-file bundle per language, so that the service
worker can cache the entire content in one fetch.

1. THE SYSTEM SHALL produce `dist/bundle.en.txt` and `dist/bundle.ko.txt` during the build,
   each containing every page of that language in GT1 format.
2. WHEN the build runs THE SYSTEM SHALL enforce that each bundle file is at most 102400 bytes
   UTF-8 (bundle ≤ 102400), failing the build with a non-zero exit code and printing the
   file name and its measured size if this limit is breached.
3. THE SYSTEM SHALL separate individual page entries in the bundle with the ASCII record
   separator character `\x1e` (U+001E).
4. THE SYSTEM SHALL write bundle files only to `dist/`; no bundle file is written to `pages/`
   or any other source directory.
5. THE SYSTEM SHALL include in the bundle every page file from `pages/<lang>/` that passes all
   build-time budget checks; pages that fail budget checks cause the build to fail before
   bundle assembly.
6. THE SYSTEM SHALL produce identical bundle output from the same `pages/` and `data/raw/`
   inputs on every build (deterministic output).

## Requirement 3 — Service worker installation and scope
**User story:** As a returning user, I want the service worker to be active before I navigate
away from the first page, so that every subsequent page load is instant.

1. THE SYSTEM SHALL register `sw.js` at the root path `/sw.js` with the scope `/` from the
   inlined bootstrap script in `dist/index.html`.
2. WHEN the service worker is first registered THE SYSTEM SHALL install and activate it without
   requiring a page reload before it begins intercepting fetch events.
3. THE SYSTEM SHALL call `clients.claim()` inside the service worker's `activate` event so
   that the page that registered it is immediately under the worker's control.
4. THE SYSTEM SHALL cache the bundle for the user's current language (`bundle.<lang>.txt`)
   during the service worker's `install` event so the bundle is available before the first
   page navigation.
5. THE SYSTEM SHALL delete cache entries from previous cache versions during the `activate`
   event, keeping only the current cache name.

## Requirement 4 — Cache-first page navigation
**User story:** As a user in a disaster area with no connectivity, I want page navigation to
work after the first load, so that I can browse all available pages without a network.

1. WHEN the user navigates to any page N after the bundle is cached THE SYSTEM SHALL serve the
   page content from Cache Storage, making zero network requests.
2. WHEN the bundle has been cached THE SYSTEM SHALL make 0 network requests for any page
   navigation within the same language.
3. WHEN the user switches language THE SYSTEM SHALL serve the alternate language bundle from
   Cache Storage if it was previously fetched; if not, fetch and cache it, then serve from
   cache.
4. THE SYSTEM SHALL fall back gracefully if Cache Storage is unavailable (for example in
   private browsing): serve pages normally via network with no error thrown.
5. WHEN a page number does not exist in the bundle THE SYSTEM SHALL display the same
   "page not found" state as the online viewer.

## Requirement 5 — Background update (stale-while-revalidate)
**User story:** As a user who returns to the app after a new snapshot has been published, I
want updated content on my next visit without having to clear my cache, so that I always see
the latest available information.

1. WHEN the service worker's `fetch` handler is invoked for a bundle request THE SYSTEM SHALL
   return the cached response immediately (stale) if one exists, then fetch a fresh copy from
   the network in the background.
2. WHEN a fresh network response for the bundle is received THE SYSTEM SHALL store it in Cache
   Storage under the current cache name, replacing the previous entry.
3. THE SYSTEM SHALL activate the updated bundle on the user's next page load or app restart;
   it SHALL NOT swap the in-memory bundle mid-session.
4. WHEN the network is unreachable during the background revalidation fetch THE SYSTEM SHALL
   silently swallow the error and continue serving from the existing cache; no error shall
   be shown to the user.
5. THE SYSTEM SHALL NOT use a versioned query string or ETags for cache-busting; the
   stale-while-revalidate strategy is the sole update mechanism.

## Requirement 6 — Cache-status indicator in the status row
**User story:** As a user who needs to trust the information shown, I want to know whether the
page I am reading came from a saved copy, so that I understand it may not be the latest version.

1. WHEN a page is served from the Cache Storage bundle THE SYSTEM SHALL display the word
   `SAVED` in the status row of that page.
2. WHEN a page is served live from the network (cache miss on first load) THE SYSTEM SHALL
   display no cache-status indicator; the existing source and retrieval time are sufficient.
3. THE SYSTEM SHALL convey the `SAVED` indicator as plain text, not by colour alone.
4. WHEN the bundle has not yet been fetched and the viewer is loading a page over the network
   THE SYSTEM SHALL display no `SAVED` indicator on that page.
5. THE SYSTEM SHALL update the cache-status indicator each time a new page is rendered;
   it SHALL NOT persist from a cached page to a subsequently live-fetched page or vice versa.

## Requirement 7 — Offline fallback for the shell
**User story:** As a user who returns to the app with no connectivity, I want to see page 100
rather than a browser error page, so that I can still access the information I cached.

1. THE SYSTEM SHALL add `dist/index.html` to the service worker cache during installation so
   that the app shell is available offline.
2. WHEN a navigation request for the root path fails due to network unavailability THE SYSTEM
   SHALL serve the cached `dist/index.html` from Cache Storage.
3. WHEN `dist/index.html` is served from cache THE SYSTEM SHALL still render page 100 from the
   inlined content; it SHALL NOT attempt a separate network request for page 100.
4. THE SYSTEM SHALL cache `dist/sw.js` itself is served by the browser's normal HTTP cache
   with a short `max-age`; no special handling is required in the service worker.

## Requirement 8 — Build output and measurements
**User story:** As a builder verifying the byte budgets, I want the build to report all bundle
and shell sizes, so that I can confirm the limits are met before deploying.

1. WHEN the build succeeds THE SYSTEM SHALL print the final summary line in the format
   `BUILD OK pages=<n> shell_gz=<bytes> max_page=<bytes>`, where `shell_gz` is the gzip size
   of `dist/index.html` and `max_page` is the largest single page file in bytes.
2. THE SYSTEM SHALL make `npm run measure` write the bundle sizes, shell gzip size, and largest
   page size to `docs/measurements.json` as measured values.
3. THE SYSTEM SHALL fail the build with a non-zero exit code when any of the following hard
   limits are exceeded: page file > 1 024 bytes, shell gzip > 8 192 bytes, bundle > 102400
   bytes.
4. THE SYSTEM SHALL print the name and measured size of every file that breaches a budget limit
   before exiting with a non-zero code, to aid diagnosis.
