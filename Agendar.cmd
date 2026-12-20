@echo off
setlocal
set "APPK=%LOCALAPPDATA%\KikasPiloto\app-0.2.4"
if not exist "%APPK%\backup.ts" (
  echo Instale o Kikas primeiro.
  pause
  exit /b 1
)
schtasks /create /f /tn "Kikas - Copia diaria" /sc daily /st 23:00 /tr "cmd /c cd /d \"%APPK%\" && node backup.ts" || (echo Falha ao agendar.&pause&exit /b 1)
echo Copia diaria agendada para 23:00. Destino externo: defina KIKAS_COPIA_EXTERNA.
pause
