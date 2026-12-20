# Trade tools: set-price orders, candles, selling funds, 1-day chart

**Date:** 2026-12-20. The user dropped the separate trading-practice idea and asked for only the four missing pieces, built into the app as it is.

## What was added

1. **Orders at a set price (limit orders)** for Thai stocks with real daily prices (`js/44-orders.js`).
   - The buy and sell screens have a switch between "ราคาล่าสุด" (latest price, as before) and "ตั้งราคาเอง" (set my price).
   - A price that can be met now (buy at or above the latest price, sell at or below it) trades now at the latest price.
   - Any other price becomes a waiting order:
     - It is checked only against trading days **after** the latest day the app had when it was placed.
     - A buy fills when a day's low reaches the price, at the lower of that day's open and the price.
     - A sell fills when a day's high reaches the price, at the higher of the open and the price.
   - A buy order sets aside price × shares + fee; a sell order sets aside the shares. Both can be cancelled on the Activity page, which lists waiting orders at the top.
   - Orders are checked each time new daily prices load (`js/25-data.js` calls `ordSettleNow`).
     - Because prices change only when the team runs `tools/snapshot.mjs`, an order placed now is checked after the next update.
     - An order is cancelled if the money or shares are gone by then.
   - Filled rows show "ตั้งราคา {p}".
2. **Candlestick chart** on stock pages: a line/candles switch.
   - 1 month and 6 months use daily candles; 1 year uses weekly candles.
   - Uses the real open, high, low and close now kept in `LIVE.hist`.
3. **Selling funds** at the latest SEC NAV (`js/42-tx.js`).
   - Only units bought at a real NAV can be sold.
   - Money put in before NAV was used stays as it was.
   - The note says a real fund sells at the NAV of the business day ordered and pays 1–5 business days later.
4. **1-day chart.** `tools/snapshot.mjs` now also saves `data/intraday.json` (5-minute prices of every Thai stock on the latest trading day, Yahoo Finance).
   - To fetch it alone for the saved day: `node tools/snapshot.mjs --intraday-only`.
   - Stock charts get a "1 วัน" tab, with a dashed line at the previous close.
   - It says plainly that this is past data, not live prices.

Also fixed: on the public site some labels still said "SETSMART, team use only" for real Yahoo closes (buy screen, stock page buy bar, comparison note, share picture). They now say real close.

## Not done

- Live prices during the day. The site is static and has no market data licence; intraday is the latest trading day, saved once.
- Order types other than limit (stop, good-till-date). Orders stay open until filled or cancelled.
- Set-price orders for funds (funds trade at NAV only), gold, or demo-data stocks.

## Checks

- `tests/trade.test.js`: 34 checks covering:
  - candles and weekly bars
  - 1-day path
  - fund sell
  - fill rules, money and share hold, settle, auto-cancel
  - the intraday file check
- `tests/realdata.test.js`: open, high and low are kept; the intraday file is for the latest day and is read.
- All tests pass.
- Headless Chrome run:
  - placed a buy at 49.50 and a sell at 53.00
  - added two later trading days
  - both orders filled at the expected prices
  - sold a fund at NAV
  - no page errors
