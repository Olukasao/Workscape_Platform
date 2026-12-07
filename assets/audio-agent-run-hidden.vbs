' Abre o AcessaNet Microsip Audio Agent sem nenhuma janela (nem a do console do .exe).
' Fica na mesma pasta do .exe, então funciona em qualquer pasta de instalação.
Dim fso, scriptDir, shell
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
Set shell = CreateObject("WScript.Shell")
shell.CurrentDirectory = scriptDir
shell.Run """" & scriptDir & "\AcessaNetMicrosipAudioAgent.exe""", 0, False
