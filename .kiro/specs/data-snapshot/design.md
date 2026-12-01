# Design — data-snapshot

## Overview
The data-snapshot feature owns the pipeline from public data sources to GT1 page files.
It has three layers:

1. **Fetch layer** (`scripts/fetch-*.mjs`): one script per source ID downloads raw files,
   records provenance in `data/SOURCES.json`, and prints a one-line status per source.
2. **Build layer** (`scripts/build.mjs` additions): reads `data/raw/` only (no network),
   applies the hold gate, generates GT1 pages into `dist/p/<lang>/`, and enforces budgets.
3. **Viewer layer** (`src/viewer.js`): renders the SNAPSHOT freshness label at display time
   using the user's current clock, so the age calculation is always accurate.

```
npm run fetch:
  scripts/fetch-kr-alert.mjs   → data/raw/kr-alert/      ─┐
  scripts/fetch-kr-shelter.mjs → data/raw/kr-shelter/     ├─ data/SOURCES.json
  scripts/fetch-us-nws.mjs     → data/raw/us-nws/         │
  scripts/fetch-usgs-quake.mjs → data/raw/usgs-quake/    ─┘

npm run build (no network):
  data/raw/ + pages/<lang>/ + data/SOURCES.json
       │
       ├─ hold gate (provenance check)
       │       ├─ PASS → generate GT1 page → dist/p/<lang>/NNN.txt
       │       └─ FAIL → generate hold page (hold gate output) → dist/p/<lang>/NNN.txt
       ├─ build page 190 from hold items + data/claims/ demo fixture
       ├─ build page 199 from SOURCES.json
       └─ bundle assembly (existing offline-cache feature)
```

## Data sources

| Source ID     | File(s) in `data/raw/`                             | Format   | Licence              |
|---------------|----------------------------------------------------|----------|----------------------|
| `kr-alert`    | `mois-disaster-sms-<date>.csv`                     | CSV UTF-8 BOM | CC BY 4.0       |
| `kr-shelter`  | `civil-defense-shelter-<date>.csv`                 | CSV UTF-8 | "제한 없음"          |
| `us-nws`      | `alerts-active-<date>.json`                        | JSON     | US Govt public domain|
| `usgs-quake`  | `significant_month-<date>.geojson`                 | GeoJSON  | US Govt public domain|

`kr-temp-shelter` is excluded: the anonymous download returns zero rows (see
`docs/source-check.md`).  Shelter pages that would have used it show `TYPE UNKNOWN / NO DATA`.

## Fetch scripts

### Common interface
Every `scripts/fetch-<source-id>.mjs` exports a default async function and a named
`SOURCE_ID` constant.  The `npm run fetch` entry point (`scripts/fetch.mjs`) imports and
calls all of them in parallel, then writes `data/SOURCES.json`.

```js
// scripts/fetch-kr-alert.mjs (illustrative structure — no implementation here)
export const SOURCE_ID = 'kr-alert';

export default async function fetchKrAlert() {
  // 1. Download raw file to data/raw/kr-alert/<filename>
  // 2. Compute SHA-256 of downloaded bytes
  // 3. Return { url, retrieved_at, sha256, licence, bytes, excluded_rows }
}
```

The coordinator (`scripts/fetch.mjs`) collects all results and writes `data/SOURCES.json`:

```js
// data/SOURCES.json shape
{
  "kr-alert": {
    "source_id": "kr-alert",
    "url": "https://www.data.go.kr/cmm/cmm/fileDownload.do?...",
    "retrieved_at": "2026-11-23T07:00:00Z",
    "sha256": "abcdef…",
    "licence": "CC BY 4.0"
  },
  …
}
```

Each script prints one line:
- Success: `kr-alert OK 23249977 bytes sha256=abcdef… (62192 rows, 0 excluded)`
- Failure: `kr-alert FAIL 403`

### `kr-alert` exclusion filter
The `kr-alert` CSV has rows where `메시지 내용` describes a missing person (실종자 찾기
messages).  The fetch script filters these out before saving the raw file.  The exclusion
criteria (documented as a comment in the script) are:
- Row contains `실종` or `실종자` in `메시지 내용`.
- Row's `재해구분 명` is `실종`.

The count of excluded rows is printed in the fetch output line and recorded in SOURCES.json
as `"excluded_rows"` (informational; not used by the build).

## Hold gate

### Validation logic (pure function, unit-testable)
```js
// scripts/build.mjs or a shared lib
function validateProvenance(item, sourcesJson, rawDir) {
  const entry = sourcesJson[item.source_id];
  if (!entry?.url)          return { ok: false, reason: 'SOURCE MISSING' };
  if (!entry?.retrieved_at) return { ok: false, reason: 'SOURCE MISSING' };
  const filePath = path.join(rawDir, item.source_id, item.filename);
  const actual   = sha256OfFile(filePath);       // synchronous, Node crypto
  if (actual !== entry.sha256) return { ok: false, reason: 'HASH MISMATCH' };
  return { ok: true };
}
```

A `HASH MISMATCH` result always fails the build (non-zero exit) in addition to routing the
page to hold, because it may indicate file corruption or tampering.

### Hold page template
```
GT1 <page> 1/1 hold <retrieved_at> <source_id>
UNVERIFIED — ON HOLD
<reason>

Official hotline: 119
<colour-key line>
```

The hold page contains no part of the unverified item's content.  The only telephone numbers
shown are public official hotlines.  The page passes all build-time byte budgets.

### Translation hold
English case-replay pages flagged `TRANSLATION UNREVIEWED` go through the same hold-page
template.  The reviewer clears the flag by changing the page's status field from `hold` to
`archive` in the page file, which re-triggers the hold gate on the next build.

## Page 190 — hold list

Page 190 is generated from two sources:
1. The hold items discovered by the hold gate during the current build.
2. The demo fixture in `data/claims/demo-fixture.json`.

### Demo fixture format
```json
{
  "id": "demo-fixture-shelter-capacity",
  "description": "Unverified report: Shelter X at capacity",
  "reason": "SOURCE MISSING",
  "is_demo": true
}
```

Page 190 rendering (per language):
```
GT1 190 1/1 hold - -
ON HOLD ITEMS               (<n> ITEMS)
─────────────────────────────────────
SOURCE MISSING   <description 30 ch>
HASH MISMATCH    <description 30 ch>
…
─────────────────────────────────────
DEMO FIXTURE     Shelter capacity rp
                 (no real source)
<colour-key line>
```

If the hold item list spills past 20 body lines, the build creates subpages 190.1, 190.2,
etc., following the existing subpage convention.

The demo fixture always appears, even when no real hold items exist.  Its `is_demo: true`
flag is what causes the `DEMO FIXTURE` label; nothing about the content itself implies it.

## Page 199 — sources and licences

Generated entirely from `data/SOURCES.json`.  Each source gets two lines:
```
<SOURCE_ID>   <LICENCE>
<url truncated to 36 chars>…
```

Followed by a fixed footer:
```
─────────────────────────────────────
THIS APP COMPLEMENTS OFFICIAL CHANNELS
IT DOES NOT REPLACE THEM
```

Page 199 is rebuilt on every `npm run build` run regardless of whether `SOURCES.json`
changed, ensuring it is always current.

## Freshness label (viewer layer)

The SNAPSHOT label is computed in `src/viewer.js` at render time, not embedded in the page
file.  The page file's meta line carries `retrieved_at` (the ISO 8601 UTC string from
`data/SOURCES.json`).  The viewer calls:

```js
// Pure function — no DOM, unit-testable
function snapshotLabel(retrievedAt, nowMs) {
  if (!retrievedAt || retrievedAt === '-') return null;
  const ageMs  = nowMs - Date.parse(retrievedAt);
  const ageDays = Math.floor(ageMs / 86_400_000);
  if (ageDays < 1) return `SNAPSHOT ${retrievedAt}`;
  return `SNAPSHOT ${ageDays} DAYS OLD`;
}
```

`snapshotLabel` returns `null` for `archive` and `static` pages (the caller passes `null`
for `retrievedAt` in those cases).  The viewer appends the label to the status row after the
source attribution, separated by two spaces.

The word "real-time", "live", or any synonym is absent from all page files, build scripts,
and UI strings.  The build checks for these strings and fails if they are found.

## Page number assignment for generated pages

| Pages      | Source          | Generator              |
|------------|-----------------|------------------------|
| 110        | `kr-alert`      | index of recent alerts |
| 111–139    | `kr-alert`      | one alert per page     |
| 150        | `kr-shelter`    | region index           |
| 151–179    | `kr-shelter`    | one region per page    |
| 190 (hold) | hold gate       | hold list              |
| 199        | `SOURCES.json`  | credits page           |
| 200–249    | `kr-alert-manual` / `kr-alert` case slice | case-replay |
| 300–309    | `usgs-quake`    | earthquake list        |

Pages 110–179 are generated only when the corresponding source passes the hold gate.  If a
source fails, the page number displays a hold page instead.

## Case-replay pages (200–249)

The confirmed case is 2025-03-25, Yeongdeok county, North Gyeongsang wildfire.
Source: `kr-alert` CSV filtered to `수신지역명` matching `영덕` and
`재난문자생성일시` between `2025-03-25 00:00:00` and `2025-03-25 23:59:59`.

Korean pages (`pages/ko/2NN.txt`): verbatim alert text, timestamp, issuing agency — no
editorial changes.  English pages (`pages/en/2NN.txt`): translation with
`UNOFFICIAL TRANSLATION` on the first content line.

The page 200 cover page lists the event date, region, and alert count.  It carries the
caveat:
```
CASE REPLAY — ARCHIVE DATA
OFFICIAL INSTRUCTIONS TAKE PRIORITY
```

No victim names, no photos, no invented scenes, no "this app would have saved lives" claims.
Casualty statistics are shown only if a source URL is recorded in `docs/case-facts.md`.

## Shelter data caveats

Because `kr-shelter` covers only 14 시도 and has a baseline ≤ October 2021, every generated
shelter page (150–179) carries:
```
SAMPLE DATA: 5204 SITES, BASELINE <= OCT 2021
```

Shelter type strings are written exactly as they appear in the raw CSV column `구분`
(e.g. `공공용`, `정부지원`).  No translation, no normalisation.

## Build sequence (additions to existing build.mjs)

```
1. Load data/SOURCES.json
2. For each data source, verify SHA-256 of raw file → hold gate
3. Run page generators (alerts, shelters, case-replay, earthquakes)
   Each generator calls validateProvenance(); on failure emits hold page
4. Generate page 190 (hold list)
5. Generate page 199 (credits)
6. Copy pages/<lang>/ hand-authored pages to dist/p/<lang>/
7. Apply existing per-page budget checks (1 024 bytes, 40-col width)
8. Assemble bundles (existing offline-cache feature)
9. Print BUILD OK summary
```

## Property-based tests

- **P20 snapshotLabel age:** for any `retrieved_at` timestamp and any `nowMs` ≥ it,
  `snapshotLabel` never returns a string containing "real-time", "live", or "DAYS OLD" when
  age < 24 hours.
- **P21 hold page content:** for any hold item, the generated hold page text does not contain
  the item's original content; it always contains `UNVERIFIED — ON HOLD`.
- **P22 SOURCES.json round-trip:** writing a `SOURCES.json` entry and reading it back
  produces identical `source_id`, `url`, `retrieved_at`, `sha256`, and `licence` values.

## Testing strategy

- Unit (`tests/unit/snapshot.test.mjs`, `node --test`):
  - `snapshotLabel`: age < 24 h returns `SNAPSHOT <ts>`, age ≥ 24 h returns `SNAPSHOT n DAYS OLD`.
  - `snapshotLabel`: returns `null` when `retrievedAt` is `null` (archive/static exemption).
  - `validateProvenance`: returns `SOURCE MISSING` when `url` is absent; `HASH MISMATCH` when
    hash differs; `ok: true` when all fields present and hash matches.
  - Hold page generator: output never contains item content; always contains `UNVERIFIED — ON HOLD`.
  - Demo fixture: page 190 output always contains `DEMO FIXTURE`.
  - Properties P20-P22 using `fast-check`.
- E2E (`tests/e2e/snapshot.spec.mjs`, Playwright):
  - Page 110 status row contains `SNAPSHOT` and not `real-time`.
  - Page 190 contains `DEMO FIXTURE` in the rendered grid.
  - Page 199 contains the string `CC BY 4.0` and at least one source URL fragment.
  - An English case-replay page (e.g. 201) contains `UNOFFICIAL TRANSLATION`.

## Out of scope for this spec

Service worker caching strategy, accessibility settings, measurement command internals,
page-viewer grid rendering details (covered in their respective specs).
