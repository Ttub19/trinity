# Assets page redesign (mixed layout)

Date: 2026-12-19 · For the 23 Dec pitch · Size: small change (one screen, `portScreen()` in `js/24-port.js`)

## Why

The Assets page today opens with three look-alike promo cards, then a "by type" list that repeats the tabs,
then recent transactions. What the user actually holds is two scrolls down, and the overview never names a
single holding. The team compared it with a real broker app (Dime!) and wants a page that feels as familiar
as a real app but still tells Trinity's own story: start from brands you use, and learn what to do next.

## Approaches considered

- **A, follow the reference app:** type chips, a summary card (value, cost, day change, P/L), a sortable
  holdings table with % of portfolio. Familiar, but nothing in it is Trinity's.
- **B, brand-first:** donut of the mix, one "what next" card, holdings named by brand with the reason the
  user gave when buying. On-story, but fewer numbers.
- **Mixed (picked by the user):** B's structure on the overview, A's numbers added to it, A's table on
  each type tab.

## Design

**Overview (tab `all`), top to bottom**
1. Header "ทรัพย์สินของฉัน", eye button that hides every amount (shows `••••`), "เงินจำลอง" chip.
2. Type chips: ทั้งหมด · เงินสด · หุ้น · กองทุน · ทอง (replace the current segmented control).
3. Summary card: donut of cash/stock/fund/gold, total value with "(ราคาปิด <asof>)", "~ ต้นทุนรวม",
   dashed divider, "% เปลี่ยนจากวันก่อน", "กำไรของที่ถืออยู่ % (บาท)".
4. One "ทำอะไรต่อดี" card, first match wins:
   - allocation quiz done and stock share is more than 10 points off the plan → say so, link to `alloc`;
   - December and no ThaiESG/RMF fund held → tax fund reminder, link to the tax fund screen;
   - quiz not done → invite to the allocation quiz;
   - journal entries due → existing "due" message, link to journal.
5. "ของที่ถืออยู่": one list of every holding across types, sortable by value (default) or P/L.
   Row: icon, brand name + ticker (stocks) or plain-language name + code (funds), sub line
   "◔ x% · reason" (stocks/gold, from the journal when present) or "◔ x% · risk n/8" (funds),
   value and P/L on the right. Cash is the last row with a "+ เติม" button.
6. Small tool chips: ออมอัตโนมัติ · ย้อนเวลา · จัดพอร์ต (same targets as today's three cards).
7. Data note (existing disclaimer text).

Recent transactions and the "อื่นๆ" group leave the overview: the "ธุรกรรม" screen and the journal stay
reachable from the chips/profile as today.

**Type tabs (cash, stock, fund, gold)**
- Summary card in A's shape with a border in the type's colour (`al-*` colours already in the CSS).
- Sort row + table header ("n หุ้น · มูลค่า (บาท) · % กำไร"), rows as in A, brand name next to the ticker.
- Fewer than 3 holdings: a dashed card under the table inviting the next step ("ดูหุ้นแบรนด์ที่ใช้",
  "ดูกองทุน", "ซื้อทอง"). Zero holdings: the existing empty card, with a "ลงทุนเลย" button.

## Numbers and rules

- Day change: stocks only, from `LIVE.th[sym]` (`c`, `p`) weighted by value. Funds have no daily NAV and gold
  has no previous price, so they are left out of the day change, and the card says "เฉพาะหุ้น".
- Fund value stays "ตามเงินที่ลง" (no NAV yet), as today.
- P/L shows a dash, not "+0.00 (0.00%)", while cost equals value on the day of purchase.
- Eye state persists in `LS` (`trinity.hide.v1`). Sort choice lives in `state`.
- No new data sources, no Worker changes. TH and EN strings both added to `js/i18n-port.js`.

## Non-goals

- No new screens, no real NAV, no change to buying flows or the wallet.
- No copying of the reference app's branding, colours or icons.

## Correction

The negative cash seen during review came from a test script that bypassed the balance check; the app's buy
flows already block it. No fix needed.

## Left to the builder

Exact spacing and type sizes (follow existing tokens in `css/`), donut as inline SVG, test updates in
`tests/` for the sort, the "what next" rule order and the eye toggle.
