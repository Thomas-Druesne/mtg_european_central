@echo off
title MTG European Central
cd /d "%~dp0"
echo Verification des dependances...
call npm install --no-audit --no-fund
start "" cmd /c "timeout /t 6 >nul & start http://localhost:5173"
call npm run dev
pause
