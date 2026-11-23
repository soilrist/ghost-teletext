# Ghost Teletext

Dead tech that still gets through: disaster alerts and shelters in 1 KB pages you reach by typing three digits.

> **Snapshot, not live.** Every page shows data saved at a recorded time, with its source. It does not update by itself while you read. Official instructions always come first.

## Why teletext

Teletext pages were small, fixed-size and readable on the weakest screen. When networks are crowded or slow, a page that is one kilobyte and needs one request is the part most likely to get through. Three digits, no search box, no login.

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

Type three digits to open a page. No mouse needed.

| Page | What it is |
|---|---|
| 100 | Index |
| 101 | How to use (three digits) |
| 110 | Alert messages (latest snapshot) |
| 111~139 | Alert message bodies |
| 150 | Shelter areas |
| 151~179 | Shelters by area |
| 190 | On hold (not verified) |
| 199 | Sources, licenses, saved time |
| 200 | Case: cover page |
| 201~239 | Case: that day's messages, in time order |
| 240~249 | Case: shelters named in those messages |
| 300~309 | World earthquakes (USGS public feed) |
| 800 | Measurements |
| 888 | Test screen (8 colors, blocks) |
| 900~904 | Settings |

Backspace removes the last digit. Wait 10 seconds to clear an entry.

## Accessibility

- Works with keyboard only. Digits open pages.
- 901 large text, 902 high contrast, 903 language (EN/KO), 904 reduce motion. Press the number twice to switch it. Saved on this device only.
- Pages are plain text, 1 KB each, so they load on slow networks.

## Measured numbers

Not measured yet. Page 800 shows `NOT MEASURED` for every value that has no recorded measurement, and this README will only quote values from `docs/measurements.json`, each with the date and the command that produced it. Limits the build enforces (these are limits, not measurements): page file <= 1,024 bytes, `index.html` <= 8,192 bytes gzipped, 1 request to first screen, 0 external requests.

## Data sources & licences

Every page shows its source ID and the time the data was saved. Page 199 lists them all.

| Source ID | What | Licence note |
|---|---|---|
| `kr-shelter` | Civil-defence shelter list (Ministry of the Interior and Safety, data.go.kr). A sample, not a national list: 14 provinces, as of 2021-10 or earlier | Portal states no usage restriction |
| `kr-alert` | Emergency alert history (Ministry of the Interior and Safety) | CC BY 4.0 |
| `usgs-quake` | Significant earthquakes, past month (USGS) | US government work, credit the source |
| `us-nws` | US weather alerts (NWS) | US government work |

Not used: `kr-temp-shelter` (no data available without an account) is shown as a "no data" page. No API keys are used or stored. English text for Korean alerts is an unofficial translation and is marked as such. Anything without a source URL, saved time and hash is put **on hold** (page 190) instead of shown as fact.

## How it was built with Kiro

The `.kiro/` folder is part of the repository: `steering/` (product, structure, tech), `specs/` (requirements, design, tasks per feature). Implementation tasks were handed to Kiro CLI one task at a time. A log of each call, including the failed ones, is in `docs/kiro-usage.md`. Agent hooks are not added yet.

## Honest limits

- A saved snapshot, not a live feed. Check official sources first.
- The shelter data is a partial sample and old.
- Throttled network tests are an imitation of a slow network, not a real crowded cell.
- Nothing here is measured until page 800 and `docs/measurements.json` say so.
- Not tested with real screen readers on real phones yet.

## License

MIT — see [LICENSE](LICENSE).
