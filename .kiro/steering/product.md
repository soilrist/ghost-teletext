# Product — Ghost Teletext

## What it is
Ghost Teletext resurrects 1980s teletext (a broadcast text service you browsed by typing a
three-digit page number) as an ultra-light static web app for disasters. When mobile networks
are congested, people can still read emergency alerts and shelter information because every
page is at most 1,024 bytes of text.

Kiroween 2026 category: **Resurrection** (dead technology brought back to solve a current problem).

## Who it is for
- Residents in a disaster area on a slow or congested network.
- Older adults who struggle with apps, maps, and logins. The whole interface is "type 3 digits".

## Product pillars (every change must strengthen one of these)
1. **Light, and proven with numbers.** Hard byte budgets enforced by the build. Published numbers
   are measured values only; goals and measurements are never mixed.
2. **Usable by anyone.** Digits-only operation, large text, high contrast, keyboard-only,
   screen-reader support.
3. **Trustworthy.** Every page shows its source and retrieval time. Anything without a source is
   not shown as fact; it goes to an "ON HOLD" page.

## Honest framing (do not violate)
- The public demo is a **snapshot**, never described as "live" or "real-time".
- It complements official channels; it never claims to replace them. Page 100 and 199 say
  "Official instructions come first."
- The case-replay pages (200s) reproduce real alert texts verbatim. No invented scenes, no
  victim names or photos, no "this app would have saved lives" claims.
- Tone: disaster pages are plain and calm. Ghost/Halloween flavour is limited to the app name and
  the test page (888).

## Look
Genre only: 40x24 character grid, 8 colours, block characters, three-digit page numbers, four
colour keys. Never copy the name, logo, header design, page layout or colour scheme of any real
broadcaster's teletext service.

## Out of scope
Push notifications, location tracking, maps, accounts, servers or databases, user-submitted
reports, any API that needs a key, languages other than English and Korean.

## Page map
| Pages | Content |
|---|---|
| 100, 101 | Index, how to use |
| 110-139 | Alerts (latest snapshot) |
| 150-179 | Shelters by region |
| 190 | Items on hold (unverified) |
| 199 | Sources, licences, retrieval times |
| 200-249 | Case replay: one real disaster day |
| 300-309 | World earthquakes (public feed) |
| 800 | Measurements |
| 888 | Test page |
| 900-904 | Settings (901 large text, 902 high contrast, 903 language, 904 reduced motion) |
