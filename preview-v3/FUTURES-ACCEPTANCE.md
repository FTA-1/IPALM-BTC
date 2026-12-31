# IPALM-BTC Futures Preview — Acceptance & Safety Notes

## Market selection
- Live chart, ticker, kline and technical-analysis data use Binance USDⓈ-M BTCUSDT perpetual only.
- REST: fapi.binance.com/fapi/v1; WebSocket: fstream.binance.com/market/stream.
- No Spot fallback. If Futures data fails, integrity checks block setup generation.
- Public data only; no API keys, private account connection or order execution.
- Binance API Market Data Terms (4 December 2026) govern live data. Free use is non-commercial; paid/customer-facing use requires written enterprise data licensing.

## $31 wallet and risk calculator
- Balance default 31 USDT; risk default 3% (selected test setting, not a recommendation); leverage default 20×, maximum 125×.
- Binance BTCUSDT USDⓈ-M Futures does not support 400×. Account eligibility and notional brackets may impose lower leverage.
- Live LOT_SIZE, MARKET_LOT_SIZE, MIN_NOTIONAL and PRICE_FILTER are required. Sizing is blocked if they cannot be verified.
- Quantity rounds down; the calculator never rounds up to force an exchange minimum.
- At the last verified filters (0.001 BTC step/minimum, 50 USDT minimum notional, 0.10 USDT tick) and BTC near 49,271.50 USDT, minimum valid size is 0.002 BTC. With a $200 stop, estimated gross loss is 0.40 USDT (1.29% of 31 USDT) before costs.
- A 0.004 BTC size with a $200 stop estimates 0.80 USDT gross loss. Margin excludes maintenance margin, fees, funding, spread, slippage and liquidation buffer.

## Two independent signal engines
- Original IPALM remains intact: its original eight mandatory filters, H1 directional context, M15/M5 agreement, M15 liquidity sweep, recent M15/M5 structure events, same-direction unmitigated M5 FVG/OB, swing-derived stop/target and minimum 2R gate.
- BTCUSD Scalping Playbook v3.0 is a second, independent signal: M15 setup, M5 confirmation, London/New York peak sessions, M5 ATR minimum, active M15 OB, M15/M5 alignment, qualifying Pin Bar/Marubozu and its own confluence score.
- The resolved score formula is unchanged: normalized score = raw points ÷ 11 × 10; eligibility remains ≥8/10 (9/11 raw points = 8.18/10). No new normalization change is being made.
- Playbook v3 uses its own fixed $200 BTC-price stop distance and $400 target distance (2R). Its 0.01 BTC reference risk is about $2 gross (about 6.45% of a $31 wallet) before costs; this is not an order-size recommendation and must not bypass the separate exchange-filtered risk calculator.
- Each engine has a separate signal panel, evaluation state, strategy version and journal ID. Neither engine's score or filters gate the other. They may independently return BUY, SELL or WAIT.
- No automated orders are placed. Both signals are research outputs and require manual exchange/account checks.

## Archive and replay
- Spot archive files and loader remain preserved in the repository, but are not loaded into the live Futures preview; Spot candles are never substituted for Futures data.
- 2026 Futures archive request returned HTTP 451; no access restrictions are bypassed.
- Replay uses only currently loaded Futures candles (up to 300 bars/timeframe), measures filter frequency/rejection, not executed P&L or profitability.
- Performance metrics depend on manually recorded outcomes; no profitability claim until at least 50 paper-trade outcomes are recorded.

## Phone acceptance still required
1. Confirm real Binance Futures REST/WebSocket access in Samsung Chrome from South Africa.
2. Check chart labels, price scale, pan/zoom, timeframe switch and live-follow.
3. Confirm live exchange filters and 31 USDT sizing for LONG and SHORT.
4. Verify minimum 2:1 rejection and no Spot fallback.
5. Keep this preview personal/non-commercial until Binance data licensing is resolved.