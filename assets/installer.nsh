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

!define AUDIO_AGENT_TASK_NAME "AcessaNet Microsip Audio Agent"

!macro customInstall
  ; Compatibilidade com ferramentas internas que ainda consultam InstallDir.
  WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" "InstallDir" "$INSTDIR"
  ; O Windows guarda o ícone antigo do atalho/barra de tarefas. Pede para reler os ícones depois de instalar
  ; (SHCNE_ASSOCCHANGED), para o ícone novo aparecer sem desafixar e fixar de novo. Falha aqui nunca bloqueia a instalação.
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  nsExec::Exec /TIMEOUT=8000 '"$SYSDIR\ie4uinit.exe" -show'
  Pop $0

  ; AcessaNet Microsip Audio Agent: só entra se o .exe veio no pacote (opcional, como o phone-win-x64).
  ; Sem janela nenhuma (nem a do console do .exe) e sem pedir elevação, igual o resto deste instalador.
  ${If} ${FileExists} "$INSTDIR\audio-agent\AcessaNetMicrosipAudioAgent.exe"
    File /oname=$INSTDIR\audio-agent\run-hidden.vbs "${PROJECT_DIR}\assets\audio-agent-run-hidden.vbs"
    nsExec::Exec /TIMEOUT=8000 'schtasks /create /tn "${AUDIO_AGENT_TASK_NAME}" /tr "wscript.exe //B \"$INSTDIR\audio-agent\run-hidden.vbs\"" /sc onlogon /rl limited /f'
    Pop $0
    ; já deixa rodando nesta sessão, sem esperar o próximo login
    nsExec::Exec /TIMEOUT=3000 'wscript.exe //B "$INSTDIR\audio-agent\run-hidden.vbs"'
    Pop $0
  ${EndIf}
!macroend

!macro customUnInstall
  nsExec::Exec /TIMEOUT=8000 'schtasks /delete /tn "${AUDIO_AGENT_TASK_NAME}" /f'
  Pop $0
  nsExec::Exec /TIMEOUT=8000 'taskkill /f /im AcessaNetMicrosipAudioAgent.exe'
  Pop $0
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
