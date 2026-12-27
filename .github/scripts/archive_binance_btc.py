#!/usr/bin/env python3
"""Archive Binance BTCUSDT 5-minute spot candles by UTC month for IPALM replay."""
import calendar
import csv
import datetime as dt
import gzip
import io
import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

BASE = "https://data-api.binance.vision/api/v3/klines"
OUT = Path("preview-v3/data")
INTERVAL_MS = 5 * 60 * 1000
NOW_MS = int(time.time() * 1000)
START = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
NOW = dt.datetime.fromtimestamp(NOW_MS / 1000, tz=dt.timezone.utc)

def fetch_page(start_ms, end_ms):
    query = urllib.parse.urlencode({
        "symbol": "BTCUSDT", "interval": "5m",
        "startTime": start_ms, "endTime": end_ms, "limit": 1000
    })
    request = urllib.request.Request(BASE + "?" + query, headers={"User-Agent": "IPALM-BTC-Research/1.0"})
    last = None
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                rows = json.loads(response.read().decode("utf-8"))
            if not isinstance(rows, list):
                raise RuntimeError("Binance returned a non-list kline payload")
            return rows
        except Exception as exc:
            last = exc
            time.sleep(min(2 ** attempt, 20))
    raise RuntimeError(f"Binance request failed after retries: {last}")

def month_bounds(year, month):
    start = dt.datetime(year, month, 1, tzinfo=dt.timezone.utc)
    if month == 12:
        end = dt.datetime(year + 1, 1, 1, tzinfo=dt.timezone.utc)
    else:
        end = dt.datetime(year, month + 1, 1, tzinfo=dt.timezone.utc)
    return int(start.timestamp() * 1000), min(int(end.timestamp() * 1000) - 1, NOW_MS)

def archive_month(year, month):
    start_ms, end_ms = month_bounds(year, month)
    if end_ms <= start_ms:
        return
    rows_out = []
    cursor = start_ms
    while cursor <= end_ms:
        page = fetch_page(cursor, end_ms)
        if not page:
            break
        for row in page:
            open_ms, close_ms = int(row[0]), int(row[6])
            if close_ms < NOW_MS and start_ms <= open_ms <= end_ms:
                rows_out.append((open_ms, row[1], row[2], row[3], row[4], row[5], close_ms))
        next_cursor = int(page[-1][0]) + INTERVAL_MS
        if next_cursor <= cursor:
            raise RuntimeError("Pagination did not advance; stopping to avoid duplicate/infinite data")
        cursor = next_cursor
        if len(page) < 1000:
            break
        time.sleep(0.12)

    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"btcusdt-5m-{year}-{month:02d}.csv.gz"
    text_buffer = io.StringIO(newline="")
    writer = csv.writer(text_buffer, lineterminator="\n")
    writer.writerow(["time", "open", "high", "low", "close", "volume", "closeTime"])
    writer.writerows(rows_out)
    compressed = gzip.compress(text_buffer.getvalue().encode("utf-8"), compresslevel=9, mtime=0)
    path.write_bytes(compressed)
    print(f"{path}: {len(rows_out)} candles, {len(compressed)} compressed bytes")

def main():
    year, month = 2026, 1
    while (year, month) <= (NOW.year, NOW.month):
        archive_month(year, month)
        month += 1
        if month == 13:
            year, month = year + 1, 1

if __name__ == "__main__":
    main()
