# 중국어 녹음 파일을 AI 음성(Microsoft Edge 신경망 TTS)으로 한꺼번에 만든다.
#
# 사용:  python -X utf8 scripts/tts_batch.py <목록.txt> [음성]
#   목록.txt : 한 줄에  번호<TAB>문장   (예: s191	我可以试一下吗？)  셋째 칸(병음 등)이 있어도 무시
#   음성     : 기본 zh-CN-XiaoxiaoNeural  (다른 예: zh-CN-XiaoyiNeural, zh-CN-YunxiNeural)
#
# 하는 일
#   1) 목록의 번호·문장이 앱 페이지들의 ZH_IDS(문장 -> 번호)와 맞는지 먼저 대조하고, 어긋나면 멈춘다.
#   2) audio/zh/<번호 첫 글자>/<번호>.mp3 로 만든다. 이미 있는 파일은 건너뛴다(덮어쓰려면 먼저 지울 것).
#   3) 다 만든 뒤 빠진 파일·이상한 파일이 있는지 보고한다.  커밋·푸시는 하지 않는다.
#
# 준비(한 번만):  python -m pip install edge-tts truststore
#   truststore: 회사 보안 프로그램이 인터넷 연결에 인증서를 끼워 넣는 PC에서, Windows 인증서 목록을 쓰게 해 준다.
#   (인증서 검사를 끄는 것이 아님)
import sys, os, re, json, asyncio
from collections import Counter

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 2026-12-17 부터 페이지에는 ZH_IDS 가 없고 static/app-*.js 에 들어 있다. 원본 src/zh-ids.js 와 대조한다.
PAGES = ["src/zh-ids.js"]


def read_list(path):
    rows = []
    for ln in open(path, encoding="utf-8-sig"):
        ln = ln.rstrip("\r\n")
        if not ln.strip():
            continue
        parts = ln.split("\t")
        if len(parts) < 2:
            sys.exit(f"탭으로 나뉘지 않은 줄: {ln!r}")
        rows.append((parts[0].strip(), parts[1].strip()))
    dup = [k for k, n in Counter(r[0] for r in rows).items() if n > 1]
    if dup:
        sys.exit(f"번호 중복: {dup}")
    return rows


def check_against_app(rows):
    ok = True
    for page in PAGES:
        p = os.path.join(REPO, page)
        if not os.path.exists(p):
            continue
        src = open(p, encoding="utf-8").read()
        m = re.search(r"const ZH_IDS = (\{.*?\});", src, re.S)
        if not m:
            print(f"{page}: ZH_IDS 를 못 찾음")
            continue
        table = json.loads(m.group(1))
        mb = re.search(r"const ZH_B = (\{.*?\});", src, re.S)   # 대화 B역 남성 음성(b 번호)
        if mb:
            table = {**{f"{t}\x00b": i for t, i in json.loads(mb.group(1)).items()}, **table}
        by_id = {}
        for text, id_ in table.items():
            text = text.split("\x00")[0]
            by_id.setdefault(id_, set()).add(text)
        bad = [(i, t, sorted(by_id.get(i, []))) for i, t in rows if t not in by_id.get(i, ())]
        if bad:
            ok = False
            print(f"{page}: 앱과 다른 줄 {len(bad)}개")
            for i, t, app in bad[:10]:
                print(f"   {i} 목록={t}  앱={app or '(번호 없음)'}")
    return ok


async def generate(rows, voice):
    import truststore
    truststore.inject_into_ssl()
    import edge_tts

    sem = asyncio.Semaphore(4)
    made, skipped, failed = [], [], []

    async def one(i, t):
        out = os.path.join(REPO, "audio", "zh", i[0], i + ".mp3")
        if os.path.exists(out):
            skipped.append(i)
            return
        os.makedirs(os.path.dirname(out), exist_ok=True)
        tmp = out + ".part"
        err = None
        async with sem:
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(t, voice).save(tmp)
                    if os.path.getsize(tmp) < 1500:
                        raise RuntimeError("파일이 너무 작음")
                    os.replace(tmp, out)
                    made.append(i)
                    if len(made) % 50 == 0:
                        print("진행:", len(made), flush=True)
                    return
                except Exception as e:
                    err = e
                    if os.path.exists(tmp):
                        os.remove(tmp)
                    await asyncio.sleep(2 * (attempt + 1))
        failed.append((i, t, repr(err)))

    await asyncio.gather(*(one(i, t) for i, t in rows))
    print(f"만듦 {len(made)}, 이미 있어 건너뜀 {len(skipped)}, 실패 {len(failed)}")
    for f in failed:
        print("  실패:", f)


def verify(rows):
    missing = [i for i, _ in rows if not os.path.exists(os.path.join(REPO, "audio", "zh", i[0], i + ".mp3"))]
    bad = []
    for i, _ in rows:
        p = os.path.join(REPO, "audio", "zh", i[0], i + ".mp3")
        if os.path.exists(p):
            b = open(p, "rb").read(3)
            if not (b == b"ID3" or (b[0] == 0xFF and (b[1] & 0xE0) == 0xE0)):
                bad.append(i)
    print("없는 파일:", missing or "없음", "/ mp3 가 아닌 파일:", bad or "없음")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__ or "사용: python -X utf8 scripts/tts_batch.py <목록.txt> [음성]")
    rows = read_list(sys.argv[1])
    voice = sys.argv[2] if len(sys.argv) > 2 else "zh-CN-XiaoxiaoNeural"
    print(f"목록 {len(rows)}줄, 종류별 {dict(Counter(i[0] for i, _ in rows))}, 음성 {voice}")
    if not check_against_app(rows):
        sys.exit("앱의 ZH_IDS 와 맞지 않아 멈춤. 목록이나 앱을 먼저 고칠 것.")
    asyncio.run(generate(rows, voice))
    verify(rows)
