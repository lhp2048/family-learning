@echo off
call "%~dp0service.bat" install %*
exit /b %ERRORLEVEL%
