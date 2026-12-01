# Tasks — data-snapshot

Do one task per request. Tick the checkbox when its checks pass. Every task ends with
`npm run build && npm test` (plus `npm run e2e` when UI changed) passing.

- [x] 1. Scaffold fetch infrastructure and `data/SOURCES.json`
  - Create `scripts/fetch.mjs` as the coordinator: imports default exports from all
    `scripts/fetch-*.mjs` files found by glob, runs them in parallel with `Promise.allSettled`,
    prints one status line per source (`<source-id> OK … | FAIL …`), and writes the merged
    result to `data/SOURCES.json` (preserving existing entries for sources that failed).
  - Create `data/SOURCES.json` with an empty object `{}` if it does not exist.
  - Create `data/claims/` directory with a `demo-fixture.json` matching the shape in
    design.md: `id`, `description`, `reason: "SOURCE MISSING"`, `is_demo: true`.
  - Add `"fetch": "node scripts/fetch.mjs"` to `package.json` scripts if not already present.
  - Verify `npm run fetch` runs without error (no sources yet; zero lines of source output is
    acceptable at this stage).
  - _Requirements: 2.1, 2.3, 2.5_

- [ ] 2. Write `scripts/fetch-usgs-quake.mjs` and `scripts/fetch-us-nws.mjs`
  - `fetch-usgs-quake.mjs`: download
    `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson`
    to `data/raw/usgs-quake/significant_month-<YYYYMMDD>.geojson`; compute SHA-256; return
    `{ url, retrieved_at, sha256, licence: 'US GOVT PUBLIC DOMAIN' }`.
  - `fetch-us-nws.mjs`: download `https://api.weather.gov/alerts/active` with
    `User-Agent: kiroween-demo` to `data/raw/us-nws/alerts-active-<YYYYMMDD>.json`; compute
    SHA-256; return `{ url, retrieved_at, sha256, licence: 'US GOVT PUBLIC DOMAIN' }`.
  - Both scripts: on HTTP error print `<source-id> FAIL <status>` and return `null`; the
    coordinator skips `null` returns when updating `SOURCES.json`.
  - Run `npm run fetch` and confirm both sources print an `OK` line; confirm
    `data/SOURCES.json` contains entries for `usgs-quake` and `us-nws` with all five fields.
  - _Requirements: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Write `scripts/fetch-kr-alert.mjs` and `scripts/fetch-kr-shelter.mjs`
  - `fetch-kr-alert.mjs`: download the CSV from the public data portal (no key — use the
    `fileDownload.do` path documented in `docs/source-check.md`); apply the missing-person
    exclusion filter (rows where `메시지 내용` contains `실종` or `실종자`, or `재해구분 명`
    is `실종`); save the filtered CSV to `data/raw/kr-alert/mois-disaster-sms-<date>.csv`;
    record `excluded_rows` count in the returned object; print it in the OK line.
  - `fetch-kr-shelter.mjs`: download via the portal internal path
    (`/download/standard.json?publicDataPk=15021098&…`) documented in `docs/source-check.md`;
    save as `data/raw/kr-shelter/civil-defense-shelter-<date>.csv`; compute SHA-256.
  - Both scripts: same error handling and SOURCES.json return shape as task 2.
  - Run `npm run fetch`; confirm all four sources print `OK`; confirm `data/SOURCES.json`
    has all four entries; confirm `data/raw/kr-alert/` and `data/raw/kr-shelter/` are
    non-empty.
  - _Requirements: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5, 5.1, 5.3, 5.4_

- [ ] 4. Add hold gate and provenance validation to the build
  - In `scripts/build.mjs`, add `validateProvenance(sourceId, filename, sourcesJson, rawDir)`
    as a pure function exported for testing: checks `url`, `retrieved_at`, and SHA-256 match;
    returns `{ ok, reason }` as described in design.md.
  - Add `generateHoldPage(pageNum, reason, lang)`: returns a GT1 page string with status
    `hold`, the text `UNVERIFIED — ON HOLD`, the reason code, and the hotline `119`. The
    page must pass the 1 024-byte and 40-column budgets.
  - Call `validateProvenance` for each source before generating any page that depends on it;
    emit a hold page on failure.
  - On `HASH MISMATCH`: print the source ID and both hashes, then `process.exit(1)`.
  - Add the no-API-key check: scan `scripts/`, `pages/`, and `.github/` for
    `/[Aa][Pp][Ii][_-]?[Kk][Ee][Yy]\s*[=:]/`; fail the build and print the offending path
    if found.
  - Confirm `npm run build && npm test` pass with all four sources fetched and valid.
  - _Requirements: 1.4, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 5. Generate alert pages (110–139) and shelter pages (150–179)
  - In `scripts/build.mjs`, add `generateAlertPages(csv, sourceMeta, lang)`: parse the
    `kr-alert` CSV; select the 29 most recent rows by `재난문자생성일시`; generate page 110
    as an index and pages 111–139 as individual alert pages; each page's status row shows
    `SNAPSHOT <retrieved_at>` using the value from `sourceMeta.retrieved_at`. Filter out
    missing-person rows using the same criteria as the fetch script.
  - Add `generateShelterPages(csv, sourceMeta, lang)`: parse `kr-shelter` CSV; group by
    `소재지도로명주소` 시도 prefix; generate page 150 as a region index and pages 151–179 as
    per-region lists. Each page includes `SAMPLE DATA: 5204 SITES, BASELINE <= OCT 2021` and
    the shelter type from the `구분` column exactly as it appears (no normalisation).
  - Both generators: write output to `dist/p/<lang>/`; apply all per-page budget checks.
  - Confirm `npm run build` produces pages 110–139 and 150–179 in both languages; confirm
    `npm test` passes; confirm no page contains the word "real-time" or "live".
  - _Requirements: 3.3, 5.1, 5.2, 6.1, 6.4, 9.1, 9.2, 9.4, 9.5_

- [ ] 6. Generate earthquake pages (300–309) and case-replay pages (200–249)
  - Add `generateQuakePages(geojson, sourceMeta, lang)`: parse the USGS GeoJSON; take up to
    10 events; generate pages 300–309 (page 300 is the index, 301–309 are individual events);
    status row shows `SNAPSHOT <retrieved_at>`.
  - Add `generateCaseReplayPages(csv, sourceMeta, lang)`: filter `kr-alert` CSV to
    `수신지역명` matching `영덕` and date `2025-03-25`; sort by `재난문자생성일시`; generate
    page 200 as the case cover, pages 201 onwards for individual alerts. Korean pages reproduce
    the verbatim alert text. English pages (`lang === 'en'`) prepend `UNOFFICIAL TRANSLATION`
    on the first content line, followed by a blank line, then the translated text. Page 200
    includes `CASE REPLAY — ARCHIVE DATA` and `OFFICIAL INSTRUCTIONS TAKE PRIORITY`.
  - All case-replay pages use GT1 status `archive`; they are exempt from `DAYS OLD` labelling.
  - Confirm `npm run build` produces pages 300–309 and 200–249 in both languages; confirm the
    no-real-time check passes; confirm `npm test` passes.
  - _Requirements: 6.3, 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ] 7. Generate pages 190 and 199
  - Add `generateHoldListPage(holdItems, demoFixture, lang)`: build page 190 (and subpages if
    > 20 body lines) listing hold items grouped by reason code, one item per line; include the
    demo fixture from `data/claims/demo-fixture.json` with the label `DEMO FIXTURE` on its
    line; generate in both `en` and `ko`.
  - Add `generateCreditsPage(sourcesJson, lang)`: build page 199 from `data/SOURCES.json`;
    each source gets two lines (ID + licence, URL truncated to 36 chars with `…`); include the
    fixed footer `THIS APP COMPLEMENTS OFFICIAL CHANNELS / IT DOES NOT REPLACE THEM`.
    Regenerate on every build.
  - Confirm `npm run build` produces pages 190 and 199 in both languages; confirm page 190
    contains `DEMO FIXTURE`; confirm page 199 contains `CC BY 4.0`; confirm `npm test` passes.
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 8. Add `snapshotLabel` pure function and unit tests
  - Export `snapshotLabel(retrievedAt, nowMs)` from `src/viewer.js` as a pure function (no
    DOM, no globals): implement the logic from design.md — returns `null` when `retrievedAt`
    is `null` or `'-'`; returns `SNAPSHOT <retrievedAt>` when age < 24 h; returns
    `SNAPSHOT <n> DAYS OLD` when age ≥ 24 h.
  - In the DOM layer of `src/viewer.js`, call `snapshotLabel(meta.retrievedAt, Date.now())`
    when rendering the status row for pages with status `ok`; skip it for `archive` and
    `static`; append the label (when non-null) after the source attribution.
  - Create `tests/unit/snapshot.test.mjs`: unit tests for `snapshotLabel` covering all
    branches; `validateProvenance` covering SOURCE MISSING and HASH MISMATCH; hold page
    generator output never containing item content; demo fixture always present on page 190;
    properties P20-P22 from design.md using `fast-check`.
  - Run `npm test`; confirm `fail 0`; run `npm run e2e`; confirm page 110 status row
    contains `SNAPSHOT` and does not contain the word `real-time`.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 9. E2E tests for data-snapshot pages
  - Create `tests/e2e/snapshot.spec.mjs`: navigate to page 110; assert the status row
    contains `SNAPSHOT` and does not contain `real-time` or `live`. Navigate to page 190;
    assert the grid contains `DEMO FIXTURE`. Navigate to page 199; assert the grid contains
    `CC BY 4.0` and at least one recognisable URL fragment (e.g. `data.go.kr`). Navigate to
    an English case-replay page (201 if it exists, else skip); assert the grid contains
    `UNOFFICIAL TRANSLATION`. Navigate to page 190 in Korean (switch via 903); assert the
    page renders without error and the grid is non-empty.
  - Add a cross-origin request assertion covering the full test session: confirm zero requests
    to any origin other than `http://localhost:4173`.
  - Run `npm run build && npm run e2e`; confirm all new specs pass and the total `passed`
    count increases.
  - _Requirements: 1.3, 6.1, 6.4, 7.2, 8.1, 8.4, 10.4_

- [ ] 10. Measurements integration for data-snapshot
  - In `scripts/measure.mjs`, add measurements specific to the data snapshot: count of pages
    generated from each source (`alert_pages`, `shelter_pages`, `quake_pages`,
    `case_replay_pages`), the `retrieved_at` timestamps from `data/SOURCES.json` for all four
    sources, and the age in hours of each snapshot at the time `measure.mjs` runs.
  - Write these values to `docs/measurements.json` alongside the existing size measurements.
  - Verify `npm run measure` completes without error and the JSON contains all new keys with
    correct types (page counts are integers; ages are numbers; timestamps are ISO 8601 strings).
  - _Requirements: 3.1_
