# BTC 2026 First Baseline Replay — Interpretation

## Run result
- GitHub Actions workflow: IPALM BTC 2026 Historical Replay
- Run ID: 50921107573
- Job result: success
- Dataset: Binance Spot BTCUSDT M5
- Range: 2026-01-01 00:00:00 UTC through 2026-12-20 23:59:59.999 UTC
- Dataset audit: 101,952 candles, zero missing intervals, zero duplicates.
- Evaluated M5 closes after warm-up: 101,473.

## Setup funnel
- 8/8 filter alignments: 243.
- 7/8 alignments: 2,483.
- 6/8 alignments: 7,285.
- 5/8 or fewer: 91,462.
- Of 243 eight-filter alignments, 241 did not have valid confirmed swing levels and/or planned RR >= 2.
- Eligible historical signals: 2.

This means the eight-filter alignment was not the final trade gate. The swing-based stop/target and minimum 2:1 RR requirement rejected 241 of the 243 full alignments (99.18%).

## Most frequent filter failures
| Filter | Failed M5 evaluations |
|---|---:|
| Recent M5 structure event | 87,168 |
| Recent M15 structure event | 87,003 |
| M5 agrees with H1 | 83,915 |
| M15 agrees with H1 | 83,775 |
| M15 directional sweep | 83,163 |
| Unmitigated same-direction M5 FVG or OB | 56,042 |
| H1 bias established | 42,060 |
| Data integrity | 0 |

These are overlapping failures, not independent rejection causes.

## Sole-filter blockers
Cases where exactly one of the eight checks failed:
- M15 agrees: 981
- M15 directional sweep: 798
- Recent M5 structure event: 371
- M5 agrees: 198
- Recent M15 structure event: 126
- Unmitigated FVG or OB: 9
- H1 bias: 0
- Data integrity: 0

## Two eligible signals
Both were SELL signals on 2026-09-09 UTC and both reached their target:
1. 20:35 UTC — entry 78,310.01; SL 78,340.01; TP 78,150; planned RR 5.3337; result +5.3337R.
2. 20:40 UTC — entry 78,277.61; SL 78,340.01; TP 78,150; planned RR 2.0450; result +2.0450R.

Both trades exited on the same M5 candle and shared the same target. They overlap and should be treated as one market-move episode, not two independent confirmations.

## Performance — descriptive only
- Closed signal records: 2
- Wins: 2; losses: 0
- Observed win rate: 100% (2/2; statistically inadequate sample)
- Net result: +7.378699R across overlapping records
- Mean result: +3.689349R per closed record
- Profit factor: undefined because there were no losing records.
- Maximum drawdown: 0R in this two-record sample.

These numbers are not evidence of a reliable edge. The sample is too small, the two records overlap, and the simulation excludes Exness CFD pricing, spread, commissions, swap and slippage.

## Validation and limitations
- The replay uses completed candles only and derives M15/H1 from complete UTC M5 bars.
- The optimized market-structure implementation was compared against the live structure function on 100 deterministic synthetic 300-candle windows with no mismatches.
- The optimized FVG and OB status calculations were compared against the live functions on 80 deterministic synthetic windows with no mismatches.
- Same-M5-candle stop/target ambiguity is resolved conservatively as stop first.
- The historical 60-second live settling delay is replaced by deterministic completed-timeframe alignment.
- This is a 2026 in-sample diagnostic, not out-of-sample validation and not a live trading recommendation.

## Next research step
Do not loosen the original eight filters. First investigate why 241/243 full alignments fail the swing/RR gate. Then implement separately labelled independent FVG, OB, liquidity and structure tests, followed by selected combinations. Preserve the original baseline unchanged.

## FVG vs OB component ablation

The combined eighth filter was split diagnostically without changing the other seven checks or the swing/RR gate:
- FVG was available and unmitigated in 36,243 evaluations.
- OB was available and unmitigated in 33,216 evaluations.
- Both were available in 24,028 evaluations.
- Neither was available in 56,042 evaluations.
- Replacing the combined OR filter with FVG-only produced 234 full-filter alignments.
- Replacing it with OB-only produced 194 full-filter alignments.
- Both FVG-only and OB-only produced the same 2 eligible signals as the original OR rule.

This means the two qualifying signal records passed both component variants; neither component independently added a different eligible trade in this dataset. The two records remain one overlapping September market-move episode. The sample is too small to conclude FVG or OB is better.

## Exact breakdown of the 241 swing / RR rejections

The replay now records the reason instead of grouping all failures together:
- 189 were rejected because planned reward-to-risk was below 2:1 (78.42%).
- 52 were rejected because no confirmed opposing M5 target pivot existed (21.58%).
- No full eight-filter alignment was rejected for a missing stop pivot or invalid positive risk/reward calculation in this dataset.

This identifies the minimum-RR threshold as the largest final trade gate in the 2026 sample. It does not justify lowering the 2:1 requirement; any alternative RR threshold must be tested as a separately labelled experiment and validated out of sample.
