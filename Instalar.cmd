@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" || goto requisito
if not exist "%ProgramFiles%\PostgreSQL\17\bin\pg_ctl.exe" goto requisito
set "APPK=%LOCALAPPDATA%\KikasPiloto\app-dev-0.2.2"
if not exist "%APPK%\public" mkdir "%APPK%\public"
for %%F in (server.ts db.ts backup.ts parar.ts schema.sql package.json Iniciar.cmd Copia.cmd Parar.cmd README.md) do copy /y "%%F" "%APPK%\" >nul || goto falha
for %%F in (index.html caixa.js pedidos.js) do copy /y "public\%%F" "%APPK%\public\" >nul || goto falha
powershell.exe -NoProfile -Command "$w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Kikas - Desenvolvimento.lnk')); $s.TargetPath=(Join-Path $env:APPK 'Iniciar.cmd'); $s.WorkingDirectory=$env:APPK; $s.Save()" || goto falha
call "%APPK%\Iniciar.cmd"
exit /b
:requisito
echo Requer Node 24 ou superior e PostgreSQL 17 com ferramentas de linha de comando. Consulte README.md.
pause
exit /b 1
:falha
echo Falha na copia ou no atalho. Consulte README.md.
pause
exit /b 1
