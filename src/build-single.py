"""index.html + style.css + app.js + data/*.json 을 chinese-study.html 한 파일로 합칩니다.

사용법:  python3 build-single.py [출력파일경로]
"""
import glob
import json
import os
import sys

base = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
HOSTED = "--hosted" in sys.argv   # GitHub Pages용: index.html(중국어·시작) + ko.html + ja.html 을 함께 만든다
out = args[0] if args else os.path.join(base, "chinese-study.html")

# 줄바꿈을 \n 으로 맞춘다(Windows 에서 CRLF 로 받아도 Chat(리눅스)과 같은 결과·같은 파일 지문이 나오게)
read = lambda name: open(os.path.join(base, name), encoding="utf-8").read().replace("\r\n", "\n")
html, css, js = read("index.html"), read("style.css"), read("zh-ids.js") + "\n" + read("app.js") + "\n" + read("zh-start.js") + "\n" + read("zh-mid.js") + "\n" + read("ko-push.js")
config_js, cloud_js = read("config.js"), read("cloud.js")
ma_js = read("ma-data.js") + "\n" + read("ma-pad.js") + "\n" + read("ma.js") + "\n" + read("room.js")   # 중학 수학: math.html 에만
ko_js = read("ko-data.js") + "\n" + read("ko-study.js") + "\n" + read("ko.js") + "\n" + read("ko-analysis.js") + "\n" + read("tp-data.js") + "\n" + read("tp-study.js") + "\n" + read("tp.js")
bi_js = read("bi-data.js") + "\n" + read("bi.js") + "\n" + read("bi-extra.js") + "\n" + read("room.js")   # 매일 성경: bible.html 에만(2027-01-01 ko-tp 에서 떼어 냄)

rels = ["data/curriculum.json"] + [
    "data/" + os.path.basename(p) for p in sorted(glob.glob(os.path.join(base, "data", "week-*.json")))
]
entries = []
for rel in rels:
    obj = json.load(open(os.path.join(base, rel), encoding="utf-8"))
    entries.append(f'/* ===== {rel} ===== */\n  "{rel}": ' + json.dumps(obj, ensure_ascii=False, indent=2))

data_js = (
    """/* =====================================================================
   학습 데이터 (메모장으로 수정하세요)

   새 주차 추가 방법:
   1) 맨 아래 주차 블록 전체(중괄호 포함)를 복사해서 그 뒤에 붙여 넣기
   2) 앞 블록 끝에 쉼표(,)가 있는지 확인
   3) 이름을 "data/week-013.json" 처럼 바꾸고 내용을 수정
   4) 파일 저장 후 브라우저에서 새로고침(F5)

   주의: 따옴표(")와 쉼표(,)를 빠뜨리면 앱이 열리지 않습니다.
   ===================================================================== */
window.CN_DATA = {
  """
    + ",\n  ".join(entries)
    + "\n};\n"
)
# HSK 문제 은행(questions/*.json)도 한 파일에 포함 (인터넷·GitHub에서 못 불러올 때의 예비용)
qdir = os.path.join(base, "questions")
qs = {}
if os.path.isdir(qdir):
    for fn in sorted(os.listdir(qdir)):
        if fn.endswith(".json"):
            qs[fn[:-5]] = json.load(open(os.path.join(qdir, fn), encoding="utf-8"))
data_js += "window.CN_QUESTIONS = " + json.dumps(qs, ensure_ascii=False) + ";\n"

# 마스코트 그림: 작은 표정 그림(face_*)과 기본 시작 화면(welcome)만 파일에 포함하고,
# 나머지 테마 그림은 출력 파일 옆 images/ 폴더에 복사해 필요할 때만 내려받게 한다.
import base64
import shutil
EMBED = lambda name: name.startswith("face_") or name == "welcome"
imgs = {}
adir = os.path.join(base, "assets")
outimg = os.path.join(os.path.dirname(os.path.abspath(out)), "images")
if os.path.isdir(adir):
    for fn in sorted(os.listdir(adir)):
        name, ext = os.path.splitext(fn)
        mime = {".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png"}.get(ext)
        if not mime:
            continue
        if EMBED(name):
            imgs[name] = f"data:{mime};base64," + base64.b64encode(open(os.path.join(adir, fn), "rb").read()).decode()
        else:
            os.makedirs(outimg, exist_ok=True)
            shutil.copy(os.path.join(adir, fn), os.path.join(outimg, fn))
img_js = "window.CN_IMG = " + json.dumps(imgs) + ";\n"
core_data_js = data_js   # 학습 데이터 + 문제 은행 (그림 제외)
data_js += img_js

link = '<link rel="stylesheet" href="style.css">'
script = '<script src="config.js"></script>\n  <script src="zh-ids.js"></script>\n  <script src="app.js"></script>\n  <script src="zh-start.js"></script>\n  <script src="zh-mid.js"></script>\n  <script src="ko-push.js"></script>\n  <script src="ko-data.js"></script>\n  <script src="ko-study.js"></script>\n  <script src="ko.js"></script>\n  <script src="ko-analysis.js"></script>\n  <script src="tp-data.js"></script>\n  <script src="tp-study.js"></script>\n  <script src="tp.js"></script>\n  <script src="bi-data.js"></script>\n  <script src="bi.js"></script>\n  <script src="bi-extra.js"></script>\n  <script src="ma-data.js"></script>\n  <script src="ma-pad.js"></script>\n  <script src="ma.js"></script>\n  <script src="cloud.js"></script>'
assert link in html and script in html, "index.html 형식이 바뀌었습니다"
PAGES_JS = "window.SUBJECT_PAGES = { zh: 'zh.html', ko: 'ko.html', ja: 'ja.html', tp: 'topik.html', bi: 'bible.html', ma: 'math.html', iv: 'invest.html', is: 'issue.html' };"
outdir = os.path.dirname(os.path.abspath(out))

if HOSTED:
    # GitHub Pages용: 페이지마다 같은 코드·데이터를 싣지 않고 static/ 의 공통 파일을 불러온다.
    # 파일 이름에 내용 지문(sha256 앞 10자리)을 붙여, 내용이 바뀌면 이름도 바뀐다 → 서비스워커가 한 번 받은 파일을 오래 저장해도 안전.
    import hashlib
    import re
    sdir = os.path.join(outdir, "static")
    os.makedirs(sdir, exist_ok=True)
    for fn in os.listdir(sdir):   # 지난 빌드의 파일 정리
        if re.fullmatch(r"[a-z-]+-[0-9a-f]{10}\.(js|css)", fn):
            os.remove(os.path.join(sdir, fn))

    def emit(name, text, ext):
        h = hashlib.sha256(text.encode("utf-8")).hexdigest()[:10]
        fn = f"{name}-{h}.{ext}"
        with open(os.path.join(sdir, fn), "w", encoding="utf-8", newline="") as f:
            f.write(text)
        print(f"static/{fn}: {len(text.encode('utf-8'))} bytes")
        return "static/" + fn

    S = {
        "css": emit("style", css, "css"),
        "app": emit("app", js, "js"),            # zh-ids.js + app.js
        "ko": emit("ko-tp", ko_js, "js"),        # 한국사·TOPIK 코드와 데이터
        "bi": emit("bi", bi_js, "js"),           # 매일 성경
        "cloud": emit("cloud", cloud_js, "js"),
        "ma": emit("ma", ma_js, "js"),           # 중학 수학
        "data": emit("zh-data", core_data_js, "js"),   # 중국어 주차 데이터 + HSK 문제 은행
        "img": emit("img", img_js, "js"),        # 표정·시작 화면 그림
    }
    tag = lambda key: f'<script src="{S[key]}"></script>\n'
    # 큰 CSS(약 240KB)가 화면 그리기를 막지 않게 preload 로 받고 다 받으면 stylesheet 로 바꾼다(적용되면 onload 가 한 번 더 → bootCss) → 그동안 위의 「불러오는 중」 화면이 보인다(2027-01-01)
    html_base = html.replace(link, f'<link rel="preload" href="{S["css"]}" as="style" onload="if(this.rel===\'preload\')this.rel=\'stylesheet\';else bootCss()" onerror="this.rel=\'stylesheet\';bootCss()" data-main>')
else:
    html_base = html.replace(link, f"<style>\n{css}\n</style>")

def page(subj, data, img=False, other=True, ma=False, bi=False):
    pre = f"<script>\n{PAGES_JS}\nwindow.PAGE_SUBJECT = '{subj}';\n</script>\n" if HOSTED else ""
    if HOSTED:   # 실행 순서는 한 파일일 때와 같다: 설정 → (데이터·그림) → 앱 → 한국사·TOPIK → 클라우드
        body = (f"<script>\n{config_js}\n</script>\n{pre}"
                + ((tag("data") + tag("img")) if data else (tag("img") if img else ""))
                + tag("app") + (tag("ko") if other else "") + (tag("bi") if bi else "") + (tag("ma") if ma else "") + tag("cloud").rstrip("\n"))   # 중국어 페이지는 ko-tp 묶음 없음
        return html_base.replace(script, body)
    body = f"<script>\n{config_js}\n</script>\n{pre}" + (f"<script>\n{data_js}</script>\n" if data else (f"<script>\n{img_js}</script>\n" if img else "")) + f"<script>\n{js}\n</script>\n<script>\n{ko_js}\n</script>\n<script>\n{bi_js}\n</script>\n<script>\n{ma_js}\n</script>\n<script>\n{cloud_js}\n</script>"
    return html_base.replace(script, body)
html = page("zh", True, other=not HOSTED)   # 단일 파일(HOSTED 아님)은 중국어 학습 + 시작 화면이 한 파일
if HOSTED:   # 한국사·일본어 페이지에는 중국어 학습 데이터를 싣지 않는다
    outdir = os.path.dirname(os.path.abspath(out))
    for sj, ttl in (("ko", "韓國史 거기섯!"), ("ja", "일본어 마스터"), ("tp", "한국어 TOPIK"), ("bi", "매일 성경")):
        h = (page(sj, False, other=False, bi=True) if sj == "bi" else page(sj, False))   # 성경: ko-tp 없이 bi 묶음만.replace("<title>每天15分钟 중국어</title>", f"<title>{ttl}</title>")
        open(os.path.join(outdir, {"tp": "topik.html", "bi": "bible.html"}.get(sj, f"{sj}.html")), "w", encoding="utf-8").write(h)
        print(f"built {sj}.html: {len(h)} bytes")
    h = page("ma", False, other=False, ma=True).replace("<title>每天15分钟 중국어</title>", "<title>중학 수학</title>")   # 중학 수학: 한국사·성경 묶음 없이 ma 묶음만
    open(os.path.join(outdir, "math.html"), "w", encoding="utf-8").write(h)
    print(f"built math.html: {len(h)} bytes")
    open(os.path.join(outdir, "zh.html"), "w", encoding="utf-8").write(html.replace("<title>每天15分钟 중국어</title>", "<title>每天15分钟 중국어</title>"))
    print(f"built zh.html: {len(html)} bytes")
    html = page("hub", False, True, other=False).replace("<title>每天15分钟 중국어</title>", "<title>하루 15분 공부</title>")   # index.html = 시작 페이지(로그인·과목 선택). 2027-01-01 부터 ko-tp 묶음 없음(로그인돼 있으면 기록을 건드리지 않고 과목 선택만 하므로)

open(out, "w", encoding="utf-8").write(html)
print(f"built {out}: {len(html)} bytes, {len(rels) - 1} weeks")

# 관리자 전용 페이지: 학습 앱과 분리된 admin.html (서버 설정만 끼워 넣음)
_adm = read("admin.html").replace("/*CONFIG*/", config_js)
open(os.path.join(os.path.dirname(os.path.abspath(out)), "admin.html"), "w", encoding="utf-8").write(_adm)
print("built admin.html")
