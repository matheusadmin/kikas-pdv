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
function Expand-PostgresClientTools {
    $versao = '17.12-1'
    $arquivo = Join-Path $base "postgresql-$versao-windows-x64-binaries.zip"
    $url = "https://get.enterprisedb.com/postgresql/postgresql-$versao-windows-x64-binaries.zip"
    Invoke-WebRequest -Uri "$url.sha256" -OutFile "$arquivo.sha256"
    $checksum = [IO.File]::ReadAllText("$arquivo.sha256")
    $match = [regex]::Match($checksum, '(?i)\\b[0-9a-f]{64}\\b')
    if (!$match.Success) { throw 'Checksum oficial PostgreSQL 17 não encontrado' }
    Invoke-WebRequest -Uri $url -OutFile $arquivo
    if ((Get-FileHash -LiteralPath $arquivo -Algorithm SHA256).Hash -ne $match.Value.ToUpperInvariant()) {
        throw 'Checksum PostgreSQL 17 inválido'
    }
    tar.exe -xf $arquivo -C $base 'pgsql/bin' 'pgsql/lib'
    foreach ($nome in 'pg_dump.exe','pg_restore.exe','createdb.exe','psql.exe') {
        if (!(Test-Path (Join-Path $base "pgsql\\bin\\$nome"))) { throw "Ferramenta PostgreSQL ausente: $nome" }
    }
    $assinaturas = @(Get-ChildItem (Join-Path $base 'pgsql\\bin') -File | Where-Object { $_.Extension -in '.exe','.dll' } | Get-AuthenticodeSignature)
    if (!$assinaturas.Count -or @($assinaturas | Where-Object { $_.Status -ne 'Valid' -or $_.SignerCertificate.Subject -notmatch 'CN=EnterpriseDB Corporation,' }).Count) {
        throw 'Assinatura Authenticode inválida nos binários PostgreSQL'
    }
    $versaoObtida = (& (Join-Path $base 'pgsql\\bin\\pg_dump.exe') --version | Out-String).Trim()
    if ($versaoObtida -notmatch '^pg_dump \\(PostgreSQL\\) 17\\.12\\b') { throw "Versão inesperada do pg_dump: $versaoObtida" }
    Write-Host "OK ferramentas PostgreSQL $versao: checksum oficial, assinatura EDB e versão conferidos"
}
Expand-PostgresClientTools
$env:KIKAS_TRACE = '1'
$env:PATH = "$base\runtime;$env:PATH"
$env:KIKAS_PG = Join-Path $base 'pgsql\bin'
$node = Join-Path $base 'runtime\node.exe'
npm.cmd ci --ignore-scripts --no-audit --no-fund
& $node teste-assinatura.mjs
& $node teste-canal.mjs
& $node teste.mjs
if ($LASTEXITCODE -ne 0) { throw 'Falha nos testes integrados de banco, caixa, pedidos e backup' }
& $node teste-desktop.mjs
if ($LASTEXITCODE -ne 0) { throw 'Falha nos testes de instalação, atualização e recuperação' }
if ($env:GITHUB_ACTIONS -ne 'true') { return }
if (Test-Path "$env:LOCALAPPDATA\KikasPiloto") { throw 'Necessária máquina descartável limpa' }
$stage = Join-Path $base 'stage'
New-Item -ItemType Directory -Path $stage | Out-Null
Copy-Item -Recurse -Path "$base\pgsql", 'public', 'node_modules' -Destination $stage
Copy-Item -Path $node, '*.ts', 'atualizar.mjs', 'canal.mjs', 'manutencao.mjs', 'desktop.mjs', 'schema.sql', 'package.json', 'README.md' -Destination $stage
Copy-Item -Path 'janela\target\debug\kikas-janela.exe', 'windows\LICENCA-PostgreSQL.txt' -Destination $stage
$lic = Join-Path $base 'licencas'
New-Item -ItemType Directory -Path $lic | Out-Null
$pacote = npm.cmd pack node-linux-x64@24.24.0 --pack-destination $base --ignore-scripts --silent
$tar = Join-Path $base $pacote
if ((Get-FileHash -LiteralPath $tar).Hash -ne '8a6cee38d46f52e673962ecf1c941e0a109dc083899f917d05f78ad0aa98e6a6'){throw 'Pacote de licenças inválido'}
tar.exe -xf $tar -C $lic package/LICENSE
Copy-Item "$lic\package\LICENSE" "$stage\LICENCA-Node.txt"
tar.exe -xf "$base\embedded-postgres-windows-x64-17.12.0-beta.19.tgz" -C $lic package/LICENSE.md
Copy-Item "$lic\package\LICENSE.md" "$stage\LICENCA-Embedded.txt"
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
$webkey = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
if (!(Test-Path "HKLM:\SOFTWARE\WOW6432Node\$webkey") -and !(Test-Path "HKCU:\SOFTWARE\$webkey")){
    $bootstrap = Join-Path $base 'WebViewSetup.exe'
    Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrap
    $assinatura = Get-AuthenticodeSignature $bootstrap
    if ($assinatura.Status -ne 'Valid' -or $assinatura.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Assinatura inválida do WebView2'}
    $web = Start-Process $bootstrap -ArgumentList '/silent','/install' -PassThru -Wait
    if($web.ExitCode -ne 0){throw 'Falha ao instalar WebView2 no executor descartável'}
}
$instalador = Start-Process "$base\Kikas-Setup-0.2.4.exe" -ArgumentList '/S' -PassThru
$piloto = "$env:LOCALAPPDATA\KikasPiloto"
if (!$instalador.WaitForExit(60000) -or $instalador.ExitCode -ne 0) {
    if(Test-Path "$piloto\instalacao.log"){Get-Content "$piloto\instalacao.log" -Tail 3}
    throw 'Instalação falhou'
}
if (!(Test-Path "$piloto\dados\base\PG_VERSION")) {throw 'Base ausente'}
if (!(Test-Path "$piloto\app-0.2.4\desinstalar.exe")) {throw 'Desinstalador ausente'}
$launcher = Start-Process "$piloto\app-0.2.4\Kikas.exe" -PassThru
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
function Test-Janela {
    for($i=0;$i -lt 40;$i++){
        $janelas = @(Get-Process -Name 'kikas-janela' -ErrorAction SilentlyContinue)
        if ($janelas.Count -eq 1 -and $janelas[0].MainWindowHandle -ne 0 -and $janelas[0].MainWindowTitle -match 'Kikas' -and (Invoke-KikasTeste 'inicio' @{}).janelaPronta){
            Write-Host 'OK janela própria visível, WebView2 e tela carregada.'
            return
        }
        Start-Sleep 1
    }
    if(Test-Path "$piloto\instalacao.log"){Get-Content "$piloto\instalacao.log" -Tail 4}
    Get-Process 'kikas*' -ErrorAction SilentlyContinue | Select-Object Name,MainWindowHandle,MainWindowTitle
    throw 'Janela nativa não confirmada'
}
Test-Janela
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class KikasWindow {
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out Rect r);
    public struct Rect { public int left, top, right, bottom; }
}
"@
function Assert-KikasWindow([bool]$painel) {
    for ($n=0; $n -lt 50; $n++) {
        Start-Sleep -Milliseconds 100
        $h=(Get-Process -Name 'kikas-janela').MainWindowHandle
        $r=New-Object 'KikasWindow+Rect'
        if (![KikasWindow]::GetClientRect($h,[ref]$r)) {continue}
        if ([KikasWindow]::IsZoomed($h) -ne $painel) {continue}
        if (!$painel -and ($r.right -ne 420 -or $r.bottom -ne 480)) {continue}
        Write-Host "OK painel=$painel client=$($r.right)x$($r.bottom)"
        return
    }
    throw "Janela fora do tamanho esperado, painel=$painel client=$($r.right)x$($r.bottom)"
}
Assert-KikasWindow $false
$segunda=Start-Process "$piloto\app-0.2.4\Kikas.exe" -PassThru
if(!$segunda.WaitForExit(15000)){throw 'Segunda instância não encerrou'}
Test-Janela
$senha=[guid]::NewGuid().ToString()
$senhaDono=[guid]::NewGuid().ToString()
Invoke-KikasTeste 'configurar' @{a=$senha;b=$senhaDono}
Invoke-KikasTeste 'entrar' @{nome='Proprietária';senha=$senhaDono}
if((Invoke-KikasTeste 'versao' @{}).fase -notin @('consultando','cli','indisponivel','atual')){throw 'Canal inesperado no piloto sem credenciais'}
Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha}
if((Invoke-KikasTeste 'estado' @{}).catalogo.Count -ne 7){throw 'Catálogo incorreto'}
Invoke-KikasTeste 'janela-pronta' @{}
Assert-KikasWindow $true
Invoke-KikasTeste 'sair' @{}
Invoke-KikasTeste 'janela-pronta' @{}
Assert-KikasWindow $false
Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha}
Invoke-KikasTeste 'janela-pronta' @{}
Assert-KikasWindow $true
$ociosa=[System.Net.Sockets.TcpClient]::new('127.0.0.1',47103)
try {
    Invoke-KikasTeste 'sair' @{}
    Invoke-KikasTeste 'entrar' @{nome='Proprietária';senha=$senhaDono}
    Invoke-KikasTeste 'encerrar' @{}
    if(!$launcher.WaitForExit(30000)){
        Get-Process 'kikas*','node','postgres' -ErrorAction SilentlyContinue | Select-Object Name,Id,MainWindowTitle | Out-Host
        if(Test-Path "$piloto\instalacao.log"){Get-Content "$piloto\instalacao.log" -Tail 4}
        throw 'O caixa não encerrou'
    }
} finally { $ociosa.Dispose() }
Write-Host 'OK NSIS, instalação limpa, inicialização, autenticação, catálogo e encerramento'

$launcher = Start-Process "$piloto\app-0.2.4\Kikas.exe" -PassThru
Test-Janela
if(!(Get-Process -Name 'kikas-janela').CloseMainWindow()){throw 'O X da janela não respondeu'}
if(!$launcher.WaitForExit(30000)){throw 'Falha ao fechar pelo X'}
if(Test-Path "$piloto\dados\base\postmaster.pid"){throw 'Banco não encerrou'}
Write-Host 'OK reabertura, janela única e encerramento pelo X'
Copy-Item "$base\Kikas-Setup-0.2.4.exe" .
Get-FileHash Kikas-Setup-0.2.4.exe
