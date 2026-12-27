# IPALM-BTC Playbook v3 dashboard test plan

## Build scope
- Strategy reference: BTCUSD Scalping Playbook v3.0, dated 2026-12-22.
- Primary analysis timeframe: M15.
- Entry confirmation timeframe: M5, using closed candles only.
- Market feed: Binance USDⓈ-M Futures BTCUSDT perpetual reference data; it is not Exness BTCUSD execution data.
- No broker login, private account data, order placement, or automated execution.

## Normalized confluence score
The playbook's nine weights add to 11, despite its stated 10-point maximum. The dashboard preserves the listed weights and normalizes them:
score = raw_points / 11 * 10.
Eligibility threshold: score >= 8.0/10 (raw integer score >= 9/11).

Weights:
1. M15 ICT order block at current price: 2
2. Two or more later touches of that OB zone: 1
3. M5 volume >= 1.5 times the previous 20 closed M5 candle mean: 1
4. M5 Pin Bar or Marubozu: 2
5. M15 directional structure: 1
6. M15/M5 directional alignment: 1
7. Active M15 FVG within $100 of current price: 1
8. London or New York playbook window: 1
9. Previous UTC day high/low retest and rejection: 1

## Implemented chart annotations
- Active, unfilled M15 FVG zones.
- Active, unmitigated M15 order-block candidate zones.
- Previous UTC day high and low.
- Current UTC day's Asian-session high/low, measured from 00:00 to 08:00 UTC from closed M5 candles.
- Candidate trendlines from the latest two visible confirmed swing highs and lows.
- Developing/confirmed double-top and double-bottom annotations from confirmed pivots and an intervening neckline.

## Signal gate
A journal signal is recorded only after:
- Data integrity is valid.
- Normalized score is >= 8/10.
- Current time is inside a playbook peak session.
- M5 ATR(14) is >= $45.
- M15 and M5 direction agree.
- Current price is inside an active M15 OB.
- Latest closed M5 candle is a directional Pin Bar or Marubozu matching the M15 bias.

Reference levels: $200 BTC-price stop distance and $400 target distance (0.01 BTC reference contract). A $220 stop is not automatically selected because live Exness spread is unavailable.

## Manual-only gates / known limitations
- Exness spread, news calendar, free margin, account balance, open positions, and broker symbol specifications are not available from Binance public data.
- The operator must manually verify spread <= $0.15, avoid high-impact news +/-15 minutes, keep only one open position, respect daily loss/win limits, wait 15-20 minutes between trades, close within 90 minutes if neither 1R nor SL is reached, and avoid overnight holding.
- Daily trade limits and actual account P/L cannot be authoritatively enforced without broker data.
- Trendlines and double-top/bottom labels are deterministic candidates, not discretionary chart certification. More complex patterns (triangles, wedges, flags, channels) are not implemented in this first test build.
- The playbook's published accuracy and account-growth claims are not validated by this dashboard.

## Acceptance tests
1. Open the branch dashboard and verify price/candles continue to update.
2. Switch M5 and M15; confirm chart overlays redraw without console errors.
3. Verify PDH/PDL use the previous completed Binance UTC daily candle.
4. Verify Asian high/low only use today's closed M5 candles from 00:00-08:00 UTC.
5. Verify FVG/OB zones appear only after their creation candles close and change state after mitigation/fill/invalidation.
6. Verify confluence score is always raw/11 * 10 and never exceeds 10.0.
7. Verify scores below 8.0 remain WATCH ONLY.
8. Verify no journal signal is saved outside session, below ATR minimum, without M15/M5 alignment, without qualifying M5 candle, or without active M15 OB.
9. Confirm signal journal stores strategyVersion BTCUSD-PLAYBOOK-v3.0, score, pattern, fixed $200 SL and $400 TP distances.
10. Confirm the live main branch remains unchanged until test results are reviewed.
