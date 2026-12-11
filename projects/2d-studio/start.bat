@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] .venv not found. Run:
    echo   uv venv .venv --python 3.12
    echo   uv pip install --python .venv\Scripts\python.exe -r backend\requirements.txt
    echo   .venv\Scripts\playwright.exe install chromium
    pause
    exit /b 1
)

if not exist "frontend\node_modules" (
    echo [ERROR] frontend\node_modules not found. Run:
    echo   cd frontend ^&^& npm.cmd install
    pause
    exit /b 1
)

echo Launching Chief Generation Hub Backend (http://127.0.0.1:8000)...
start "Chief Hub Backend" cmd /k ".venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo Launching Chief Generation Hub Frontend (http://127.0.0.1:5173)...
start "Chief Hub Frontend" cmd /k "cd frontend && npm.cmd run dev -- --host 127.0.0.1 --port 5173"

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5173"

echo Chief Generation Hub is booting. Close the two server windows to stop.
endlocal
