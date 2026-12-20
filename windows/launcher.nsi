Unicode true
RequestExecutionLevel user
SilentInstall silent
Name "Kikas Treinamento"
!ifdef NATIVO
OutFile "${STAGE}\Kikas.exe"
!else
OutFile "${STAGE}/Kikas.exe"
!endif
Icon "${ICO}"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
Section
 SetOutPath "$EXEDIR"
 ${GetParameters} $1
 ${If} $1 == "atualizar"
  FileOpen $2 "$LOCALAPPDATA\KikasPiloto\chave-publica.pem" r
  IfErrors semchave
  FileClose $2
  nsDialogs::SelectFileDialog open "" "Manifesto Kikas|*.json"
  Pop $3
  StrCmp $3 "" fim
  nsExec::Exec '"$EXEDIR\node.exe" "$EXEDIR\desktop.mjs" atualizar "$3"'
  Pop $0
  StrCmp $0 0 fim
  MessageBox MB_ICONSTOP "Não foi possível verificar o pacote ou a assinatura. Nenhuma atualização foi autorizada."
  Goto fim
  semchave:
  MessageBox MB_ICONINFORMATION "Falta configurar a chave pública de atualização. Não instale pacotes desconhecidos."
 ${ElseIf} $1 == "backup"
  nsExec::Exec '"$EXEDIR\node.exe" "$EXEDIR\desktop.mjs" backup'
  Pop $0
  StrCmp $0 0 0 erro
  MessageBox MB_OK "Cópia verificada em $LOCALAPPDATA\KikasPiloto\copias. Proteja essa pasta."
 ${Else}
  nsExec::Exec '"$EXEDIR\node.exe" "$EXEDIR\desktop.mjs" abrir'
  Pop $0
  StrCmp $0 0 fim
  StrCmp $0 25 webview
  StrCmp $0 26 ocupado
  Goto erro
  webview:
  MessageBox MB_ICONSTOP "A janela não abriu. Verifique se o Microsoft Edge WebView2 Runtime x64 está instalado e tente novamente."
  Goto fim
  ocupado:
  MessageBox MB_ICONSTOP "Não foi possível confirmar a instância única do Kikas. Feche o Kikas já aberto ou reinicie o computador e tente novamente. Nenhum segundo caixa foi iniciado."
  Goto fim
  erro:
  MessageBox MB_ICONSTOP "Não foi possível concluir. Para copiar, encerre o programa pelo menu Sistema. Consulte instalacao.log na pasta KikasPiloto."
 ${EndIf}
 fim:
SectionEnd
