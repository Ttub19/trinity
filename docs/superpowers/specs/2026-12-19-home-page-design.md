# Home page: mixed layout

**Date:** 2026-12-19. **Status:** built on branch `home-redesign`. The user picked the mixed mockup earlier the same day.

## Why

The old home page was one long scroll:

- a full 3-step beginner card
- a 3-slide banner
- 12 stock rows
- a 10-row glossary

New users had to scroll a long way to see what matters. Judges found the "about the project" notes in the middle of the app's own content.

## What changed (js/13-home.js, js/38-home.js, css/home2.css)

- **Header:** a balance pill ("เงินจำลอง ฿2,000") opens Assets. The avatar opens the profile.
- **Kept:** the headline, the search and the category chips. The chips moved up under the search.
- **Beginner path:** one card with a progress bar (0–3) and one "next step" button.
  - The next step is the quiz, then demo buys (n / 3), then how to open a real account.
  - The close button still hides it for good.
- **Brands:** 2-column cards.
  - Each card shows the brand name, ticker, price, change, the risk flag chip and a "จำลอง" tag when the price is a demo price.
  - Brands the visitor picked in onboarding come first.
  - The first 6 show, then "ดูอีก 6 แบรนด์".
  - Searching or picking a category shows every match and hides the button.
- **"วันนี้มีอะไร":** two small cards side by side, replacing the banner and the 10-row glossary.
  - The clip card opens the PTT clip.
  - The word-of-the-day card shows one glossary word per day. Tapping it opens the explanation, with "ดูคำอื่น" for the next word.
- **"เกี่ยวกับโปรเจกต์ (สำหรับกรรมการ)":** folded at the bottom, on phones only, as before. A computer shows the notes beside the phone.

## Not changed

- The quiz and compare banner slides are gone from home. The quiz is the path's first step. The compare screen is still reachable from each stock card.
- Search aliases, the tour (now points at `#stocklist [data-open]`), the stock card and the buy flow are unchanged.

## Checks

- `tests/home.test.js` (18 checks): brand order, when the list is collapsed, word-of-the-day stepping, and path states.
- All other tests pass.
- Headless Chrome at 390 px: top, full page, expanded with the word open, search "เซเว่น", dark and English. No errors.
