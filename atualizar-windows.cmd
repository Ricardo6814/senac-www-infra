@echo off
setlocal
cd /d "%~dp0"
echo Atualizacao do SENAC WWW com backup obrigatorio
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1" -Update
set "senac_exit=%errorlevel%"
echo.
if not "%senac_exit%"=="0" echo A atualizacao nao foi concluida. Confira a mensagem acima.
pause
exit /b %senac_exit%
