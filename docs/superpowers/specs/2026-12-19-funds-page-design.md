# Funds page: mixed layout

**Date:** 2026-12-19. **Status:** built on branch `funds-redesign`. The user picked the mixed mockup earlier the same day.

## Why

The old page had 5 kind chips that wrapped onto two lines. Each fund row showed only its code and risk. Most of the funds in the list had closed, so a newcomer had to read through closed funds to find one they could buy. Nothing compared the funds on return or fee.

## What changed (js/41-funds.js, css/funds2.css, js/14-funds.js)

- **Goal cards** scroll sideways. Old `fv` values still work (`general` maps to `all`, `easy` to "เริ่ม 500").
  - **มีแบรนด์ที่ใช้:** index funds whose index holds the brands you watched, opened recently or picked in onboarding. The funds with most of your brands come first. Each row names the brands, e.g. "มี AIS, 7-Eleven, MK สุกี้".
  - **ลดภาษีปีนี้:** ThaiESG and RMF, with a countdown of days left to 31 Dec (13 on 19 Dec, 9 on the pitch day). The tax calculator now shows only here.
  - **เริ่ม 500:** funds with a 500-baht minimum.
  - **พักเงินระยะสั้น:** fixed-term bond funds.
  - **ทั้งหมด:** every fund, plus the "what is an index" glossary.
- **Comparison table:**
  - **Fund:** code, tax tag, status, and what it holds in plain words. This is the biggest item in the SEC factsheet, e.g. "หุ้น 99%" or "ตราสารหนี้ 81%".
  - **Risk:** a 1–8 bar, green for 1–4, amber for 5–6, red for 7–8.
  - **1-year return:** from NAV in `js/27-secfund-snap.js`, or "–" when we have none.
  - **Fee:** the actual total fee a year from `data/factsheet.json`, or "–".
- **Sort:** lowest risk (default), 1-year return or lowest fee. Funds without the number go last.
- **"ซ่อนกองปิดขาย":** on by default. It shows how many are hidden. When a goal has no open fund, a note says to turn the switch off.
- **Source line:** SEC Open Data, Oct–Nov 2026, with "past returns do not tell the future".

## Not changed

The fund detail page, the buy flow, the watch tab and the factsheet card.

## Checks

- `tests/funds2.test.js` (21 checks): days left, plain holdings, fee and return, the sort rules, brand matching and old goal names.
- All other tests pass.
- Headless Chrome at 390 px, no errors, in 5 states:
  - brand goal, with and without recent brands
  - tax goal with the calculator
  - all funds with closed funds shown, sorted by return (dark)
  - English "start with 500"
