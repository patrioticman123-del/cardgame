@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 1 >nul & start http://localhost:5173"
  node dev\serve.js
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 1 >nul & start http://localhost:5173"
  python -m http.server 5173
  goto :eof
)
echo Node.js or Python not found. You can also double-click index.html directly.
pause
