# IPALM-BTC USDⓈ-M Futures dashboard v3.1 — acceptance plan

## Market and safety scope
- Primary market: Binance USDⓈ-M Futures BTCUSDT perpetual.
- REST history/ticker: Binance Futures API; live streams: Binance Futures WebSocket.
- This is a public reference feed, not a connected Binance account and not Exness BTCUSD.
- No API keys, account balance lookup, order placement or automated execution.
- main remains unchanged. All work is isolated on playbook-v3-dashboard pending review.

## Live technical analysis
- M5/M15/H1 closed-candle structure, directional alignment and BOS/CHoCH events.
- Displacement + directional close confirmation before an OB is created from the last opposing candle.
- OB states distinguish touched, fully mitigated and invalidated; invalid/fully mitigated zones are excluded from active overlays.
- FVG zones track touch, full fill and invalidation.
- Previous UTC day high/low and Asian range (00:00–08:00 UTC) are drawn.
- Swing trendline candidates, double tops/bottoms, head-and-shoulders, inverse H&S, ascending/descending/symmetrical triangles, wedges, channels and bull/bear flag candidates are annotated. These are rule-based candidates, not guaranteed pattern classifications.
- Closed-candle recognition includes doji, marubozu, pin bar, hammer, shooting star, engulfing, inside bar, tweezer, piercing/dark-cloud, harami, morning/evening star and three-soldier/crow patterns.
- Nine scoring weights are normalized: score = raw / 11 × 10; score gate = 8/10. H1/M15/M5 and other playbook gates still require validation on actual phone charts.

## Signal levels and sizing
- Signal stop is based on the latest confirmed M5 swing with an ATR buffer.
- Target uses the nearest structural target only when it is at least 2R; otherwise it projects the minimum 2R target.
- Signal is not saved if a confirmed structural stop cannot be calculated.
- Position sizer fetches BTCUSDT exchangeInfo on load and reads PRICE_FILTER, LOT_SIZE, MARKET_LOT_SIZE and MIN_NOTIONAL.
- User wallet default: 31 USDT; risk default: 1%; risk cap: 3%.
- Binance BTCUSDT maximum leverage shown in the calculator is capped at 125×; the previously requested 400× is not supported by Binance's published BTCUSDT leverage guidance.
- Sizer rounds down risk-sized quantity, checks minimum quantity and minimum notional, and rejects a trade if the exchange minimum would exceed the risk budget.
- Margin is an estimate only; fees, funding, slippage, maintenance margin, liquidation price and actual available balance are not included.

## Journal performance analytics
- Manual WIN/LOSS outcomes only.
- Maximum winning and losing streaks, win rate, average planned winner R, modelled expectancy, profit factor, best tagged setup (minimum three completed trades), and modelled 50% drawdown probability over 100 resampled trades.
- Risk estimate requires at least 20 completed outcomes and assumes outcomes are independent, full planned TP/SL, and current fixed-fractional risk. It is not a broker liquidation calculation or guarantee.

## Historical replay limitation
- The 2026 Futures archive is paused. GitHub Actions received HTTP 451 from Binance Futures API.
- Raw Binance Vision archives are not embedded or redistributed in this public repository. Binance's 21 December 2026 dataset FAQ distinguishes personal own-funds research from commercial use and raw-data redistribution; commercial deployment needs separate licensing review.
- No historical backtest performance is claimed until a permitted source is available and entries, exits, fees, funding and slippage are simulated consistently.

## Required acceptance before merge
1. Open the branch dashboard on Samsung Chrome and capture screenshots of the top, chart overlays, position sizer and research analytics.
2. Confirm live ticker, M5/M15/H1 candles, reconnect and stale-data blocking.
3. Confirm all overlays draw and redraw when timeframe changes without console errors.
4. Verify OBs appear only after displacement+BOS and disappear only when fully mitigated or invalidated.
5. Verify the calculator with 31 USDT, 1% risk, 125× max leverage, and $200/$400 distances. It must reject the exchange-minimum quantity if that exceeds the 1% risk cap.
6. Verify changing stop distance, risk percentage and LONG/SHORT updates the quantity and SL/TP references.
7. Verify every saved signal has structural stop, target >=2R, setup type and market metadata.
8. Complete at least 50 paper-trade outcomes before treating performance statistics as meaningful.
9. Do not merge to main or use live funds until phone/browser tests and strategy validation are completed.