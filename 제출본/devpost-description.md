# Ghost Teletext — Devpost description (English)

> Status: draft. Category: **Resurrection**. No measured numbers exist yet (`docs/measurements.json` is not created), so this text quotes none; it states only build limits, labelled as limits. When measurements exist, fill "Accomplishments" from that file only.

## Tagline
Dead tech that still gets through — disaster alerts and shelters in 1 KB pages you reach by typing three digits.

## Inspiration
In March 2025 wildfires hit Gyeongbuk, Korea. News reports said mobile service degraded across several counties, partly from power cuts and damaged lines. When networks are crowded or damaged, a heavy app or map is the first thing to stall. Teletext, the 1970s text service, had the opposite design: a fixed 40×24 character screen, eight colours, three-digit page numbers. We asked whether that old shape fits the worst day of the network.

## What it does
Ghost Teletext is a static web app. Type three digits and a page opens: 110 alert messages, 150 shelter areas, 190 items put on hold, 199 sources and saved times. Every page shows its source and the time the data was saved. It is a **snapshot, not a live feed**, and it says so on screen; official instructions always come first.

- **Case replay (pages 200–249):** the 14 real emergency alert messages that Yeongdeok County received on 2025-03-25, verbatim and in time order, from the Ministry of the Interior and Safety dataset (CC BY 4.0).
- **On hold (page 190):** anything without a source URL, saved time and hash is not shown as fact. We show why it is held.
- **Offline copy:** after the first screen loads, all pages are saved on the device and open without a connection.
- **Accessibility:** keyboard only, large text (901), high contrast (902), English/Korean (903), reduced motion (904). The flashing attribute of old teletext is not used.

## How we built it
Spec-driven with Kiro. `.kiro/steering/` holds the rules (what the product must never claim, size budgets, file layout) and `.kiro/specs/` holds requirements, design and tasks. Implementation was handed to Kiro CLI one task at a time; an automated loop wrote docs, ran checks and refused to hand-code when Kiro was unavailable. Each Kiro call, including failed ones, is logged in `docs/kiro-usage.md`. Details are in our separate Kiro usage write-up.

Technical limits the build enforces (limits, not measurements): one page file ≤ 1,024 bytes, `index.html` ≤ 8,192 bytes gzipped, one request to the first screen, zero external requests at runtime. A line over 40 columns fails the build.

## Challenges we ran into
- Making each page fit 1,024 bytes and 40 columns, including Korean text where each character takes two columns.
- Staying honest: the shelter list is a partial, older sample, and some data we wanted (temporary shelters) needed an account, so that page says "no data".
- Kiro CLI calls that were too large ran out of time and wrote nothing; splitting into one small task per call fixed it. We also reached the monthly Kiro usage limit and recorded it rather than coding around it.

## Accomplishments that we're proud of
- A source and a saved time on every page, and a hold page instead of guesses.
- The case replay uses original messages only, with no jokes or ghost voice on those pages.
- Measured numbers (page weight, load on throttled networks) will appear on page 800 and in the README only after they are measured; until then page 800 shows `NOT MEASURED`.

## What we learned
Small, concrete instructions beat big ones when working with an agent. A constraint that is checked by the build (size, columns, banned colours) does more than a rule that is only written down. And "I don't know" is a better page than a plausible guess.

## What's next
Test with real screen readers on real phones, add more regions and more past cases with checked sources, and measure on real crowded networks instead of an imitation.

## Why Resurrection
Teletext is a dead technology: broadcasters switched it off. We bring back its strongest ideas — tiny fixed pages, numbers instead of search, readable on the weakest screen — for a job modern apps do badly when networks are jammed. It is not nostalgia; the old design limits are the feature.

## Built with
Kiro (steering, specs, CLI), HTML/CSS/JavaScript, Node.js, Playwright, data from data.go.kr (Ministry of the Interior and Safety), USGS, NWS.
