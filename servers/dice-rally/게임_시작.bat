@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo   🎲 주사위 랠리 (Dice Rally) 준비 중...
echo ========================================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [오류] Node.js가 설치되어 있지 않습니다.
  echo https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요.
  pause
  exit /b 1
)

if not exist "server\dist\index.js" (
  echo 처음 실행입니다! 게임을 준비(설치 + 빌드)합니다. 몇 분 걸릴 수 있어요...
  call npm run cloud-build
)

if not exist "server\node_modules" (
  echo 처음 실행입니다! 서버 필수 패키지를 설치합니다...
  call npm --prefix server install --omit=dev
)

echo.
echo   - 교사 조작용 탭: http://localhost:3001/teacher
echo   - 학생 무대용 탭: http://localhost:3001/stage
echo ========================================================
start "" http://localhost:3001
node server/dist/index.js
pause
