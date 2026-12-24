@echo off
title Jyotishyam - జ్యోతిష్యం
color 0E
cd /d "%~dp0"

echo.
echo   జ్యోతిష్యం - స్థానిక యాప్ / Local app
echo   ------------------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js install avvaledu / Node.js is not installed.
  echo   Download: https://nodejs.org  ^(LTS version^)
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo   First time: installing packages ^(2-3 minutes^)...
  call npm install
  if errorlevel 1 (
    echo   npm install failed.
    pause
    exit /b 1
  )
)

call npm run app
echo.
pause
