# Ghost Teletext

Dead tech, brought back: a teletext viewer for the web. 1 KB pages on a 40x24 grid, opened by typing three digits.

- Demo: https://soilrist.github.io/
- Repository: https://github.com/soilrist/ghost-teletext

> **Status: viewer core only.** The viewer, the settings and the offline copy work. The alert, shelter and case pages are **not built yet**: pages 110 and 150 are placeholders that say there is no data in the snapshot. See "Not built yet" below. Official instructions always come first.

## Why teletext

Teletext pages were small, fixed-size and readable on the weakest screen. When networks are crowded or slow, a page that is one kilobyte is the part most likely to get through. Three digits, no search box, no login. The long-term goal is disaster alerts and shelter pages in this shape; this repository is the viewer they will run on.

## Run it

Needs Node 20+ and Python 3. Run these in order (the Playwright browser download is needed once, only for `npm run e2e`):

```
npm install
npx playwright install chromium
npm run build
npm test
npm run e2e
npm run serve
```

## How to use

Type three digits to open a page (keyboard or the on-screen keypad). No mouse needed.

| Page | What it is today |
|---|---|
| 100 | Index |
| 101 | How to use (three digits) |
| 110 | Alert messages — placeholder: "No current alerts in snapshot" |
| 150 | Shelter areas — placeholder: "No shelter data in snapshot" |
| 199 | Sources and licences (static text) |
| 888 | Test screen (8 colours, blocks, wide characters) |
| 900~904 | Settings |
| any other number | "PAGE NOT FOUND" screen with the way back to 100 |

Pages exist in English and Korean. Page 201 is an English-only fixture used by the language-fallback test. Backspace removes the last digit. Wait 10 seconds to clear an entry.

## Accessibility

- Works with keyboard only. Digits open pages.
- 901 large text, 902 high contrast, 903 language (EN/KO), 904 reduce motion. Type the number again to switch it. Saved on this device only.
- Each page also has a plain-text copy for screen readers.
- Not tested with real screen readers on real phones yet.

## Offline

A service worker (`sw.js`) caches the shell and the page bundle. After the first load the pages open again without a connection.

## Limits the build enforces

These are limits, not measurements: page file <= 1,024 bytes, `index.html` <= 8,192 bytes gzipped, no line over 40 columns. `npm run build` fails if one is broken. No performance numbers have been measured yet, so none are quoted here.

## Not built yet

The index page still lists 190, 200 and 300; typing them opens the not-found screen.

- Showing saved data on pages 110 (alerts) and 150 (shelters), and the detail pages after them.
- Case replay (200+): the emergency alert messages Yeongdeok County received on 2025-03-25.
- On-hold page 190, earthquake pages (300+), measurements page 800.
- Automatic deploy (GitHub Actions). The demo is a hand-deployed copy of `dist/`.

## Data saved in the repository (not shown on pages yet)

| Source ID | What | Licence note |
|---|---|---|
| `kr-shelter` | Civil-defence shelter list (Ministry of the Interior and Safety, data.go.kr) | Portal states no usage restriction |
| `kr-alert` | Emergency alert history (Ministry of the Interior and Safety) | CC BY 4.0 |
| `usgs-quake` | Significant earthquakes, past month (USGS) | US government work, credit the source |

Raw files are in `data/raw/`; source URL, saved time and hash for the two Korean sources are in `data/SOURCES.json`. `data/translations/` holds an unofficial, unreviewed English translation of 14 alert messages. No API keys are used or stored.

## How it was built with Kiro

The `.kiro/` folder is part of the repository: `steering/` (product, structure, tech), `specs/` (`page-viewer`, `accessibility-settings`, `offline-cache`, `data-snapshot`; requirements, design and tasks each) and `hooks/` (two hook files; we could not confirm them firing from the CLI). Implementation tasks were handed to Kiro CLI one task at a time. A log of each call, including the failed ones, is in `docs/kiro-usage.md`. The monthly Kiro quota ran out on 2026-12-01 during the `data-snapshot` spec, which is why the data pages are not built.

## Honest limits

- No alert or shelter data is shown by the app today.
- When data pages are added they will be saved snapshots, not a feed that updates by itself. Check official sources first.
- Nothing here is measured yet.
- Not tested with real screen readers on real phones yet.

## License

MIT — see [LICENSE](LICENSE).
