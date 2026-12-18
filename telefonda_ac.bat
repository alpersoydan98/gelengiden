@echo off
title Kampusumden Telefon Sunucusu
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sunucu.ps1"
pause
