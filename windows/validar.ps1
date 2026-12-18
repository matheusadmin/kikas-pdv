$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$base = Join-Path ([IO.Path]::GetTempPath()) ('Kikas ' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $base | Out-Null
function Expand-KikasRuntime([string]$name, [string]$expected, [string]$folder) {
    $arquivo = (npm.cmd pack $name --pack-destination $base --ignore-scripts --silent | Select-Object -Last 1)
    $arquivo = Join-Path $base $arquivo
    if ((Get-FileHash -LiteralPath $arquivo -Algorithm SHA256).Hash -ne $expected) { throw 'Pacote diferente do esperado' }
    $dest = Join-Path $base $folder
    New-Item -ItemType Directory -Path $dest | Out-Null
    tar.exe -xf $arquivo -C $dest --strip-components 2
}
Expand-KikasRuntime 'node-win-x64@24.24.0' '63d831a5fff0b793b459b5abcfaa7ab58d36956630ae0674d2a58012a70ba7f1' 'runtime'
Expand-KikasRuntime '@embedded-postgres/windows-x64@17.12.0-beta.19' '7abb702ed3b9b82fe2807e48938f53638ee61f91f9f79454895c28b9205b956a' 'pgsql'
$env:KIKAS_TRACE = '1'
$env:PATH = "$base\runtime;$env:PATH"
$env:KIKAS_PG = Join-Path $base 'pgsql\bin'
$node = Join-Path $base 'runtime\node.exe'
npm.cmd ci --ignore-scripts --no-audit --no-fund
& $node teste-assinatura.mjs
& $node teste-desktop.mjs
if ($env:GITHUB_ACTIONS -ne 'true') { return }
if (Test-Path "$env:LOCALAPPDATA\KikasPiloto") { throw 'Necessária máquina descartável limpa' }
$stage = Join-Path $base 'stage'
New-Item -ItemType Directory -Path $stage | Out-Null
Copy-Item -Recurse -Path "$base\pgsql", 'public', 'node_modules' -Destination $stage
Copy-Item -Path $node, '*.ts', 'atualizar.mjs', 'manutencao.mjs', 'desktop.mjs', 'schema.sql', 'package.json', 'README.md' -Destination $stage
$nsis = Join-Path ${env:ProgramFiles(x86)} 'NSIS\makensis.exe'
if (!(Test-Path $nsis)) {
    $arq = (npm.cmd pack '@ohos-ports/nsis-bin@3.0.4-beta.0' --pack-destination $base --ignore-scripts --silent | Select-Object -Last 1)
    $arq = Join-Path $base $arq
    if ((Get-FileHash -LiteralPath $arq).Hash -ne '8d904fcb12f6c928440b684ab793d2275df3fd978fd717e1a8f2237a20713c9b'){throw 'NSIS diferente do previsto'}
    tar.exe -xf $arq -C $base
    $nsis = Join-Path $base 'package\Bin\makensis.exe'
}
foreach($script in 'launcher','setup'){
    & $nsis /V2 /DNATIVO "/DICO=$PWD\windows\kikas.ico" "/DOUT=$base" "/DSTAGE=$stage" "windows\$script.nsi"
}
$instalador = Start-Process "$base\Kikas-Setup-0.2.1.exe" -ArgumentList '/S' -PassThru
$piloto = "$env:LOCALAPPDATA\KikasPiloto"
if (!$instalador.WaitForExit(60000) -or $instalador.ExitCode -ne 0) {
    if(Test-Path "$piloto\instalacao.log"){Get-Content "$piloto\instalacao.log" -Tail 3}
    throw 'Instalação falhou'
}
if (!(Test-Path "$piloto\dados\base\PG_VERSION")) {throw 'Base ausente'}
if (!(Test-Path "$piloto\app-0.2.1\desinstalar.exe")) {throw 'Desinstalador ausente'}
$launcher = Start-Process "$piloto\app-0.2.1\Kikas.exe" -PassThru
$origem='http://127.0.0.1:47103'
function Invoke-KikasTeste([string]$rota, [hashtable]$dados) {
    Invoke-RestMethod -Uri "$origem/$rota" -Method Post -ContentType 'application/json' -Headers @{Origin=$origem} -Body ($dados | ConvertTo-Json -Compress) -WebSession $sessao -TimeoutSec 8
}
$sessao = New-Object Microsoft.PowerShell.Commands.WebRequestSession
for($i=0;$i -lt 30;$i++){
    Start-Sleep -Seconds 1
    try { if((Invoke-KikasTeste 'inicio' @{}).instalado){break} } catch {continue}
}
if($i -eq 30){throw 'Servidor local indisponível'}
$senha=[guid]::NewGuid().ToString()
Invoke-KikasTeste 'configurar' @{a=$senha;b=[guid]::NewGuid().ToString()}
Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha}
if((Invoke-KikasTeste 'estado' @{}).catalogo.Count -ne 7){throw 'Catálogo incorreto'}
Invoke-KikasTeste 'encerrar' @{}
if(!$launcher.WaitForExit(30000)){throw 'O caixa não encerrou'}
Write-Host 'OK NSIS, instalação limpa, inicialização, autenticação, catálogo e encerramento'
