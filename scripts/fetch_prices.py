#!/usr/bin/env python3
"""한국투자증권 Open API로 상장 종목 전체 현재가를 받아 prices.json으로 저장합니다.

GitHub Actions에서 실행합니다. 앱키·앱시크릿은 저장소 Secrets(KIS_APP_KEY, KIS_APP_SECRET)에서 받습니다.
투자 데이터(보유 종목)는 전혀 쓰지 않고, 시장 전체 시세만 받습니다.
표준 라이브러리만 사용합니다(설치할 패키지 없음).
"""
import io, json, os, sys, time, zipfile, urllib.request, urllib.parse, hashlib, hmac
from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))
BASE = os.environ.get("KIS_BASE", "https://openapi.koreainvestment.com:9443")
MASTER_BASE = os.environ.get("KIS_MASTER_BASE", "https://new.real.download.dws.co.kr/common/master/")
TAIL = {"kospi": 228, "kosdaq": 222}          # 마스터 파일 한 줄 뒤쪽 고정폭 길이
SKIP_GROUPS = {"SW", "SR", "EW"}              # 신주인수권·ELW 등은 제외
OUT = os.environ.get("OUT", "prices.json")
TOKEN_FILE = os.environ.get("KIS_TOKEN_FILE", ".kis_token/token.bin")   # Actions 캐시에 암호화해 보관
APPKEY, APPSECRET = os.environ.get("KIS_APP_KEY", ""), os.environ.get("KIS_APP_SECRET", "")
# 또는 비밀값 하나(KIS_KEYS)에 '앱키 줄바꿈 앱시크릿'으로 넣어도 됨
_parts = os.environ.get("KIS_KEYS", "").split()
if len(_parts) >= 2 and not (APPKEY.strip() and APPSECRET.strip()):
    APPKEY, APPSECRET = _parts[0], _parts[1]


def http(url, data=None, headers=None, method=None, timeout=30):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def load_master():
    """종목 마스터(코스피·코스닥)에서 코드·이름 목록을 만든다."""
    items, groups = [], {}
    for market, n in TAIL.items():
        raw = http(MASTER_BASE + f"{market}_code.mst.zip", timeout=60)
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            text = z.read(z.namelist()[0]).decode("cp949", errors="replace")
        for row in text.splitlines():
            if len(row) <= n:
                continue
            head, tail = row[:len(row) - n], row[len(row) - n:]
            code, name, group = head[0:9].strip(), head[21:].strip(), tail[0:2]
            groups[group] = groups.get(group, 0) + 1
            if len(code) == 6 and name and group not in SKIP_GROUPS:
                items.append((code, name, market))
    print("마스터 그룹별 건수:", groups)
    print("조회 대상:", len(items))
    return items


def _key():
    return hashlib.sha256(("kis|" + APPSECRET + "|" + APPKEY).encode()).digest()


def _stream(key, nonce, n):
    out = b"".join(hashlib.sha256(key + nonce + i.to_bytes(4, "big")).digest() for i in range(n // 32 + 1))
    return out[:n]


def _save_token(token, exp):
    """토큰을 앱시크릿으로 암호화해 저장(Secrets 없이는 풀 수 없음)."""
    key, nonce = _key(), os.urandom(16)
    plain = json.dumps({"t": token, "exp": exp}).encode()
    ct = bytes(a ^ b for a, b in zip(plain, _stream(key, nonce, len(plain))))
    mac = hmac.new(key, nonce + ct, hashlib.sha256).digest()
    os.makedirs(os.path.dirname(TOKEN_FILE) or ".", exist_ok=True)
    with open(TOKEN_FILE, "wb") as f:
        f.write(nonce + mac + ct)


def _load_token():
    try:
        raw = open(TOKEN_FILE, "rb").read()
        key, nonce, mac, ct = _key(), raw[:16], raw[16:48], raw[48:]
        if not hmac.compare_digest(mac, hmac.new(key, nonce + ct, hashlib.sha256).digest()):
            return None
        d = json.loads(bytes(a ^ b for a, b in zip(ct, _stream(key, nonce, len(ct)))))
        return d["t"] if d["exp"] - time.time() > 3600 else None     # 1시간 넘게 남았을 때만 재사용
    except (OSError, ValueError, KeyError):
        return None


def get_token(fresh=False):
    """접근 토큰(24시간 유효)을 하루 한 번만 받고, 그 사이에는 저장해 둔 것을 다시 씀."""
    if not fresh:
        t = _load_token()
        if t:
            print("저장된 접근 토큰 재사용")
            return t
    body = json.dumps({"grant_type": "client_credentials", "appkey": APPKEY, "appsecret": APPSECRET}).encode()
    res = json.loads(http(BASE + "/oauth2/tokenP", body, {"content-type": "application/json"}, "POST"))
    if "access_token" not in res:
        sys.exit("토큰 발급 실패: " + json.dumps(res, ensure_ascii=False))
    _save_token(res["access_token"], time.time() + int(res.get("expires_in", 86400)))
    print("새 접근 토큰 발급")
    return res["access_token"]


def api_get(token, path, tr_id, params, tries=4):
    url = BASE + path + "?" + urllib.parse.urlencode(params)
    hdr = {"content-type": "application/json; charset=utf-8", "authorization": "Bearer " + token,
           "appkey": APPKEY, "appsecret": APPSECRET, "tr_id": tr_id, "custtype": "P"}
    for i in range(tries):
        try:
            body = json.loads(http(url, headers=hdr))
        except Exception as e:                       # 일시적 네트워크·한도 초과(HTTP 500 등)
            body = {"rt_cd": "E", "msg1": str(e)}
        if body.get("rt_cd") == "0":
            return body
        if body.get("msg_cd") in ("EGW00121", "EGW00123"):     # 토큰 만료·무효: 재시도하지 않고 바로 알림
            return body
        if i < tries - 1:
            time.sleep(1.0 + i)                      # EGW00201(초당 한도 초과) 등은 잠시 쉬고 재시도
    return body


def num(v):
    try:
        return float(str(v).replace(",", ""))
    except ValueError:
        return None


def fetch_multi(token, codes):
    """관심종목 멀티시세(FHKST11300006): 한 번에 30종목."""
    params = {}
    for i, c in enumerate(codes, 1):
        params[f"FID_COND_MRKT_DIV_CODE_{i}"] = "J"
        params[f"FID_INPUT_ISCD_{i}"] = c
    body = api_get(token, "/uapi/domestic-stock/v1/quotations/intstock-multprice", "FHKST11300006", params)
    rows = body.get("output") or body.get("output1") or []
    if isinstance(rows, dict):
        rows = [rows]
    out = {}
    for r in rows:
        c, p = (r.get("inter_shrn_iscd") or "").strip(), num(r.get("inter2_prpr"))
        if c and p:
            out[c] = (p, num(r.get("prdy_ctrt")))
    return out


def fetch_single(token, code):
    """주식현재가 시세(FHKST01010100): 한 종목."""
    body = api_get(token, "/uapi/domestic-stock/v1/quotations/inquire-price", "FHKST01010100",
                   {"FID_COND_MRKT_DIV_CODE": "J", "FID_INPUT_ISCD": code})
    o = body.get("output") or {}
    p = num(o.get("stck_prpr"))
    return (p, num(o.get("prdy_ctrt"))) if p else None


def main():
    # 키 값은 출력하지 않고, 들어왔는지와 글자 수만 보여 줌
    print(f"KIS_KEYS: {'있음 (' + str(len(_parts)) + '개 값)' if _parts else '없음'} · "
          f"KIS_APP_KEY: {'있음 (' + str(len(APPKEY)) + '자)' if APPKEY else '없음'} · "
          f"KIS_APP_SECRET: {'있음 (' + str(len(APPSECRET)) + '자)' if APPSECRET else '없음'}")
    if APPKEY != APPKEY.strip() or APPSECRET != APPSECRET.strip():
        print("주의: 키 값 앞뒤에 빈칸이나 줄바꿈이 있습니다. 자동으로 잘라 씁니다.")
    if not APPKEY.strip() or not APPSECRET.strip():
        sys.exit("키가 비어 있습니다. 저장소 Settings > Secrets and variables > Actions > Secrets 탭 > "
                 "Repository secrets 에 KIS_APP_KEY, KIS_APP_SECRET 두 개, 또는 KIS_KEYS 하나(앱키 줄바꿈 앱시크릿)로 등록하세요 "
                 "(Environment secrets·Variables 아님).")
    globals()["APPKEY"], globals()["APPSECRET"] = APPKEY.strip(), APPSECRET.strip()
    items = load_master()
    names = {c: n for c, n, _ in items}
    token = get_token()
    prices, codes = {}, [c for c, _, _ in items]
    multi_ok = True
    for i in range(0, len(codes), 30):
        part = codes[i:i + 30]
        got = fetch_multi(token, part) if multi_ok else {}
        if i == 0 and not got and multi_ok:
            token = get_token(fresh=True)                # 저장된 토큰이 만료됐을 수 있으니 새로 받아 한 번 더
            got = fetch_multi(token, part)
        if i == 0 and not got:
            print("멀티시세 응답을 읽지 못해 종목별 조회로 바꿉니다.")
            multi_ok = False
        if not multi_ok:
            for c in part:
                r = fetch_single(token, c)
                if r:
                    got[c] = r
                time.sleep(0.06)
            if i == 0 and not got:
                sys.exit("종목별 조회도 실패했습니다. 앱키·앱시크릿과 KIS Developers 이용 기간을 확인하세요.")
        prices.update(got)
        time.sleep(0.12)
    if len(prices) < len(codes) * 0.5:
        sys.exit(f"받은 시세가 너무 적습니다({len(prices)}/{len(codes)}). 기존 파일을 유지합니다.")
    now = datetime.now(KST)
    data = {"updated": now.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "count": len(prices),
            "p": {c: [names[c], int(p) if float(p).is_integer() else p, r] for c, (p, r) in sorted(prices.items())}}
    # 시세가 그대로면(휴장일 등) 파일을 바꾸지 않아 불필요한 커밋을 막음
    try:
        old = json.load(open(OUT, encoding="utf-8"))
        if old.get("p") == json.loads(json.dumps(data["p"], ensure_ascii=False)):
            print("시세 변화 없음 — 파일을 그대로 둡니다.")
            return
    except (OSError, ValueError):
        pass
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"저장: {OUT} · {len(prices)}종목 · {data['updated']}")


if __name__ == "__main__":
    main()
