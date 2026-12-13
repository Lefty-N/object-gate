@echo off
cd /d "%~dp0"
py -3 scripts\build.py
if errorlevel 1 goto end
py -3 scripts\serve.py
:end
pause
