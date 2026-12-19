# Assets Page (mixed layout) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Assets overview and type tabs with the mixed layout the team picked.

**Architecture:** Pure data helpers go in a new `js/36-assets.js` (testable in the Node vm sandbox). `portScreen()` in
`js/24-port.js` keeps its name and is rewritten to draw from those helpers. Styles go in a new `css/assets.css`.

**Tech Stack:** static HTML/CSS/JS, global scripts, `tests/_load.js` vm sandbox.

**Spec:** `docs/superpowers/specs/2026-12-19-assets-page-design.md`

## Global Constraints

- No new data sources, no Worker changes, no build step.
- Every new top-level name must be unique across all scripts (`tests/globals.test.js`).
- Every new UI string exists in both `I18N.th` and `I18N.en` in `js/i18n-port.js` (`tests/i18n.test.js`).
- New files load with the existing `?v=20261219r5` cache-busting suffix; bump all to `r6` once at the end.
- Fund value = money put in; day change covers stocks only.

## Review Focus

- Empty portfolio (cash only): donut is one grey ring, P/L and day change show "–", next-step card still shows.
- Holding whose ticker has no `LIVE.th` entry (mock mode): day change ignores it, value uses `simPrice`.
- Eye on: no digit of any amount appears in the overview or a type tab.
- English language: chips, card and table headers all translated.
- Stock held but journal has no reason for it: the sub line shows only the % of portfolio.

---

### Task 1: Data helpers

**Files:** Create `js/36-assets.js`; Test `tests/assets.test.js`; Modify `index.html` (script tag after `35-account.js`).

**Interfaces (Produces):**
- `asHoldings(): Array<{k:'stock'|'fund'|'gold'|'cash', id, name, sub, v, c, day}>` where `v` value, `c` cost (null for fund/cash), `day` baht change today (null when unknown).
- `asTotals(rows): {v, c, inv, day, dayPct, pl, plPct, mix:{cash,stock,fund,gold}}` (`mix` in percent, sums to 100 or all 0). `pl`/`plPct` null when no row has a cost, or the gain rounds to 0.00.
- `asSort(rows, by:'value'|'pl'): rows` (new array; cash always last).
- `asNext(): {key, go}` first match of: `plan` (quiz level set and |stock% − target mid| > 10), `tax` (month 12 and no held fund with `tax`), `quiz` (no level), `due` (journal due > 0), else `null`.
- `asMoney(n, d=2): string` returns `'••••'` when `asHidden()`; `asHidden(): boolean` reads `LS` key `trinity.hide.v1`.

- [ ] **Step 1: tests** in `tests/assets.test.js` loading `js/24-port.js` is too heavy; stub `port`, `walletState`, `pxOf`, `IPOS`, `FUNDS`, `LIVE`, `journal`, `LS`, `ALLOC_A`, `allocLevel`, `allocTarget`, `allocNow`, `todayISO` via `load([...], extra)`. Assertions:
  - CPALL 20 @ 50.90 cost 1010, fund 500, gold 0.005 × 42080, cash 290 → total 2018.40, mix stock ≈ 50.4.
  - cash-only → `pl === null`, `mix.cash === 100`.
  - ticker missing from `LIVE.th` → its `day === null` and `asTotals().day` counts only priced stocks.
  - `asSort(rows,'pl')` puts the biggest gain first, cash last.
  - `asNext()` order: plan beats tax; December + no tax fund → `tax`; tax fund held + no quiz → `quiz`.
  - hidden on → `asMoney(1234.5) === '••••'`.
- [ ] **Step 2:** `node tests/assets.test.js` fails (no file).
- [ ] **Step 3:** implement; `name` for stocks = `IPOS[id].brand.split(' · ')[0]`, sub = ticker; funds name = `FUNDS[id].code`, sub = risk.
- [ ] **Step 4:** test passes; `node tests/globals.test.js` passes.
- [ ] **Step 5:** commit `feat: asset page data helpers`.

### Task 2: Screen, styles, strings

**Files:** Modify `js/24-port.js:108-173` (`portScreen`) and `bindPort` (new `[data-ashide]`, `[data-assort]`, `[data-asnext]`), `js/i18n-port.js`; Create `css/assets.css` (+ `<link>` in `index.html`).

- [ ] **Step 1:** overview per spec order: header + eye + sim chip, chips (`data-pt`), summary card with inline SVG donut (r 36, stroke 12, colours = existing `al-*`), next-step card, "ของที่ถืออยู่" list with sort toggle, tool chips (`data-as-list`, `data-tm`, `data-goalloc`), disclaimer.
- [ ] **Step 2:** type tabs: summary card bordered in type colour, sort row, table header, rows; fewer than 3 rows → dashed invite card; none → existing `emptyCard` with "ลงทุนเลย".
- [ ] **Step 3:** strings TH + EN; `node tests/i18n.test.js` passes.
- [ ] **Step 4:** run all tests: `for f in tests/*.test.js; do node $f; done` and the two `.mjs`. All pass.
- [ ] **Step 5:** commit `feat: mixed asset page layout`.

### Task 3: Check in a browser

- [ ] Screenshot at 390×844 (`portshot.mjs`): empty, with holdings, stock tab, eye on, English. Fix overflow.
- [ ] Console has no errors. Bump `?v=` to `r6`. Commit `chore: bump asset version`.
