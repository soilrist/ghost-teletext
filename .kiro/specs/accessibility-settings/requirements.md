# Requirements — accessibility-settings

## Introduction
Pages 901-904 let users adjust four appearance and motion settings that make Ghost Teletext
usable for people with low vision, low contrast tolerance, non-English language preference, or
sensitivity to motion. Each setting page shows the current value when visited; pressing the same
three-digit number a second time toggles the value ("confirm to change" pattern that prevents
accidental edits). All four values are stored in `localStorage` only. Source of truth:
`docs/DESIGN.md` section 4.7.

The settings interact with the grid viewer but contain no server calls, no cookies, and no
analytics. They are reached identically to any other page — by typing three digits — so no
additional navigation mechanism is required.

## Glossary
- **Setting page**: one of pages 901-904 that displays and controls a single preference.
- **Active value**: the value currently stored in `localStorage` for a given setting key; the
  default is "off" except for 904 (reduced motion) which defaults to "on" when
  `prefers-reduced-motion` is detected.
- **Confirm-toggle pattern**: the first visit to a setting page shows the current value without
  changing it; re-entering the same page number toggles the value and shows the new value.
- **Large-text mode** (page 901): glyphs rendered at ≥ 24 CSS px; content reflows one line at a
  time instead of maintaining the fixed 40-column grid; colour attribution is kept per original
  grid row.
- **High-contrast mode** (page 902): only white (`#ffffff`) and yellow (`#ffff00`) text are
  shown on the black background; all other colours are remapped to white; hold/status information
  that was conveyed by colour is also written as text.
- **Language setting** (page 903): switches between `en` (English, default) and `ko` (Korean);
  navigating to any page after a language change loads the same page number from the other
  language bundle if available, or falls back to the other language with a status-row notice.
- **Reduced-motion mode** (page 904): the second-counter of the header clock is hidden; CSS
  transitions and animations are disabled; enabled by default when the browser reports
  `prefers-reduced-motion: reduce`.
- **`localStorage` key**: one of `gt-large-text`, `gt-high-contrast`, `gt-language`,
  `gt-reduced-motion`.
- **Wide character**: an East Asian Wide or Fullwidth code point that occupies 2 grid cells
  (same definition as in the page-viewer spec).
- **`aria-live` region**: the `<div id="sr">` element that mirrors page content for screen
  readers, announced with `aria-live="polite"`.

## Requirement 1 — Setting page structure
**User story:** As a user who needs an accessibility aid, I want each settings page to show me
the current state clearly before I change anything, so that I never toggle a setting by accident.

1. WHEN the user navigates to page 901, 902, 903, or 904 THE SYSTEM SHALL display the page in
   the standard 40×24 grid with the active value of that setting written in the body text.
2. WHEN the user navigates to a setting page THE SYSTEM SHALL NOT change the active value.
3. WHEN the user is already on a setting page and re-enters the same three-digit number THE
   SYSTEM SHALL toggle the active value and redisplay the page reflecting the new value.
4. WHEN a setting page is displayed THE SYSTEM SHALL show the active value as the word `ON` or
   `OFF` (or `ENGLISH` / `KOREAN` for page 903) in plain text — never by colour alone.
5. WHEN the active value changes THE SYSTEM SHALL write the updated value to `localStorage`
   under the key defined in the Glossary.
6. THE SYSTEM SHALL read all four setting values from `localStorage` on startup before rendering
   the first page.

## Requirement 2 — Large-text mode (page 901)
**User story:** As a user with low vision, I want text at least 24 px tall and content that
reflows to my screen width, so that I can read without zooming.

1. WHEN large-text mode is ON THE SYSTEM SHALL render body text at a minimum of 24 CSS px
   regardless of viewport width.
2. WHEN large-text mode is ON THE SYSTEM SHALL reflow content one line at a time (soft-wrap)
   rather than maintaining the fixed 40-column grid.
3. WHEN large-text mode is ON and a grid row contains a colour marker THE SYSTEM SHALL apply
   that row's colour to the entire reflowed line, preserving the per-row colour attribution.
4. WHEN large-text mode is ON THE SYSTEM SHALL continue to enforce the standard 40-cell hard
   budget at build time — large-text mode is a rendering change only.
5. WHEN large-text mode is OFF THE SYSTEM SHALL render the page in the normal 40×24 fixed grid.

## Requirement 3 — High-contrast mode (page 902)
**User story:** As a user who struggles to read low-contrast colours, I want only white and
yellow text, so that every character is clearly visible against the black background.

1. WHEN high-contrast mode is ON THE SYSTEM SHALL remap all text colours except white
   (`#ffffff`) and yellow (`#ffff00`) to white.
2. WHEN high-contrast mode is ON and a page has `hold` status THE SYSTEM SHALL display the
   text `ON HOLD` visibly in the body or status row in addition to any colour indicator.
3. WHEN high-contrast mode is ON THE SYSTEM SHALL ensure no information is conveyed by colour
   alone anywhere in the grid or the status row.
4. WHEN high-contrast mode is OFF THE SYSTEM SHALL render all six allowed text colours normally.
5. WHEN high-contrast mode is ON THE SYSTEM SHALL still pass the WCAG AA contrast requirement
   (≥ 4.5:1) for all visible text; white and yellow on black both satisfy this.

## Requirement 4 — Language setting (page 903)
**User story:** As a Korean-speaking resident, I want to switch the whole app to Korean, so that
I can read emergency instructions without translation.

1. WHEN the language is set to `ko` and the user navigates to any page N THE SYSTEM SHALL load
   `dist/p/ko/N[.S].txt` if it exists.
2. WHEN the language is set to `ko` and no Korean file exists for page N THE SYSTEM SHALL load
   the English file and display a notice in the status row reading `EN ONLY`.
3. WHEN the language is set to `en` THE SYSTEM SHALL load `dist/p/en/N[.S].txt` as normal.
4. WHEN the language setting is toggled THE SYSTEM SHALL immediately reload the current page in
   the new language without requiring additional digit input.
5. THE SYSTEM SHALL store the language preference as the two-letter code `en` or `ko` under the
   key `gt-language` in `localStorage`.

## Requirement 5 — Reduced-motion mode (page 904)
**User story:** As a user sensitive to motion, I want the clock seconds and all transitions
off by default when my device says so, so that the app does not trigger discomfort.

1. WHEN reduced-motion mode is ON THE SYSTEM SHALL stop updating the seconds field in the
   header row; the header SHALL still show hours and minutes.
2. WHEN reduced-motion mode is ON THE SYSTEM SHALL remove or set to `0s` all CSS transitions
   and animations in the viewer.
3. WHEN the browser media query `prefers-reduced-motion: reduce` is active on first load and
   no value is stored in `localStorage` THE SYSTEM SHALL default reduced-motion mode to ON.
4. WHEN reduced-motion mode is OFF THE SYSTEM SHALL update the header clock every second and
   apply normal CSS transitions.
5. THE SYSTEM SHALL never produce any flashing or rapidly alternating content regardless of the
   reduced-motion setting value.

## Requirement 6 — Persistence and defaults
**User story:** As a returning user, I want my settings remembered, so that I do not have to
re-enter them every time.

1. THE SYSTEM SHALL persist all four settings in `localStorage` only — no cookies, no server
   calls, no analytics events.
2. WHEN no value is stored for `gt-large-text`, `gt-high-contrast`, or `gt-language` THE SYSTEM
   SHALL treat the setting as OFF, OFF, and `en` respectively.
3. WHEN no value is stored for `gt-reduced-motion` THE SYSTEM SHALL determine the default from
   `prefers-reduced-motion` as specified in Requirement 5.3.
4. WHEN `localStorage` is unavailable (for example in a private-browsing context that blocks
   it) THE SYSTEM SHALL apply default values silently without throwing an error.

## Requirement 7 — Screen-reader announcements
**User story:** As a screen-reader user, I want setting changes announced immediately, so that
I know my action had an effect.

1. WHEN the user navigates to a setting page THE SYSTEM SHALL write the page number, title, and
   current value to the `aria-live="polite"` region, starting with `Page <number>. <title>`.
2. WHEN a setting is toggled THE SYSTEM SHALL write the new value to the `aria-live="polite"`
   region as a short phrase, for example `Large text: ON` or `Language: Korean`.
3. THE SYSTEM SHALL keep the visual grid `aria-hidden="true"` for setting pages as it does for
   all other pages.
4. THE SYSTEM SHALL expose all on-screen setting controls as `<button>` elements with accessible
   names that include the setting name and current value.

## Requirement 8 — Touch targets and focus
**User story:** As a user with limited dexterity, I want large tap targets and a clear focus
outline on every interactive element of the settings pages.

1. THE SYSTEM SHALL give every on-screen button on settings pages a minimum touch target of
   48×48 CSS px.
2. THE SYSTEM SHALL show a visible focus outline on every interactive element when navigated by
   keyboard or switch access.
3. THE SYSTEM SHALL not rely on hover-only states to convey information or provide interaction
   on settings pages.
4. WHEN large-text mode is ON the touch-target minimum of 48×48 CSS px SHALL still be satisfied.
