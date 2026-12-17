# Chinese_Study — 중국어 학습 앱 「每天15分钟」 + 투자 자산관리

GitHub: `akym00/Chinese_Study` (main 브랜치, 빌드 과정 없는 정적 사이트). 사용자는 한국어로 대화한다.

이 앱은 처음(2026-11-23 ~ 12-16)에 claude.ai **Chat** 에서 만들어졌다. 그때는 파일을 받아 GitHub 웹에 "Add files via upload" 로 올렸다.
2026-12-17 부터 Claude Code 에서 이 폴더를 직접 고치고 커밋·푸시한다. Chat 대화 기록은 여기서 보이지 않으니,
Chat 에서 정한 중요한 내용은 사용자가 붙여 주면 이 문서에 보탠다.

## 파일 구조

- `index.html`, `zh.html`, `ko.html`, `ja.html`, `topik.html` — 학습 앱. 각각 1~2MB 의 단일 HTML(코드·데이터 내장).
  다섯 파일 모두 같은 `ZH_IDS` 표를 갖고 있다. 하나를 고치면 나머지도 맞춰야 하는지 먼저 확인할 것.
- `questions/hsk1.json`, `questions/hsk2-3.json` — 문제 은행.
- `admin.html`, `issue.html` — 관리, 문의 페이지.
- `sw.js` — 서비스워커(`VERSION` 상수). 앱 화면은 온라인이면 항상 새로 받음. 아이콘·문제 은행·라이브러리는 캐시.
- `invest.html` — 「투자 자산관리」 페이지. 주가는 `prices.json`.
- `data/pig-price.json` — 돼지 경락가격(돈가). 아직 이를 화면에 보여 주는 페이지는 없음.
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
