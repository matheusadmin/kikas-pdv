Unicode true
RequestExecutionLevel user
SetCompressor /SOLID zlib
CRCCheck force
!include "MUI2.nsh"
!include "x64.nsh"
!define VERSION "0.2.5"
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\KikasTreino"
Name "Kikas • Treinamento ${VERSION}"
!ifdef NATIVO
OutFile "${OUT}\Kikas-Setup-${VERSION}.exe"
!else
OutFile "${OUT}/Kikas-Setup-${VERSION}.exe"
!endif
InstallDir "$LOCALAPPDATA\KikasPiloto\app-${VERSION}"
VIProductVersion "0.2.5.0"
VIAddVersionKey "ProductName" "Kikas Treinamento"
VIAddVersionKey "FileDescription" "Instalador do caixa local da Kikas"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Kikas Pizzaria e Petiscaria"
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_WELCOMEPAGE_TITLE "Instalar o Kikas no computador"
!define MUI_WELCOMEPAGE_TEXT "Versão de treinamento para Windows 64 bits. Use somente dados fictícios. Sem emissão fiscal.$\r$\n$\r$\nJanela própria com WebView2. Inclui Node.js e PostgreSQL locais.$\r$\n$\r$\nSe já usa o piloto, feche o turno e encerre o programa. Uma cópia da base anterior será verificada antes da atualização."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Kikas.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir Kikas • Treinamento"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
Function .onInit
 ${IfNot} ${RunningX64}
  MessageBox MB_ICONSTOP "É necessário o Windows de 64 bits."
  Abort
 ${EndIf}
 SetRegView 32
 ReadRegStr $2 HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
 ${If} $2 == ""
 ${OrIf} $2 == "0.0.0.0"
  ReadRegStr $2 HKCU "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
 ${EndIf}
 ${If} $2 == ""
 ${OrIf} $2 == "0.0.0.0"
  MessageBox MB_ICONSTOP "Instale o Microsoft Edge WebView2 Runtime x64 pelo site da Microsoft e abra o instalador novamente." /SD IDOK
  Abort
 ${EndIf}
 StrCpy $INSTDIR "$LOCALAPPDATA\KikasPiloto\app-${VERSION}"
 IfFileExists "$INSTDIR\desinstalar.exe" 0 +3
 MessageBox MB_ICONINFORMATION "Esta versão já está instalada. Use o atalho Kikas - Treinamento."
 Abort
FunctionEnd
Section "Caixa"
 SetShellVarContext current
 SetOutPath "$INSTDIR"
!ifdef NATIVO
 File /r "${STAGE}\*"
!else
 File /r "${STAGE}/*"
!endif
 DetailPrint "Verificando a base de treinamento e a compatibilidade..."
 nsExec::Exec '"$INSTDIR\node.exe" "$INSTDIR\desktop.mjs" instalar'
 Pop $0
 ${If} $0 == 21
  MessageBox MB_ICONSTOP "O caixa está em uso. Encerre o programa pelo menu Sistema antes de instalar."
  Abort
 ${ElseIf} $0 == 22
  MessageBox MB_ICONSTOP "Existe um turno aberto. Feche o turno na versão anterior e encerre o programa."
  Abort
 ${ElseIf} $0 != 0
  MessageBox MB_ICONSTOP "Instalação interrompida. Confira o Microsoft Visual C++ Redistributable x64 e o arquivo instalacao.log em KikasPiloto. Não apague os dados."
  Abort
 ${EndIf}
 IfFileExists "$EXEDIR\Kikas.ativar" 0 +2
 CopyFiles /SILENT "$EXEDIR\Kikas.ativar" "$LOCALAPPDATA\KikasPiloto"
 WriteUninstaller "$INSTDIR\desinstalar.exe"
 CreateDirectory "$SMPROGRAMS\Kikas Treinamento"
 CreateShortCut "$DESKTOP\Kikas - Treinamento.lnk" "$INSTDIR\Kikas.exe"
 CreateShortCut "$SMPROGRAMS\Kikas Treinamento\Kikas.lnk" "$INSTDIR\Kikas.exe"
 CreateShortCut "$SMPROGRAMS\Kikas Treinamento\Cópia de segurança.lnk" "$INSTDIR\Kikas.exe" "backup"
 Delete "$SMPROGRAMS\Kikas Treinamento\Atualizar Kikas.lnk"
 WriteRegStr HKCU "${REG}" "DisplayName" "Kikas - Treinamento"
 WriteRegStr HKCU "${REG}" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\Kikas.exe"
 WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\desinstalar.exe"'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 StrCmp $INSTDIR "$LOCALAPPDATA\KikasPiloto\app-${VERSION}" +2
 Abort
 ReadRegStr $1 HKCU "${REG}" "DisplayVersion"
 StrCmp $1 "${VERSION}" +2
 Abort
 nsExec::Exec '"$INSTDIR\node.exe" "$INSTDIR\desktop.mjs" remover'
 Pop $0
 ${If} $0 == 21
  MessageBox MB_ICONSTOP "Encerre o Kikas pelo menu Sistema antes de remover."
  Abort
 ${ElseIf} $0 == 22
  MessageBox MB_ICONSTOP "Turno aberto. Acesse Movimentos, feche o turno e encerre pelo menu Sistema."
  Abort
 ${ElseIf} $0 != 0
  MessageBox MB_ICONSTOP "Falha na verificação. Consulte instalacao.log na pasta KikasPiloto."
  Abort
 ${EndIf}
 Delete "$DESKTOP\Kikas - Treinamento.lnk"
 Delete "$SMPROGRAMS\Kikas Treinamento\Kikas.lnk"
 Delete "$SMPROGRAMS\Kikas Treinamento\Cópia de segurança.lnk"
 Delete "$SMPROGRAMS\Kikas Treinamento\Atualizar Kikas.lnk"
 RMDir "$SMPROGRAMS\Kikas Treinamento"
 DeleteRegKey HKCU "${REG}"
 SetOutPath "$TEMP"
 RMDir /r "$INSTDIR"
 MessageBox MB_OK "Programa removido. Os dados e as cópias foram preservados."
SectionEnd
