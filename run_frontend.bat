@echo off
title Emergent AI Code - Frontend Server
echo [1/3] Navigating to frontend directory...
cd /d "%~dp0frontend"

echo [2/3] Installing Node dependencies...
where yarn >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo Using Yarn to install dependencies...
    yarn install
) else (
    echo Yarn not found. Using npm with --legacy-peer-deps...
    npm install --legacy-peer-deps
)

if %ERRORLEVEL% neq 0 (
    echo.
    echo ERROR: Failed to install node dependencies.
    echo If it failed due to a network or URL error, please check if you are connected to the internet.
    pause
    exit /b
)

echo [3/3] Starting React Dev Server...
where yarn >nul 2>nul
if %ERRORLEVEL% equ 0 (
    yarn start
) else (
    npm start
)
pause
