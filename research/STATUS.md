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
- [ ] Chronological replay engine.
- [ ] Original eight-filter signal and rejection ledger.
- [ ] Swing SL / opposing swing TP / minimum 2:1 RR simulation.
- [ ] Trade outcome report and filter diagnostics.
- [ ] Independent and combination strategy experiments.

## Important
No strategy performance result has been calculated yet. The dataset being uploaded is not a backtest result. Keep the live `main` branch, `index.html`, live signal engine and local signal journal unchanged until the separate research implementation is reviewed.
