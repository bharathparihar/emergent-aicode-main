@echo off
title Emergent AI Code - Backend Server
echo [1/3] Navigating to backend directory...
cd /d "%~dp0backend"

echo [2/3] Installing Python dependencies (pip)...
pip install -r requirements.txt
if %ERRORLEVEL% neq 0 (
    echo.
    echo ERROR: Failed to install python dependencies. Please make sure Python is installed and added to your system PATH.
    pause
    exit /b
)

echo [3/3] Starting FastAPI Server on port 8000...
uvicorn server:app --reload --port 8000
pause
