@echo off
rem Mongmongup extension updater (Windows) - runs mongmongup-update.ps1 next to this file
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0mongmongup-update.ps1"
pause
