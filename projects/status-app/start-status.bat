@echo off
title STATUS - 100-Mile Live Monitor
cd /d "%~dp0"
echo Starting STATUS Live Regional Monitor on http://127.0.0.1:8765/ ...
start "" powershell.exe -NoExit -ExecutionPolicy Bypass -File "%~dp0server.ps1"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/"
