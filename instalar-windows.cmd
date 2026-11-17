@echo off
setlocal
cd /d "%~dp0"
echo Instalacao do SENAC WWW
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1" -InstallDocker
set "senac_exit=%errorlevel%"
echo.
if not "%senac_exit%"=="0" echo A instalacao nao foi concluida. Confira a mensagem acima.
pause
exit /b %senac_exit%
