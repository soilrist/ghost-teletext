# Tasks — accessibility-settings

Do one task per request. Tick the checkbox when its checks pass. Every task ends with
`npm run build && npm test` (plus `npm run e2e` from task 2 on) passing.

- [x] 1. Add settings state module and unit tests
  - Export `readSettings`, `writeSettings`, `toggleSetting`, `settingKey`, `isSettingPage`,
    `settingLabel` from `src/viewer.js` as pure functions (no DOM access).
  - `readSettings()` returns the four-field `Settings` object; default for `gt-reduced-motion`
    is determined by a `prefersReducedMotion` parameter (boolean) so it can be tested without a
    DOM.
  - `writeSettings` swallows `SecurityError` silently.
  - `toggleSetting(s, n)` flips the correct field for pages 901-904; language toggles `en`↔`ko`.
  - Create `tests/unit/settings.test.mjs`: one test per exported function, round-trip test for
    write/read, and properties P7-P9 from design.md using `fast-check`.
  - _Requirements: 1.5, 1.6, 6.1-6.4_

- [x] 2. Write the GT1 setting page files
  - Create `pages/en/901.txt`, `pages/en/902.txt`, `pages/en/903.txt`, `pages/en/904.txt` and
    their Korean counterparts `pages/ko/901.txt` … `pages/ko/904.txt` in GT1 format.
  - Each page body must include: the setting name, the placeholder token `{VAL}`, the
    confirm-toggle instruction, and a one-line description of the effect.
  - Verify all eight files pass build budgets (≤ 1,024 bytes, rows ≤ 40 cells).
  - `{VAL}` is treated as a 3-cell-wide token for width-budget purposes in the build
    (stripped before checking, as noted in design.md).
  - _Requirements: 1.1, 1.4, 2.1-2.5, 3.1-3.5, 4.1-4.5, 5.1-5.5_

- [x] 3. Wire settings into the viewer on startup
  - In `src/viewer.js` DOM layer: on `DOMContentLoaded`, call `readSettings(prefersReducedMotion)`
    where `prefersReducedMotion` is read from `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.
  - Implement `applySettings(s, rootEl)`: toggle CSS classes `large-text`, `high-contrast`,
    `lang-ko`, `reduced-motion` on `rootEl`.
  - Call `applySettings` immediately after `readSettings` and after every `writeSettings`.
  - E2E: reload the page after programmatically setting `localStorage['gt-large-text'] = '1'`;
    assert the `<html>` element has class `large-text` before any interaction.
  - _Requirements: 1.6, 6.1-6.4_

- [x] 4. Implement the confirm-toggle flow in `route()`
  - Extend `route(n)` in `src/viewer.js`: when `n === currentPage` and `isSettingPage(n)`,
    call `toggleSetting`, `writeSettings`, `applySettings`, and `announceSettingChange` before
    rendering; otherwise display the setting page without toggling.
  - `announceSettingChange(settings, n)` writes a short phrase to `#sr` (for example
    `"Large text: ON"`).
  - E2E: navigate to 901, assert no toggle; navigate to 901 again, assert `large-text` class
    is now present on `<html>` and `#sr` contains `"Large text: ON"`.
  - _Requirements: 1.2, 1.3, 1.5, 7.1, 7.2_

- [x] 5. Add CSS for large-text, high-contrast, and reduced-motion modes
  - Add rules to `src/viewer.css` as described in design.md:
    - `.large-text #grid`: `font-size: 24px`, `white-space: pre-wrap`, `overflow-wrap: anywhere`.
    - `.large-text .cell-wide`: `display: inline`.
    - `.high-contrast .r, .m, .c, .g`: `color: #ffffff`.
    - `.reduced-motion *`: `transition: none !important; animation: none !important`.
  - E2E (desktop and mobile): with `large-text` class present, a body cell's computed
    `font-size` is ≥ 24 px; with `high-contrast` class, a `.r` span has `color = rgb(255,255,255)`.
  - _Requirements: 2.1, 2.2, 3.1, 5.2_

- [x] 6. Implement the `{VAL}` placeholder substitution
  - In `renderPage` (or a wrapper), before writing cells, replace `{VAL}` in body rows of
    setting pages 901-904 with the string returned by `settingLabel(settings, pageNumber)`.
  - Ensure `{VAL}` is stripped (or replaced) before `rowWidth` checks so it does not cause
    spurious budget failures; document this in a comment.
  - Unit test: `renderPage` called with a mock setting-page object containing `{VAL}` renders
    the correct live value and contains no literal `{VAL}` string.
  - _Requirements: 1.1, 1.4_

- [ ] 7. Language routing and fallback
  - Extend `pageUrl` to accept the current language from `settings.language`.
  - When the language is toggled (page 903 confirm), call `route(currentPage)` after
    `applySettings` to reload the current page in the new language.
  - When the preferred-language file returns a 404, fall back to the other language and set
    the status row text to `EN ONLY` (or `KO ONLY`).
  - Create fixture pages `tests/fixtures/pages/en/201.txt` and omit the Korean counterpart to
    test the fallback path.
  - E2E: toggle language to Korean; a page that has a Korean version shows Korean text; a page
    that has only English shows the English version and the status row contains `EN ONLY`.
  - _Requirements: 4.1-4.5_

- [ ] 8. Header clock and reduced-motion
  - Modify the clock tick loop in `src/viewer.js` so that when `settings.reducedMotion` is
    true the seconds field is omitted from the header and the interval is 60 000 ms; when false
    the seconds are shown and the interval is 1 000 ms.
  - The toggle takes effect on the next tick; no manual reset or re-registration is needed.
  - E2E: with reduced-motion ON, the header row contains the time without seconds (matches
    `/^\d{2}:\d{2}$/` not `/\d{2}:\d{2}:\d{2}/`); with it OFF, seconds are present.
  - _Requirements: 5.1, 5.4_

- [ ] 9. High-contrast mode: ON HOLD text guarantee
  - On pages with `hold` status, `renderPage` already writes `ON HOLD` in the status row
    (Requirement 3.4 of page-viewer). Verify that this text remains visible when
    `high-contrast` class is applied (white text on black passes WCAG AA).
  - Add an E2E assertion: with `high-contrast` ON, navigate to a hold-status fixture page;
    the status row contains the string `ON HOLD`; no cell in the grid has a colour other than
    white or yellow (check computed `color` for all `.r`, `.g`, `.m`, `.c` spans).
  - _Requirements: 3.2, 3.3_

- [ ] 10. Screen-reader and touch-target checks for settings pages
  - E2E: on pages 901-904 the `#sr` live region starts with `"Page 90N. "` on first visit.
  - E2E: all `<button>` elements on settings pages have a bounding box ≥ 48×48 px.
  - E2E: each button has a non-empty accessible name that includes the setting name.
  - E2E: focused button has a visible outline (computed `outline-width` > 0 and
    `outline-style` ≠ `none`).
  - Run `@axe-core/playwright` on pages 901 and 902 with the high-contrast and large-text
    classes active; assert 0 violations.
  - _Requirements: 7.1, 7.3, 7.4, 8.1, 8.2_
