@echo off
setlocal EnableExtensions
rem Restart Family Learning on Windows

cd /d "%~dp0.."
if not defined PORT set "PORT=18028"

call "%~dp0stop_service_win.bat"
call "%~dp0start_service_win.bat"
exit /b %ERRORLEVEL%
