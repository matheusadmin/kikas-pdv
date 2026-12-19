$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$piloto="$env:LOCALAPPDATA\KikasPiloto"
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:KIKAS_RUNNER -ne 'github-hosted' -or (Test-Path $piloto)) {throw 'Exige executor descartável limpo'}
$base=Join-Path $env:RUNNER_TEMP ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $base | Out-Null
$webkey = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
if (!(Test-Path "HKLM:\SOFTWARE\WOW6432Node\$webkey") -and !(Test-Path "HKCU:\SOFTWARE\$webkey")){
    $bootstrap = Join-Path $base 'WebViewSetup.exe'
    Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrap
    $assinatura = Get-AuthenticodeSignature $bootstrap
    if ($assinatura.Status -ne 'Valid' -or $assinatura.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Assinatura inválida do WebView2'}
    $web = Start-Process $bootstrap -ArgumentList '/silent','/install' -PassThru -Wait
    if($web.ExitCode -ne 0){throw 'Falha ao instalar WebView2 no executor descartável'}
}
$origem='http://127.0.0.1:47103'
$sessao=New-Object Microsoft.PowerShell.Commands.WebRequestSession
function Invoke-KikasTeste([string]$rota,[hashtable]$dados){
    Invoke-RestMethod -Uri "$origem/$rota" -Method Post -ContentType 'application/json' -Headers @{Origin=$origem} -Body ($dados | ConvertTo-Json -Depth 6 -Compress) -WebSession $sessao -TimeoutSec 15
}
function Wait-Kikas {
    for($i=0;$i -lt 60;$i++){
        Start-Sleep -Seconds 1
        try {if((Invoke-KikasTeste 'inicio' @{}).janelaPronta){return}}catch{continue}
    }
    throw 'Janela indisponível'
}
function Wait-Versao([string]$esperada){
    $antiga=''
    for($i=0;$i -lt 150;$i++){
        $v=Invoke-KikasTeste 'versao' @{}
        if($antiga -ne $v.fase){Write-Host "Canal: $($v.fase) $($v.versao)";$antiga=$v.fase}
        if($v.fase -eq $esperada){return $v.versao}
        if($v.fase -notin @('consultando','baixando')){throw 'Falha no canal de atualização'}
        Start-Sleep -Seconds 1
    }
    throw 'Tempo de download excedido'
}
$gh="$env:ProgramFiles\GitHub CLI\gh.exe"
if(!(Test-Path $gh)){throw 'GitHub CLI ausente no caminho padrão'}
$env:GH_CONFIG_DIR=Join-Path $base 'gh'
New-Item -ItemType Directory -Path $env:GH_CONFIG_DIR | Out-Null
    & $gh release download v0.2.3-piloto.1 --repo $env:GITHUB_REPOSITORY --pattern 'Kikas-Setup-0.2.3.exe' --dir $base
    $exe=Join-Path $base 'Kikas-Setup-0.2.3.exe'
    if((Get-FileHash $exe).Hash -ne '7bde852539db63296c7c32c51dfc3c5bc452a9158eead1d540b14d259bc1291f'){throw 'Origem alterada'}
    Remove-Item Env:GH_TOKEN
    $inst=Start-Process $exe -ArgumentList '/S' -PassThru
    if(!$inst.WaitForExit(90000) -or $inst.ExitCode -ne 0){throw 'Falha na instalação inicial'}
    $app=Start-Process "$piloto\app-0.2.3\Kikas.exe" -PassThru
    Wait-Kikas
    $senha=[guid]::NewGuid().ToString()
    Invoke-KikasTeste 'configurar' @{a=$senha;b=[guid]::NewGuid().ToString()} | Out-Null
    Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha} | Out-Null
    Wait-Versao 'indisponivel'
    $id=(Invoke-KikasTeste 'salvar' @{acao='abrir';valor=10000;anterior=0;motivo='';chave=[guid]::NewGuid().ToString()}).turno
    Invoke-KikasTeste 'salvar' @{acao='venda';turno=$id;versao=0;itens=@(@{id=2;q=1});total=600;valor=1000;motivo='';chave=[guid]::NewGuid().ToString()} | Out-Null
    if((Invoke-KikasTeste 'estado' @{}).turnos[0].saldo -ne 10600){throw 'Caixa local sem sessão falhou'}
    Write-Host 'OK venda e caixa local sem conexão ao GitHub'
    Invoke-KikasTeste 'salvar' @{acao='fechar';turno=$id;versao=1;valor=10600;manter=10000;motivo='';chave=[guid]::NewGuid().ToString()} | Out-Null

Invoke-KikasTeste 'encerrar' @{} | Out-Null
if(!$app.WaitForExit(30000)){throw 'Versão anterior aberta'}
Start-Sleep -Seconds 3
$inst=Start-Process "$env:RUNNER_TEMP\Kikas-Piloto.exe" -ArgumentList '/S' -PassThru
if(!$inst.WaitForExit(90000) -or $inst.ExitCode -ne 0){throw 'Falha ao atualizar'}
if(!(Test-Path "$piloto\Kikas.ativar")){throw 'Convite ausente'}
if(!(Get-ChildItem "$piloto\copias\Kikas-*\verificacao.txt")){throw 'Cópia ausente'}
$v=(Get-Content distribuicao/pacote.json -Raw | ConvertFrom-Json).versao
foreach($n in 1,2){
    $sessao=New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $app=Start-Process "$piloto\app-$v\Kikas.exe" -PassThru
    Wait-Kikas
    Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha} | Out-Null
    $historico=(Invoke-KikasTeste 'estado' @{}).turnos
    if($historico.Count -ne 1 -or $historico[0].id -ne $id -or !$historico[0].fechado -or $historico[0].saldo -ne 10600 -or $historico[0].vendas -ne 600){throw 'Histórico divergente'}
    Wait-Versao 'atual'
    if(Test-Path "$piloto\Kikas.ativar"){throw 'Convite ainda presente'}
    Invoke-KikasTeste 'encerrar' @{} | Out-Null
    if(!$app.WaitForExit(30000)){throw 'Aplicativo aberto'}
    Start-Sleep -Seconds 3
    Write-Host "OK abertura $n, versão $v, login, histórico, venda e saldo de 106 reais"
}
