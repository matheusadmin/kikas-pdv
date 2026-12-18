#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out=${1:?Informe a pasta absoluta de trabalho}
export NSISDIR="$out/nsis"
stage="$out/stage"
test -x "$NSISDIR/linux-x64/makensis"
test -f "$stage/pgsql/bin/postgres.exe"
test -f "$stage/node.exe"
cp -r node_modules public *.ts desktop.mjs manutencao.mjs atualizar.mjs package.json schema.sql README.md "$stage/"
for script in launcher setup; do
 "$NSISDIR/linux-x64/makensis" -V2 -DICO="$PWD/windows/kikas.ico" -DOUT="$out" -DSTAGE="$stage" "windows/$script.nsi"
done
