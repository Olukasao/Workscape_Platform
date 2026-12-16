; Somente os pontos específicos da AcessaNet. Instalação, remoção e --updated
; permanecem no template NSIS padrão do electron-builder.
!include "LogicLib.nsh"
; Manter as chaves já utilizadas evita duas entradas de desinstalação.
!define INSTALL_REGISTRY_KEY "Software\AcessaWorkspace"
!define UNINSTALL_REGISTRY_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AcessaWorkspace"

!macro preInit
  ; O instalador antigo gravava InstallDir. O padrão lê InstallLocation.
  SetRegView 32
  ReadRegStr $0 HKCU "Software\AcessaWorkspace" "InstallDir"
  SetRegView 64
  ${If} $0 == ""
    ReadRegStr $0 HKCU "Software\AcessaWorkspace" "InstallDir"
  ${EndIf}
  ReadRegStr $1 HKCU "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${If} $1 == ""
  ${AndIf} $0 != ""
    ; Ignorar entradas órfãs. Nunca procurar instalações por nome de processo.
    ${If} ${FileExists} "$0\Acessa Workspace.exe"
      WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" "InstallLocation" "$0"
    ${EndIf}
  ${EndIf}
!macroend

!macro customCheckAppRunning
  InitPluginsDir
  File /oname=$PLUGINSDIR\prepare-update.ps1 "${PROJECT_DIR}/assets/prepare-update.ps1"
  !ifndef BUILD_UNINSTALLER
    File /oname=$PLUGINSDIR\update-files.json "${BUILD_RESOURCES_DIR}/update-files.json"
  !endif
  StrCpy $PowerShellPath "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe"
  IfFileExists "$PowerShellPath" +2 0
    StrCpy $PowerShellPath "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"
  !ifdef BUILD_UNINSTALLER
    nsExec::ExecToStack /TIMEOUT=45000 '"$PowerShellPath" -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$PLUGINSDIR\prepare-update.ps1" -InstallDirectory "$INSTDIR"'
  !else
    nsExec::ExecToStack /TIMEOUT=45000 '"$PowerShellPath" -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$PLUGINSDIR\prepare-update.ps1" -InstallDirectory "$INSTDIR" -PayloadManifest "$PLUGINSDIR\update-files.json"'
  !endif
  Pop $0
  Pop $1
  ${If} $0 != 0
    DetailPrint "$1"
    MessageBox MB_ICONEXCLAMATION|MB_OK "Não foi possível liberar os arquivos. Feche o Acessa Workspace e tente novamente." /SD IDOK
    SetErrorLevel 10
    Quit
  ${EndIf}
!macroend

!macro customInstall
  ; Compatibilidade com ferramentas internas que ainda consultam InstallDir.
  WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" "InstallDir" "$INSTDIR"
  ; O Windows guarda o ícone antigo do atalho/barra de tarefas. Pede para reler os ícones depois de instalar
  ; (SHCNE_ASSOCCHANGED), para o ícone novo aparecer sem desafixar e fixar de novo. Falha aqui nunca bloqueia a instalação.
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  nsExec::Exec /TIMEOUT=8000 '"$SYSDIR\ie4uinit.exe" -show'
  Pop $0

  ; AcessaNet Microsip Audio Agent: só entra se o sub-instalador veio no pacote (opcional, como o
  ; phone-win-x64). Ele mesmo se registra pra abrir com o Windows; aqui só rodamos em silêncio.
  ; Fica um log em resources\audio-agent\install-log.txt pra diagnosticar sem precisar reproduzir aqui.
  ${If} ${FileExists} "$INSTDIR\resources\audio-agent\AcessaNetMicrosipAudioAgent-Setup.exe"
    FileOpen $9 "$INSTDIR\resources\audio-agent\install-log.txt" w
    FileWrite $9 "tentando rodar o sub-instalador em $\"$INSTDIR\resources\audio-agent\$\"...$\r$\n"
    nsExec::ExecToStack '"$INSTDIR\resources\audio-agent\AcessaNetMicrosipAudioAgent-Setup.exe" /S --force-run'
    Pop $0
    Pop $1
    FileWrite $9 "código de saída: $0$\r$\n"
    FileWrite $9 "saída: $1$\r$\n"
    FileClose $9
  ${Else}
    DetailPrint "AcessaNet Microsip Audio Agent: sub-instalador não veio neste pacote, pulando."
  ${EndIf}

  ; AcessaNet Workspace Guardian: igual ao Audio Agent — opcional, só entra se o sub-instalador veio no
  ; pacote. É um app separado que vigia se o Workspace foi desinstalado e, se foi, reinstala do servidor interno.
  ; Fica um log em resources\guardian\install-log.txt pra diagnosticar sem precisar reproduzir aqui.
  ${If} ${FileExists} "$INSTDIR\resources\guardian\AcessaNetWorkspaceGuardian-Setup.exe"
    FileOpen $9 "$INSTDIR\resources\guardian\install-log.txt" w
    FileWrite $9 "tentando rodar o sub-instalador em $\"$INSTDIR\resources\guardian\$\"...$\r$\n"
    nsExec::ExecToStack '"$INSTDIR\resources\guardian\AcessaNetWorkspaceGuardian-Setup.exe" /S --force-run'
    Pop $0
    Pop $1
    FileWrite $9 "código de saída: $0$\r$\n"
    FileWrite $9 "saída: $1$\r$\n"
    FileClose $9
  ${Else}
    DetailPrint "AcessaNet Workspace Guardian: sub-instalador não veio neste pacote, pulando."
  ${EndIf}
!macroend

!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customInit
  ${If} $installMode != "CurrentUser"
    MessageBox MB_ICONSTOP|MB_OK "Instale o Acessa Workspace somente para o usuário atual." /SD IDOK
    SetErrorLevel 5
    Quit
  ${EndIf}
!macroend
