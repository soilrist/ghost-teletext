# Requirements — data-snapshot

## Introduction
Ghost Teletext shows emergency alerts and shelter information from public datasets.  The
data-snapshot feature defines how those datasets are fetched, stored, verified, and turned
into GT1 page files at build time — without any API key, without any runtime network call
from the browser, and with strict honesty rules about freshness and source attribution.

The pipeline has three stages:
1. **Fetch** (`npm run fetch`): one script per data source downloads raw files into
   `data/raw/<source-id>/` and records provenance in `data/SOURCES.json`.
2. **Build** (`npm run build`): reads only `data/raw/` — no network — generates GT1 pages
   into `dist/p/<lang>/`, enforces all byte budgets, and writes the final bundle files.
3. **Hold gate** (`data/claims/`): any item whose provenance is incomplete is routed to an
   "UNVERIFIED — ON HOLD" hold page instead of being shown as fact.

Sources confirmed usable without a key (see `docs/source-check.md` and `docs/DESIGN.md §5.3`):
`kr-alert` (CC BY 4.0, annual snapshot), `kr-shelter` (5 204 rows, pre-2022 baseline),
`us-nws` (public domain), `usgs-quake` (public domain).  `kr-temp-shelter` is unusable
(anonymous download returns zero rows).

Source of truth: `docs/DESIGN.md` sections 4.5, 4.6, 5.3, 5.4.

## Glossary
- **Source ID**: a short kebab-case string (`kr-alert`, `kr-shelter`, `us-nws`,
  `usgs-quake`) used as a directory name inside `data/raw/`, as a key in `data/SOURCES.json`,
  and as the source reference on page 199.
- **Raw file**: the original downloaded file stored verbatim in `data/raw/<source-id>/`.
  It is never modified; generated pages are derived from it at build time.
- **SOURCES.json**: the provenance manifest at `data/SOURCES.json`.  Each entry records
  `source_id`, `url`, `retrieved_at` (ISO 8601 UTC), `sha256` (hex, of the raw file),
  and `licence`.
- **Hold gate**: the validation step that checks whether an item has all three required
  provenance fields (`source_url`, `retrieved_at`, file hash).  Items that fail go to a hold
  page; they are never rendered as fact.
- **Hold page**: a GT1 page whose status field is `hold`.  It shows "UNVERIFIED — ON HOLD",
  the reason for the hold, and only public official hotline numbers (e.g. 119).  It never
  shows the unverified content itself.
- **Demo fixture**: a synthetic hold item in `data/claims/` used to demonstrate page 190
  without inventing a real rumour.  It is always labelled `DEMO FIXTURE` on screen.
- **SNAPSHOT label**: the text shown on every data-driven page instead of "real-time".
  Format: `SNAPSHOT <retrieved_at>`.  When the snapshot is older than 24 hours the label
  becomes `SNAPSHOT <n> DAYS OLD`.
- **Archive / static exemption**: pages whose GT1 status field is `archive` or `static`
  are exempt from the SNAPSHOT-age label; they never show `DAYS OLD`.
- **Unofficial translation**: English-language versions of Korean case-replay pages (200–249)
  carry the text `UNOFFICIAL TRANSLATION`; the Korean original is always reachable via
  page 903 (language switch).
- **Shelter type**: the exact classification string from the raw data (e.g. "민방위대피시설",
  "공공용").  Shelter types are never merged, normalised, or described as equivalent to a
  different type.

## Requirement 1 — No API keys anywhere in the project
**User story:** As an open-source contributor auditing the repository, I want to confirm that
no secret is needed to run any part of the project, so that the demo can be reproduced by
anyone without credentials.

1. THE SYSTEM SHALL use only data sources that can be downloaded without an API key, token,
   login, or any form of authentication, as confirmed in `docs/source-check.md`.
2. THE SYSTEM SHALL NOT store any API key, access token, secret, or credential in source
   files, page files, build scripts, fetch scripts, GitHub Actions workflow files, or any
   other file tracked by the repository.
3. WHEN a data source requires authentication THE SYSTEM SHALL route every page that would
   have used that source to a hold page whose reason reads `NO KEYLESS FEED AVAILABLE`
   rather than omit the page number silently.
4. THE SYSTEM SHALL enforce requirement 1.2 at build time: if any file in `scripts/` or
   `pages/` or `.github/` contains a string matching the pattern `[Aa][Pp][Ii][_-]?[Kk][Ee][Yy]`
   followed by an `=` or `:`, the build SHALL fail with a non-zero exit code and print the
   offending file path.

## Requirement 2 — Fetch pipeline
**User story:** As a maintainer keeping the snapshot current, I want a single command that
downloads all source files and records their provenance, so that the build always has
up-to-date inputs without manual steps.

1. THE SYSTEM SHALL provide `npm run fetch` as the sole command for downloading source data;
   it SHALL execute the scripts in `scripts/fetch-*.mjs`, one per source ID.
2. WHEN `npm run fetch` runs THE SYSTEM SHALL write each downloaded file verbatim to
   `data/raw/<source-id>/` without modification.
3. WHEN `npm run fetch` completes for a source THE SYSTEM SHALL update `data/SOURCES.json`
   with the following fields for that source: `source_id`, `url`, `retrieved_at` (ISO 8601
   UTC timestamp of the download), `sha256` (lowercase hex SHA-256 of the downloaded file),
   and `licence`.
4. THE SYSTEM SHALL print exactly one status line per source to stdout in the format
   `<source-id> OK <bytes> bytes sha256=<hex>` on success, or
   `<source-id> FAIL <http-status-or-error>` on failure.
5. WHEN a source download fails THE SYSTEM SHALL leave any existing raw file and
   `SOURCES.json` entry for that source unchanged, so that a partial failure does not corrupt
   previously fetched data.
6. THE SYSTEM SHALL make zero network requests during `npm run build`; the build reads only
   files already present in `data/raw/`.

## Requirement 3 — Deterministic, offline build
**User story:** As a CI/CD pipeline verifying a reproducible artifact, I want the same
`data/raw/` inputs to always produce the same `dist/` outputs, so that the deployment is
auditable and the build can be re-run without network access.

1. THE SYSTEM SHALL produce identical `dist/p/<lang>/` and `dist/bundle.<lang>.txt` outputs
   from the same `data/raw/` contents on every run, with no dependency on the current
   clock, random numbers, or network state.
2. WHEN `npm run build` starts THE SYSTEM SHALL NOT make any outbound network request; if any
   network call is detected (via DNS lookup or TCP connection), the build SHALL fail.
3. THE SYSTEM SHALL generate all data-driven pages exclusively into `dist/p/<lang>/`; it
   SHALL NOT write generated page files into `pages/`.
4. THE SYSTEM SHALL write hand-authored pages from `pages/<lang>/` into `dist/p/<lang>/`
   unchanged, alongside the generated pages, so both kinds of pages are served from the same
   path.
5. WHEN the same `data/raw/<source-id>/` file is present and its SHA-256 matches the entry
   in `data/SOURCES.json` THE SYSTEM SHALL use it without re-downloading it.

## Requirement 4 — Hold gate (provenance validation)
**User story:** As a user who needs to trust the information shown, I want any item that
cannot be traced to a verified public source to be visibly withheld, so that I am never
shown unconfirmed facts as though they were confirmed.

1. THE SYSTEM SHALL require all three of `source_url`, `retrieved_at`, and a matching file
   hash in `data/SOURCES.json` before an item is eligible to be rendered as content; any
   item missing one or more of these fields SHALL be routed to a hold page.
2. WHEN an item is on hold THE SYSTEM SHALL generate a GT1 page with status `hold` that
   shows, in this order: the text `UNVERIFIED — ON HOLD`, the hold reason
   (one of: `SOURCE MISSING`, `HASH MISMATCH`, `TRANSLATION UNREVIEWED`), and
   only public official hotline numbers (e.g. `119`).
3. THE SYSTEM SHALL NOT include any part of the unverified item's content on the hold page.
4. WHEN the hold reason is `HASH MISMATCH` (the raw file on disk does not match the SHA-256
   recorded in `data/SOURCES.json`) THE SYSTEM SHALL fail the build with a non-zero exit
   code and print the source ID and both hashes.
5. THE SYSTEM SHALL evaluate the hold gate for every data-driven page at build time; it
   SHALL NOT perform this check at request time in the browser.

## Requirement 5 — Personal data exclusion
**User story:** As an editor ensuring the app is safe to publish, I want missing-person
alerts and any personally identifiable information excluded from all pages and raw data,
so that no private data is inadvertently published.

1. THE SYSTEM SHALL NOT include any missing-person alert, search notice, or message whose
   primary purpose is to identify or locate a named individual in any generated page or raw
   data file committed to the repository.
2. THE SYSTEM SHALL include telephone numbers only for official agency main lines (e.g. 119,
   regional civil-defence offices); it SHALL NOT include private telephone numbers,
   personal mobile numbers, or numbers belonging to individuals.
3. WHEN processing `kr-alert` CSV data THE SYSTEM SHALL filter out any row whose
   `메시지 내용` field contains a person's name followed by contact information, using
   the exclusion criteria documented in `scripts/fetch-kr-alert.mjs`.
4. THE SYSTEM SHALL list the exclusion criteria and the number of rows excluded in the
   fetch output line for `kr-alert`.

## Requirement 6 — Snapshot freshness labelling
**User story:** As a user reading emergency information, I want to know exactly how old the
data is so that I can judge whether to seek an official update.

1. THE SYSTEM SHALL display `SNAPSHOT <retrieved_at>` on every data-driven page whose GT1
   status is `ok`, where `<retrieved_at>` is the UTC timestamp recorded in `data/SOURCES.json`
   for that page's source.
2. WHEN the difference between the current UTC time and `retrieved_at` exceeds 24 hours THE
   SYSTEM SHALL replace the label with `SNAPSHOT <n> DAYS OLD`, where `<n>` is the number of
   whole days elapsed (minimum 1).
3. THE SYSTEM SHALL NOT apply the `DAYS OLD` label to pages whose GT1 status is `archive` or
   `static`; those pages display only their fixed date or no date.
4. THE SYSTEM SHALL NOT use the word "real-time", "live", or any synonym implying continuous
   data refresh anywhere in page content, build output, or UI strings.
5. THE SYSTEM SHALL generate the freshness label at page-render time in the viewer (not at
   build time) so that the age calculation reflects the user's current clock.

## Requirement 7 — Page 190: hold list with demo fixture
**User story:** As a reviewer evaluating the hold mechanism, I want page 190 to show a
legible list of all items currently on hold, with reasons, so that I can verify the
gate is working without needing to inspect build output.

1. THE SYSTEM SHALL generate page 190 (and subpages if needed) listing every hold item by
   its reason code and a one-line description, up to 40 characters per line.
2. THE SYSTEM SHALL include in `data/claims/` exactly one demo fixture item — a synthetic
   shelter-capacity report with no real-world source — and render it on page 190 with the
   label `DEMO FIXTURE` on the same line.
3. THE SYSTEM SHALL NOT invent real rumours, attach fictional facts to named real places, or
   use real personal details for the demo fixture.
4. WHEN no real hold items exist the demo fixture SHALL still appear on page 190 so that
   the hold mechanism is always exercisable during a demo.
5. THE SYSTEM SHALL generate page 190 in both `en` and `ko` languages using the same hold
   items; the hold-reason codes are language-neutral, only the surrounding prose is
   translated.

## Requirement 8 — Case-replay pages: translation and language switching
**User story:** As a non-Korean reviewer reading case-replay pages (200–249), I want to
see an English translation with a clear caveat, and be able to reach the Korean original,
so that I understand the content without being misled about its provenance.

1. THE SYSTEM SHALL mark every English-language case-replay page (GT1 status `archive`,
   pages 200–249) with the text `UNOFFICIAL TRANSLATION` on the first content line,
   separated from the main body by a blank line.
2. THE SYSTEM SHALL ensure that for every English case-replay page, the same page number
   exists in Korean (`pages/ko/NNN.txt`) and contains the verbatim original alert text as
   issued by the official agency.
3. THE SYSTEM SHALL reproduce verbatim the original Korean alert text, including timestamp
   and issuing agency, without paraphrase, omission, or editorial addition.
4. WHEN the user is viewing an English case-replay page and switches language via page 903
   THE SYSTEM SHALL route to the corresponding Korean page at the same page number, so that
   the original is always reachable via language switch.
5. THE SYSTEM SHALL NOT apply the `UNOFFICIAL TRANSLATION` label to pages in Korean, to
   pages whose status is `static`, or to alert pages (110–139) generated from `kr-alert` CSV.

## Requirement 9 — Shelter types: no mixing or renaming
**User story:** As a user deciding where to shelter, I want shelter types shown exactly as
the official data classifies them, so that I am not misled about what a facility is for.

1. THE SYSTEM SHALL display the shelter type field from the raw data exactly as it appears
   (e.g. `공공용`, `정부지원`, `민방위대피시설`) without normalising, translating, abbreviating,
   or merging distinct types into a single category.
2. THE SYSTEM SHALL NOT present civil-defence shelters (`민방위대피시설`) as general evacuation
   shelters, flood shelters, or wildfire shelters; the page SHALL state the type as recorded.
3. WHEN a shelter type is unknown or absent in the raw data THE SYSTEM SHALL display the
   literal text `TYPE UNKNOWN` rather than inferring a type.
4. THE SYSTEM SHALL add a one-line caveat on shelter pages generated from `kr-shelter` data
   stating: `SAMPLE DATA: 5204 SITES, BASELINE <= OCT 2021` to reflect the known
   incompleteness of the source (see `docs/source-check.md`).
5. THE SYSTEM SHALL generate one shelter list page per region (시도) present in the raw data,
   using only the shelter entries for that region, without mixing entries across regions.

## Requirement 10 — Source and licence credit on page 199
**User story:** As a user who needs to verify the data, I want a single page listing every
data source, its URL, licence, and retrieval time, so that I can check the original data
myself.

1. THE SYSTEM SHALL generate page 199 automatically from `data/SOURCES.json` at build time,
   listing each source with its `source_id`, `url`, `retrieved_at`, and `licence`.
2. THE SYSTEM SHALL update page 199 on every build so that it always reflects the current
   contents of `data/SOURCES.json`; it SHALL NOT be a hand-authored static page.
3. THE SYSTEM SHALL display the full source URL on page 199, truncated to 36 characters
   with a `…` suffix if it exceeds that width, to fit within the 40-character grid.
4. THE SYSTEM SHALL include on page 199 the licence name or SPDX identifier for each source
   (e.g. `CC BY 4.0`, `US GOVT PUBLIC DOMAIN`).
5. THE SYSTEM SHALL show on page 199 a note that the app complements official channels
   and does not replace them, consistent with the disclaimer on page 100.
