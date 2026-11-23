# Tech — Ghost Teletext

## Stack
- Static website. No framework, no bundler, no server code.
- Node.js (ES modules, `.mjs`) for build and tooling, standard library only.
- Runtime dependencies: **zero**. No web fonts, no images, no third-party requests.
- Dev dependencies (the complete allowed list): `@playwright/test`, `fast-check`,
  `@axe-core/playwright`. Do not add others.

## Commands (their output format is part of the contract)
| Command | Does | Must end with |
|---|---|---|
| `npm run build` | `src/` + `pages/` + `data/raw/` -> `dist/`, enforces budgets, no network access | `BUILD OK pages=<n> shell_gz=<bytes> max_page=<bytes>`; non-zero exit on any budget violation |
| `npm test` | `node --test tests/unit/` | summary with `fail 0` |
| `npm run e2e` | `npx playwright test` (serves `dist/` on port 4173) | `<n> passed` |
| `npm run fetch` | downloads public data into `data/raw/`, updates `data/SOURCES.json` | one line per source |
| `npm run measure` | writes `docs/measurements.json` | table of measured values |
| `npm run serve` | `python3 -m http.server 4173 -d dist` | - |

## Hard budgets (build or tests fail when exceeded)
- Page file: <= 1,024 bytes UTF-8, including its meta line.
- Row width: <= 40 cells. East Asian wide characters count as 2 cells.
- `dist/index.html` (inline CSS and JS, page 100 embedded): <= 8,192 bytes gzip.
- `dist/bundle.<lang>.txt`: <= 102,400 bytes.
- Requests needed to show the first screen: 1. Cross-origin requests: 0.

## Rules
- **No API keys, tokens or secrets anywhere** (code, pages, workflows, data). Only data that can
  be downloaded without a key.
- The build is deterministic and offline: same `data/raw/` -> same `dist/`.
- Colours: black background; text colours red `#ff0000`, green `#00ff00`, yellow `#ffff00`,
  magenta `#ff00ff`, cyan `#00ffff`, white `#ffffff`. Blue `#0000ff` is forbidden as a text
  colour (contrast about 2.4:1 on black); it may be used for decoration blocks only.
- No flashing content. Respect `prefers-reduced-motion`.
- Never convey meaning by colour alone (for example "ON HOLD" is always written as text).
- Touch targets >= 48 CSS px. Visible focus outline.
- Settings are stored in `localStorage` only. No cookies, no analytics.
- Missing-person alerts are excluded from data (personal information).
- Tests use test-only fixtures, not production page content, so content edits do not break them.
- Property-based tests (`fast-check`) cover the page parser, the width calculation and the
  digit-entry state machine.

## Working agreement for the agent
- Work from `.kiro/specs/<feature>/tasks.md`; do one task per request and tick its checkbox.
- If a spec disagrees with `docs/DESIGN.md`, stop and report; `docs/DESIGN.md` wins.
- Do not run `git commit`. Do not edit `docs/`, `loop/`, `tools/`, `.githooks/`, `CLAUDE.md`.
- Do not use directory names `build/`, `logs/`, `temp/` (ignored by `.gitignore`).
- Finish by running `npm run build && npm test` (and `npm run e2e` when UI changed) and report
  the last line of each.
