#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:?Indique uma nova pasta absoluta}
[[ $out == /* ]]
mkdir "$out"
npm ci --ignore-scripts --no-audit --no-fund
(
cd "$out"
for name in node-win-x64@24.24.0 node-linux-x64@24.24.0 @embedded-postgres/windows-x64@17.12.0-beta.19 @ohos-ports/nsis-bin@3.0.4-beta.0; do
 npm pack "$name" --silent --ignore-scripts
done
sha256sum -c <<'HASHES'
8d904fcb12f6c928440b684ab793d2275df3fd978fd717e1a8f2237a20713c9b  ohos-ports-nsis-bin-3.0.4-beta.0.tgz
7abb702ed3b9b82fe2807e48938f53638ee61f91f9f79454895c28b9205b956a  embedded-postgres-windows-x64-17.12.0-beta.19.tgz
8a6cee38d46f52e673962ecf1c941e0a109dc083899f917d05f78ad0aa98e6a6  node-linux-x64-24.24.0.tgz
63d831a5fff0b793b459b5abcfaa7ab58d36956630ae0674d2a58012a70ba7f1  node-win-x64-24.24.0.tgz
HASHES
mkdir -p stage/pgsql nsis
tar xf ohos*.tgz --strip-components=1 -C nsis
tar xf embedded*.tgz -C stage/pgsql --strip-components=2 package/native
tar xf node-win*.tgz --strip-components=2 -C stage package/bin/node.exe
tar xOf node-linux*.tgz package/LICENSE >stage/LICENCA-Node.txt
tar xOf embedded*.tgz package/LICENSE.md >stage/LICENCA-Embedded.txt
cp nsis/COPYING stage/LICENCA-NSIS.txt
)
cp windows/LICENCA-PostgreSQL.txt "$out/stage/"
bash windows/build.sh "$out"
