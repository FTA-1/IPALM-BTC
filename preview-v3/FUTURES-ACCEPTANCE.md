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

## Analysis and limits
- M5/M15/H1 structure, BOS/CHoCH, displacement + structure-break OBs, FVG, liquidity sweeps/pools, PDH/PDL, Asian range, candle patterns and chart-pattern candidates.
- Playbook score normalized to /10; 8/10 score gate does not bypass hard gates.
- Structural stop + ATR buffer and minimum 2R target; no signal when a valid stop/target cannot be calculated.
- Old Spot archive loader and automation are removed from the Futures preview. 2026 Futures archive request returned HTTP 451; no access restrictions are bypassed and no Spot candles are substituted.
- Replay uses only currently loaded Futures candles (up to 300 bars/timeframe), measures filter frequency/rejection, not executed P&L or profitability.
- Performance metrics depend on manually recorded outcomes; no profitability claim until at least 50 paper-trade outcomes are recorded.

## Phone acceptance still required
1. Confirm real Binance Futures REST/WebSocket access in Samsung Chrome from South Africa.
2. Check chart labels, price scale, pan/zoom, timeframe switch and live-follow.
3. Confirm live exchange filters and 31 USDT sizing for LONG and SHORT.
4. Verify minimum 2:1 rejection and no Spot fallback.
5. Keep this preview personal/non-commercial until Binance data licensing is resolved.