"""「매일 성경」 1년(312일) 읽기 계획과 일차별 본문 파일을 만든다.

사용(저장소 루트에서):  python -X utf8 src/bible/make_bible.py <krv_holybible.jsonl>

  본문: 개역한글(1961, 저작권 보호기간 만료). https://github.com/crizin/bible-db 의 data/krv/krv_holybible.jsonl
        (한 줄에 {"book","code","name_kr","chapter","verse","text"}; 66권 1,189장 31,101절)
  만드는 것:
    bible/d001.json ~ d312.json  — 일차별 본문(앱이 그날 열 때 내려받는다)
    src/bi-data.js               — 책·묶음·312일 계획(빌드 때 앱에 들어간다)

계획: 성경 순서(창세기 → 요한계시록), 장 단위로 끊고, 하루 분량은 **글자 수**가 고르도록 나눈다.
      구약·신약은 따로 나눈다(하루에 말라기와 마태복음이 섞이지 않게). 주 6일 × 52주 = 312일, 일요일은 쉼.
"""
import json
import os
import sys

DAYS = 312
ABBR = ["창", "출", "레", "민", "신", "수", "삿", "룻", "삼상", "삼하", "왕상", "왕하", "대상", "대하", "스", "느", "에", "욥", "시", "잠", "전", "아",
        "사", "렘", "애", "겔", "단", "호", "욜", "암", "옵", "욘", "미", "나", "합", "습", "학", "슥", "말",
        "마", "막", "눅", "요", "행", "롬", "고전", "고후", "갈", "엡", "빌", "골", "살전", "살후", "딤전", "딤후", "딛", "몬", "히", "약",
        "벧전", "벧후", "요일", "요이", "요삼", "유", "계"]
# 묶음: [이름, 첫 책, 끝 책, 아이콘]
SECTIONS = [["모세오경", 1, 5, "📜"], ["역사서", 6, 17, "🏛️"], ["시가서", 18, 22, "🎵"], ["대선지서", 23, 27, "🔥"], ["소선지서", 28, 39, "📯"],
            ["복음서와 사도행전", 40, 44, "✝️"], ["바울서신", 45, 57, "✉️"], ["공동서신", 58, 65, "📨"], ["요한계시록", 66, 66, "👑"]]


def partition(units, k):
    """units(각 장의 글자 수)를 차례대로 k 묶음으로 나눈다. 묶음 크기가 평균에서 벗어난 정도(제곱합)가 가장 작게."""
    n, total = len(units), sum(units)
    target = total / k
    pre = [0]
    for u in units:
        pre.append(pre[-1] + u)
    INF = float("inf")
    W = 40   # 한 묶음에 들어갈 수 있는 최대 장 수
    cost = [[INF] * (n + 1) for _ in range(k + 1)]
    back = [[0] * (n + 1) for _ in range(k + 1)]
    cost[0][0] = 0
    for j in range(1, k + 1):
        lo = j
        hi = n - (k - j)
        for i in range(lo, hi + 1):
            best, arg = INF, 0
            for s in range(max(j - 1, i - W), i):
                c = cost[j - 1][s]
                if c == INF:
                    continue
                d = (pre[i] - pre[s]) - target
                v = c + d * d
                if v < best:
                    best, arg = v, s
            cost[j][i], back[j][i] = best, arg
    cuts, i = [], n
    for j in range(k, 0, -1):
        s = back[j][i]
        cuts.append((s, i))
        i = s
    return cuts[::-1]


def main(src):
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    rows = [json.loads(l) for l in open(src, encoding="utf-8") if l.strip()]
    books, chap = {}, {}
    for r in rows:
        books[r["book"]] = r["name_kr"]
        chap.setdefault((r["book"], r["chapter"]), []).append((r["verse"], r["text"]))
    assert len(books) == 66 and len(chap) == 1189 and len(rows) == 31101, "본문 개수가 다릅니다"
    keys = sorted(chap)
    size = {k: sum(len(t) for _, t in chap[k]) for k in keys}
    ot = [k for k in keys if k[0] <= 39]
    nt = [k for k in keys if k[0] >= 40]
    ot_days = round(DAYS * sum(size[k] for k in ot) / sum(size.values()))
    plan = []
    for group, nd in ((ot, ot_days), (nt, DAYS - ot_days)):
        for s, e in partition([size[k] for k in group], nd):
            plan.append(group[s:e])
    assert len(plan) == DAYS

    out = os.path.join(root, "bible")
    os.makedirs(out, exist_ok=True)
    meta = []
    for n, ks in enumerate(plan, 1):
        parts = [{"b": b, "c": c, "v": [t for _, t in sorted(chap[(b, c)])]} for b, c in ks]
        verses = sum(len(p["v"]) for p in parts)
        chars = sum(size[k] for k in ks)
        (b0, c0), (b1, c1) = ks[0], ks[-1]
        with open(os.path.join(out, f"d{n:03d}.json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump({"n": n, "parts": parts}, f, ensure_ascii=False, separators=(",", ":"))
        meta.append([b0, c0, b1, c1, len(ks), verses, chars])
    js = ("/* 「매일 성경」 데이터 — src/bible/make_bible.py 가 만든다. 직접 고치지 말 것.\n"
          "   BI_PLAN[i] = [첫 책, 첫 장, 끝 책, 끝 장, 장 수, 절 수, 글자 수]  (i+1 일차, 본문은 bible/dNNN.json) */\n"
          f"const BI_BOOKS = {json.dumps([books[i] for i in range(1, 67)], ensure_ascii=False)};\n"
          f"const BI_ABBR = {json.dumps(ABBR, ensure_ascii=False)};\n"
          f"const BI_CHAPS = {json.dumps([max(c for (b, c) in keys if b == i) for i in range(1, 67)])};\n"
          f"const BI_SECTIONS = {json.dumps(SECTIONS, ensure_ascii=False)};\n"
          f"const BI_PLAN = {json.dumps(meta, separators=(',', ':'))};\n")
    with open(os.path.join(root, "src", "bi-data.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    cs = [m[6] for m in meta]
    print(f"{DAYS}일 (구약 {ot_days} · 신약 {DAYS - ot_days}), 하루 글자 수 평균 {sum(cs) // DAYS} · 최소 {min(cs)} · 최대 {max(cs)}")


if __name__ == "__main__":
    main(sys.argv[1])
