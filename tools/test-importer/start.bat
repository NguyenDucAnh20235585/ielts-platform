@echo off
cd /d "%~dp0"
echo Starting the IELTS test importer...
docker info >nul 2>&1
if errorlevel 1 (
  echo Docker Desktop is not running. Open Docker Desktop, wait until it says "Running", then run this file again.
  pause
  exit /b 1
)
docker compose up -d --build
if errorlevel 1 (
  echo Could not start. Send a screenshot of this window to the developer.
  pause
  exit /b 1
)
timeout /t 3 >nul
start "" http://127.0.0.1:8765/
echo The importer is open at http://127.0.0.1:8765/  - run stop.bat when you are done.
timeout /t 10
