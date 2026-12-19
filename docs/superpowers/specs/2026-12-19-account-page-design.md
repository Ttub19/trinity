# "บัญชีของฉัน" (account page)

**Date:** 2026-12-19. **Status:** built on branch `account-redesign`. The user approved the mockup earlier the same day.

## Why

The old profile page was a long list of rows. The path to a real account, risk and security were mixed in with settings, and the terms and PDPA drafts we wrote for the judges had no way in from the app.

## What changed (js/39-account.js, css/account2.css)

- The page is still opened from the avatar (no 6th tab). The title is now "บัญชีของฉัน" / "My account". The top bar keeps its "บัญชีจำลอง" badge.
- **Path to a real account:** 3 steps with one button for the current step.
  - The steps are the beginner quiz, then 3 demo buys (n / 3), then identity check (KYC demo, `js/35-account.js`).
  - The KYC step is never marked done.
  - A note says no ID number, photo or bank account is asked for.
- **Money card:** total value (opens Assets) and cash, with top-up, withdraw and transactions.
- **Risk and security:**
  - **Risk level:** from the 4-question allocation quiz. The level shows after it is taken.
  - **PIN:** set or not set this session.
  - **Previous visit on this device:** a demo of a last sign-in line. It is stored in `trinity.seen.v1` and shown in Thai time.
  - **Linked bank:** none, since a demo account needs no bank.
  - **Install on your phone:** from the PWA branch.
- **My investing:** buy reasons, watched stocks, watched funds, auto-save and the monthly budget.
- **Settings:** one line each.
  - Theme: auto / light / dark segment.
  - Language: ไทย / EN segment.
  - Alerts: a switch.
  - The age band is kept as before.
- **Documents and data:**
  - Terms, privacy (PDPA) and manual open the drafts in `docs/` on GitHub in a new tab.
  - The AI answer log.
  - The price data source, folded.
- **Help:** ask AI, replay the tour, the investment consultant (IC) site and about.
- **Reset demo data:** kept as it was (tap twice within 5 seconds), now at the bottom in red.

## Not changed

Top-up, withdraw, history, the AI log page, KYC, PIN and allocation screens. The old profile layout stays in `js/12-profile.js` as the fallback if 39-account.js is missing.

## Checks

- `tests/account2.test.js` (12 checks):
  - last-visit text across the Thai day boundary
  - the path states
  - that the document files exist
- All other tests pass.
- Headless Chrome at 390 px: full page (light), with a holding (dark), and English. No errors.
