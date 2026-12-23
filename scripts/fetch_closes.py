#!/usr/bin/env python3
"""달마다 마지막 거래일의 종가(상장 종목 전체)를 data/closes/YYYY-MM.json 으로 저장합니다.

invest.html 「자산 변동」이 전월말·전년말 등 지난 기준일의 주식 가치를 실제 종가로 계산하도록 씁니다.
한국투자증권 Open API(기간별 시세)를 쓰고, 키·토큰 처리는 fetch_prices.py 를 그대로 씁니다.
투자 데이터(보유 종목)는 쓰지 않고 시장 전체 종가만 받습니다.

    python scripts/fetch_closes.py 2025-12 2026-11     # 그달들
    python scripts/fetch_closes.py                     # 지난달(이미 있으면 건너뜀)
"""
import json, os, sys, time
from datetime import date, datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_prices as fp   # noqa: E402

OUT_DIR = os.environ.get("CLOSES_DIR", "data/closes")
PATH = "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice"
TR_ID = "FHKST03010100"


def month_end(ym):
    y, m = map(int, ym.split("-"))
    return (date(y + (m == 12), m % 12 + 1, 1) - timedelta(days=1))


def last_close(token, code, end):
    """end 이전 14일 안에서 가장 늦은 거래일의 (날짜, 종가). 수정주가 기준."""
    body = fp.api_get(token, PATH, TR_ID, {
        "FID_COND_MRKT_DIV_CODE": "J", "FID_INPUT_ISCD": code,
        "FID_INPUT_DATE_1": (end - timedelta(days=14)).strftime("%Y%m%d"),
        "FID_INPUT_DATE_2": end.strftime("%Y%m%d"),
        "FID_PERIOD_DIV_CODE": "D", "FID_ORG_ADJ_PRC": "0"})
    if body.get("rt_cd") != "0":
        return None, body
    rows = [r for r in (body.get("output2") or []) if r.get("stck_bsop_date") and fp.num(r.get("stck_clpr")) > 0]
    if not rows:
        return None, body
    r = max(rows, key=lambda r: r["stck_bsop_date"])
    p = fp.num(r["stck_clpr"])
    return (r["stck_bsop_date"], int(p) if float(p).is_integer() else p), body


def run_month(token, items, ym):
    end = month_end(ym)
    out = os.path.join(OUT_DIR, f"{ym}.json")
    if end >= date.today():
        print(f"{ym}: 아직 그달이 끝나지 않아 건너뜀")
        return token
    got, dates = {}, {}
    for i, (code, name, _) in enumerate(items):
        r, body = last_close(token, code, end)
        if i == 0 and r is None:
            token = fp.get_token(fresh=True)          # 저장된 토큰이 만료됐을 수 있음
            r, body = last_close(token, code, end)
            if r is None:
                sys.exit("기간별 시세 조회 실패: " + json.dumps({k: body.get(k) for k in ("rt_cd", "msg_cd", "msg1")}, ensure_ascii=False))
        if r:
            d, p = r
            got[code] = [name, p, d]
            dates[d] = dates.get(d, 0) + 1
        if i % 500 == 0:
            print(f"  {ym}: {i}/{len(items)} · 받은 종가 {len(got)}")
        time.sleep(0.06)
    if len(got) < len(items) * 0.5:
        sys.exit(f"{ym}: 받은 종가가 너무 적습니다({len(got)}/{len(items)}). 저장하지 않습니다.")
    main_d = max(dates, key=dates.get)
    iso = f"{main_d[:4]}-{main_d[4:6]}-{main_d[6:]}"
    # 그달 대표 거래일과 같은 날이면 날짜를 생략해 파일을 줄임
    p = {c: ([n, v] if d == main_d else [n, v, f"{d[:4]}-{d[4:6]}-{d[6:]}"]) for c, (n, v, d) in sorted(got.items())}
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"month": ym, "date": iso, "count": len(p), "p": p}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"저장: {out} · {len(p)}종목 · 거래일 {iso}")
    return token


def write_index():
    months = sorted(f[:-5] for f in os.listdir(OUT_DIR) if len(f) == 12 and f.endswith(".json") and f[4] == "-")
    info = []
    for m in months:
        d = json.load(open(os.path.join(OUT_DIR, f"{m}.json"), encoding="utf-8"))
        info.append({"month": m, "date": d["date"]})
    with open(os.path.join(OUT_DIR, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"months": info}, f, ensure_ascii=False, separators=(",", ":"))
    print("목록:", ", ".join(m["month"] for m in info))


def main():
    months = sys.argv[1:]
    auto = not months
    if auto:
        t = date.today().replace(day=1) - timedelta(days=1)
        months = [t.strftime("%Y-%m")]
    months = [m for m in months if not (auto and os.path.exists(os.path.join(OUT_DIR, f"{m}.json")))]
    if not months:
        print("받을 달이 없습니다(이미 있음).")
        return
    if not fp.APPKEY.strip() or not fp.APPSECRET.strip():
        sys.exit("키가 비어 있습니다(KIS_APP_KEY·KIS_APP_SECRET 또는 KIS_KEYS).")
    fp.APPKEY, fp.APPSECRET = fp.APPKEY.strip(), fp.APPSECRET.strip()
    items = fp.load_master()
    token = fp.get_token()
    for ym in months:
        token = run_month(token, items, ym)
    write_index()


if __name__ == "__main__":
    print("시작", datetime.now().isoformat(timespec="seconds"))
    main()
