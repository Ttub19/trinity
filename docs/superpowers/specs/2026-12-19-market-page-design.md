# Market page: mixed layout

**Date:** 2026-12-19. **Status:** built on branch `market-redesign`. The user picked the mixed mockup earlier the same day.

## Why

The old page had 5 tabs. Three of them repeated the same mover lists (popular, most traded, gainers, losers). There was no search, so a user who knows "เซเว่น" had no way to find it from Market.

## What changed (js/40-market.js, css/market2.css, js/11-market.js)

- **Search:**
  - Finds Trinity brands (including Thai words such as เซเว่น or กาแฟ), any SET100 symbol or company name we have, and US stocks (Apple, เทสลา).
  - Brands come first, up to 8 results.
  - Tapping a brand opens its card. Other results open the plain quote page.
- **Index strip** (scrolls sideways): SET, SET50, gold bar and S&P 500. Each item shows "จำลอง" when the price is demo data. Tapping one opens its detail page.
- **"แบรนด์ที่คุณใช้":** up to 6 tiles from watched stocks, then recently opened ones. When there are none, it shows "แบรนด์ยอดนิยมวันนี้", ranked by traded value. The header counts how many are up and how many are down.
- **"หุ้นที่น่าดูวันนี้":** one list with chips for ขึ้นแรง, ลงแรง, ซื้อขายสูง, ปันผลสูง and หุ้นสหรัฐฯ.
  - **ปันผลสูง** uses the full-year dividend per share from each Trinity stock card, divided by today's closing price.
  - Half-year payments and totals given in million baht are skipped, so TRUE is not listed.
  - ADVANC's 10.4% includes its special dividend, as the card says.
- **"ดูตลาดอื่น":** tiles for gold, bonds, US stocks and Thai indexes. These open the existing detail pages (unchanged bodies), with a back bar to the overview instead of tabs.
- **Funds closing within 3 days:** kept below the tiles.
- **Kept:** sources and disclaimer at the bottom. Gold and bond keep their demo labels.

## Checks

- `tests/market2.test.js` (22 checks): search, the dividend yield rules, "brands you use" and the up/down count.
- All other tests pass.
- Headless Chrome at 390 px: overview, dividend chip, search "ptt", gold detail, US detail (dark) and English with recent brands. No errors.
