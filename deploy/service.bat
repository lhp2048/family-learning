@echo off
setlocal EnableExtensions
cd /d "%~dp0.."
set "ROOT=%CD%"
set "VENV=%ROOT%\.venv"
set "PID=%ROOT%\.server.pid"
set "LOG=%ROOT%\.server.log"

if "%~1"=="" goto usage
set "ACTION=%~1"
shift

if /i "%ACTION%"=="install" goto do_install
if /i "%ACTION%"=="start" goto do_start
if /i "%ACTION%"=="stop" goto do_stop
if /i "%ACTION%"=="restart" goto do_restart
if /i "%ACTION%"=="status" goto do_status
echo Unknown action: %ACTION%
goto usage

:do_install
python -m venv "%VENV%"
"%VENV%\Scripts\pip.exe" install -e "%ROOT%"
echo Install complete.
exit /b 0

:do_start
if not exist "%VENV%\Scripts\family-learning.exe" (
  echo ERROR: Run install.bat first.
  exit /b 1
)
if exist "%PID%" (
  for /f "usebackq delims=" %%p in ("%PID%") do (
    tasklist /FI "PID eq %%p" 2>nul | find "%%p" >nul && (
      echo Already running ^(pid %%p^)
      exit /b 0
    )
  )
)
REM Avoid redirecting stdout+stderr to the same file (PowerShell locks).
powershell -NoProfile -Command ^
  "$p = Start-Process -FilePath '%VENV%\Scripts\family-learning.exe' -WorkingDirectory '%ROOT%' -RedirectStandardOutput '%LOG%' -RedirectStandardError '%LOG%.err' -PassThru -WindowStyle Hidden; $p.Id | Out-File -Encoding ascii '%PID%'"
echo Started. Log: %LOG%
exit /b 0

:do_stop
if not exist "%PID%" (
  echo Not running
  exit /b 0
)
for /f "usebackq delims=" %%p in ("%PID%") do taskkill /PID %%p /F >nul 2>&1
del /f /q "%PID%" >nul 2>&1
echo Stopped
exit /b 0

:do_restart
call "%~f0" stop
call "%~f0" start
exit /b %ERRORLEVEL%

:do_status
echo url=http://127.0.0.1:18028/
if exist "%PID%" (
  for /f "usebackq delims=" %%p in ("%PID%") do (
    tasklist /FI "PID eq %%p" 2>nul | find "%%p" >nul && (
      echo running  pid=%%p
      exit /b 0
    )
  )
)
echo stopped
exit /b 0

:usage
echo Usage: service.bat install^|start^|stop^|restart^|status
exit /b 1
