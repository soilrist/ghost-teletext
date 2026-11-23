# Requirements — page-viewer

## Introduction
The page viewer draws one teletext-style page on a 40x24 character grid and lets the user move
between pages by typing three digits. It is the core of Ghost Teletext: everything else
(settings, data, offline) is reached through it. Source of truth: `docs/DESIGN.md` sections 4.1
to 4.3 and 6.1.

## Glossary
- **Page file**: a UTF-8 text file in GT1 format (see design.md), at most 1,024 bytes.
- **Cell**: one grid position. A wide (East Asian Wide/Fullwidth) character occupies 2 cells.
- **Colour marker**: `{r} {g} {y} {m} {c} {w}`; occupies one blank cell and sets the text colour
  to the end of the row.
- **Shell**: `dist/index.html` with inline CSS, JS and page 100.
- **Entry buffer**: the 0 to 2 digits typed so far.

## Requirement 1 — Page file parsing
**User story:** As a builder, I want a strict page format, so that broken pages never reach users.

1. WHEN a page file starts with a meta line `GT1 <number> <sub>/<total> <status> <retrieved> <source-id>` THE SYSTEM SHALL parse it into number, subpage, total, status, retrieved time and source id.
2. WHEN the status is not one of `ok`, `hold`, `archive`, `static` THE SYSTEM SHALL reject the file with an error naming the file and the reason.
3. WHEN the page number is outside 100-999 THE SYSTEM SHALL reject the file.
4. WHEN a file has more than 20 body rows between the title row and the colour-key row THE SYSTEM SHALL reject the file.
5. WHEN the last row is not four `NNN Label` entries separated by `|` THE SYSTEM SHALL reject the file.
6. THE SYSTEM SHALL expose parsing as a pure function usable under Node without a DOM.

## Requirement 2 — Build-time budgets
**User story:** As a resident on a congested network, I want every page to be tiny, so that it loads.

1. WHEN a page file is larger than 1,024 bytes (UTF-8) THE SYSTEM SHALL fail the build with exit code != 0 and print the file name and its size.
2. WHEN any row is wider than 40 cells (wide characters counted as 2, colour markers as 1) THE SYSTEM SHALL fail the build and print file, row number and width.
3. WHEN a row contains the marker `{b}` THE SYSTEM SHALL fail the build (blue text is forbidden).
4. WHEN `dist/index.html` exceeds 8,192 bytes gzip THE SYSTEM SHALL fail the build.
5. WHEN all checks pass THE SYSTEM SHALL print `BUILD OK pages=<n> shell_gz=<bytes> max_page=<bytes>` as the last line and exit 0.
6. THE SYSTEM SHALL build without any network access.

## Requirement 3 — Grid rendering
**User story:** As a user, I want the page drawn as a clear 40x24 grid, so that it reads like teletext.

1. WHEN a page is shown THE SYSTEM SHALL render 24 rows: row 0 header (`P<number>`, app name, date and time), row 1 title, rows 2-21 body, row 22 status, row 23 colour keys.
2. WHEN a row contains a colour marker THE SYSTEM SHALL render one blank cell in its place and apply that colour to the rest of the row only.
3. WHEN a row contains wide characters THE SYSTEM SHALL keep column alignment by giving each wide character 2 cells.
4. WHEN the page status is `hold` THE SYSTEM SHALL show the text `ON HOLD` in the status row (never colour alone).
5. WHEN the page status is `ok` or `archive` THE SYSTEM SHALL show the source id and retrieved time in the status row.
6. WHEN the viewport is 360 CSS px wide THE SYSTEM SHALL fit all 40 columns without horizontal scrolling.
7. THE SYSTEM SHALL use no images and no web fonts.

## Requirement 4 — Three-digit navigation
**User story:** As an older adult, I want to reach any page by pressing three digits, so that I need nothing else.

1. WHEN the user types a digit (keyboard or on-screen keypad) THE SYSTEM SHALL append it to the entry buffer and show the buffer in the header (for example `P1__`).
2. WHEN the buffer reaches three digits forming a number 100-999 THE SYSTEM SHALL navigate to that page and clear the buffer.
3. WHEN the first digit typed is `0` THE SYSTEM SHALL ignore it.
4. WHEN 10 seconds pass with an incomplete buffer THE SYSTEM SHALL clear the buffer.
5. WHEN the user presses Backspace or the on-screen `C` key THE SYSTEM SHALL remove the last digit.
6. WHEN the requested page does not exist THE SYSTEM SHALL show `PAGE <n> NOT FOUND`, keep the previous page number in history, and offer page 100.
7. WHEN the URL hash is `#NNN` on load or changes THE SYSTEM SHALL show page NNN; WHEN the page changes THE SYSTEM SHALL update the hash.
8. WHEN the shell first loads without a hash THE SYSTEM SHALL show page 100 from inline content with no additional request.

## Requirement 5 — Keys beyond digits
**User story:** As a user, I want previous/next and four shortcut keys, so that I can browse without typing.

1. WHEN the user presses ArrowRight or the on-screen next key THE SYSTEM SHALL go to the next subpage, or to the next existing page number after the last subpage.
2. WHEN the user presses ArrowLeft or the on-screen previous key THE SYSTEM SHALL go to the previous subpage or previous existing page.
3. WHEN the user presses `R`, `G`, `Y`, `C` or the matching on-screen colour key THE SYSTEM SHALL navigate to the page number assigned to that key in row 23.
4. THE SYSTEM SHALL label each colour key with its page number and text, not colour alone.
5. THE SYSTEM SHALL give every on-screen key a touch target of at least 48x48 CSS px and a visible focus outline.

## Requirement 6 — Screen-reader mirror
**User story:** As a screen-reader user, I want the page read as plain text, so that the grid does not get in the way.

1. THE SYSTEM SHALL hide the visual grid from assistive technology (`aria-hidden="true"`).
2. WHEN a page is shown THE SYSTEM SHALL write the same content, without colour markers, into an `aria-live="polite"` region starting with `Page <number>. <title>`.
3. THE SYSTEM SHALL expose the on-screen keys as `<button>` elements with accessible names.

## Requirement 7 — Failure states
1. WHEN a page file cannot be fetched and a saved copy exists THE SYSTEM SHALL show the saved copy and the text `NO SIGNAL - showing saved copy` in the status row.
2. WHEN a page file cannot be fetched and no saved copy exists THE SYSTEM SHALL show a retry message and keep digit entry working.
