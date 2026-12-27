#!/usr/bin/env python3
"""Download Binance USDⓈ-M Futures BTCUSDT perpetual M5 candles for 2026."""
import calendar, csv, datetime as dt, gzip, io, json, time, urllib.parse, urllib.request
from pathlib import Path

BASE = "https://fapi.binance.com/fapi/v1/klines"
OUT = Path("data/futures")
INTERVAL_MS = 300_000
NOW_MS = int(time.time() * 1000)
START = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)

def request_page(start_ms, end_ms):
    query = urllib.parse.urlencode({"symbol":"BTCUSDT","interval":"5m","startTime":start_ms,"endTime":end_ms,"limit":1000})
    req = urllib.request.Request(BASE+"?"+query, headers={"User-Agent":"IPALM-BTC-Futures-Research/1.0"})
    error = None
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                rows = json.loads(response.read().decode("utf-8"))
            if not isinstance(rows, list):
                raise RuntimeError("Binance returned non-list kline payload")
            return rows
        except Exception as exc:
            error = exc
            time.sleep(min(2 ** attempt, 20))
    raise RuntimeError(f"Binance Futures request failed: {error}")

def bounds(year, month):
    start = dt.datetime(year, month, 1, tzinfo=dt.timezone.utc)
    end = dt.datetime(year+1,1,1,tzinfo=dt.timezone.utc) if month == 12 else dt.datetime(year,month+1,1,tzinfo=dt.timezone.utc)
    return int(start.timestamp()*1000), min(int(end.timestamp()*1000)-1, NOW_MS)

def archive_month(year, month):
    start_ms, end_ms = bounds(year, month)
    if end_ms <= start_ms: return
    cursor, rows_out = start_ms, []
    while cursor <= end_ms:
        page = request_page(cursor, end_ms)
        if not page: break
        for row in page:
            opened, closed = int(row[0]), int(row[6])
            if start_ms <= opened <= end_ms and closed < NOW_MS:
                rows_out.append((opened,row[1],row[2],row[3],row[4],row[5],closed))
        next_cursor = int(page[-1][0]) + INTERVAL_MS
        if next_cursor <= cursor: raise RuntimeError("Pagination failed to advance")
        cursor = next_cursor
        if len(page) < 1000: break
        time.sleep(0.12)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"btcusdt-5m-{year}-{month:02d}.csv.gz"
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(["time","open","high","low","close","volume","closeTime"])
    writer.writerows(rows_out)
    packed = gzip.compress(buf.getvalue().encode("utf-8"), compresslevel=9, mtime=0)
    path.write_bytes(packed)
    print(f"{path}: {len(rows_out)} closed Futures candles, {len(packed)} bytes")

def main():
    now = dt.datetime.now(dt.timezone.utc)
    year, month = 2026, 1
    while (year,month) <= (now.year,now.month):
        archive_month(year,month)
        month += 1
        if month == 13: year,month = year+1,1

if __name__ == "__main__": main()
