#!/usr/bin/env python3
"""돈가(돼지 지육 경락가격) 수집: 축산물품질평가원 '축산물경락가격정보' OpenAPI → data/pig-price.json
- 기준: 탕박 · 전국(제주제외) · 등외제외 (원/kg), 경락두수
- 인증키는 환경변수 EKAPE_API_KEY (GitHub Secrets) 로만 받는다.
- 날짜는 하루씩 조회한다. 휴장일(경매 없음)은 건너뛴다.
- 처음 실행 때 응답 원문을 data/pig-raw-latest.xml 에 남기고, 어떤 항목이 5,708/1,740 같은 값인지 로그로 보여 준다."""
import json, os, re, sys, urllib.error, time, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from datetime import date, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'pig-price.json')
RAW = os.path.join(ROOT, 'data', 'pig-raw-latest.xml')
BASE = os.environ.get('PIG_API_URL', 'http://data.ekape.or.kr/openapi-data/service/user/grade/auct/pigGrade')
DAYS = int(os.environ.get('PIG_DAYS', '12'))          # 매번 최근 N일을 다시 확인해 빠진 날을 채운다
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

def rows(xml):
    root = ET.fromstring(xml)
    code = (root.findtext('.//resultCode') or '').strip()
    if code and code not in ('00', '0'):
        raise RuntimeError(f'API 오류 {code}: {root.findtext(".//resultMsg")}')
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

def main():
    if os.environ.get('PIG_DIAG') or sys.argv[1:] == ['diag']:
        diag(); return
    if not KEY and not MOCK:
        sys.exit('EKAPE_API_KEY 가 비어 있습니다 (GitHub → Settings → Secrets 에 등록).')
    data = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {'days': {}}
    days = data.setdefault('days', {})
    today = date.today()
    first_raw = True
    fails = 0
    for back in range(1, DAYS + 1):
        d = today - timedelta(days=back); ymd = d.strftime('%Y%m%d'); iso = d.isoformat()
        if days.get(iso, {}).get('src') == 'api': continue
        try: xml = fetch(ymd)
        except Exception as e:
            print('!', e, flush=True); fails += 1
            if fails >= 2: print('연속 실패 → 중단합니다.', flush=True); diag(); break
            continue
        fails = 0
        if first_raw and xml:
            open(RAW, 'w', encoding='utf-8').write(xml); first_raw = False
        if not xml: print(iso, '응답 없음'); continue
        try: rs = rows(xml)
        except Exception as e: print(iso, '!', e); continue
        if not rs: print(iso, '자료 없음(휴장일 추정)'); continue
        got = pick(rs)
        if not got:
            print(iso, '!! 필드를 찾지 못했습니다. 첫 행:', rs[0]); print('   등급:', [r.get('gradeName') for r in rs]); continue
        price, cnt, r = got
        days[iso] = {'price': price, 'heads': int(cnt), 'src': 'api', 'raw': r}
        print(iso, price, int(cnt), flush=True)
    keep = sorted(days)[-400:]
    data['days'] = {k: days[k] for k in keep}
    data['updated'] = time.strftime('%Y-%m-%dT%H:%M:%S+09:00', time.gmtime(time.time() + 9 * 3600))
    data['basis'] = '탕박 · 전국(제주제외) · 등외제외 (원/kg)'
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
