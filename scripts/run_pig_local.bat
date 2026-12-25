@echo off
chcp 65001 >nul
REM 내 PC에서 돈가 API 응답만 확인합니다(저장·올리기 없음). 수집은 GitHub Actions 가 합니다.
REM 돈가는 albert 에게만 보이는 자료라 저장소에 올리지 않습니다.
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\fetch_pigprice.ps1 diag
pause
