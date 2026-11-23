# How we used Kiro — Ghost Teletext

All numbers below come from `docs/kiro-usage.md` (one row per Kiro call, counted by command on 2026-11-23). Nothing here is rounded up.

## The rule we set for ourselves
An automated agent loop writes the docs, but **it is not allowed to write implementation code**. Every line of code, test and build script goes through `kiro-cli chat --no-interactive --trust-all-tools "<instruction>"`. Each instruction names the spec and task number, says "follow .kiro/steering", says "mark the task checkbox", forbids `git commit` and forbids editing `docs/`, `loop/`, `tools/`. If a call fails twice, the loop stops and records a blocker instead of coding by hand (a hand edit is allowed only up to 5 lines, and the line count is logged).

## What is in `.kiro/`
- **Steering** (3 files): `product.md`, `tech.md`, `structure.md` — what the product must never claim, the size budgets (page ≤ 1,024 bytes, shell ≤ 8,192 bytes gzip), where files go.
- **Specs**: `page-viewer` (requirements in EARS form, design, tasks). **Honest note: the first spec was written by the human during planning, before any Kiro call.** Later specs are meant to be drafted by Kiro and checked by the loop against the design doc; at the time of writing only `page-viewer` exists.
- **Hooks**: not created yet (`.kiro/hooks/` is empty at the time of writing). Planned: rebuild-and-check-budget on page save.

## Numbers (from `docs/kiro-usage.md`)
- Logged calls: **9 rows**, **11** CLI invocations in total (one row can cover several retries).
- Rows that passed: **7**. Rows that failed: **2** (one timeout, one usage-limit error).
- Hand edits by the loop after Kiro: **2 lines** in total (a font-size fix in the grid task).
- Time-outs: the build-limits task needed 3 calls (two ran out of time), and the first navigation attempt ran out of time with no files written.
- On 2026-11-23 the monthly usage limit was reached and every later Kiro task is waiting; we did not switch to hand-coding.

## The instruction that worked best
Navigation, part 1 — small, concrete, tells Kiro to skip exploration, names exact function and event shapes, and ends with a command that must pass. Passed in about 5 minutes 15 seconds, 3 files changed, 0 hand lines (commit `f5ef3c3`):

> Part 1 of task 6 (Three-digit navigation) in .kiro/specs/page-viewer/tasks.md. Follow .kiro/steering and requirements 4.1-4.8 in requirements.md and 'Entry state machine' in design.md. START WRITING CODE IMMEDIATELY; do not run baseline tests or explore beyond src/viewer.js, src/viewer.css, design.md. Do ONLY this: (1) in src/viewer.js add a pure exported entryReducer(state, event), state {buf, page}, events {type:'digit',d}|{type:'back'}|{type:'timeout'}|{type:'goto',n}; returns {state, navigate} where navigate is a number when 3 digits complete (leading 0 ignored, buffer cleared), else null. Add it to module.exports and window.GhostTeletext. (2) wire the browser: keydown 0-9 and Backspace, a 10 s timeout that clears the buffer, header row 0 showing buffer like 'P1__' while typing, route(n) that fetches 'p/en/<n>.txt' (relative URL) and renders with parsePage/renderPage, hashchange and initial #NNN handling, updating location.hash on navigation, not-found screen with text 'PAGE <n> NOT FOUND' plus an offer of page 100 (previous page number stays), no extra request on first load without a hash. Keep existing exports. (3) tests/unit/entry.test.mjs with node:test cases: leading 0 ignored, three digits navigate and clear, back removes last digit, timeout clears, goto sets page. Add pages/en/101.txt as a valid GT1 page (same style as pages/en/888.txt, meta 'GT1 101 1/1 static - -'). Do NOT write e2e tests yet. Do not run git commit; do not edit docs/, loop/, tools/, .githooks/, CLAUDE.md. Finish by running: npm run build && npm test (must pass).

## The instruction that failed
The same task asked for everything at once (logic, wiring, unit tests, e2e tests). Kiro ran for about 9 minutes 20 seconds, hit our timeout, and **wrote 0 files**:

> Implement task 6 (Three-digit navigation) of .kiro/specs/page-viewer/tasks.md, following requirements 4.1-4.8 and 7.2 in requirements.md and the 'Entry state machine' in design.md. Follow .kiro/steering. Work in src/viewer.js (add pure exported entryReducer(state, event) with events digit/back/timeout/goto, plus keyboard handling for 0-9 and Backspace, hash routing #NNN on load and hashchange, route(n) that fetches p/en/<n>.txt relative to the page (inline page 100 first, no extra request on first load without hash), not-found screen showing 'PAGE <n> NOT FOUND' and an offer of page 100, 10 s buffer timeout, header row showing the entry buffer like P1__), src/viewer.css only if needed, tests/unit/entry.test.mjs (unit tests for entryReducer: leading 0 ignored, 3 digits navigate and clear, back, timeout), and tests/e2e/nav.spec.mjs (typing 8,8,8 shows page 888; #101 deep link opens page 101 - add a small pages/en/101.txt GT1 page if none exists; typing 7,7,7 shows 'PAGE 777 NOT FOUND'; a leading 0 is ignored). Keep the existing exports and keep window.GhostTeletext. Keep the shell under 8192 bytes gzip and each page under 1024 bytes. Mark the task 6 checkbox in tasks.md when done. Do not run git commit; do not edit docs/, loop/, tools/, .githooks/, CLAUDE.md. Before finishing run: npm run build && npm test && npm run e2e and make sure all pass.

**Lesson:** one task per call, a clear "do ONLY this", and "start writing immediately" — big mixed instructions run out of time without output. The same lesson showed up in the build-limits task (3 calls, two timeouts).

## What we would tell another team
1. Put the budget numbers (bytes, requests) in steering, so Kiro sees them every call.
2. End each instruction with the exact command that must pass; check it yourself afterwards.
3. Log every call (time, files changed, hand-edited lines). The log is what makes the numbers above checkable.
