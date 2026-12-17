@echo off
rem audio\zh 폴더의 mp3 를 종류별 하위 폴더(w, s, g, d, c)로 옮긴다. (파일 내용은 그대로, 다시 올릴 필요 없음)
rem 사용법: 저장소를 내려받은 폴더(예: 중국어앱)에서 이 파일을 더블클릭하거나 'scripts\move_audio.bat' 실행. git 이 설치되어 있어야 한다.
cd /d "%~dp0.."
git pull
for %%P in (w s g d c) do (
  if not exist "audio\zh\%%P" mkdir "audio\zh\%%P"
  for %%F in (audio\zh\%%P*.mp3) do git mv "%%F" "audio\zh\%%P\%%~nxF"
)
git add -A audio
git commit -m "audio: 종류별 하위 폴더로 정리"
git push
echo.
echo 끝났습니다.
pause
