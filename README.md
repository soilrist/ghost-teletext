# Ghost Teletext

Dead tech that still gets through: disaster alerts and shelters in 1 KB pages you reach by typing three digits.

> **Snapshot, not live.** Every page shows data saved at a recorded time, with its source. It is not a real-time service. Official instructions always come first.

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

## License

MIT — see [LICENSE](LICENSE).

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
