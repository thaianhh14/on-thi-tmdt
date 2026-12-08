@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 if exist "%USERPROFILE%\.codex\video-tools\node\npm.cmd" set "PATH=%USERPROFILE%\.codex\video-tools\node;%PATH%"
where npm.cmd >nul 2>nul
if errorlevel 1 goto missing_node

node -e "fetch('http://127.0.0.1:4173/',{signal:AbortSignal.timeout(1000)}).then(r=>r.text()).then(html=>process.exit(html.includes('study-hero.webp')?0:1)).catch(()=>process.exit(1))"
if errorlevel 1 goto serve
start "" "http://127.0.0.1:4173/"
exit /b 0

:serve
if not exist "node_modules\.bin\vite.cmd" (
  call npm ci --no-fund --no-audit
  if errorlevel 1 goto failed
)
if exist "dist\index.html" (
  call npm run preview -- --port 4173 --strictPort --open
) else (
  call npm run dev -- --port 4173 --strictPort --open
)
if errorlevel 1 goto failed
exit /b 0

:missing_node
echo Node.js 22.13+ with npm is required.
pause
exit /b 1

:failed
echo The site could not start. See the output above.
pause
exit /b 1
