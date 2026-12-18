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
$env:KIKAS_PG = Join-Path $base 'pgsql\bin'
$node = Join-Path $base 'runtime\node.exe'
npm.cmd ci --ignore-scripts --no-audit --no-fund
& $node teste-assinatura.mjs
& $node teste-desktop.mjs
