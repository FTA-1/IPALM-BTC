# IPALM BTC 2026 — Event Ledger Specification

Status: design locked for implementation review  
Scope: Binance Spot BTCUSDT, M5 source data, 2026-01-01 through 2026-12-20 UTC  
Branch: `research-v2-btc-2026`  
Live engine: unchanged

## Purpose

Create independent, timestamped detection ledgers for four market-event families:

1. Fair Value Gaps (FVG)
2. Order Blocks (OB)
3. Liquidity sweeps
4. Market-structure breaks (BOS / CHoCH / unclassified breaks)

These ledgers measure event frequency, lifecycle, and subsequent price behaviour. They do not change the original eight-filter strategy, create live signals, or imply that an event is a trade.

## Non-negotiable replay rules

- Use only the existing audited 2026 Binance BTCUSDT Spot M5 dataset.
- Derive M15 and H1 from complete UTC M5 candles.
- Never use an event before its confirmation/creation candle has closed.
- A 3-left / 3-right pivot becomes usable only after the three right-hand candles have closed.
- Use the same 300-candle rolling history and detector thresholds as the baseline replay.
- Preserve original eight-filter and baseline report outputs unchanged.
- Store generated CSV/JSON/Markdown reports in GitHub; do not write research datasets to the phone.
- No Exness CFD costs or execution assumptions are to be invented. Binance Spot is not Exness BTCUSD CFD.

## Common event fields

Every event row must contain:

- `event_id`: deterministic ID based on event type, direction, source timestamp and price/zone.
- `event_type`: FVG, OB, LIQUIDITY_SWEEP, BOS, CHOCH, or STRUCTURE_BREAK_UNCLASSIFIED.
- `direction`: BULLISH or BEARISH.
- `source_time_utc`: timestamp of the candle that formed or triggered the event.
- `available_time_utc`: earliest timestamp at which the event is knowable from closed candles.
- `timeframe`: M5 or M15, as applicable.
- `reference_price`: crossed liquidity/structure level or zone midpoint.
- `zone_low`, `zone_high`: populated for FVG/OB only.
- `status`: ACTIVE, MITIGATED, FILLED, INVALIDATED, or EXPIRED where applicable.
- `status_time_utc`: first closed-candle timestamp that caused the status transition.
- `dataset_id`: copied from the dataset manifest.

Never replace the original event timestamp with the later timestamp at which a status change was observed.

## 1. FVG event definition

Use the baseline three-candle gap definition and ATR threshold:

- Bullish: candle A high is below candle C low; zone = [A.high, C.low].
- Bearish: candle A low is above candle C high; zone = [C.high, A.low].
- Gap size must be at least 0.05 × the 14-period ATR used by the baseline detector.
- The event is created only when candle C closes.
- Store A, B and C timestamps, zone bounds, gap size and ATR at creation.

Lifecycle (evaluate only candles after C):

- Bullish first mitigation: later low <= zone high.
- Bullish full fill: later low <= zone low.
- Bullish invalidation: later close < zone low.
- Bearish first mitigation: later high >= zone low.
- Bearish full fill: later high >= zone high.
- Bearish invalidation: later close > zone high.

Record each transition once. Do not count the creation candle as a mitigation candle. If more than one transition occurs on the same candle, retain all applicable flags and the same transition timestamp; do not silently choose a favourable ordering.

## 2. Order-block event definition

Use the baseline structure-event and displacement definition:

- A confirmed structure event must be BOS or CHoCH; exclude unclassified breaks, matching the baseline OB detector.
- The event candle's absolute body must be >= 1.0 × the baseline 14-period ATR.
- Search backward no more than six candles before the event candle for the nearest opposing-colour candle.
- Bullish OB: nearest bearish origin candle; zone = origin low to origin high.
- Bearish OB: nearest bullish origin candle; zone = origin low to origin high.
- The OB becomes available only after the displacement/structure-event candle closes.
- Record origin candle time separately from event/availability time.

Lifecycle (evaluate only candles after the displacement candle):

- Mitigated: any later candle range overlaps the OB zone.
- Bullish invalidated: later close < zone low.
- Bearish invalidated: later close > zone high.

Record first mitigation and first invalidation timestamps independently. Do not assume a mitigated OB remains valid indefinitely.

## 3. Liquidity-sweep event definition

Use the baseline liquidity universe and thresholds:

- Confirmed swing highs/lows from the M15 structure engine.
- Equal-high/equal-low clusters built from the most recent 25 confirmed pivots.
- Cluster tolerance = max(0.15 × M15 ATR, 0.03% of current M15 close).
- Require at least two pivots in a cluster; retain the four most recently updated clusters per side.
- Include the previous completed UTC day's high and low.
- Search only the most recent 12 completed M15 candles for a wick-through followed by a close back across the level.

Event direction:

- Sweep above a high-side level and close back below it => BEARISH.
- Sweep below a low-side level and close back above it => BULLISH.

Each sweep row must identify the exact swept level, level source (equal highs, equal lows, previous-day high, previous-day low), pivot timestamps where relevant, sweep candle timestamp, and the earliest M15 close at which the baseline detector can observe it.

Deduplicate by level source + level price + sweep candle timestamp. Repeated detection of the same sweep while it remains inside the 12-candle lookback must not create extra independent events.

## 4. Structure-break event definition

Use the baseline M5/M15 structure engine:

- Swing pivots require three candles on the left and three on the right.
- A pivot is eligible only after its third right-hand candle closes.
- A break occurs when a completed candle close crosses an eligible active pivot level.
- Classify using the immediately prior structural bias:
  - bullish break from bearish prior bias = CHoCH;
  - bullish break from bullish prior bias = BOS;
  - bearish break from bullish prior bias = CHoCH;
  - bearish break from bearish prior bias = BOS;
  - otherwise = unclassified break.
- Record timeframe, broken level, pivot source timestamp, break candle timestamp, availability timestamp, prior bias and classification.
- If one candle crosses multiple levels, preserve the number of levels crossed and deterministic level ordering.

## Outputs

The implementation should generate:

- `btc-2026-events-fvg.csv`
- `btc-2026-events-order-blocks.csv`
- `btc-2026-events-liquidity-sweeps.csv`
- `btc-2026-events-structure-breaks.csv`
- `btc-2026-event-ledger-summary.json`
- `btc-2026-event-ledger-report.md`

Summary metrics must include counts by event type, direction, timeframe, month, and status; median and percentile lifecycle duration; and event overlap counts. Report unique events separately from repeated baseline detections.

## Validation requirements

Before interpreting event statistics:

1. Verify all event timestamps are aligned to the correct M5/M15 candle close.
2. Verify `available_time_utc >= source_time_utc`.
3. Verify pivot confirmation never precedes the third right-hand candle close.
4. Verify no FVG/OB lifecycle status uses the creation/displacement candle.
5. Verify each lifecycle transition is recorded once per event.
6. Verify liquidity sweeps are deduplicated and point to an actual wick-through/close-back candle.
7. Verify the original baseline summary, rejection ledger, trades and component ablation are byte-for-byte unchanged after event-ledger generation.
8. Run deterministic synthetic tests for every event type and lifecycle transition.
9. Keep the branch isolated and the pull request in draft until reviewed.

## What this does not test

An event ledger is descriptive, not a standalone strategy backtest. It does not establish entry timing, stop placement, target placement, position overlap policy, transaction costs, or profitability. Those rules must be specified separately before any FVG-only, OB-only, sweep-only, or structure-only performance test is run.
