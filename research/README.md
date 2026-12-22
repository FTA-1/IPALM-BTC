# IPALM Research Engine v2 — BTC 2026

## Scope
- Instrument: Binance Spot BTCUSDT (reference-market research data).
- Date range: 2026-01-01 00:00:00 UTC through the latest fully completed UTC day available at import time.
- Base timeframe: M5.
- M15 and H1 are aggregated from completed M5 candles, aligned to UTC boundaries.
- No other symbols or years are included in this first experiment.

## Isolation
This research branch is separate from the live dashboard. Do not edit `index.html`, the live signal engine, or the existing signal journal as part of this research experiment.

## Data source and limitations
Historical candles are obtained from Binance's public Spot market-data API. Binance timestamps are Unix milliseconds by default. This is BTCUSDT spot data, not Exness BTCUSD CFD data; spreads, broker pricing, swaps, execution and contract specifications are not represented by these candles.

## Research rules
1. Replay in chronological order only.
2. A candle becomes available only after its close time.
3. No future candles may influence structure, FVG, OB, liquidity, mitigation, or risk decisions.
4. Keep the original eight-filter baseline unchanged.
5. Test independent components and selected combinations separately.
6. Record every evaluated M5 candle and each filter's pass/fail reason.
7. Do not tune rules on the final evaluation period.
8. Treat same-candle stop/target ambiguity conservatively unless finer data resolves it.

## Dataset validation
Before replay, verify:
- timestamps are strictly increasing and unique;
- each M5 timestamp is aligned to a 5-minute UTC boundary;
- OHLC values are finite and satisfy high >= open/close, low <= open/close;
- duplicate and missing intervals are counted and reported;
- M15/H1 aggregates contain only complete component candles;
- the final imported candle is fully closed.

## Planned files
- `research-engine-v2.js`: isolated research/replay logic.
- `research/data/btcusdt-spot-m5-2026-*.csv`: raw M5 source partitions.
- `research/reports/`: versioned diagnostic and outcome reports.

No performance result is claimed until the dataset passes validation and the replay is run.
