#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out=${1:?Informe a pasta absoluta de trabalho}
export NSISDIR="$out/nsis"
stage="$out/stage"
test -x "$NSISDIR/linux-x64/makensis"
test -f "$stage/pgsql/bin/postgres.exe"
test -f "$stage/node.exe"
test -f "$stage/kikas-janela.exe" || { echo "Copie antes a janela compilada no Windows ou use a rotina validar.ps1 no GitHub Actions."; exit 1; }
cp -r node_modules public *.ts desktop.mjs manutencao.mjs atualizar.mjs canal.mjs package.json schema.sql README.md "$stage/"
for script in launcher setup; do
 "$NSISDIR/linux-x64/makensis" -V2 -DICO="$PWD/windows/kikas.ico" -DOUT="$out" -DSTAGE="$stage" "windows/$script.nsi"
done
