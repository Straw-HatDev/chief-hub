@echo off
setlocal
cd /d "%~dp0"

set "STUDIO_DIR=%~dp0projects\2d-studio"

if not exist "%STUDIO_DIR%\.venv\Scripts\python.exe" (
    echo [ERROR] 2D Studio .venv not found in projects\2d-studio\.venv
    echo Run from projects\2d-studio:
    echo   uv venv .venv --python 3.12
    echo   uv pip install --link-mode=copy --python .venv\Scripts\python.exe -r backend\requirements.txt
    echo   .venv\Scripts\playwright.exe install chromium
    pause
    exit /b 1
)

if not exist "%STUDIO_DIR%\frontend\node_modules" (
    echo [ERROR] frontend\node_modules not found in projects\2d-studio\frontend
    echo Run:
    echo   cd projects\2d-studio\frontend ^&^& npm.cmd install
    pause
    exit /b 1
)

echo Launching Chief Hub Backend (http://127.0.0.1:8000)...
start "Chief Hub Backend" /D "%STUDIO_DIR%" cmd /k ".venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo Launching Chief Hub Portal & 2D Studio (http://127.0.0.1:5173)...
start "Chief Hub Portal" /D "%STUDIO_DIR%\frontend" cmd /k "npm.cmd run dev -- --host 127.0.0.1 --port 5173"

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5173"

echo Chief Hub is booting. Close the two server windows to stop.
endlocal
