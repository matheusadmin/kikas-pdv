@echo off
cd /d "%~dp0"
echo Kikas - treinamento. Mantenha esta janela aberta. Use Ctrl+C para encerrar.
start "" /b powershell.exe -NoProfile -Command "for($i=0;$i -lt 45;$i++){Start-Sleep 1;try{if((Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:47103/').StatusCode -eq 200){Start-Process 'http://127.0.0.1:47103/';break}}catch{}}"
node server.ts
if errorlevel 1 pause
