# Funcoes compartilhadas pelo assistente. Compativel com Windows PowerShell 5.1.
function Get-SenacDockerRoots {
 $roots=New-Object System.Collections.Generic.List[string]
 foreach($base in @($env:ProgramW6432,$env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA)){
  if($base){$roots.Add((Join-Path $base 'Docker'));$roots.Add((Join-Path $base 'Docker\Docker'))}
 }
 if($env:OS -eq 'Windows_NT'){
  foreach($key in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Docker Desktop',
                   'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Docker Desktop',
                   'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Docker Desktop')){
   $entry=Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue
   if($entry -and $entry.InstallLocation){$roots.Add([Environment]::ExpandEnvironmentVariables($entry.InstallLocation))}
  }
  # Consulta somente unidades locais fixas; nao faz varredura recursiva ou acessa rede.
  foreach($drive in [IO.DriveInfo]::GetDrives()){
   if($drive.DriveType -eq [IO.DriveType]::Fixed -and $drive.IsReady){
    foreach($folder in @('Docker','Docker\Docker','Program Files\Docker','Program Files\Docker\Docker')){
     $roots.Add((Join-Path $drive.RootDirectory.FullName $folder))
    }
   }
  }
 }
 return @($roots | Select-Object -Unique)
}

function Resolve-SenacDocker([string]$ExplicitPath){
 if($ExplicitPath){
  if(-not(Test-Path -LiteralPath $ExplicitPath -PathType Leaf)){throw 'O arquivo informado em -DockerPath nao existe. Informe o caminho completo de docker.exe.'}
  return (Resolve-Path -LiteralPath $ExplicitPath).ProviderPath
 }
 $command=Get-Command docker -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
 if($command){return $command.Source}
 foreach($root in (Get-SenacDockerRoots)){
  $candidate=Join-Path $root 'resources\bin\docker.exe'
  if(Test-Path -LiteralPath $candidate -PathType Leaf){return (Resolve-Path -LiteralPath $candidate).ProviderPath}
 }
 return $null
}

function Find-SenacDockerDesktop([string]$DockerExecutable){
 if($DockerExecutable){
  $directory=Split-Path (Split-Path (Split-Path $DockerExecutable -Parent) -Parent) -Parent
  $candidate=Join-Path $directory 'Docker Desktop.exe'
  if(Test-Path -LiteralPath $candidate -PathType Leaf){return $candidate}
 }
 foreach($root in (Get-SenacDockerRoots)){
  $candidate=Join-Path $root 'Docker Desktop.exe'
  if(Test-Path -LiteralPath $candidate -PathType Leaf){return $candidate}
 }
 return $null
}

function Test-SenacDockerEngine([string]$DockerExecutable){
 # PowerShell 5.1 trata stderr de executaveis de forma diferente do PowerShell 7.
 $savedPreference=$ErrorActionPreference
 try{
  $ErrorActionPreference='Continue'
  & $DockerExecutable info --format '{{.ServerVersion}}' 2>$null | Out-Null
  return $LASTEXITCODE -eq 0
 }finally{$ErrorActionPreference=$savedPreference}
}

function Install-SenacDockerDesktop {
 if($env:OS -ne 'Windows_NT'){throw '-InstallDocker e exclusivo para Windows. No Linux, use bash scripts/install.sh.'}
 $winget=Get-Command winget -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
 if(-not $winget){throw 'WinGet nao encontrado. Atualize o Instalador de Aplicativo na Microsoft Store ou instale Docker Desktop em https://www.docker.com/products/docker-desktop/ . Depois execute o assistente novamente.'}
 Write-Host 'Instalando Docker Desktop pelo WinGet. O Windows pode solicitar permissao de administrador.'
 & $winget.Source install --id Docker.DockerDesktop --exact --source winget --accept-source-agreements --accept-package-agreements --disable-interactivity
 $code=$LASTEXITCODE
 if($code -in @(1641,3010)){
  Write-Host 'Instalacao solicitou reinicio. Salve seu trabalho, reinicie o Windows e execute o assistente novamente.'
  return $false
 }
 if($code -ne 0){throw 'Nao foi possivel instalar Docker Desktop pelo WinGet. Confira a mensagem acima. Nenhuma configuracao do projeto foi alterada.'}
 return $true
}
