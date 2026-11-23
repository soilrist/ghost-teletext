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
