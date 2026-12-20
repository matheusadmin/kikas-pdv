# Identidade criptográfica do equipamento Windows

## Estado

Primeira implementação do utilitário nativo `kikas-dispositivo.exe`. Ainda não faz parte do instalador e não é chamado pelo launcher. A integração fica bloqueada até a validação em Windows físico com TPM 2.0.

## Provedor e chave

- Provedor CNG: `Microsoft Platform Crypto Provider`.
- Algoritmo: ECDSA P-256.
- Nome persistente: `KikasPDV.DeviceIdentity.v1`.
- A chave privada é criada e usada pelo provedor do Windows; o utilitário não a exporta.
- A política de exportação é configurada sem permissões de exportação privada.
- O comando `public-key` exporta somente a estrutura pública EC e a apresenta como JWK `x/y` base64url.
- O comando `sign` lê um desafio pela entrada padrão, calcula SHA-256 com BCrypt e pede ao provedor para assinar com NCrypt. A assinatura ECDSA é retornada em formato P1363 (r||s) base64url, compatível com WebCrypto ECDSA.

## Uso de laboratório (não distribuir)

Compilar em Windows x64 com Rust instalado:

```powershell
cargo build --manifest-path licenca-windows/Cargo.toml --release
cargo test --manifest-path licenca-windows/Cargo.toml
```

Consultar a chave pública:

```powershell
.\licenca-windows\target\release\kikas-dispositivo.exe public-key
```

Assinar um desafio (o desafio não aparece na linha de comando):

```powershell
$desafio = 'texto de teste'
$desafio | .\licenca-windows\target\release\kikas-dispositivo.exe sign
```

A primeira execução tenta criar a chave persistente no TPM. Execuções seguintes reabrem a mesma chave no perfil do usuário Windows atual.

## Regras de falha

- Se o provedor Microsoft Platform Crypto Provider não estiver disponível, a operação falha.
- Não há fallback automático para DPAPI, software key store ou chave exportável.
- Se o nome persistente já existir, o utilitário reabre a chave e tenta usá-la; uma chave incompatível deve falhar no export ou assinatura.
- Não apagar a chave durante atualização ou reinstalação.
- Não executar testes de provisionamento em CI hospedado, pois os agentes não garantem TPM físico disponível.

## Pendências antes de integração

1. Adicionar consulta explícita da política de exportação para recusar chaves existentes com política permissiva.
2. Validar a assinatura produzida pelo TPM com WebCrypto ECDSA P-256 no Worker/runtime.
3. Testar em equipamento físico com TPM 2.0 habilitado, incluindo persistência após reinício e atualização.
4. Confirmar permissões de acesso do perfil de usuário e comportamento em troca de conta Windows.
5. Integrar o utilitário ao pacote e ao launcher somente após esses testes.
6. Criar o gate local da licença e a verificação de validade assinada antes de iniciar PostgreSQL e servidor.

## Limite

O provedor TPM protege a chave privada contra exportação comum. Não impede que um administrador local adulterar o executável, controlar o processo autorizado, restaurar imagens do sistema ou comprometer o Windows. A proteção precisa ser combinada com licença assinada e autorização remota, e não deve ser descrita como infalível.
