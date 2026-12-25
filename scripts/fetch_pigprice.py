#!/usr/bin/env python3
"""돈가(돼지 지육 경락가격) 수집: 축산물품질평가원 OpenAPI → Firestore investUsers/{albert uid}/data/pig
- API: 공공데이터포털 「축산물품질평가원_축산물등급판정정보」(15058822) 의 auct/pigGrade.
  「축산물경락가격정보」(15057912)만 활용신청하면 이 주소에서 99 「등록되지 않은 서비스키」가 난다.
- 기준: 탕박 · 전국(제주제외) · 등외제외 (원/kg), 경락두수
- albert 에게만 보이는 자료다. 저장소에 파일로 남기지 않고, Actions 로그(공개)에도 가격을 찍지 않는다.
- 비밀값: EKAPE_API_KEY, FIREBASE_SERVICE_ACCOUNT (GitHub Secrets)
- 날짜는 하루씩 조회한다. 휴장일(경매 없음)은 건너뛴다."""
import hashlib, json, os, re, sys, urllib.error, time, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'pig-price.json')
RAW = os.path.join(ROOT, 'data', 'pig-raw-latest.xml')     # 둘 다 예전(공개) 파일: 한 번 옮긴 뒤 지운다
OWNER = '5c88334ea9efe0f6a0ee881a0a920d5af12302e12e53b8e9232ab74c3528f7ef'   # albert 로그인 이메일(소문자)의 sha256
BASE = os.environ.get('PIG_API_URL', 'http://data.ekape.or.kr/openapi-data/service/user/grade/auct/pigGrade')
DAYS = int(os.environ.get('PIG_DAYS') or '30')        # 매번 최근 N일을 다시 확인해 빠진 날을 채운다(지난해 평균용으로 처음 한 번은 760일, 워크플로 참고)
SKIN = os.environ.get('PIG_SKIN', 'Y')                  # Y=탕박, N=박피 (공공데이터포털 설명 기준)
KEY = os.environ.get('EKAPE_API_KEY', '').strip()
MOCK = os.environ.get('PIG_MOCK_DIR')                    # 시험용: 날짜별 xml 파일 폴더

CANDS = [BASE, BASE.replace('http://', 'https://'), BASE.replace('data.ekape.or.kr', 'data.ekape.or.kr:80')]
_ok = [None]

def diag():
    print('== 접속 진단 ==', flush=True)
    for u in dict.fromkeys(CANDS + ['http://data.ekape.or.kr/', 'https://www.ekapepia.com/', 'https://apis.data.go.kr/']):
        t = time.time()
        try:
            with urllib.request.urlopen(u + ('?serviceKey=x' if 'openapi' in u else ''), timeout=8) as r:
                print('OK  ', r.status, u, round(time.time() - t, 1), 's', flush=True)
        except urllib.error.HTTPError as e:
            print('도달(HTTP %s)' % e.code, u, flush=True)      # 서버에는 닿음 → 막힌 게 아님
        except Exception as e:
            print('실패', u, str(e)[:60], flush=True)

def fetch(ymd):
    if MOCK:
        p = os.path.join(MOCK, ymd + '.xml')
        return open(p, encoding='utf-8').read() if os.path.exists(p) else ''
    key = KEY if '%' in KEY else urllib.parse.quote(KEY, safe='')
    base = _ok[0] or BASE
    url = f'{base}?serviceKey={key}&startYmd={ymd}&endYmd={ymd}&skinYn={SKIN}'
    last = None
    for i in range(2):
        try:
            with urllib.request.urlopen(url, timeout=12) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            last = e; time.sleep(1)
    raise RuntimeError(f'{ymd} 조회 실패(12초 제한): {last}')

class KeyError99(RuntimeError): pass

def rows(xml):
    root = ET.fromstring(xml)
    code = (root.findtext('.//resultCode') or '').strip()
    if code and code not in ('00', '0'):
        msg = root.findtext('.//resultMsg') or ''
        raise (KeyError99 if '서비스키' in msg else RuntimeError)(f'API 오류 {code}: {msg}')
    return [{c.tag: (c.text or '').strip() for c in it} for it in root.iter('item')]

def num(v):
    try: return float(str(v).replace(',', ''))
    except Exception: return None

def pick(rs):
    """'등외제외' 행에서 제주제외(c_1101e…) 가격·두수를 고른다. 필드명을 못 찾으면 None."""
    for r in rs:
        name = r.get('gradeName', '') + r.get('gradeNm', '')
        if '등외제외' not in name.replace(' ', ''): continue
        low = {k.lower(): v for k, v in r.items()}
        price = next((num(v) for k, v in low.items() if re.fullmatch(r'c_?1101e.*(amt|price)', k)), None)
        cnt = next((num(v) for k, v in low.items() if re.fullmatch(r'c_?1101e.*cnt', k)), None)
        if price and cnt: return price, cnt, r
    return None

def owner_ref():
    import firebase_admin
    from firebase_admin import auth, credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ['FIREBASE_SERVICE_ACCOUNT'])))
    uids = [u.uid for u in auth.list_users().iterate_all()
            if u.email and hashlib.sha256(u.email.strip().lower().encode()).hexdigest() == OWNER]
    if len(uids) != 1: sys.exit(f'albert 계정을 하나로 정하지 못했습니다({len(uids)}개).')
    return firestore.client().document(f'investUsers/{uids[0]}/data/pig')

def collect(days):
    """days 를 채우고 오류 문구(없으면 '')를 돌려준다. 로그에는 가격을 찍지 않는다."""
    today = (datetime.now(timezone.utc) + timedelta(hours=9)).date()
    fails, err, got_n = 0, '', 0
    for back in range(1, DAYS + 1):
        d = today - timedelta(days=back); ymd = d.strftime('%Y%m%d'); iso = d.isoformat()
        if days.get(iso, {}).get('src') == 'api': continue
        try: xml = fetch(ymd)
        except Exception as e:
            print('!', str(e).replace(KEY or '\0', '***'), flush=True); fails += 1; err = '서버에 연결하지 못했습니다'
            if fails >= 2: print('연속 실패 → 중단합니다.', flush=True); diag(); break
            continue
        fails = 0
        if not xml: print(iso, '응답 없음'); continue
        try: rs = rows(xml)
        except KeyError99 as e: print(iso, '!', e, '→ 중단(활용신청·인증키 확인)'); err = str(e); break
        except Exception as e: print(iso, '!', e); err = str(e)[:120]; continue
        # 휴장일에는 등급 행만 오고 가격·두수 항목(…Amt/…Cnt)이 아예 없다
        if not any(re.search(r'(amt|cnt)$', k.lower()) for r in rs for k in r): print(iso, '자료 없음(휴장일)'); continue
        got = pick(rs)
        if not got:
            print(iso, '!! 필드를 찾지 못했습니다. 항목:', sorted(rs[0]), '등급:', [r.get('gradeName') for r in rs]); err = '응답 항목이 달라졌습니다'; continue
        price, cnt, _ = got; old = days.get(iso)
        if old and (old['price'] != price or old['heads'] != int(cnt)): print(iso, '직접 확인한 값과 API 값이 다릅니다(기준 점검 필요)')
        days[iso] = {'price': price, 'heads': int(cnt), 'src': 'api'}; got_n += 1
        print(iso, '저장', flush=True)
    return ('' if got_n and not fails else err), got_n

def main():
    if os.environ.get('PIG_DIAG') or sys.argv[1:] == ['diag']:
        diag(); return
    if not KEY and not MOCK:
        sys.exit('EKAPE_API_KEY 가 비어 있습니다 (GitHub → Settings → Secrets 에 등록).')
    ref = owner_ref()
    data = ref.get().to_dict() or {}
    days = data.get('days') or {}
    if os.path.exists(OUT):                       # 예전 공개 파일의 값을 옮긴다(한 번만)
        for k, v in json.load(open(OUT, encoding='utf-8')).get('days', {}).items():
            days.setdefault(k, {f: v[f] for f in ('price', 'heads', 'src')})
    err, n = collect(days)
    now = time.strftime('%Y-%m-%dT%H:%M:%S+09:00', time.gmtime(time.time() + 9 * 3600))
    ref.set({'days': {k: days[k] for k in sorted(days)[-800:]}, 'basis': '탕박 · 전국(제주제외) · 등외제외 (원/kg)',
             'updated': now if n else data.get('updated', ''), 'checked': now, 'error': err})
    for p in (OUT, RAW):
        if os.path.exists(p): os.remove(p)
    print(f'새로 {n}일 저장')
    if err: sys.exit('돈가 수집 실패: ' + err)      # 실패를 성공으로 보이지 않게 한다(GitHub 이 메일로 알림)

if __name__ == '__main__':
    main()
