@echo off
cd /d "%~dp0"
start "FastAPI Backend" cmd /k run-backend.bat
timeout /t 3 >nul
start "React Frontend" cmd /k run-frontend.bat
