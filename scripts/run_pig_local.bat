@echo off
chcp 65001 >nul
REM 내 PC(한국)에서 돈가를 받아 GitHub에 올립니다. 작업 스케줄러에서 하루 2번 실행하세요.
REM 사전 준비: 저장소를 PC에 clone(Git 설치), 명령 프롬프트에서  setx EKAPE_API_KEY "인증키"  (한 번만, 이후 새 창)
cd /d "%~dp0.."
git pull --rebase
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\fetch_pigprice.ps1
git add -A data
git diff --cached --quiet || (git commit -m "돈가 자료 갱신(PC)" && git push)
