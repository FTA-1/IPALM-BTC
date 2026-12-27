# IPALM-BTC Futures Preview — Acceptance & Safety Notes

## Market selection
- All live chart, ticker, kline and technical-analysis data in preview-v3 use Binance USDⓈ-M BTCUSDT perpetual.
- REST endpoint: fapi.binance.com/fapi/v1; live stream: fstream.binance.com/market/stream.
- Spot endpoints and Spot fallback have been removed from preview-v3. If Futures access fails, data integrity blocks the setup rather than silently switching markets.
- Public reference data only. No API keys, private account connection or order execution.
- Binance API Market Data Terms (updated 4 December 2026) govern live REST/WebSocket data. The free licence is non-commercial; commercial use in a paid/customer-facing dashboard requires a separate written enterprise data licence. This preview must remain personal/non-commercial until licensing is resolved.

## $31 wallet and risk calculator
- Balance default: 31 USDT.
- Risk input default: 3%, maximum 3%, reflecting the previously selected test setting. This is an aggressive risk level, not a recommendation.
- Leverage input defaults to 20×; maximum input is capped at 125×. 400× is not supported by Binance BTCUSDT USDⓈ-M Futures. Account eligibility and position brackets can impose a lower limit.
- Exchange filters are fetched live: LOT_SIZE, MARKET_LOT_SIZE, MIN_NOTIONAL and PRICE_FILTER. If live filters cannot be fetched, sizing is blocked.
- Quantity is rounded down to the exchange step. The calculator never rounds quantity up to force a minimum order.
- At the latest verified exchange filters (0.001 BTC step/minimum, 50 USDT minimum notional, 0.10 USDT tick) and a BTC price near 49,271.50 USDT, a $200 stop requires at least 0.002 BTC to meet the minimum notional. That minimum size risks about 0.40 USDT (1.29% of a 31 USDT wallet) before costs.
- At 3% risk, a $200 stop permits 0.004 BTC after rounding down; approximate gross stop loss is 0.80 USDT. Initial margin is notional divided by selected leverage and excludes maintenance margin, fees, funding, spread, slippage and liquidation buffer.
- Linear USDT-M gross P&L estimate: BTC quantity × USDT price movement. This is not an order preview or broker confirmation.

## Live technical analysis
- M5/M15/H1 closed-candle structure, BOS/CHoCH and multi-timeframe alignment.
- Displacement + confirmed structure-break order blocks, sourced from the last opposing candle.
- OB touch/retest count, full mitigation and invalidation; consumed or invalid zones are excluded from active overlays.
- FVG state, equal-high/equal-low liquidity pools, liquidity sweeps, PDH/PDL and Asian-session range.
- Closed-candle pattern recognition and chart-pattern candidates are supplied by Technical Engine v2.
- Playbook score is normalized to /10 with an 8/10 score gate; the complete hard-gate checklist remains mandatory.
- Signal levels use structural stop + ATR buffer and enforce a target of at least 2R. No signal is journalled if a valid stop cannot be calculated.

## Replay and performance limits
- The old Spot archive loader and public Spot archive files have been removed from this Futures preview.
- 2026 Futures archive generation was attempted via GitHub Actions, but the runner received HTTP 451 from Binance Futures API. The archive automation was removed rather than bypassing the restriction or substituting Spot data.
- The replay panel now analyses only the currently loaded live Futures candle window (up to 300 bars per timeframe). It measures filter pass/rejection frequency, not trade profitability.
- Journal performance uses manually recorded WIN/LOSS outcomes and reports win rate, expectancy, profit factor, max winning/losing streak, drawdown and best tagged setup. Risk-of-ruin is a model estimate, not an account liquidation probability.
- No full-year 2026 Futures backtest or historical P&L claim is available yet.

## Required before merge to main
1. Open preview-v3 on the Samsung phone after the branch is deployed and capture the chart, overlays, sizing and analytics panels.
2. Confirm Futures REST and WebSocket data load in South Africa; if blocked, the app must show a data error and never fall back to Spot.
3. Confirm 31 USDT, 3% risk, 20× default leverage, 125× cap, live filter fetch and the 0.002 BTC minimum-size risk calculation.
4. Confirm LONG and SHORT sizing, tick/quantity filters and minimum 2:1 reward-to-risk rejection.
5. Confirm chart drawings redraw on timeframe changes and invalid/fully mitigated OBs disappear.
6. Complete at least 50 paper-trade outcomes before treating the strategy's performance statistics as meaningful.
7. Do not connect execution keys or enable live order placement as part of this preview.