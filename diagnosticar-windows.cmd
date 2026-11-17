@echo off
setlocal
cd /d "%~dp0"
echo Diagnostico do Docker sem alterar configuracao ou servicos
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1" -CheckOnly
set "senac_exit=%errorlevel%"
echo.
pause
exit /b %senac_exit%
