# Structure — Ghost Teletext

```
/.kiro/
  steering/            product.md, tech.md, structure.md (this file)
  specs/<feature>/     requirements.md (EARS), design.md, tasks.md
  hooks/               agent hooks
/src/
  index.html           shell template; the build inlines CSS, JS and page 100
  viewer.js            parser, grid renderer, navigation, settings
  viewer.css
  sw.js                service worker (offline cache)
/pages/
  en/NNN[.S].txt       hand-written pages (GT1 format), English
  ko/NNN[.S].txt       hand-written pages, Korean
/data/
  raw/<source-id>/     downloaded public data, committed as-is
  SOURCES.json         url, retrieved_at, sha256, licence per source
  claims/              items awaiting verification (drive the ON HOLD pages)
/scripts/
  build.mjs            the only build entry point
  fetch-*.mjs          one script per data source
  measure.mjs          size and throttled-load measurements
/tests/
  unit/*.test.mjs      node:test, includes property-based tests
  e2e/*.spec.mjs       Playwright
  fixtures/            test-only pages and data
/dist/                 build output (git-ignored), deployed to GitHub Pages
/captures/             screenshots taken by tests for visual review
/docs/                 project documents in Korean (owned by the humans/loop, not by Kiro)
README.md, LICENSE     English, MIT
```

## Conventions
- File names: lowercase, hyphen-separated; page files are `NNN.txt` or `NNN.S.txt` (S = subpage).
- One feature = one spec folder. Specs: `page-viewer`, `accessibility-settings`,
  `offline-cache`, `data-snapshot`, `measurement`.
- Generated pages are written only to `dist/p/<lang>/`; never write generated files into `pages/`.
- Pure logic (parser, width, routing state machine) lives in functions with no DOM access so it
  can be unit-tested under Node.
- Source IDs are short kebab-case strings (for example `kr-shelter`, `usgs-quake`) used in page
  meta lines, `SOURCES.json` and page 199.
