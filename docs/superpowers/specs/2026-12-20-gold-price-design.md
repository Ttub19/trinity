# Real gold price from the Gold Traders Association

**Date:** 2026-12-20. The user asked for the gold price to come from สมาคมค้าทองคำ (the Gold Traders Association). The other option was a world gold price converted to baht.

## How it works

- **`tools/gold-gta.mjs`** reads the association home page (https://www.goldtraders.or.th/) with one request. It takes the latest announcement:
  - bar buy and bar sell (96.5%)
  - jewelry tax base and jewelry sell
  - change from the previous announcement and from the day before
  - announcement date and time; the Buddhist year is turned into an ISO date
  - announcement number
  
  `parseGta(html)` returns null when the wording is missing or a number is outside 10,000 to 200,000 baht.
- **`tools/snapshot.mjs`** saves the result as `gold` in `data/eod-meta.json`, with the source and the fetch time.
  - If the page cannot be read, it keeps the previous gold price and still saves the stocks.
  - `node tools/snapshot.mjs --gold-only` refreshes only the gold price. The association updates its price several times a day.
- **The app:** `realGold()` in `js/25-data.js` checks the record and replaces the demo gold.
  - Gold is then marked as real (`sim:false`).
  - Labels name the source and the announcement time. This covers the market gold tab, the buy-gold page and the data notes.
  - Without a good record, gold stays demo and is labeled as before.

## Things to know

- The price is a saved copy. It is not live, and it changes only when the snapshot is run again.
- The association's `robots.txt` allows all agents on `/` but blocks AI crawlers, and its content signal says `ai-train=no`. This tool is the team's own script: one request when run, no crawling, the source named on screen. Anything beyond the hackathon demo should get the association's OK.
- Demo gold already bought in a browser keeps its old cost (50,100). Its value now uses the real buy-back price.

## Checks

- `tests/gold.test.mjs`: 11 checks against a made-up page.
- `tests/realdata.test.js`: gold from the meta is marked real, and broken records are refused.
- Headless Chrome screenshots of the gold tab, the market overview, buying gold and English dark mode.
