$WshShell = New-Object -ComObject WScript.Shell
$DesktopPath = [System.Environment]::GetFolderPath('Desktop')
$ShortcutPath = Join-Path -Path $DesktopPath -ChildPath "Fechamento de Ponto Semanal.lnk"
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = "c:\Users\Esdras Machado\Desktop\projetos\automacao\INICIAR_SISTEMA_PONTO.bat"
$Shortcut.WorkingDirectory = "c:\Users\Esdras Machado\Desktop\projetos\automacao\sistema-ponto"
$Shortcut.Description = "Sistema de Fechamento de Ponto e Folha Semanal"
$Shortcut.IconLocation = "shell32.dll,44"
$Shortcut.Save()
Write-Host "Atalho criado na Área de Trabalho com sucesso!"
