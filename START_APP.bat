@echo off
title The Elite Stay PG - WhatsApp Notification
cd /d "%~dp0"
echo ======================================================
echo   Starting The Elite Stay PG - WhatsApp Notification
echo ======================================================
echo.
start "" http://localhost:3000
npm run dev
pause
