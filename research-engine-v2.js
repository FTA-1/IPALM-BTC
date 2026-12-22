/* IPALM Research Engine v2 — BTC 2026 data layer
 * Isolated research module. Does not modify or call the live signal engine.
 * Loads Binance BTCUSDT Spot M5 CSV partitions from this GitHub branch.
 * Data is held in RAM only; no IndexedDB or localStorage writes.
 */
(function (root) {
  "use strict";

  const CONFIG = Object.freeze({
    datasetId: "BTCUSDT_SPOT_M5_2026_V1",
    symbol: "BTCUSDT",
    provider: "Binance Spot",
    timezone: "UTC",
    m5Ms: 300000,
    manifestUrl: "https://raw.githubusercontent.com/FTA-1/IPALM-BTC/research-v2-btc-2026/research/dataset-manifest.json",
    dataBaseUrl: "https://raw.githubusercontent.com/FTA-1/IPALM-BTC/research-v2-btc-2026/"
  });

  function parseCsv(text, expectedRows) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) throw new Error("CSV is empty.");
    const header = lines[0].split(",");
    if (header[0] !== "open_time_ms" || header[1] !== "open" ||
        header[2] !== "high" || header[3] !== "low" ||
        header[4] !== "close" || header[5] !== "volume") {
      throw new Error("Unexpected BTC CSV header.");
    }
    const candles = [];
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]) continue;
      const p = lines[i].split(",");
      if (p.length < 7) throw new Error("Malformed CSV row " + (i + 1));
      candles.push({
        time: Number(p[0]),
        open: Number(p[1]),
        high: Number(p[2]),
        low: Number(p[3]),
        close: Number(p[4]),
        volume: Number(p[5]),
        closeTime: Number(p[6])
      });
    }
    if (candles.length !== expectedRows) {
      throw new Error("Row count mismatch: expected " + expectedRows +
        ", received " + candles.length);
    }
    return candles;
  }

  function validateM5(candles, expectedRows) {
    let invalid = 0, duplicates = 0, gaps = 0;
    let previous = null;
    for (const c of candles) {
      const values = [c.time, c.open, c.high, c.low, c.close, c.volume, c.closeTime];
      if (!values.every(Number.isFinite) ||
          c.time % CONFIG.m5Ms !== 0 ||
          c.closeTime !== c.time + CONFIG.m5Ms - 1 ||
          c.high < Math.max(c.open, c.close) ||
          c.low > Math.min(c.open, c.close) ||
          c.high < c.low || c.volume < 0) {
        invalid++;
      }
      if (previous !== null) {
        if (c.time === previous) duplicates++;
        else if (c.time - previous !== CONFIG.m5Ms) gaps++;
        if (c.time < previous) invalid++;
      }
      previous = c.time;
    }
    return {
      expectedCandles: expectedRows,
      actualCandles: candles.length,
      invalidRows: invalid,
      duplicateTimestamps: duplicates,
      missingM5Intervals: gaps,
      firstOpenTime: candles[0]?.time ?? null,
      lastOpenTime: candles.at(-1)?.time ?? null,
      passed: candles.length === expectedRows && invalid === 0 &&
        duplicates === 0 && gaps === 0
    };
  }

  function aggregateCandles(m5, intervalMs, components) {
    const buckets = new Map();
    for (const c of m5) {
      const bucketTime = Math.floor(c.time / intervalMs) * intervalMs;
      let bucket = buckets.get(bucketTime);
      if (!bucket) {
        bucket = [];
        buckets.set(bucketTime, bucket);
      }
      bucket.push(c);
    }

    const output = [];
    let incompleteBuckets = 0;
    for (const [time, parts] of buckets) {
      parts.sort((a, b) => a.time - b.time);
      let complete = parts.length === components;
      for (let i = 0; complete && i < components; i++) {
        if (parts[i].time !== time + i * CONFIG.m5Ms) complete = false;
      }
      if (!complete) {
        incompleteBuckets++;
        continue;
      }
      let high = -Infinity, low = Infinity, volume = 0;
      for (const p of parts) {
        high = Math.max(high, p.high);
        low = Math.min(low, p.low);
        volume += p.volume;
      }
      output.push({
        time,
        open: parts[0].open,
        high,
        low,
        close: parts[parts.length - 1].close,
        volume,
        closeTime: time + intervalMs - 1
      });
    }
    output.sort((a, b) => a.time - b.time);
    return { candles: output, incompleteBuckets };
  }

  async function load2026(options) {
    const opts = options || {};
    const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : function () {};
    const fetcher = opts.fetch || root.fetch.bind(root);
    onProgress({ stage: "manifest", completed: 0, total: 12 });

    const manifestResponse = await fetcher(CONFIG.manifestUrl, { cache: "no-store" });
    if (!manifestResponse.ok) throw new Error("Manifest download failed: HTTP " + manifestResponse.status);
    const manifest = await manifestResponse.json();
    if (manifest.dataset_id !== CONFIG.datasetId ||
        manifest.symbol !== CONFIG.symbol ||
        manifest.base_timeframe !== "5m" ||
        manifest.timezone !== "UTC") {
      throw new Error("Dataset manifest does not match the expected BTC 2026 dataset.");
    }

    const m5 = [];
    const partitions = manifest.monthly_partitions || [];
    if (partitions.length !== 12) throw new Error("Expected 12 monthly CSV partitions.");

    for (let i = 0; i < partitions.length; i++) {
      const part = partitions[i];
      onProgress({ stage: "download", completed: i, total: partitions.length, file: part.file });
      const response = await fetcher(CONFIG.dataBaseUrl + part.file, { cache: "no-store" });
      if (!response.ok) throw new Error("CSV download failed for " + part.file + ": HTTP " + response.status);
      const csv = await response.text();
      const rows = parseCsv(csv, part.rows);
      m5.push(...rows);
      onProgress({ stage: "parsed", completed: i + 1, total: partitions.length, rows: m5.length });
    }

    m5.sort((a, b) => a.time - b.time);
    const m5Audit = validateM5(m5, manifest.total_m5_candles);
    const m15Result = aggregateCandles(m5, 15 * 60 * 1000, 3);
    const h1Result = aggregateCandles(m5, 60 * 60 * 1000, 12);

    const result = {
      manifest,
      source: { provider: CONFIG.provider, symbol: CONFIG.symbol, marketType: "SPOT", timezone: "UTC" },
      m5,
      m15: m15Result.candles,
      h1: h1Result.candles,
      audit: {
        m5: m5Audit,
        m15: { candles: m15Result.candles.length, incompleteBuckets: m15Result.incompleteBuckets },
        h1: { candles: h1Result.candles.length, incompleteBuckets: h1Result.incompleteBuckets }
      }
    };
    result.audit.passed = m5Audit.passed &&
      m15Result.incompleteBuckets === 0 && h1Result.incompleteBuckets === 0;
    onProgress({ stage: "complete", completed: 12, total: 12, rows: m5.length });
    return result;
  }

  root.IPALMResearchV2 = Object.freeze({
    config: CONFIG,
    load2026,
    parseCsv,
    validateM5,
    aggregateCandles
  });
})(typeof window !== "undefined" ? window : globalThis);
