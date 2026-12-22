# BTC 2026 Research — Build Status

## Completed
- [x] Isolated branch: `research-v2-btc-2026`
- [x] Binance Spot BTCUSDT M5 historical data imported for 2026-01-01 through 2026-12-20 UTC.
- [x] Twelve monthly CSV partitions committed under `research/data/`.
- [x] Dataset manifest created.
- [x] Monthly imports validated for expected row count, timestamp ordering/alignment, duplicates, finite OHLC values and OHLC consistency.
- [x] Isolated JavaScript data loader added as `research-engine-v2.js`; syntax compilation passed.

## Dataset
- Symbol: BTCUSDT Spot (not Exness BTCUSD CFD).
- Timeframe stored: M5.
- Total M5 candles: 101,952.
- Derived expected M15 candles: 33,984.
- Derived expected H1 candles: 8,496.
- Range: 2026-01-01 00:00 UTC to 2026-12-20 23:59:59.999 UTC.

## Not yet completed
- [ ] Browser runtime test of the GitHub-hosted loader.
- [x] Chronological BTC 2026 replay runner added and executed on GitHub Actions.
- [x] Original eight-filter signal and rejection ledger generated.
- [x] Swing SL / opposing swing TP / minimum 2:1 RR simulation completed.
- [x] Trade outcome report and filter diagnostics generated.
- [ ] Independent and combination strategy experiments.

## Important
No strategy performance result has been calculated yet. The dataset being uploaded is not a backtest result. Keep the live `main` branch, `index.html`, live signal engine and local signal journal unchanged until the separate research implementation is reviewed.

## First baseline replay (21 Dec 2026)
- GitHub Actions run 50921107573 completed successfully.
- 101,952 M5 candles audited; zero gaps and duplicates.
- 101,473 M5 closes evaluated after timeframe warm-up.
- 243 eight-filter alignments; 241 rejected by missing swing levels and/or planned RR below 2:1.
- 2 eligible SELL records, both from the same overlapping market move; both hit target.
- Observed 100% win rate is only 2 records and is not statistically meaningful.
- Full interpretation: `research/reports/btc-2026-first-run-analysis.md`.
- Do not modify live `main`, live engine or journal based on this small sample.

### FVG / OB filter-8 ablation
- FVG-only substitution: 234 full-filter alignments and 2 eligible signals.
- OB-only substitution: 194 full-filter alignments and 2 eligible signals.
- Original FVG OR OB: 243 full-filter alignments and 2 eligible signals.
- Both variants produced the same two eligible signal records; the sample does not show one component outperforming the other.
- Detailed component metrics are in `research/reports/btc-2026-baseline-summary.json` and `research/reports/btc-2026-component-ablation.csv`.

### Exact swing / RR rejection breakdown
- Of 241 eight-filter alignments rejected by the trade-level gate, 189 had planned RR below 2:1 (78.42%).
- 52 had no confirmed opposing M5 target pivot (21.58%).
- No full alignment was rejected for missing stop pivot or invalid positive risk/reward.
- Do not lower the 2:1 requirement based on this in-sample result; any threshold change must be a separately labelled experiment.


## Independent event-ledger phase (22 Dec 2026)
- [x] Event-ledger specification committed as `research/EVENT_LEDGER_SPEC.md`.
- [ ] Implement independent FVG event and lifecycle ledger.
- [ ] Implement independent OB event and lifecycle ledger.
- [ ] Implement deduplicated M15 liquidity-sweep ledger.
- [ ] Implement M5/M15 structure-break ledger.
- [ ] Add deterministic synthetic tests and baseline-output regression checks.
- [ ] Run the event-ledger workflow and review the generated reports.

The specification fixes event creation/availability timestamps, pivot confirmation, lifecycle transitions, deduplication, and output schemas before implementation. No event-ledger performance results exist yet. The original baseline and live engine remain unchanged.
