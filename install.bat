@echo off
call "%~dp0deploy\service.bat" install %*
exit /b %ERRORLEVEL%
