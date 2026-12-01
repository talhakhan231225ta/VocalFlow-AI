@echo off
title VocaFlow AI - AI Receptionist SaaS
echo ===================================================
echo   VocaFlow AI - Multi-Tenant AI Receptionist SaaS
echo   Intelligent Voice Receptionist Platform
echo ===================================================
echo.
echo Starting VocaFlow AI server on http://127.0.0.1:8000 ...
cd /d "%~dp0"
start "" http://127.0.0.1:8000
python server.py
if errorlevel 1 (
    echo.
    echo Server stopped or python not found. Check requirements.txt.
    pause
)
