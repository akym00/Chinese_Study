# Chinese_Study — 중국어 학습 앱 「每天15分钟」 + 투자 자산관리

GitHub: `akym00/Chinese_Study` (main 브랜치, `src/` 를 빌드한 결과를 올리는 정적 사이트). 사용자는 한국어로 대화한다.

이 앱은 처음(2026-11-23 ~ 12-16)에 claude.ai **Chat** 에서 만들어졌다. 그때는 파일을 받아 GitHub 웹에 "Add files via upload" 로 올렸다.
2026-12-17 부터 Claude Code 에서 이 폴더를 직접 고치고 커밋·푸시한다. Chat 대화 기록은 여기서 보이지 않으니,
Chat 에서 정한 중요한 내용은 사용자가 붙여 주면 이 문서에 보탠다.

## 파일 구조

- `index.html`, `zh.html`, `ko.html`, `ja.html`, `topik.html`, `bible.html` — 학습 앱 페이지. 각각 3KB 남짓의 껍데기이고,
  공통 코드·데이터는 `static/<이름>-<지문>.js|css` 에서 불러온다. `src/` 에서 빌드한 결과물이라 직접 고치지 않는다(아래 「소스와 빌드」).
  `ZH_IDS` 표(`src/zh-ids.js`)는 `static/app-*.js` 에 들어 있다.
- `questions/hsk1.json`, `questions/hsk2-3.json` — 문제 은행.
- `admin.html`, `issue.html` — 관리, 문의 페이지.
- `sw.js` — 서비스워커(`VERSION` 상수, 원본 `src/pwa/sw.js`). 페이지 HTML 은 온라인이면 항상 새로 받고 주소마다 따로 저장해 오프라인에서 쓴다.
  `static/` 지문 파일은 한 번 받으면 다시 받지 않는다. 자세한 동작은 「소스와 빌드」 참고.
- `invest.html` — 「투자 자산관리」 페이지. 주가는 `prices.json`.
- `data/pig-price.json` — 돼지 경락가격(돈가). `issue.html` 의 「돈가 · 최근 7일」 카드가 읽는다.
- `scripts/` — 아래 「스크립트」 참고.

## 녹음 파일(가장 자주 하는 일)

- 위치: `audio/zh/<종류글자>/<번호>.mp3`. 종류 = 번호 첫 글자: `w` 단어, `s` 문장, `g` 문법, `d` 대화, `c` (회화 표현).
  2026-12-17 에 `audio/zh/*.mp3` 를 이 하위 폴더로 옮겼다(`scripts/move_audio.bat`).
- 앱은 `const ZH_IDS = {"문장": "번호", ...}` 로 문장 → 번호를 찾고,
  `audio/zh/<글자>/<번호>.mp3` → 예전 위치 `audio/zh/<번호>.mp3` → 기기 TTS 순으로 재생한다.
  그래서 새 녹음은 **번호만 맞게 넣으면** 코드 수정 없이 바로 쓰인다.
- 사람 녹음 대신 **AI 음성 Xiaoxiao (`zh-CN-XiaoxiaoNeural`, Edge 신경망 TTS)** 로 만들기로 정했다(2026-12-17, 사용자 선택).
  - `python -X utf8 scripts/tts_batch.py <목록.txt>` — 목록은 한 줄에 `번호<TAB>문장`.
    앱의 ZH_IDS 와 대조해 어긋나면 멈추고, 없는 파일만 만든다. 커밋은 따로 한다.
  - 2026-12-17 에 36주차까지(w468–w660, s191–s336, g166–g289, d128–d246, c165–c222) 641개를 이렇게 만들었다.
  - 한 글자 단어는 다음자(多音字)를 잘못 읽을 수 있다. 사용자가 확인한 병음: 乱 luàn(w474), 把 bǎ(w533), 提 tí(w547), 弄 nòng(w558), 发 fā(w611).
    edge-tts 는 SSML 발음 지정이 막혀 있어, 틀리면 그 소리로만 읽히는 낱말로 만들어 잘라 내거나 다른 음성으로 다시 만든다.
- 사용자가 따로 받은 녹음 파일을 주면(예: `Downloads\s181-c164\`), 번호 첫 글자 폴더에 복사하고
  기존 파일과 겹치는지·앱에 그 번호가 있는지 확인한 뒤 올린다.

## 스크립트

- `scripts/tts_batch.py` — 위 녹음 일괄 생성.
- `scripts/move_audio.bat` — 녹음 하위 폴더 정리(한 번 쓰고 끝남).
- `scripts/fetch_prices.py` + `.github/workflows/prices.yml` — 평일 장중 30분마다 주가를 받아 `prices.json` 을 커밋(GitHub Actions).
- `scripts/fetch_pigprice.py` + `.github/workflows/pig-price.yml` — 돈가 수집(GitHub Actions, 하루 2번).
- `scripts/run_pig_local.bat` + `scripts/fetch_pigprice.ps1` — 같은 일을 내 PC(한국 IP)에서. 커밋·푸시까지 함.
  - 인증키: 사용자 환경변수 `EKAPE_API_KEY`(축산물품질평가원_축산물경락가격정보, 개발계정, 2026-12-16 승인).
    2026-12-17 현재 API 가 `resultCode 99 등록되지 않은 서비스키` 를 돌려줌 → 승인 직후 활성화 대기로 판단. 키·주소는 확인 완료.
  - `.ps1` 은 **UTF-8 BOM** 으로 저장해야 한다. Windows PowerShell 5.1 이 BOM 없는 UTF-8 을 CP949 로 읽어 한글이 깨진다.
  - Claude Code 프로세스에는 `setx` 로 넣은 값이 안 보일 수 있다. `[Environment]::GetEnvironmentVariable('EKAPE_API_KEY','User')` 로 읽어 넘긴다. 키 값은 출력하지 말 것.

## 이 PC 에서 작업할 때

- Windows, 회사 PC. 보안 프로그램이 HTTPS 에 자체 인증서를 끼워 넣는다 → Python 은 `truststore` 로 Windows 인증서를 쓴다(검사를 끄지 말 것).
- 회사 DRM(NASCA) 으로 암호화된 엑셀은 읽을 수 없다. 사용자에게 내용을 복사해 붙이거나 텍스트로 저장해 달라고 한다.
- Python 3.12: `%LOCALAPPDATA%\Programs\Python\Python312\python.exe` (PATH 의 `python` 은 MS Store 바로가기일 수 있음). 설치한 패키지: edge-tts, truststore, openpyxl.
- git 사용자: `akym00` / `91929819+akym00@users.noreply.github.com`(실제 이메일 비공개). 로그인은 Git Credential Manager 에 저장됨.
- GitHub Actions 가 장중 30분마다 커밋하므로 **푸시 전에 항상 `git pull --no-rebase`**. 그 때문에 생기는 merge 커밋은 정상.
- 커밋·푸시는 사용자가 「올려줘」 처럼 요청한 일에 한해 한다.

## 소스와 빌드 (2026-12-17 부터 소스를 저장소에 둔다)

앱 소스는 `src/` 폴더에 있다(`app.js`, `style.css`, `ko.js`, `cloud.js`, `ko-data.js`, `ko-study.js`, `tp*.js`, `config.js`, `zh-ids.js`, `build-single.py`, `data/week-*.json`, `questions/`, `assets/` 등).
루트의 `index.html`, `zh.html`, `ko.html`, `ja.html`, `topik.html`, `admin.html` 과 `images/`, `static/` 은 **빌드 결과물**이다. 직접 고치지 말고 소스를 고친 뒤 다시 빌드한다.

- 빌드(저장소 루트에서): `python src/build-single.py index.html --hosted`
  → 루트에 index/zh/ko/ja/topik/admin.html 과 images/, static/ 을 새로 만든다. 같은 소스로 빌드하면 결과가 똑같다(2026-12-17 확인).
- 2026-12-17 부터 `--hosted` 빌드는 공통 코드·데이터를 페이지에 넣지 않고 `static/<이름>-<sha256 앞 10자리>.js|css` 로 따로 만든다
  (`style`, `app`=zh-ids+app.js, `ko-tp`=한국사·TOPIK, `cloud`, `zh-data`=주차 데이터+문제 은행, `img`=표정·시작 그림). 페이지는 3KB 남짓.
  내용이 바뀌면 파일 이름이 바뀌고, 빌드가 지난 `static/` 파일을 지운다. `--hosted` 없이 빌드하면 예전처럼 한 파일로 나온다.
- 서비스워커(`sw.js`, 원본 `src/pwa/sw.js` — 둘을 같게 유지, v8)는 `static/` 파일을 한 번 받으면 저장해 두고 다시 받지 않는다.
  페이지 HTML 은 **주소마다 따로** 저장하고(오프라인이면 그 페이지의 저장본, `/` 와 `index.html` 은 서로 대신), 온라인으로 페이지를 열면
  5분에 한 번 모든 과목 페이지(`PAGES`)를 새로 받아 그 페이지들이 가리키는 `static/` 을 갖춰 두고, 어느 페이지도 가리키지 않는 지문 파일은 지운다.
  새 과목 페이지를 만들면 `sw.js` 의 `PAGES` 에 추가한다.
  페이지(HTML)는 예전처럼 항상 새로 받는다. 그래서 `static/` 은 반드시 **새 HTML 과 같은 커밋**으로 올린다.
- `static/` 의 CSS 안에서 쓰는 상대 주소는 `static/` 기준으로 풀린다. JS 에서 CSS 변수에 그림 주소를 넣을 때는 절대 주소로 만든다(`cloud.js` 의 `loadWelcomeImg` 참고).
- 빌드는 소스를 읽을 때 CRLF 를 LF 로 바꾼다. Windows 와 Chat(리눅스) 빌드의 파일 지문이 같게 나오게 하려는 것.
- 소스를 고쳤으면 **소스와 빌드 결과를 같은 커밋에 함께 올린다.** 결과만 올리면 다음 빌드가 되돌려 놓는다.
- 문제 은행은 `src/questions/*.json`(빌드에 내장하는 예비 사본)과 루트 `questions/*.json`(앱이 실제로 불러오는 파일) 둘이 있다. 바꾸면 두 곳을 같이 맞춘다.
- `src/zh-ids.js`(문장→음원 번호 표)와 `src/audio/zh-list.csv` 는 같이 간다. 음원 번호를 추가하면 둘 다 갱신하고 다시 빌드한다.
- Chat(claude.ai)에서도 같은 `src/` 로 작업한다. 서로 작업하기 전에 `git pull` 로 최신을 받는다.

## 역할 나누기

- 앱 기능·화면·한국사 문제는 Chat 과 Code 어느 쪽에서든 고칠 수 있다. 다만 같은 파일을 동시에 고치지 않도록, 큰 작업을 시작할 때 이 문서의 「현재 작업」에 한 줄 적는다.
- Code 가 주로 맡는 일: 음원(`audio/zh/`) 생성·정리, `scripts/` 의 수집·자동화, 데이터 파일(`data/`, `prices.json`), 커밋·푸시.

## 지켜야 할 규칙

- 사용자에게는 한국어로 보고한다. 단계별 과정 요약 없이 결과와 가정만 짧게 쓴다.
- API 키·비밀번호는 이 저장소(코드, 문서, 채팅)에 적지 않는다. GitHub Secrets 또는 사용자 환경변수에만 둔다.
- 앱 변경 후에는 `src/` 의 바뀐 소스와 빌드된 `index.html`, `zh.html`, `ko.html`, `ja.html`, `topik.html` 다섯 개와 `static/` 을 함께 올린다. `sw.js` 가 바뀌지 않았으면 올리지 않는다.
- 한국사 문제(`ko-data.js`, 현재 200개, ko-0001~0200)는 반드시 학습탭(`ko-study.js`)의 항목과 연결한다. 연결 없는 문제는 넣지 않는다.
  - 문제 내용·해설은 초안이며 Sean 의 검수 전이다(`explainStatus: draft`).
  - 급수 1~3 은 보기 5개, 4~6 은 보기 4개. 정답 위치는 고르게 분산한다.
  - 자료 제목은 답을 드러내지 않는 중립 제목("사료 (재구성)" 등)을 쓴다.
- 중국어 음원 파일명 규칙: 번호 첫 글자 폴더(`w`/`s`/`g`/`d`/`c`) 안에 `<번호>.mp3`. 앱은 새 위치 → 예전 위치 → 기기 TTS 순으로 찾는다.
- 음원은 사용자가 만든 녹음과 AI 음성(Xiaoxiao)이 섞여 있다. 같은 번호가 겹치면 덮어쓰기 전에 사용자에게 어느 쪽을 쓸지 묻는다.

## 앱 구성 메모

- 과목: 중국어(zh), 한국사(ko), 일본어(ja), 한국어 TOPIK(tp), 매일 성경(bi, `bible.html`), 별도 페이지로 투자(`invest.html`)와 관심 이슈 동향(`issue.html`).
- 호스팅은 GitHub Pages, 로그인·기록은 Firebase Auth + Firestore. 주로 휴대폰에서 쓴다.
- 중국어 탭: 홈 / 로드맵 / 녹음 / 분석 / 나눔방 / 내 정보. 한국사에는 제도별 묶음(정치·사회·경제·문화·예술·교육·군사·외교)이 있다.
- 대화문 듣기·대화 롤플레이: 한 화면에 보이는 대사 수는 주차 파일(`src/data/week-*.json`)의 `dialoguePages`(예: `[3, 2, 2]`)를 따른다.
  문맥(질문과 대답, 화제 전환)을 보고 2~3줄로 묶었다(2026-12-17). 합이 대사 수와 다르거나 값이 없으면 2줄씩. 대화문을 고치면 이 값도 맞춘다.
- HSK 모의문제: 1~5주차 5문제, 6주차부터 10문제. 문제 은행은 `questions/hsk1.json`, `questions/hsk2-3.json`.

## 매일 성경 (bi, `bible.html`) — 2026-12-17 1단계

- 1년 1독, 성경 순서, 주 6일 × 52주 = **312일**, 일요일은 쉼(밀렸으면 일요일에 따라잡기 가능). 하루 분량은 장 단위로 끊고 **글자 수**가 고르게(평균 약 5,600자 ≈ 16분). 구약 238일 · 신약 74일.
- 본문: 개역한글(1961), 출처 `github.com/crizin/bible-db` 의 `data/krv/krv_holybible.jsonl` (66권 1,189장 31,101절. 21절은 「(N절에 포함되어 있음)」 그대로).
  **저작권 상태는 아직 확인하지 않았다**(만료라고 단정하지 말 것). 공개 서비스로 쓰기 전에 대한성서공회의 이용 안내와 출처 저장소의 라이선스 표기를 확인한다.
- `python -X utf8 src/bible/make_bible.py <krv_holybible.jsonl>` → `bible/d001~d312.json`(일차별 본문, 그날 열 때 받음) + `src/bi-data.js`(책·묶음·계획). 원본 jsonl 은 저장소에 두지 않는다.
- 화면 `src/bi.js`: 홈(진척 고리·오늘 말씀·연속 읽은 날·구약/신약) / 읽기표(묶음 9개, 지그재그 일차 지도) / 분석(묶음별·12주 달력·완독 예상) / 내 정보.
  일차 본문은 맨 아래까지 내려야 「읽기 확인」이 켜진다. 기록 `S.bi.done = {일차: 날짜}` → 서버 `private/{uid}.state.biread`, 요약 `bi`.
- 인상 구절: 본문에서 범위를 고르고 손을 떼면 아래에 「메모 저장」 막대 → 구절(낱말 단위로 넓힘)+인상 메모 저장, 「저장하고 공유」는 휴대폰 공유 창(`navigator.share`: 카톡·밴드·문자·메일 등),
  없으면 복사+이메일·문자 링크. 「기록」 탭의 「인상 구절」 칸 → 목록(본문 보기·공유·고치기·지우기). `S.bi.notes`(id 별, 지우면 `del`) → 서버 `state.binotes`.
- 고른 범위는 본문에 형광펜으로 칠한다(메모에 첫 절 안 시작 `o1`·끝 절 안 끝 `o2` 글자 위치 저장, 없으면 절 전체).
- 잠깐 멈춤: 시간 막대의 ⏸ → 읽던 곳(화면 맨 위 절)과 읽은 시간을 `S.bi.pos[일차]` 에 저장(스크롤·화면 이동 때도 저장) → 서버 `state.bipos`.
  다시 열면 그 절로 가서 시간도 이어 잰다. 홈에 「○○ 까지 읽고 멈췄어요」 표시. 읽기 확인하면 지운다.
- 책갈피: 시간 막대의 ⏸(멈춤)을 누르면 「책갈피 할 곳을 터치하세요!」가 1초 뜨고, 그때만 절을 눌러 책갈피를 꽂는다(평소에는 절을 눌러도 반응 없음) → 그 절 아래 빨간 띠(`pos.mark`) → 멈춤 창. 시간 막대는 PC 에서 패널 폭(728px). 책갈피가 있으면 자동 저장은 시간만 고치고 위치는 그대로. 띠를 누르면 뺀다.
- 순위·방은 아직 없다(Firestore 규칙의 `subjrank` 가 ko/ja/tp 만 허용). 넣으려면 Firebase 콘솔에서 규칙에 `bi` 추가가 먼저.
- 다음 단계(예정): 성경 연대기·주변국 역사 코너 → 일차별 짧은 묵상 기도(초안 표시) → 듣기 모드(기기 TTS).

## 현재 작업

- (없음. 큰 작업을 시작하면 여기에 한 줄 적는다.)

## 확인이 필요한 일 (2026-12-17 현재)

- `audio/zh/` 이동 후 앱에서 새 위치의 소리가 재생되는지 실기기 확인.
- 공통 파일 분리(`static/`) 후 휴대폰에서 다섯 페이지가 정상인지, 두 번째 열 때 `static/` 을 다시 받지 않는지 실기기 확인.
- 한국사 새 문제 30개(ko-0171~0200)와 그 학습 항목의 Sean 검수.
- 매일 성경: 휴대폰에서 bible.html 로그인·읽기 확인·서버 저장(다른 기기에서 이어지는지) 확인.
- 개역한글 본문의 저작권·이용 조건 확인(매일 성경을 공개 서비스로 쓰기 전).
- 돈가 API: 서비스키가 활성화되면 `scripts/fetch_pigprice.ps1 diag` 출력으로 주소·필드 확인.
