@echo off
setlocal
cd /d "%~dp0"
title Classic Strikers

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 20 (
  echo Your Node.js is too old. Install the LTS version from https://nodejs.org and run this file again.
  node -v
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing, this takes a few minutes the first time...
  call npm install
  if errorlevel 1 (
    echo Install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

set STRIKERS_DATA_DIR=%~dp0.data
echo Checking this computer...
call node scripts\doctor.mjs
if errorlevel 1 (
  pause
  exit /b 1
)

if "%ADMIN_PASSWORD%"=="" set /p ADMIN_PASSWORD=Choose a desk password: 

call node scripts\backup.mjs
echo.
echo Building the site, about a minute...
call npm run build
if errorlevel 1 (
  echo Build failed. Send a photo of the lines above to get it fixed.
  pause
  exit /b 1
)

echo.
echo Ready soon. Open http://127.0.0.1:4177 and the desk at http://127.0.0.1:4177/desk
echo Keep this window open; close it to stop. Your data is saved in the .data folder next to this file. Do not delete it.
echo.
start "" cmd /c "timeout /t 5 >nul & start http://127.0.0.1:4177"
powershell -NoProfile -Command "npm start 2>&1 | Tee-Object -FilePath run.log"
echo.
echo The site stopped. Send the lines above, or the file run.log in this folder.
pause
