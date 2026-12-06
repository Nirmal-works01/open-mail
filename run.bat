@echo off
title Mail Sender - Free & Open Source Email Tool
cd /d "%~dp0"

echo ========================================
echo   Mail Sender - Starting Server...
echo ========================================

:: Check if node_modules exists, if not install
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: npm install failed
        pause
        exit /b 1
    )
)

:: Check if .env exists
if not exist ".env" (
    echo WARNING: .env file not found. Copying from .env.example...
    copy .env.example .env >nul
    echo Please edit .env with your SMTP credentials before sending mail.
    echo.
)

echo Starting Mail Sender on http://localhost:3000
echo Dashboard:    http://localhost:3000/dashboard
echo Contact Form: http://localhost:3000/
echo.
echo Press CTRL+C to stop the server.
echo ========================================

node server.js

pause
