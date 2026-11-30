# Design — accessibility-settings

## Overview
Four settings pages (901-904) are static GT1 page files that the viewer renders normally.
All behavioural logic lives in `src/viewer.js` as pure functions (no DOM) plus a thin DOM
layer that reads/writes `localStorage` and applies CSS classes to the root element.

```
pages/en/901.txt  902.txt  903.txt  904.txt
pages/ko/901.txt  902.txt  903.txt  904.txt
        |
        v (build.mjs, same path as other pages)
dist/p/en/901.txt  ...
dist/p/ko/901.txt  ...
        |
        v (viewer.js, runtime)
<html class="large-text high-contrast lang-ko reduced-motion">
```

No new files are needed in `scripts/`; settings are purely a viewer concern. The build treats
900-series pages exactly like any other static page.

## localStorage schema
Four keys, all stored as the string `"1"` (on) or `"0"` (off), except `gt-language` which
stores `"en"` or `"ko"`:

| Key | Type | Default | Condition for ON |
|---|---|---|---|
| `gt-large-text` | `"0"` / `"1"` | `"0"` | always off unless toggled |
| `gt-high-contrast` | `"0"` / `"1"` | `"0"` | always off unless toggled |
| `gt-language` | `"en"` / `"ko"` | `"en"` | n/a — two-state string |
| `gt-reduced-motion` | `"0"` / `"1"` | see note | on when `prefers-reduced-motion: reduce` and no stored value |

Reads happen once on `DOMContentLoaded`, before the first `route()` call. Writes happen
immediately when a setting is toggled.

## Modules added to `src/viewer.js`
All new exports are pure functions (no DOM access):

| Function | Signature | Purpose | DOM? |
|---|---|---|---|
| `readSettings()` | `() -> Settings` | reads all 4 keys from localStorage with defaults | no (pure re localStorage) |
| `writeSettings(s)` | `(Settings) -> void` | writes all 4 keys; swallows SecurityError | no |
| `applySettings(s, rootEl)` | `(Settings, Element) -> void` | toggles classes on `<html>` | yes |
| `isSettingPage(n)` | `(number) -> boolean` | returns true for 901-904 | no |
| `settingKey(n)` | `(number) -> string` | maps 901->'gt-large-text', etc. | no |
| `toggleSetting(s, n)` | `(Settings, number) -> Settings` | returns new Settings with key n flipped | no |
| `settingLabel(s, n)` | `(Settings, number) -> string` | returns human-readable string for aria-live | no |

```ts
type Settings = {
  largeText: boolean;
  highContrast: boolean;
  language: 'en' | 'ko';
  reducedMotion: boolean;
}
```

## Confirm-toggle flow
The viewer tracks whether the last page number entered equals the currently displayed page number.
This state is already present in the entry state machine (`{buf, page}`).

```
navigate(901) and page != 901  ->  display 901, do NOT toggle, set page = 901
navigate(901) and page == 901  ->  toggle gt-large-text, re-render 901, announce change
```

This reuses `entryReducer` unchanged. The toggle check is done in `route()`:

```js
function route(n) {
  const isConfirm = (n === currentPage) && isSettingPage(n);
  if (isConfirm) {
    settings = toggleSetting(settings, n);
    writeSettings(settings);
    applySettings(settings, document.documentElement);
    announceSettingChange(settings, n);   // writes to #sr
  }
  // load and render page n as normal
  currentPage = n;
}
```

## CSS classes and their effects
Applied to `<html>` by `applySettings`:

```css
/* large-text mode */
html.large-text #grid {
  font-size: 24px;             /* minimum; actual may be larger */
  white-space: pre-wrap;       /* reflow within row divs */
  overflow-wrap: anywhere;
}
html.large-text .cell-wide {
  display: inline;             /* drop 2ch override; let text flow */
}

/* high-contrast mode */
html.high-contrast .r,
html.high-contrast .m,
html.high-contrast .c,
html.high-contrast .g { color: #ffffff; }
/* .y (yellow) and .w (white) are unchanged */

/* language toggle: handled by route(), not CSS */

/* reduced-motion mode */
html.reduced-motion * {
  transition: none !important;
  animation: none !important;
}
/* clock seconds: viewer checks this class before scheduling */
```

No existing CSS rules are removed; the new rules are additive overrides.

## Language routing
`route(n)` already resolves page files. Add a helper:

```js
function pageUrl(n, sub, lang) {
  const s = sub > 1 ? `.${sub}` : '';
  return `dist/p/${lang}/${n}${s}.txt`;
}
```

On language change (`toggleSetting` for page 903), `route(currentPage)` is called immediately
after `applySettings` to reload the current page in the new language. The `fetch` falls back to
the other language if the preferred file returns 404, then sets status-row text `EN ONLY`.

## Header clock
The viewer's existing clock loop (setInterval 1000 ms) is modified:

```js
function tickClock() {
  const s = settings.reducedMotion;
  headerRow.textContent = formatClock(!s);  // formatClock(showSeconds)
  if (!s) setTimeout(tickClock, 1000);
  else setTimeout(tickClock, 60000);  // keep minutes updating
}
```

When `reduced-motion` is toggled, `tickClock` picks up the new value on the next tick with no
special reset needed.

## Screen-reader announcements
Setting pages use the same `#sr` live region as all other pages.

- On first visit to a setting page:
  `"Page 901. Large text. Currently OFF."`
- On toggle:
  `"Large text: ON"` (short, to avoid re-reading the whole page).

Both are written to `document.getElementById('sr').textContent`. The second write happens
inside `route()` before `renderPage`, so the screen reader announces the toggle result before
the grid updates.

## Setting page files (GT1 format, hand-written)
Each file shows: title, current state display, brief instruction, and colour keys.

Example `pages/en/901.txt` (the actual value shown is static "OFF" — the viewer overlays the
real value at render time by replacing the placeholder token `{VAL}` in body row 2 with the
live value):

```
GT1 901 1/1 static - -
{y}LARGE TEXT  P901
{w}Large text is now: {VAL}
{w}Type 901 again to toggle.
{w}Glyphs: 24px min. One line
{w}at a time. Colour per row.
100 Index|902 Hi-Contrast|903 Language|904 Motion
```

The build copies these verbatim. `renderPage` replaces `{VAL}` just before writing the grid,
using `settingLabel(settings, n)`. The `{VAL}` token does not appear in the GT1 format spec
(it is stripped before budget checks in the build to avoid false failures).

## Property-based tests
- **P7 toggleSetting idempotent:** `toggleSetting(toggleSetting(s, n), n)` equals `s` for any
  valid settings object and any n in [901, 902, 903, 904].
- **P8 readSettings defaults:** when localStorage is empty, `readSettings()` returns
  `largeText: false, highContrast: false, language: 'en'` (reducedMotion depends on media query
  mock, tested by unit example).
- **P9 settingLabel:** for any settings object and valid n, `settingLabel` returns a non-empty
  string starting with the setting name.

## Testing strategy
- Unit (`tests/unit/settings.test.mjs`, `node --test`):
  - `toggleSetting` for all four keys.
  - `settingLabel` output for on/off/language values.
  - `readSettings` with empty storage and with pre-set values.
  - `writeSettings` / `readSettings` round trip.
  - Properties P7-P9.
- E2E (`tests/e2e/settings.spec.mjs`, Playwright, Chromium, both viewports):
  - Visit 901: page renders with `OFF`, no toggle yet.
  - Type 901 again: `ON` appears; `html` has class `large-text`; font-size ≥ 24 px on a body cell.
  - Reload: setting persists (class still present).
  - Visit 902 and confirm: grid colours remapped; `ON HOLD` text present on a hold-status fixture page.
  - Visit 903 and confirm: language changes; current page reloads in Korean.
  - Visit 904 and confirm: seconds column absent from header; `reduced-motion` class on `<html>`.
  - Axe check on pages 901 and 902 fixture (via `@axe-core/playwright`): 0 violations.
  - All buttons ≥ 48×48 px; visible focus outline on each button.

## Out of scope for this spec
Service worker, offline bundle, data-driven pages, measurements.
