@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:5163/studio >nul 2>nul
if not errorlevel 1 (
  start "" http://127.0.0.1:5163/
  exit /b
)
python app.py --open
if errorlevel 1 pause
