# Ghost Teletext — Devpost description (English)

> Category: **Resurrection**. This text describes only what is in the repository and the demo today. Planned items are listed under "What's next", not as features. No measured performance numbers are quoted; the only numbers are build limits and counts from `docs/kiro-usage.md`.

- Repository: https://github.com/soilrist/ghost-teletext
- Demo: https://soilrist.github.io/

## Tagline
Dead tech, brought back: a teletext viewer for the web — 1 KB pages on a 40×24 grid that you open by typing three digits.

## Inspiration
In March 2025 wildfires hit Gyeongbuk, Korea. News reports said mobile service was disrupted in the area, partly from power cuts and damaged lines. When networks are crowded or damaged, a heavy app or map is the first thing to stall. Teletext, the 1970s text service, had the opposite design: a fixed 40×24 character screen, eight colours, three-digit page numbers. We asked whether that old shape fits the worst day of the network, and started by rebuilding the screen itself.

## What it does
Ghost Teletext is a static web app that shows plain-text pages the way a teletext set did. What works today:

- **Three-digit navigation.** Type three digits (keyboard or the on-screen keypad) and the page opens. `#NNN` links work too. Backspace removes a digit; an unfinished entry clears after 10 seconds.
- **The 40×24 grid.** Eight colours, block characters, and wide Korean characters that take two columns.
- **A page that does not exist says so.** Type 777 and you get `PAGE 777 NOT FOUND` in the same teletext shape, with the way back to 100.
- **Built pages:** 100 index, 101 help, 110 alerts, 150 shelters, 199 sources, 888 test card, 900–904 settings — in English and Korean (23 page files in the build).
- **Accessibility settings, one number each:** 901 large text, 902 high contrast, 903 language (English/Korean), 904 reduce motion. Type the number again to switch it. Settings stay on the device. A hidden text copy of each page is provided for screen readers. The flashing attribute of old teletext is not used.
- **Offline copy.** A service worker caches the shell and the page bundle, so pages open again without a connection after the first load.

What it does **not** do yet, stated plainly: pages 110 and 150 are placeholders that read "No current alerts in snapshot" and "No shelter data in snapshot". No alert or shelter data is shown anywhere in the app today. The index still lists planned pages 190, 200 and 300; typing them opens the not-found page. Official instructions always come first, and the pages say so.

## How we built it
Spec-driven with Kiro. `.kiro/steering/` (3 files) holds the rules: what the product must never claim, the size budgets, the file layout. `.kiro/specs/` holds four specs — `page-viewer`, `accessibility-settings`, `offline-cache`, `data-snapshot` — each with requirements, design and tasks. Implementation was handed to Kiro CLI one task at a time by an automated loop that wrote docs and ran the checks but was not allowed to write implementation code itself. Every Kiro call, including the failed ones, is a row in `docs/kiro-usage.md` (32 rows, 35 CLI invocations), and code commits carry a `Tool: Kiro` trailer. Kiro also wrote two hook files in `.kiro/hooks/` (build on page save, unit tests on viewer save).

Limits the build enforces (limits, not measurements): one page file ≤ 1,024 bytes, `index.html` ≤ 8,192 bytes gzipped, a line over 40 columns fails the build.

## Challenges we ran into
- **The Kiro quota ran out mid-build.** We hit the usage limit three times; the third time, on 2026-12-01, the monthly quota was gone while Kiro was starting the task that turns saved data into pages. Our rule was that Kiro writes the implementation, so we did not hand-write Kiro's part to fill the gap. We chose to ship the verified core — viewer, settings, offline copy — and to say clearly what is missing.
- **Big instructions ran out of time.** A Kiro CLI call that asked for logic, wiring, unit tests and browser tests together ran for about nine minutes and wrote no files. One small task per call fixed it.
- **Fitting 1,024 bytes and 40 columns**, including Korean text where each character takes two columns.
- **Hooks:** the two hook files exist, but when we tested from the non-interactive CLI the hook did not fire. We could not confirm them running in the IDE, so we do not claim they ran.

## Accomplishments that we're proud of
- The viewer works end to end with keyboard only or keypad only, in two languages, and offline after the first load. The last full browser-test run recorded in our log passed 87 checks.
- Size and width limits are enforced by the build, not by a promise.
- An empty page says it is empty. We did not fill 110 or 150 with sample data to look finished.
- The Kiro log is complete, including 4 failed rows and 15 hand-edited lines.

## What we learned
Small, concrete instructions beat big ones when working with an agent. A constraint that the build checks (size, columns) does more than a rule that is only written down. And plan the agent quota like any other budget: we spent ours on a solid core and tests, and ran out before the data pages.

## What's next
None of the following is built yet:

- **Wiring the saved data into pages.** Raw snapshots (Korean emergency alert history, Korean civil-defence shelter list, USGS earthquakes) and the fetch scripts for the two Korean sources are in the repo, with source URL, saved time and hash recorded, but no page shows them yet.
- **Case replay (pages 200+):** the 14 emergency alert messages Yeongdeok County received on 2025-03-25, verbatim and in time order. The messages and an unofficial, still unreviewed English translation are saved in the repo; the pages are not built.
- **On-hold page 190** for anything without a source, saved time and hash.
- **Earthquake pages (300+).**
- **Measurements page 800** and measured numbers (page weight, load time on a throttled network). Nothing has been measured yet.
- **GitHub Actions deploy.** The demo is a hand-deployed copy of the build output.
- Tests with real screen readers on real phones.

## Why Resurrection
Teletext is a dead technology: broadcasters switched it off. We bring back its strongest ideas — tiny fixed pages, numbers instead of search, readable on the weakest screen — as a working web viewer with modern additions the original never had: offline copy, large text, high contrast, two languages. It is not nostalgia; the old design limits are the feature.

## Built with
Kiro (steering, specs, hooks, CLI), HTML/CSS/JavaScript, Node.js, service worker, Playwright, fast-check. Data saved for later pages: data.go.kr (Ministry of the Interior and Safety), USGS.
