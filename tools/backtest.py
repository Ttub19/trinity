"""Check the app's numbers against real market data (judges asked: are these numbers feasible, where does the model break?).

Run from the repo root:   python tools/backtest.py
Needs internet (Yahoo Finance chart data). Prints:
  1. every 5-year stretch of TDEX (ThaiDEX SET50 ETF) since 2010: yearly return bands, with and without dividends
     -> SC_HISTORY in js/30-scenario.js
  2. saving 1,000 baht a month into TDEX over the last 5 and 10 years, and the 2018 peak  -> time machine, js/32-genz.js
  3. how often the anti-FOMO card would show over the last 2 years, fixed 5%/10% rule vs the stock's own usual swing
     -> trendThresholds in js/32-genz.js
Why TDEX and not the SET index: Yahoo's ^SET.BK has no monthly data from mid-2023, and TDEX is a fund a user can buy.
"""
import json
import statistics as st
import sys
import urllib.request
from datetime import datetime, timezone, timedelta

BKK = timezone(timedelta(hours=7))
STOCKS = ['ADVANC', 'BDMS', 'CBG', 'COM7', 'CPALL', 'CRC', 'GULF', 'KBANK', 'M', 'MAJOR', 'MINT', 'OR', 'OSP', 'PTT', 'SCB', 'TISCO', 'TRUE']


def chart(sym, rng, interval):
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range={rng}&interval={interval}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (trinity-demo backtest)'})
    with urllib.request.urlopen(req, timeout=30) as r:
        res = json.load(r)['chart']['result'][0]
    q = res['indicators']['quote'][0]
    adj = (res['indicators'].get('adjclose') or [{}])[0].get('adjclose') or q['close']
    return [(datetime.fromtimestamp(t, BKK).date(), c, a) for t, c, a in zip(res['timestamp'], q['close'], adj) if c and a]


def bands(rows, col, since):
    out = []
    for i, row in enumerate(rows):
        if row[0].year < since or i + 60 >= len(rows):
            continue
        out.append((rows[i + 60][col] / row[col]) ** (1 / 5) - 1)
    b = [sum(x < 0 for x in out), sum(0 <= x < .05 for x in out), sum(.05 <= x < .10 for x in out), sum(x >= .10 for x in out)]
    return [round(v / len(out) * 100) for v in b], round(sum(out) / len(out) * 100, 1), len(out)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    m = chart('TDEX.BK', 'max', '1mo')
    months = [r[0].year * 12 + r[0].month for r in m]
    gaps = sum(1 for a, b in zip(months, months[1:]) if b - a > 1)
    print(f'TDEX monthly {m[0][0]} .. {m[-1][0]}, {len(m)} months, {gaps} gaps')
    for col, name in ((2, 'with dividends'), (1, 'price only')):
        b, avg, n = bands(m, col, 2010)
        print(f'  5-year stretches from 2010 ({name}): loss {b[0]}% | 0-5% {b[1]}% | 5-10% {b[2]}% | over 10% {b[3]}% | average {avg}%/yr | {n} stretches')
    peak = max((r for r in m if r[0].year <= 2019), key=lambda r: r[1])
    after = max(r[1] for r in m if r[0] > peak[0])
    print(f'  2018 price peak {peak[1]:.2f} ({peak[0]}); highest since {after:.2f}; now {m[-1][1]:.2f} ({(m[-1][1] / peak[1] - 1) * 100:+.1f}%)')
    for yrs in (5, 10):
        s = m[-12 * yrs:]
        for col, name in ((2, 'with dividends'), (1, 'price only')):
            units = sum(1000 / r[col] for r in s)
            paid, value = 1000 * len(s), units * s[-1][col]
            print(f'  save 1,000/month for {yrs} years ({name}): put in {paid:,}, worth {value:,.0f} ({(value / paid - 1) * 100:+.1f}%)')

    print('\nanti-FOMO card, share of trading days it shows (last 2 years): fixed 5%/10% vs own usual swing')
    for tk in STOCKS:
        c = [r[1] for r in chart(tk + '.BK', '3y', '1d')]
        old = new = days = 0
        for i in range(max(len(c) - 480, 272), len(c)):
            w = c[i - 250:i + 1]
            d = [abs(w[k] / w[k - 1] - 1) * 100 for k in range(1, len(w))]
            mo = [abs(w[k] / w[k - 21] - 1) * 100 for k in range(21, len(w))]
            day, month = (c[i] / c[i - 1] - 1) * 100, (c[i] / c[i - 21] - 1) * 100
            old += abs(day) >= 5 or abs(month) >= 10
            new += abs(day) >= max(5, 3 * st.median(d)) or abs(month) >= max(10, 2 * st.median(mo))
            days += 1
        print(f'  {tk:7} fixed {old / days:4.0%}   own swing {new / days:4.0%}')


if __name__ == '__main__':
    main()
