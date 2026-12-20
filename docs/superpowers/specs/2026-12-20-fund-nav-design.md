# Funds valued with the real SEC NAV

**Date:** 2026-12-20. The user asked for data to be real wherever it can be fetched, and for the rest to stay demo. Fund NAV was the clearest gap. The fund pages already read the real NAV from SEC (ก.ล.ต.) through the Worker's `/fund` route, but "my assets" only counted the money put in.

## What changed

- **`tools/fundsnap.mjs`** refreshes `js/27-secfund-snap.js` for all 23 funds in `SEC_PROJ` through the Worker's `/fund` route. It saves NAV, NAV date, NAV series, risk and 1-year figures. A fund that fails keeps its old figures.
  - Run on 2026-12-20: all 23 funds read, with NAV dates from 30 Nov to 17 Dec 2026.
- **`js/43-fundnav.js`:**
  - `fundNav(id)` uses the live NAV if the fund page read it in this visit, otherwise the saved copy.
  - `fundUnits(amt, nav)` turns money into units, to 4 decimals.
  - `fundValue(h, nav)` returns units × NAV, plus any older money that has no units.
  - `fundNavLine` gives the line shown on the buy page.
- **Buying a fund** records units at that NAV. The holding is stored as `{amt, u, ua}`; the history row keeps `q` (units), `px` (NAV) and `navDate`.
- **Assets:**
  - Fund value and gain use NAV.
  - The fund tab shows the units and the gain.
  - The summary is now titled "มูลค่ากองทุน" (fund value).
  - Funds bought before this change still count at the amount put in and show "ตามเงินที่ลง".
- **Transactions:** fund rows show "units × NAV".
- **Notes:** they say the value uses the latest SEC NAV, 1–2 business days behind, and that money and trades are simulated.

## Still demo (by the user's rule: only what can be fetched)

- **Bonds and T-bills:** not tried. The likely sources (ThaiBMA, the Bank of Thailand API) need sign-up or have terms to check.
- **Daily P/E and dividend yield:** not in the Yahoo chart data the snapshot uses. They stay "–".
- **Money, buying, selling and KYC:** simulated on purpose. Nothing real is traded.

## Checks

- `tests/fundnav.test.js`: 12 checks.
- `tests/fixes.test.js` now compares against the saved snapshot date instead of a fixed date.
- All other tests pass.
- Browser run: buying K-SET50 for 1,000 baht at NAV 38.7914 gave 25.7789 units. A unit-less older holding still shows the amount put in. Screenshots show no errors.
