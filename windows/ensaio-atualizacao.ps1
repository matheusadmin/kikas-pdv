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
$conta=Join-Path $env:GH_CONFIG_DIR 'hosts.yml'
try {
    & $gh release download v0.2.3-piloto.1 --repo $env:GITHUB_REPOSITORY --pattern 'Kikas-Setup-0.2.3.exe' --dir $base
    $exe=Join-Path $base 'Kikas-Setup-0.2.3.exe'
    if((Get-FileHash $exe).Hash -ne '7bde852539db63296c7c32c51dfc3c5bc452a9158eead1d540b14d259bc1291f'){throw 'Origem alterada'}
    # Credencial transitória de leitura apenas no diretório isolado do executor.
    Set-Content -LiteralPath $conta -Encoding utf8NoBOM -Value "github.com:`n    user: github-actions[bot]`n    oauth_token: $env:GH_TOKEN"
    Remove-Item Env:GH_TOKEN
    & $gh api "repos/$env:GITHUB_REPOSITORY/actions/runs/50363276492" --jq '.conclusion'
    $reserva=Join-Path $base 'sessao-temporaria.yml'
    Move-Item -LiteralPath $conta -Destination $reserva
    $inst=Start-Process $exe -ArgumentList '/S' -PassThru
    if(!$inst.WaitForExit(90000) -or $inst.ExitCode -ne 0){throw 'Falha na instalação inicial'}
    $app=Start-Process "$piloto\app-0.2.3\Kikas.exe" -PassThru
    Wait-Kikas
    $senha=[guid]::NewGuid().ToString()
    Invoke-KikasTeste 'configurar' @{a=$senha;b=[guid]::NewGuid().ToString()} | Out-Null
    Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha} | Out-Null
    Wait-Versao 'indisponivel'
    if(Test-Path "$piloto\atualizacoes\Kikas-Setup-0.2.4.exe"){throw 'Pacote inesperado sem sessão'}
    Write-Host 'OK sem sessão do GitHub CLI, consulta indisponível e login local ativo'
    Invoke-KikasTeste 'consultar' @{} | Out-Null
    Wait-Versao 'indisponivel'
    Write-Host 'OK verificar novamente sem autenticação mantém o aviso'
    $id=(Invoke-KikasTeste 'salvar' @{acao='abrir';valor=10000;anterior=0;motivo='';chave=[guid]::NewGuid().ToString()}).turno
    Invoke-KikasTeste 'salvar' @{acao='venda';turno=$id;versao=0;itens=@(@{id=2;q=1});total=600;valor=1000;motivo='';chave=[guid]::NewGuid().ToString()} | Out-Null
    if((Invoke-KikasTeste 'estado' @{}).turnos[0].saldo -ne 10600){throw 'Caixa local sem sessão falhou'}
    Write-Host 'OK venda e caixa local sem conexão ao GitHub'
    Move-Item -LiteralPath $reserva -Destination $conta
    Invoke-KikasTeste 'consultar' @{} | Out-Null
    Write-Host 'OK nova consulta na mesma instância após autenticação do CLI'
    if((Wait-Versao 'pronta') -ne '0.2.4'){throw 'Versão diferente'}
    $hash=(Get-FileHash "$piloto\atualizacoes\Kikas-Setup-0.2.4.exe").Hash
    Write-Host "Arquivo baixado pelo Kikas $hash"
    if($hash -ne '13934683662ba7f80825ee97388a67426011e61f3418dd3ac62b36401e84de2b'){throw 'Pacote diferente do compilado'}
    try{Invoke-KikasTeste 'instalar' @{versao='0.2.4'};throw 'Instalação aceita com turno aberto'}
    catch{if($_.Exception.Response.StatusCode.value__ -ne 409 -or $_.ErrorDetails.Message -notmatch 'turno'){throw}}
    Write-Host 'OK instalação impedida com turno aberto'
    Invoke-KikasTeste 'salvar' @{acao='fechar';turno=$id;versao=1;valor=10600;manter=10000;motivo='';chave=[guid]::NewGuid().ToString()} | Out-Null
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class KikasWizard {
    [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr h,int n);
    [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
}
"@
    Invoke-KikasTeste 'instalar' @{versao='0.2.4'} | Out-Null
    if(!$app.WaitForExit(30000)){throw 'A versão antiga não encerrou'}
    $clicou=$false
    for($i=0;$i -lt 160;$i++){
        Start-Sleep -Milliseconds 750
        $janela=Get-Process -Name 'Kikas-Setup-0.2.4' -ErrorAction SilentlyContinue | Where-Object MainWindowHandle -ne 0 | Select-Object -First 1
        if(!$janela){if($clicou -and (Test-Path "$piloto\app-0.2.4\desinstalar.exe")){break};continue}
        if($janela.MainWindowTitle -notmatch 'Kikas.*0\.2\.4'){continue}
        $botao=[KikasWizard]::GetDlgItem($janela.MainWindowHandle,1)
        if($botao -eq [IntPtr]::Zero -or ![KikasWizard]::IsWindowEnabled($botao)){continue}
        if($clicou -and !(Test-Path "$piloto\app-0.2.4\desinstalar.exe")){continue}
        if((Get-FileHash -LiteralPath $janela.Path).Hash -ne $hash){throw 'Instalador inesperado'}
        [void][KikasWizard]::PostMessage($botao,0x00F5,[IntPtr]::Zero,[IntPtr]::Zero)
        Write-Host 'Assistente NSIS confirmado'
        $clicou=$true
        Start-Sleep -Seconds 2
    }
    if(!$clicou -or $i -ge 160){throw 'O assistente de instalação não concluiu'}
    if(!(Get-ChildItem "$piloto\copias\Kikas-*\verificacao.txt")){throw 'Faltou a cópia verificada'}
    Wait-Kikas
    $versao=(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\KikasTreino').DisplayVersion
    if($versao -ne '0.2.4'){throw 'Registro não atualizado'}
    Invoke-KikasTeste 'entrar' @{nome='Matheus';senha=$senha} | Out-Null
    $historico=(Invoke-KikasTeste 'estado' @{}).turnos
    if($historico.Count -ne 1 -or $historico[0].id -ne $id -or !$historico[0].fechado -or $historico[0].saldo -ne 10600 -or $historico[0].vendas -ne 600 -or $historico[0].versao -ne 1){throw 'Histórico divergente'}
    Wait-Versao 'atual'
    Invoke-KikasTeste 'encerrar' @{} | Out-Null
    Write-Host 'OK atualização real 0.2.3 para 0.2.4, cópia, reabertura, autenticação e saldo R$ 106,00 com uma venda'
} finally {
    if($reserva){Remove-Item -LiteralPath $reserva -Force -ErrorAction SilentlyContinue}
    Remove-Item -LiteralPath $conta -Force -ErrorAction SilentlyContinue
}
