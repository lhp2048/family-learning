@echo off
setlocal EnableExtensions
rem Stop Family Learning on PORT (default 18028)

if not defined PORT set "PORT=18028"

echo Stopping listeners on port %PORT% ...
call "%~dp0kill_port_listener.bat" %PORT% python
echo Done.
exit /b 0
