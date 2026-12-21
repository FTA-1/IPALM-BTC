# IPALM BTC 2026 — Original Eight-Filter Baseline

Data audit: PASS · 101952 M5 candles · 2026-01-01T00:00:00.000Z to 2026-12-20T23:59:59.999Z

## Signal funnel

| Measure | Result |
|---|---:|
| M5 closes evaluated | 101473 |
| 8/8 filters aligned | 243 |
| 8/8 rejected by swing/RR | 241 |
| Eligible signals | 2 |
| Closed outcomes | 2 |
| Open at data end | 0 |

## Filter diagnostics

| Filter | Pass | Fail | Pass rate | Single-filter blockers |
|---|---:|---:|---:|---:|
| Data integrity | 101473 | 0 | 100.00% | 0 |
| H1 bias | 59413 | 42060 | 58.55% | 0 |
| M15 agrees | 17698 | 83775 | 17.44% | 981 |
| M5 agrees | 17558 | 83915 | 17.30% | 198 |
| M15 directional sweep | 18310 | 83163 | 18.04% | 798 |
| Recent M15 structure event | 14470 | 87003 | 14.26% | 126 |
| Recent M5 structure event | 14305 | 87168 | 14.10% | 371 |
| Unmitigated same-direction M5 FVG or OB | 45431 | 56042 | 44.77% | 9 |

## Swing / RR rejection reasons

| Reason | Count |
|---|---:|
| PLANNED_RR_BELOW_2 | 189 |
| NO_OPPOSING_TARGET_PIVOT | 52 |

## FVG vs OB filter-8 ablation

| Variant | Eligible signals | Closed | Wins | Losses | Win rate | Net R |
|---|---:|---:|---:|---:|---:|---:|
| Original FVG OR OB | 2 | 2 | 2 | 0 | 100.00% | 7.3787 |
| FVG only | 2 | 2 | 2 | 0 | 100 | 7.378699 |
| OB only | 2 | 2 | 2 | 0 | 100 | 7.378699 |

These ablations keep the other seven checks and the same swing/RR gate unchanged. FVG-only and OB-only are diagnostic substitutions for the combined eighth filter, not standalone strategies.

## Performance

| Metric | Result |
|---|---:|
| Win rate | 100 |
| Expectancy | 3.689349 R |
| Profit factor | N/A |
| Net result | 7.378699 R |
| Max drawdown | 0 R |

## Caveats

- Binance BTCUSDT Spot is not Exness BTCUSD CFD.
- No spread, commission, slippage or swap included.
- OHLC same-candle ambiguity is resolved stop-first.
- Signals can overlap; no single-position restriction.
- This is one-year historical research, not a prediction or proof of profitability.
- Filter 1 is an operational data gate; single-filter blockers are counts, not proof of filter value.

Files: btc-2026-baseline-summary.json, btc-2026-rejection-ledger.csv, btc-2026-trades.csv, btc-2026-component-ablation.csv.
