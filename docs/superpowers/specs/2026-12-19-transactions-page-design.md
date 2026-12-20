# Transactions page and demo selling

**Date:** 2026-12-19. **Status:** built on branch `tx-redesign`. The user asked for a page listing every buy and sell, and picked the mixed mockup. The scope and placement below are the defaults proposed then.

## Why

The app had no way to sell. The old "ธุรกรรม" list mixed money moves and buys, showed only the amounts, and said nothing about why a user bought.

## Decisions (defaults, stated to the user before building)

- **Selling covers stocks and gold only.** Funds have no daily NAV in the demo, so a fund sale price would be made up.
- **The new page replaces the old "ธุรกรรม" screen** (`txScreen`, opened from Assets and the account page). It is not a 6th nav tab.
- **Realised gain uses the average cost of what you hold.**
  - Stocks sell at today's closing price.
  - Gold sells at the shop's buy-back price (`LIVE.gold.barBuy`).
  - There are no fees or tax in the demo, and the page says so.

## What changed (js/42-tx.js, css/tx2.css)

- **Buys now store the unit price** (`px`) on the history row (`js/24-port.js`). Older rows work the price out from amount ÷ units.
- **Sell button:** an "ขาย" pill beside each stock and gold row on the Assets Stocks and Gold tabs.
- **Sell screen:**
  - Shows units held, average cost and today's sell price.
  - Quantity input with half / all buttons. Stocks are whole shares.
  - A live preview of cash received and realised gain.
  - If the buy had a written reason, it asks "is this still true?" (ยังจริงอยู่ / ไม่จริงแล้ว), with a short tip for each answer. The answer is saved on the sell row.
- **The sale itself:**
  - Cash goes up, and units and cost go down at average cost.
  - A holding sold to zero is removed.
  - One row `{k:'sell', a, t, id, q, px, gain, still}` is added to the history.
- **Transactions screen:**
  - A 3-box summary for the chosen month: bought, sold and realised gain, plus cash now.
  - Filters: all / buy / sell / money in-out, then all types / stocks / funds / gold, then month chips once there are 2 or more months.
  - Rows are grouped by day. Each shows units × price, the realised gain on sells, the buy reason on buys, and on sells the "reason still true" answer.
  - A link to auto-save (DCA) at the bottom.
- **Elsewhere:** the account history page shows sells as money in. The AI bar is hidden on the sell screen.

## Checks

- `tests/tx2.test.js` (27 checks):
  - quote, sell maths at average cost, partial and full sale
  - refusing too many, zero or fractional shares
  - gold at the buy-back price, with a loss
  - month list, month summary, filters and the unit price fallback
- All other tests pass.
- Headless Chrome at 390 px, no errors:
  - the Assets stock tab with the sell button
  - the sell screen with "not true any more"
  - sale done
  - the transactions list after a sale
  - gold sell (dark)
  - English buy filter
- Smoke run over every main screen on the full stack.

## Update 2026-12-20: match the picked mockup

The user pointed out that the built page did not look like the "mixed" mockup they had picked. The screen now follows that mockup:

- **Top bar:** title plus an "ออมอัตโนมัติ ›" pill. The big DCA card at the bottom and the cash line are gone.
- **Filters:** two rows of small chips.
  - Row 1: all / buy / sell / money in-out.
  - Row 2: stocks / funds / gold, plus a month dropdown on the right. Tap a pressed asset chip again to show all types.
- **Rows:** no icon circle.
  - Left side: "ซื้อ" or "ขาย" in colour, the ticker in bold, the brand muted, then units × price.
  - Right side: the amount, then either "กำไร +14.00 (+3.0%)" or "ซื้อเพราะ…".
  - Fund rows say "รอราคา NAV". Money rows read "+ เติมเงินจำลอง".
- **Sell rows answered later:** a sell row that has a buy reason but no answer yet shows "เหตุผลตอนซื้อยังจริงไหม? ตอบ ›". Tapping it shows the reason and yes / no buttons. The answer is saved on the history row.
- **New helpers:** `txGainPct` and `txSetStill`, both tested.
